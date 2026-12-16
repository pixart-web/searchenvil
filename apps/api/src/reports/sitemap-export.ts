import { normalizeUrl } from "@searchanvil/shared";

interface SitemapPage {
  finalUrl: string;
  canonicalUrl: string | null;
}

function xml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;",
  })[character] ?? character);
}

export function sitemapExport(rootUrl: string, pages: SitemapPage[]): string {
  const origin = new URL(rootUrl).origin;
  const urls = new Set<string>();
  for (const page of pages) {
    try {
      const url = new URL(page.finalUrl);
      if (url.origin !== origin || url.username || url.password) continue;
      url.hash = "";
      if (page.canonicalUrl && normalizeUrl(page.canonicalUrl) !== normalizeUrl(url.href)) continue;
      urls.add(url.href);
    } catch {
      // Invalid recorded URLs cannot be published in a sitemap.
    }
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...[...urls].sort().map((url) => `  <url><loc>${xml(url)}</loc></url>`),
    "</urlset>",
    "",
  ].join("\n");
}
