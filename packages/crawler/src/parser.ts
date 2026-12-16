import { createHash } from "node:crypto";
import * as cheerio from "cheerio";
import { isSameOrigin } from "@searchanvil/shared";
import type {
  CrawlOptions,
  HeadingFact,
  ImageFact,
  LinkFact,
  OpenGraphFact,
  PageFacts,
  StructuredDataFact,
} from "./types";

const HEADING_SELECTOR = "h1, h2, h3, h4, h5, h6";

function collapseWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function resolveUrl(href: string, base: string): string | undefined {
  try {
    return new URL(href, base).toString();
  } catch {
    return undefined;
  }
}

// A bounded MinHash signature estimates lexical 3-word shingle similarity.
function lexicalSignature(text: string): number[] | undefined {
  const words = (text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, 1024);
  if (words.length < 50) return undefined;
  const shingles = new Set<number>();
  for (let index = 2; index < words.length; index += 1) {
    const shingle = words.slice(index - 2, index + 1).join(" ");
    let hash = 2166136261;
    for (let offset = 0; offset < shingle.length; offset += 1) {
      hash = Math.imul(hash ^ shingle.charCodeAt(offset), 16777619);
    }
    shingles.add(hash);
  }
  if (shingles.size < 30) return undefined;
  const signature = Array<number>(32).fill(0xffffffff);
  for (const shingle of shingles) {
    for (let slot = 0; slot < signature.length; slot += 1) {
      const mixed = shingle ^ Math.imul(slot + 1, 0x9e3779b1);
      const stepped = Math.imul(mixed ^ (mixed >>> 16), 0x45d9f3b);
      const hash = (Math.imul(stepped ^ (stepped >>> 16), 0x45d9f3b) >>> 0);
      if (hash < signature[slot]!) signature[slot] = hash;
    }
  }
  return signature;
}

