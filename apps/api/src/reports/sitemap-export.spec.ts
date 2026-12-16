import { expect, it } from "vitest";
import { sitemapExport } from "./sitemap-export";

it("exports only same-origin canonical URLs with XML encoding and without duplicates", () => {
  const finalUrl = "https://example.com/a?x=1&y=2";
  const xml = sitemapExport("https://example.com/", [
    { finalUrl, canonicalUrl: null },
    { finalUrl: finalUrl + "#fragment", canonicalUrl: finalUrl },
    { finalUrl: "https://example.com/alias", canonicalUrl: finalUrl },
    { finalUrl: "https://example.net/", canonicalUrl: null },
  ]);
  expect(xml).toContain("<loc>https://example.com/a?x=1&amp;y=2</loc>");
  expect(xml.match(/<loc>/g)).toHaveLength(1);
  expect(xml).not.toContain("alias");
});
