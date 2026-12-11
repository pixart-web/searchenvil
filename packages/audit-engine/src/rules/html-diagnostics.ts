import { normalizeUrl } from "@searchanvil/shared";
import { occurrence } from "../rule-helpers";
import type { AuditRuleDefinition, PageInput, SiteInput } from "../types";

function successfulHtml(site: SiteInput): PageInput[] {
  return site.pages.filter((page) => page.statusCode === 200 && page.htmlDiagnostics);
}

function normalizedUrl(url: string | null): string | undefined {
  if (!url) return undefined;
  try {
    return normalizeUrl(url);
  } catch {
    return undefined;
  }
}

// hreflang accepts a language, optional script and optional country, plus x-default.
function validLocale(locale: string): boolean {
  return locale === "x-default" || /^[a-z]{2}(?:-[a-z]{4})?(?:-[a-z]{2})?$/.test(locale);
}

const duplicateContent: AuditRuleDefinition = {
  key: "duplicate-main-content",
  version: 1,
  name: "Repeated main text",
  category: "CONTENT",
  defaultSeverity: "MEDIUM",
  defaultEffort: "MEDIUM",
  weight: 5,
  confidence: 0.8,
  description: "Multiple indexable pages have the same normalized main text.",
  whyItMatters: "Pages with identical text can compete for the same search queries.",
  recommendation: "Differentiate the pages or consolidate intentional variants using an appropriate canonical.",
  evaluate: (site) => {
    const groups = new Map<string, PageInput[]>();
    for (const page of successfulHtml(site)) {
      const hash = page.htmlDiagnostics?.contentFingerprint;
      if (!hash || !page.isIndexable || page.redirectChain.length) continue;
      const group = groups.get(hash) ?? [];
      group.push(page);
      groups.set(hash, group);
    }
    return [...groups.values()].flatMap((pages) => {
      const urls = [...new Set(pages.map((page) => page.url))].sort();
      if (urls.length < 2) return [];
      return pages.map((page) => occurrence(page, {
        distinctPages: urls.length,
        otherUrls: urls.filter((url) => url !== page.url).slice(0, 10),
      }));
    });
  },
};

const viewport: AuditRuleDefinition = {
  key: "missing-responsive-viewport",
  version: 1,
  name: "Responsive viewport not declared",
  category: "TECHNICAL",
  defaultSeverity: "LOW",
  defaultEffort: "EASY",
  weight: 3,
  confidence: 0.85,
  description: "The HTML does not declare a device-width viewport.",
  whyItMatters: "Mobile browsers may use a wider layout viewport and scale down the page.",
  recommendation: "Check the page on mobile. If appropriate, set the viewport width to device-width.",
  evaluate: (site) => successfulHtml(site)
    .filter((page) => page.htmlDiagnostics?.mobileViewport === false)
    .map((page) => occurrence(page, { expectedWidth: "device-width" })),
};

const invalidAlternate: AuditRuleDefinition = {
  key: "invalid-hreflang-declaration",
  version: 1,
  name: "Invalid hreflang declaration",
  category: "INDEXABILITY",
  defaultSeverity: "MEDIUM",
  defaultEffort: "EASY",
  weight: 4,
  confidence: 0.9,
  description: "An HTML alternate uses an invalid language tag or lacks a valid HTTP(S) destination.",
  whyItMatters: "Search engines may ignore language signals they cannot interpret.",
  recommendation: "Use a supported hreflang declaration and a crawlable HTTP(S) destination.",
  evaluate: (site) => successfulHtml(site).flatMap((page) => {
    const invalid = page.htmlDiagnostics?.alternates.filter(({ language, url }) => !validLocale(language) || !url) ?? [];
    return invalid.length ? [occurrence(page, { count: invalid.length, declarations: invalid.slice(0, 10) })] : [];
  }),
};

const missingReturnLink: AuditRuleDefinition = {
  key: "missing-hreflang-return-link",
  version: 1,
  name: "Missing hreflang return link",
  category: "INDEXABILITY",
  defaultSeverity: "MEDIUM",
  defaultEffort: "MEDIUM",
  weight: 4,
  confidence: 0.9,
  description: "A crawled HTML alternate does not link back to its source page.",
  whyItMatters: "A missing return annotation makes a language relationship harder to verify.",
  recommendation: "Check the HTML alternates on both pages and add the reciprocal declaration if appropriate.",
  evaluate: (site) => {
    const pages = successfulHtml(site);
    const observed = new Map<string, Set<string>>();
    for (const page of pages) {
      const url = normalizedUrl(page.url);
      const diagnostics = page.htmlDiagnostics;
      if (!url || !diagnostics || diagnostics.alternatesTruncated) continue;
      const destinations = new Set<string>();
      for (const alternate of diagnostics.alternates) {
        const destination = normalizedUrl(alternate.url);
        if (destination && validLocale(alternate.language)) destinations.add(destination);
      }
      observed.set(url, destinations);
    }
    return pages.flatMap((page) => {
      const source = normalizedUrl(page.url);
      if (!source) return [];
      const missing = (page.htmlDiagnostics?.alternates ?? []).filter(({ language, url }) => {
        if (!validLocale(language)) return false;
        const target = normalizedUrl(url);
        if (!target || target === source) return false;
        const destinations = observed.get(target);
        return destinations && !destinations.has(source);
      });
      return missing.length ? [occurrence(page, { count: missing.length, alternates: missing.slice(0, 10) })] : [];
    });
  },
};

export const htmlDiagnosticsRules = [duplicateContent, viewport, invalidAlternate, missingReturnLink];
