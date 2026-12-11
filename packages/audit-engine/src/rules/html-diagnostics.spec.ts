import { describe, expect, it } from "vitest";
import { getRuleByKey } from "../rule-registry";
import type { PageInput } from "../types";

function page(path: string, diagnostics?: Partial<NonNullable<PageInput["htmlDiagnostics"]>>): PageInput {
  return {
    id: path, url: `https://example.com/${path}`, statusCode: 200, isIndexable: true, depth: 0,
    contentType: "text/html", title: undefined, metaDescription: undefined, headings: [],
    canonicalUrl: undefined, metaRobots: undefined, xRobotsTag: undefined, language: undefined,
    wordCount: undefined, fetchError: undefined, redirectChain: [], images: [], structuredData: [],
    outboundLinks: [], performance: undefined,
    htmlDiagnostics: diagnostics && {
      contentFingerprint: null, mobileViewport: true, alternates: [], alternatesTruncated: false,
      ...diagnostics,
    },
  };
}

function evaluate(key: string, pages: PageInput[]) {
  return getRuleByKey(key)!.evaluate({ pages, sitemapUrls: [], robotsTxtFound: true });
}

describe("HTML diagnostics", () => {
  it("distinguishes missing viewport from unavailable evidence and failed pages", () => {
    expect(evaluate("missing-responsive-viewport", [
      page("old"), page("mobile", {}), page("desktop", { mobileViewport: false }),
      { ...page("failed", { mobileViewport: false }), statusCode: 404 },
    ]).map(({ pageId }) => pageId)).toEqual(["desktop"]);
  });

  it("groups matching text on distinct indexable URLs and excludes redirect aliases", () => {
    const facts = { contentFingerprint: "v1:sample" };
    const results = evaluate("duplicate-main-content", [
      page("a", facts), page("b", facts), page("old"),
      { ...page("alias", facts), redirectChain: ["https://example.com/a"] },
      { ...page("noindex", facts), isIndexable: false },
    ]);
    expect(results.map(({ pageId }) => pageId)).toEqual(["a", "b"]);
    expect(results[0]?.evidence).toEqual({ distinctPages: 2, otherUrls: ["https://example.com/b"] });
  });

  it("groups invalid declarations and ignores valid script/region and x-default", () => {
    const link = "https://example.com/a";
    const results = evaluate("invalid-hreflang-declaration", [page("a", { alternates: [
      { language: "zh-hant-tw", url: link }, { language: "x-default", url: link },
      { language: "en_US", url: link }, { language: "pt-pt", url: null },
    ] })]);
    expect(results).toHaveLength(1);
    expect(results[0]?.evidence.count).toBe(2);
  });

  it("reports missing return only for fully observed destinations", () => {
    const source = page("a", { alternates: ["b", "c", "d", "e", "old"].map((id) => ({
      language: "pt-pt", url: `https://example.com/${id}`,
    })) });
    const results = evaluate("missing-hreflang-return-link", [
      source, page("b", {}), page("c", { alternatesTruncated: true }), page("old"),
      page("d", { alternates: [{ language: "en-gb", url: "https://example.com/a" }] }),
    ]);
    expect(results).toHaveLength(1);
    expect(results[0]?.evidence).toEqual({ count: 1, alternates: [{ language: "pt-pt", url: "https://example.com/b" }] });
  });
});
