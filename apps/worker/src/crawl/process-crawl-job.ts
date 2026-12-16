import type { CrawlConfig, CrawlResult, RunCrawlOptions } from "@searchanvil/crawler";
import type { PrismaClient } from "@searchanvil/database";
import { DEFAULT_CRAWL_CONFIG } from "@searchanvil/crawler";
import { finalizeCrawlLinks, persistCrawlPage } from "./persist-crawl-result";
import { logger } from "../logger";

export interface ProcessCrawlJobDeps {
  prisma: PrismaClient;
  runCrawl: (config: CrawlConfig, options: RunCrawlOptions) => Promise<CrawlResult>;
  /** How often to re-check whether the crawl has been cancelled, in ms. */
  cancellationCheckIntervalMs?: number;
  /** Called once the crawl reaches COMPLETED, to kick off the audit pipeline. Never called on FAILED/CANCELLED. */
  enqueueAuditJob?: (crawlId: string) => Promise<void>;
  /** Called once the crawl reaches COMPLETED, to kick off bounded/sampled performance analysis. */
  enqueuePerformanceJob?: (crawlId: string) => Promise<void>;
}

/**
 * Orchestrates one crawl end to end: loads the Crawl+Site, transitions
 * status, runs the actual crawl (via the injected `runCrawl` — production
 * wiring uses the real @searchanvil/crawler; tests inject a fixture), persists
 * pages incrementally as they complete, resolves links once everything is
 * in, and leaves the Crawl in a terminal state (COMPLETED/FAILED/CANCELLED)
 * with startedAt/finishedAt/errorMessage set appropriately.
 */
export async function processCrawlJob(deps: ProcessCrawlJobDeps, crawlId: string): Promise<void> {
  const { prisma } = deps;

  const crawl = await prisma.crawl.findUnique({ where: { id: crawlId }, include: { site: true } });
  if (!crawl) {
    logger.error("crawl not found", { crawlId });
    return;
  }
  if (crawl.status === "CANCELLED") {
    logger.info("crawl already cancelled before processing started", { crawlId });
    return;
  }

  const controller = new AbortController();
  const cancellationInterval = setInterval(() => {
    void prisma.crawl
      .findUnique({ where: { id: crawlId }, select: { status: true } })
      .then((current) => {
        if (current?.status === "CANCELLED") {
          controller.abort();
        }
      })
      .catch(() => {
        // A transient DB error here shouldn't abort an otherwise-healthy crawl.
      });
  }, deps.cancellationCheckIntervalMs ?? 2000);

  try {
    const claimed = await prisma.crawl.updateMany({
      where: { id: crawlId, status: { not: "CANCELLED" } },
      data: { status: "DISCOVERING", startedAt: new Date() },
    });
    if (claimed.count === 0) return;

    const configJson = crawl.config as Partial<CrawlConfig> | null;
    const config: CrawlConfig = {
      ...DEFAULT_CRAWL_CONFIG,
      ...configJson,
      startUrl: crawl.site.rootUrl,
      maxPages: crawl.maxPages,
      maxDepth: crawl.maxDepth,
    };

    const started = await prisma.crawl.updateMany({
      where: { id: crawlId, status: "DISCOVERING" },
      data: { status: "CRAWLING" },
    });
    if (started.count === 0) return;

    const persistPromises: Promise<string | void>[] = [];
    let persistenceError: Error | undefined;
    const result = await deps.runCrawl(config, {
      signal: controller.signal,
      onPageCrawled: (page) => {
        persistPromises.push(
          persistCrawlPage(prisma, crawlId, page).catch((error) => {
            persistenceError ??= error instanceof Error ? error : new Error("Failed to persist a crawl page");
            logger.error("failed to persist crawl page", {
              crawlId,
              url: page.normalizedUrl,
              error: error instanceof Error ? error.message : String(error),
            });
          }),
        );
      },
    });

    // All page rows must exist before link target resolution can be correct.
    await Promise.all(persistPromises);
    if (persistenceError && !controller.signal.aborted) throw persistenceError;
    if (!controller.signal.aborted && result.pages.length === 0 &&
        (config.urls || config.includePaths?.length || config.excludePaths?.length || config.additionalRobots)) {
      throw new Error("No URLs matched the crawl scope and robots rules.");
    }
    if (
      !controller.signal.aborted &&
      result.pages.length > 0 &&
      result.pages.every((page) => page.statusCode == null && page.fetchError)
    ) {
      throw new Error(`Target website unreachable: ${result.pages[0]?.fetchError}`);
    }
    await finalizeCrawlLinks(prisma, crawlId, result.pages);

    const finalStatus = controller.signal.aborted ? "CANCELLED" : "COMPLETED";
    const finalized = await prisma.crawl.updateMany({
      where: { id: crawlId, status: "CRAWLING" },
      data: {
        status: finalStatus,
        finishedAt: new Date(),
        sitemapUrls: result.sitemapUrls,
        robotsTxtFound: result.robotsTxtFound,
        robotsFingerprint: result.robotsFingerprint ?? null,
      },
    });

    if (!finalized.count) return;

    logger.info("crawl finished", { crawlId, status: finalStatus, pagesCrawled: result.pages.length });

    if (finalStatus === "COMPLETED") {
      await deps.enqueueAuditJob?.(crawlId).catch((error) => {
        logger.error("failed to enqueue audit job", {
          crawlId,
          error: error instanceof Error ? error.message : String(error),
        });
      });
      await deps.enqueuePerformanceJob?.(crawlId).catch((error) => {
        logger.error("failed to enqueue performance job", {
          crawlId,
          error: error instanceof Error ? error.message : String(error),
        });
      });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    logger.error("crawl failed", { crawlId, error: message });
    await prisma.crawl.updateMany({
      where: { id: crawlId, status: { not: "CANCELLED" } },
      data: { status: "FAILED", finishedAt: new Date(), errorMessage: message },
    });
  } finally {
    clearInterval(cancellationInterval);
  }
}
