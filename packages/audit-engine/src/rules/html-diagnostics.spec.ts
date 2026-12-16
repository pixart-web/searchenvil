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

  it("reports approximate matches and skips exact matches, legacy records and redirects", () => {
    const vector = Array.from({length: 32}, (_, index) => index);
    const facts = { contentFingerprint:"v1:first", nearContentV1: vector };
    const close = {contentFingerprint:"v1:close", nearContentV1: vector.map((hash, index) => index < 3 ? 100 : hash)};
    const results = evaluate("near-duplicate-main-content", [
      page("a", facts), page("b", close), page("legacy"),
      { ...page("redirect",close), redirectChain:["https://example.com/a"] },
      page("different", {contentFingerprint:"v1:other",nearContentV1: Array(32).fill(200)}),
    ]);
    expect(results.map(({pageId}) => pageId)).toEqual(["a","b"]);
    expect(results[0]?.evidence).toEqual({similarPages:[{url:"https://example.com/b",estimatedSimilarity:91}]});
    expect(evaluate("near-duplicate-main-content",[page("a",facts),page("same",facts)])).toEqual([]);
  });

  it("audits passive page evidence without flagging historical pages or unreachable AMP targets", () => {
    const markup = {documentLanguageDeclared:false,untitledFrames:2,zoomRestricted:true,
      amp:true,ampRuntimePresent:false,ampAlternates:[null,"https://example.com/target","https://example.com/unknown"]};
    const source = page("source", {markup,securityHeaders:{https:true,hsts:false,nosniff:false}});
    const target = page("target", {markup:{...markup,amp:false}});
    const legacy = page("legacy", {});
    expect(evaluate("missing-document-language",[source,legacy])).toHaveLength(1);
    expect(evaluate("iframe-label-needs-review",[source])[0]?.evidence).toEqual({count:2});
    expect(evaluate("viewport-restricts-zoom",[source])).toHaveLength(1);
    expect(evaluate("amp-required-markup",[source])[0]?.evidence).toEqual({missing:["canonical","AMP runtime"]});
    expect(evaluate("invalid-amp-alternate",[source])[0]?.evidence).toEqual({invalid:1});
    expect(evaluate("amp-alternate-not-amp",[source,target])[0]?.evidence).toEqual({targets:["https://example.com/target"]});
    expect(evaluate("https-hsts-not-observed",[source,legacy])).toHaveLength(1);
    expect(evaluate("nosniff-not-observed",[source,legacy])).toHaveLength(1);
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
