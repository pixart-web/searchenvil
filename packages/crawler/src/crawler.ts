import { createHash } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
import type { Agent } from "undici";
import { isValidHttpUrl, normalizeUrl } from "@searchanvil/shared";
import { ConcurrencyPool } from "./concurrency-pool";
import { safeFetch, type FetchOptions } from "./fetcher";
import { extractPageFacts } from "./parser";
import { EMPTY_ROBOTS, isAllowedByRobots, parseRobotsTxt, type RobotsTxt } from "./robots";
import { parseSitemapXml } from "./sitemap";
import type { CrawlConfig, CrawlPageResult, CrawlResult } from "./types";

interface QueueItem {
  url: string;
  depth: number;
}

function isHtmlContentType(contentType: string | undefined): boolean {
  return !contentType || contentType.includes("text/html") || contentType.includes("application/xhtml+xml");
}

// Bounded sitemap discovery safety limits (SA-RC21 finding #3) — deliberately not part of
// CrawlConfig: these guard against a hostile or misconfigured sitemap turning discovery into an
// unbounded fetch storm, independent of whatever maxPages the caller chose for actual crawling.
/** Total number of sitemap files (index + leaf) fetched across one crawl's discovery pass. */
const MAX_SITEMAP_FILES = 25;
/** How many levels of <sitemapindex> nesting are followed (an index pointing at an index...). */
const MAX_SITEMAP_INDEX_DEPTH = 3;
/** Total distinct page URLs accepted from sitemap discovery, regardless of maxPages. */
const MAX_SITEMAP_URLS = 5000;

async function discoverRobots(
  origin: string,
  config: CrawlConfig,
  dispatcher: Agent | undefined,
  signal: AbortSignal | undefined,
  beforeRequest?: FetchOptions["beforeRequest"],
): Promise<{ robots: RobotsTxt; found: boolean; fingerprint?: string }> {
  const result = await safeFetch(new URL("/robots.txt", origin).toString(), {
    userAgent: config.userAgent,
    timeoutMs: config.requestTimeoutMs,
    dispatcher,
    signal,
    beforeRequest,
    allowUrl: (url) => url.origin === origin,
  });
  if (result.statusCode !== 200 || result.body === undefined) {
    return { robots: EMPTY_ROBOTS, found: false };
  }
  const fingerprint = createHash("sha256").update(result.body.replace(/\r\n?/g, "\n")).digest("hex");
  return { robots: parseRobotsTxt(result.body, config.userAgent), found: true, fingerprint };
}

/**
 * Recursively discovers page URLs from a site's sitemap(s), starting from
 * whatever robots.txt declares (or the conventional /sitemap.xml if it
 * declares nothing), walking <sitemapindex> nesting up to
 * MAX_SITEMAP_INDEX_DEPTH deep. Bounded by MAX_SITEMAP_FILES (total sitemap
 * fetches, index + leaf combined) and MAX_SITEMAP_URLS (total page URLs
 * accepted) so a hostile or absurdly large sitemap can't turn discovery
 * into an unbounded fetch storm.
 *
 * Same-origin only: a sitemap can declare a child sitemap or a page URL on
 * any origin it likes, but only same-origin ones are ever fetched or
 * accepted here — a sitemap must never become a way to make this crawler
 * touch a foreign origin (SA-RC21 finding #3's explicit safety requirement).
 * Every accepted URL still goes through the same safeFetch/SSRF path as any
 * other crawl target once it's actually requested — this function only
 * decides what's a *candidate*, never fetches page content itself.
 */
async function discoverSitemapUrls(
  origin: string,
  robots: RobotsTxt,
  config: CrawlConfig,
  dispatcher: Agent | undefined,
  signal: AbortSignal | undefined,
  beforeRequest?: FetchOptions["beforeRequest"],
): Promise<string[]> {
  const initialCandidates =
    robots.sitemaps.length > 0 ? robots.sitemaps : [new URL("/sitemap.xml", origin).toString()];

  const isSameOrigin = (url: string): boolean => {
    try {
      return new URL(url).origin === origin;
    } catch {
      return false;
    }
  };

  const discoveredPageUrls = new Set<string>();
  const visitedSitemaps = new Set<string>();
  let sitemapFilesFetched = 0;
  const queue: { url: string; depth: number }[] = initialCandidates
    .filter(isSameOrigin)
    .map((url) => ({ url, depth: 0 }));

  while (queue.length > 0 && sitemapFilesFetched < MAX_SITEMAP_FILES && discoveredPageUrls.size < MAX_SITEMAP_URLS) {
    const { url: sitemapUrl, depth } = queue.shift()!;
    if (visitedSitemaps.has(sitemapUrl) || signal?.aborted) continue;
    visitedSitemaps.add(sitemapUrl);
    sitemapFilesFetched++;

    const result = await safeFetch(sitemapUrl, {
      userAgent: config.userAgent,
      timeoutMs: config.requestTimeoutMs,
      dispatcher,
      signal,
      beforeRequest,
      allowUrl: (url) => url.origin === origin,
    });
    if (result.statusCode !== 200 || result.body === undefined) continue;

    // parseSitemapXml is lenient (cheerio in XML mode) — a malformed document simply yields no
    // urls/childSitemaps rather than throwing, so a broken sitemap degrades to "nothing
    // discovered here," not a crawl-ending exception.
    const parsed = parseSitemapXml(result.body);

    for (const entry of parsed.urls) {
      if (discoveredPageUrls.size >= MAX_SITEMAP_URLS) break;
      if (isSameOrigin(entry.url)) discoveredPageUrls.add(entry.url);
    }

    if (depth < MAX_SITEMAP_INDEX_DEPTH) {
      for (const childUrl of parsed.childSitemaps) {
        if (isSameOrigin(childUrl) && !visitedSitemaps.has(childUrl)) {
          queue.push({ url: childUrl, depth: depth + 1 });
        }
      }
    }
  }

  return [...discoveredPageUrls];
}

