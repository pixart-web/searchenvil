import { expect, it } from "vitest";
import { comparePageChanges } from "./page-changes";

const page = {
  statusCode: 200,
  finalUrl: "https://example.com/",
  title: "First title",
  metaDescription: null,
  h1: null,
  canonicalUrl: null,
  isIndexable: true,
  metaRobots: null,
  xRobotsTag: null,
  htmlDiagnostics: { contentFingerprint: "v1:first" },
};

it("detects title and compatible content changes independently of issue totals", () => {
  expect(
    comparePageChanges(page, {
      ...page,
      title: "New title",
      htmlDiagnostics: { contentFingerprint: "v1:second" },
    }),
  ).toEqual([
    { field: "Title", before: "First title", after: "New title" },
    { field: "Main text fingerprint" },
  ]);
  expect(comparePageChanges(page, { ...page, htmlDiagnostics: null })).toEqual([]);
  expect(comparePageChanges(page, { ...page, statusCode: 503, title: null })).toEqual([
    { field: "HTTP status", before: 200, after: 503 },
  ]);
});