export function validExtractionSelector(selector: string): boolean {
  if (!/^[a-zA-Z0-9_.*# >-]{1,120}$/.test(selector)) return false;
  try {
    cheerio.load("<p></p>")(selector);
    return true;
  } catch {
    return false;
  }
}

export function extractPageFacts(
  html: string,
  pageUrl: string,
  options: Pick<CrawlOptions, "sourceTerms" | "cssSelectors"> = {},
): PageFacts {
  const $ = cheerio.load(html);

  const custom = options.sourceTerms?.length || options.cssSelectors?.length ? {
    sourceMatches: (options.sourceTerms ?? []).map((term) => ({ term, found: html.includes(term) })),
    extracted: (options.cssSelectors ?? []).filter(validExtractionSelector).map((selector) => ({
      selector,
      values: $(selector).slice(0, 5).map((_, node) => collapseWhitespace($(node).text()).slice(0, 500)).get(),
    })),
  } : undefined;

  const title = collapseWhitespace($("head > title").first().text()) || undefined;
  const metaDescription =
    $('meta[name="description" i]').first().attr("content")?.trim() || undefined;
  const metaRobots = $('meta[name="robots" i]').first().attr("content")?.trim() || undefined;
  const language = $("html").attr("lang")?.trim() || undefined;

  const canonicalHref = $('link[rel="canonical" i]').first().attr("href");
  const canonicalUrl = canonicalHref ? resolveUrl(canonicalHref, pageUrl) : undefined;

  const headings: HeadingFact[] = [];
  $(HEADING_SELECTOR).each((_, el) => {
    const tag = (el as { tagName?: string; name?: string }).tagName ?? (el as { name: string }).name;
    const level = Number(tag.replace(/[^0-9]/g, "")) as HeadingFact["level"];
    const text = collapseWhitespace($(el).text());
    if (text) {
      headings.push({ level, text });
    }
  });

  // cheerio's .text() concatenates block-level elements with no separator
  // ("<p>a</p><p>b</p>" -> "ab"), unlike a rendered browser. Insert a space
  // after each block-level element first so word counting matches what a
  // reader actually sees.
  $("p, div, li, br, h1, h2, h3, h4, h5, h6, tr, section, article, header, footer").after(" ");
  const bodyText = collapseWhitespace($("body").text());
  const wordCount = bodyText ? bodyText.split(" ").filter(Boolean).length : 0;

  const links: LinkFact[] = [];
  $("a[href]").each((_, el) => {
    const href = $(el).attr("href") ?? "";
    const resolvedUrl = resolveUrl(href, pageUrl);
    links.push({
      href,
      resolvedUrl,
      isInternal: resolvedUrl ? isSameOrigin(resolvedUrl, pageUrl) : false,
      anchorText: collapseWhitespace($(el).text()),
      rel: $(el).attr("rel")?.trim() || undefined,
    });
  });

  const images: ImageFact[] = [];
  $("img").each((_, el) => {
    const src = $(el).attr("src");
    if (!src) return;
    const hasAlt = $(el).attr("alt") !== undefined;
    images.push({
      src,
      altText: $(el).attr("alt")?.trim() || undefined,
      hasAlt,
    });
  });

  const structuredData: StructuredDataFact[] = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text();
    try {
      const parsed: unknown = JSON.parse(raw);
      const schemaType = extractSchemaType(parsed);
      structuredData.push({ format: "json-ld", schemaType, raw: parsed, isValid: true, errors: undefined });
    } catch (error) {
      structuredData.push({
        format: "json-ld",
        schemaType: undefined,
        raw,
        isValid: false,
        errors: [error instanceof Error ? error.message : "Invalid JSON"],
      });
    }
  });

  const openGraph: OpenGraphFact[] = [];
  $('meta[property^="og:" i]').each((_, el) => {
    const property = $(el).attr("property");
    const content = $(el).attr("content");
    if (property && content !== undefined) {
      openGraph.push({ property, content });
    }
  });

  const main = $("main, [role=main]").first();
  const content = (main.length ? main : $("body")).clone();
  content.find('script, style, noscript, template, nav, header, footer, aside, [hidden], [aria-hidden="true"]').remove();
  const meaningfulText = collapseWhitespace(content.text()).normalize("NFC");
  const nearContentV1 = lexicalSignature(meaningfulText);
  const declarations = $('head link[rel~="alternate" i][hreflang]');
  const alternates = declarations.slice(0, 100).map((_, element) => {
    const language = ($(element).attr("hreflang") ?? "").trim().toLowerCase().slice(0, 100);
    const href = ($(element).attr("href") ?? "").trim();
    const resolved = href && href.length <= 2048 ? resolveUrl(href, pageUrl) : undefined;
    const url = resolved && /^https?:\/\//i.test(resolved) ? resolved : null;
    return { language, url };
  }).get();
  const viewport = $('head meta[name="viewport" i]').first().attr("content") ?? "";

  const ampAlternates = $('head link[rel~="amphtml" i]').slice(0, 10).map((_, element) => {
    const href = $(element).attr("href")?.trim();
    const resolved = href && href.length <= 2048 ? resolveUrl(href, pageUrl) : undefined;
    if (!resolved || !/^https?:\/\//i.test(resolved)) return { url: null };
    const target = new URL(resolved);
    return { url: target.username || target.password ? null : resolved };
  }).get().map(({ url }) => url);
  const maxScale = /(?:^|[,;])\s*maximum-scale\s*=\s*(\d+(?:\.\d+)?)\s*(?=[,;]|$)/i.exec(viewport)?.[1];
  const markup = {
    documentLanguageDeclared: Boolean(language || $("html").attr("xml:lang")?.trim()),
    untitledFrames: $("iframe").filter((_, node) => {
      const frame = $(node);
      return !frame.attr("title")?.trim() && !frame.attr("aria-label")?.trim() &&
        !frame.attr("aria-labelledby")?.trim() && !frame.closest('[hidden], [aria-hidden="true"]').length;
    }).length,
    zoomRestricted: /(?:^|[,;])\s*user-scalable\s*=\s*(?:no|0)\s*(?=[,;]|$)/i.test(viewport) ||
      (maxScale !== undefined && Number(maxScale) > 0 && Number(maxScale) < 2),
    amp: $("html").attr("amp") !== undefined || $("html").attr("⚡") !== undefined,
    ampRuntimePresent: $('head script[async][src="https://cdn.ampproject.org/v0.js"]').length > 0,
    ampAlternates,
  };

  return {
    diagnostics: {
      markup,
      structuredDataFingerprint: createHash("sha256").update(JSON.stringify(structuredData)).digest("hex"),
      contentFingerprint: meaningfulText.split(" ").length >= 30
        ? "v1:" + createHash("sha256").update(meaningfulText).digest("hex")
        : null,
      mobileViewport: /(?:^|[,;])\s*width\s*=\s*device-width\s*(?=[,;]|$)/i.test(viewport),
      alternates,
      alternatesTruncated: declarations.length > 100,
      ...(custom ? { custom } : {}),
      ...(nearContentV1 ? { nearContentV1 } : {}),
    },
    title,
    metaDescription,
    headings,
    canonicalUrl,
    metaRobots,
    language,
    wordCount,
    links,
    images,
    structuredData,
    openGraph,
  };
}

function extractSchemaType(parsed: unknown): string | undefined {
  if (parsed && typeof parsed === "object" && "@type" in parsed) {
    const type = (parsed as { "@type": unknown })["@type"];
    if (typeof type === "string") return type;
    if (Array.isArray(type) && typeof type[0] === "string") return type[0];
  }
  return undefined;
}