export interface RunCrawlOptions {
  /** Never set by production code paths other than a caller wanting to point at a fixture server. See fetcher.ts FetchOptions.dispatcher. */
  dispatcher?: Agent;
  /**
   * Propagated all the way to undici's request() call (via safeFetch) — aborting stops new
   * fetches from starting AND aborts any in-flight HTTP request immediately (SA-RC21 finding #4).
   */
  signal?: AbortSignal;
  /** Called synchronously as each page finishes, for progress reporting/persistence. */
  onPageCrawled?: (page: CrawlPageResult) => void;
}

export async function runCrawl(
  config: CrawlConfig,
  options: RunCrawlOptions = {},
): Promise<CrawlResult> {
  const startUrl = normalizeUrl(config.startUrl);
  const origin = new URL(startUrl).origin;

  // Serialize request starts in paced mode, including discovery and redirects.
  let immediatelyBefore: Promise<void> = Promise.resolve();
  let lastRequest = 0;
  const beforeRequest = config.requestDelayMs ? () => {
    const next = immediatelyBefore.then(async () => {
      const remaining = lastRequest + config.requestDelayMs! - Date.now();
      if (remaining > 0) await wait(remaining, undefined, { signal: options.signal });
      options.signal?.throwIfAborted();
      lastRequest = Date.now();
    });
    immediatelyBefore = next.catch(() => {});
    return next;
  } : undefined;
  const { robots, found: robotsTxtFound, fingerprint: robotsFingerprint } = await discoverRobots(
    origin, config, options.dispatcher, options.signal, beforeRequest,
  );
  const sitemapUrls = config.urls ? [] :
    await discoverSitemapUrls(origin, robots, config, options.dispatcher, options.signal, beforeRequest);
  const additional = config.additionalRobots ? parseRobotsTxt(config.additionalRobots, config.userAgent) : null;
  const restricted = Boolean(config.urls || config.includePaths?.length || config.excludePaths?.length || additional);
  const allowed = (url: URL) => {
    if (url.origin !== origin || url.username || url.password) return false;
    const path = url.pathname;
    return (!config.includePaths?.length || config.includePaths.some((prefix) => path.startsWith(prefix))) &&
      !config.excludePaths?.some((prefix) => path.startsWith(prefix)) &&
      (!additional || isAllowedByRobots(additional, path + url.search)) &&
      (!config.respectRobotsTxt || isAllowedByRobots(robots, path + url.search));
  };

  const visited = new Set<string>();
  const pages: CrawlPageResult[] = [];
  // Reserved synchronously (before any `await`) the moment a worker picks up an item, not once
  // the fetch completes — with concurrency > 1, checking only `pages.length` lets multiple
  // in-flight workers all pass the check before any of them has pushed a result, overshooting
  // maxPages by up to `concurrency - 1`. `dispatched` closes that race.
  let dispatched = 0;

  const pool = new ConcurrencyPool<QueueItem>(
    config.concurrency,
    async (item, self) => {
      if (dispatched >= config.maxPages) return;
      dispatched++;

      const fetchResult = await safeFetch(item.url, {
        userAgent: config.userAgent,
        timeoutMs: config.requestTimeoutMs,
        dispatcher: options.dispatcher,
        signal: options.signal,
        beforeRequest,
        allowUrl: restricted ? allowed : undefined,
      });

      const facts =
        fetchResult.body && isHtmlContentType(fetchResult.contentType)
          ? extractPageFacts(fetchResult.body, fetchResult.finalUrl, config)
          : undefined;

      if (facts?.diagnostics && fetchResult.securityHeaders) {
        facts.diagnostics.securityHeaders = fetchResult.securityHeaders;
        if (fetchResult.responseHeaders) facts.diagnostics.responseHeaders = fetchResult.responseHeaders;
      }

      const pageResult: CrawlPageResult = {
        ...fetchResult,
        normalizedUrl: normalizeUrl(item.url),
        depth: item.depth,
        facts,
      };
      pages.push(pageResult);
      options.onPageCrawled?.(pageResult);

      if (!facts || config.urls || item.depth >= config.maxDepth) return;

      for (const link of facts.links) {
        if (dispatched >= config.maxPages) break;
        if (!link.isInternal || !link.resolvedUrl || !isValidHttpUrl(link.resolvedUrl)) continue;

        const normalized = normalizeUrl(link.resolvedUrl);
        if (visited.has(normalized) || !allowed(new URL(normalized))) continue;
        visited.add(normalized);
        self.enqueue({ url: normalized, depth: item.depth + 1 });
      }
    },
    options.signal,
  );

  // List mode seeds only the supplied URLs. Website mode retains the root and sitemap seeds.
  const seedItems: QueueItem[] = [];
  // Place a monitored site's priority pages ahead of the discovered URLs.
  const priorityUrls = (config.priorityPaths ?? []).flatMap((path) => {
    try { return [new URL(path, origin).href]; } catch { return []; }
  });
  for (const candidate of config.urls ?? [...priorityUrls, startUrl, ...sitemapUrls]) {
    if (!isValidHttpUrl(candidate)) continue;
    const normalized = normalizeUrl(candidate);
    if (visited.has(normalized) || !allowed(new URL(normalized))) continue;
    visited.add(normalized);
    seedItems.push({ url: normalized, depth: 0 });
  }

  if (seedItems.length > 0) {
    await pool.run(seedItems);
  }

  return { pages, sitemapUrls, robotsTxtFound, ...(robotsFingerprint ? { robotsFingerprint } : {}) };
}
