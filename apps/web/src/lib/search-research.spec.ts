import { describe, expect, it } from "vitest";
import {
  backlinkCoverage,
  compareDevicePositions,
  editorialCheck,
  parseResearch,
  positionMovement,
  searchCoverage,
  linkChanges,
  latestBacklinks,
  commonReferrers,
  organicCompetitors,
  thematicClusters,
} from "./search-research";

const own = {
  keyword: "what is SEO",
  domain: "example.com",
  date: "2026-03-01",
  location: "PT",
  engine: "Google",
  device: "mobile",
  position: 4,
  url: "https://example.com/",
};
const firstLink = {
  sourceUrl: "https://ref.example/a",
  targetUrl: "https://example.com/",
  status: 404,
};
const template = { version: 1, source: "Imported sample", searches: [own], backlinks: [firstLink] };
const parse = (data: unknown) => parseResearch(JSON.stringify(data));

describe("search research datasets", () => {
  it("normalizes context and preserves real zero metrics", () => {
    const { searches } = parse({
      ...template,
      searches: [{ ...own, volume: 0, cpc: 0, currency: "eur" }],
    });
    expect(searches[0]).toMatchObject({
      location: "pt",
      engine: "google",
      volume: 0,
      cpc: 0,
      currency: "EUR",
    });
  });

  it("rejects malformed, unauthorized URL schemes and duplicate imported rows", () => {
    expect(() => parse({ ...template, searches: [{ ...own, date: "2026-02-31" }] })).toThrow(
      "row 1",
    );
    expect(() => parse({ ...template, searches: [{ ...own, cpc: 0.3 }] })).toThrow("currency");
    expect(() =>
      parse({ ...template, backlinks: [{ ...firstLink, sourceUrl: "javascript:alert(1)" }] }),
    ).toThrow("HTTP");
    expect(() => parse({ ...template, searches: [own, own] })).toThrow("duplicate");
  });

  it("compares keyword gaps on the same captured day and keeps the best competing result", () => {
    const rival = { ...own, domain: "rival.example", url: undefined };
    const data = parse({
      ...template,
      searches: [
        own,
        { ...rival, keyword: "WHAT IS SEO" },
        { ...rival, keyword: "seo audit", position: 18 },
        { ...rival, keyword: "seo audit", position: 9 },
        { ...rival, keyword: "historic", date: "2026-02-01" },
      ],
    });
    const result = searchCoverage(data.searches, "example.com", "rival.example");
    expect(result.opportunities).toMatchObject([{ keyword: "seo audit", position: 9 }]);
    expect(searchCoverage(data.searches, "absent.example", "rival.example").comparable).toBe(false);
  });

  it("deduplicates imported links and finds referring domains unique to the competitor", () => {
    const data = parse({
      ...template,
      backlinks: [
        firstLink,
        firstLink,
        { ...firstLink, targetUrl: "https://rival.example/" },
        {
          ...firstLink,
          sourceUrl: "https://unique.example/a",
          targetUrl: "https://rival.example/",
        },
        { ...firstLink, sourceUrl: "https://example.com/self" },
      ],
    });
    const result = backlinkCoverage(data.backlinks, "example.com", "rival.example");
    expect(result.profile.get("ref.example")).toHaveLength(1);
    expect(result.gap).toEqual(["unique.example"]);
  });

  it("measures movement only for keyword-domain pairs seen on both dates", () => {
    const { searches } = parse({
      ...template,
      searches: [
        own,
        { ...own, position: 11 },
        { ...own, date: "2026-02-01", position: 9 },
        { ...own, keyword: "historical only", date: "2026-02-01" },
      ],
    });
    expect(positionMovement(searches)).toMatchObject({
      average: 5,
      changes: [{ previous: 9, change: 5 }],
    });
  });

  it("counts phrases by word boundaries and recognizes Markdown headings", () => {
    expect(editorialCheck("# Auditoria SEO\nAuditoria SEO — SEOF", "auditoria seo")).toEqual({
      words: 5,
      mentions: 2,
      headings: 1,
    });
  });

  it("uses explicit link states and preserves the imported target status", () => {
    const { backlinks } = parse({
      ...template,
      backlinks: [
        { ...firstLink, observedOn: "2026-03-01", state: "lost" },
        { ...firstLink, observedOn: "2026-02-01", state: "present", targetStatus: 404 },
        { ...firstLink, observedOn: "2026-04-01", state: "present", targetStatus: 200 },
      ],
    });
    expect(linkChanges(backlinks, "example.com").map(({ change }) => change)).toEqual([
      "Recovered",
      "Lost",
      "First observed",
    ]);
    expect(latestBacklinks(backlinks)).toMatchObject([{ targetStatus: 200, status: 404 }]);
    expect(() => parse({ ...template, backlinks: [{ ...firstLink, state: "lost" }] })).toThrow(
      "observation date",
    );
  });

  it("finds intersection across different competitors and excludes own referrers", () => {
    const { backlinks } = parse({
      ...template,
      backlinks: [
        firstLink,
        { ...firstLink, targetUrl: "https://first.example/" },
        { ...firstLink, targetUrl: "https://second.example/" },
        { sourceUrl: "https://unique.example/a", targetUrl: "https://first.example/" },
        { sourceUrl: "https://unique.example/b", targetUrl: "https://second.example/" },
      ],
    });
    expect(commonReferrers(backlinks, "example.com").map(([host]) => host)).toEqual([
      "unique.example",
    ]);
  });

  it("counts unique overlapping queries and groups distinct keywords by term", () => {
    const { searches } = parse({
      ...template,
      searches: [
        own,
        { ...own, domain: "competitor.example", url: undefined },
        { ...own, domain: "competitor.example", url: undefined, position: 6 },
        { ...own, domain: "unrelated.example", url: undefined, keyword: "pages" },
      ],
    });
    const rows = organicCompetitors(searches, searches.slice(0, 1), "example.com");
    expect(rows.map(([host, shared]) => [host, shared.size])).toEqual([["competitor.example", 1]]);
    expect(thematicClusters(["seo audit", "technical SEO", "seo audit"])).toEqual([
      ["seo", new Set(["seo audit", "technical seo"])],
    ]);
  });

  it("accepts independent traffic and paid observations while rejecting invalid dates and negative sessions", () => {
    const base = { version: 1, source: "Analytics export", searches: [], backlinks: [] };
    const traffic = { date: "2026-05-01", channel: "Organic Search", sessions: 0 };
    const paid = {
      date: "2026-05-01",
      keyword: "paid query",
      landingUrl: "https://example.com/",
      clicks: 0,
    };
    expect(parse({ ...base, traffic: [traffic], paid: [paid] })).toMatchObject({
      traffic: [{ channel: "organic search", sessions: 0 }],
      paid: [{ keyword: "paid query", clicks: 0 }],
    });
    expect(() => parse({ ...base, traffic: [{ ...traffic, sessions: -1 }] })).toThrow(
      "Traffic, row 1",
    );
    expect(() => parse({ ...base, paid: [{ ...paid, date: "2026-02-31" }] })).toThrow(
      "Paid search, row 1",
    );
  });

  it("pairs best desktop and mobile observations only within the same day and location", () => {
    const { searches } = parse({
      ...template,
      searches: [
        own,
        { ...own, device: "desktop", position: 6 },
        { ...own, device: "desktop", position: 9 },
        { ...own, device: "desktop", position: 1, location: "other" },
        { ...own, device: "desktop", date: "2026-02-01" },
      ],
    });
    expect(compareDevicePositions(searches)).toMatchObject([
      { mobile: 4, desktop: 6, location: "pt" },
    ]);
  });

  it("preserves explicitly unranked local points and rejects conflicting coordinates", () => {
    const rank = {
      keyword: "shoe shop",
      date: "2026-12-01",
      latitude: 38.72,
      longitude: -9.14,
      position: null,
    };
    expect(
      parse({ ...template, searches: [], backlinks: [], localRanks: [rank] }).localRanks,
    ).toEqual([rank]);
    expect(() => parse({ ...template, localRanks: [rank, { ...rank, position: 3 }] })).toThrow(
      "Duplicate local rank point",
    );
    expect(() => parse({ ...template, localRanks: [{ ...rank, latitude: 90.01 }] })).toThrow(
      "Local ranks, row 1",
    );
  });
});
