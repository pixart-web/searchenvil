import { normalizeUrl } from "@searchanvil/shared";
import { occurrence } from "../rule-helpers";
import type { AuditRuleDefinition, PageInput } from "../types";

type Diagnostic = Pick<AuditRuleDefinition, "key" | "name" | "description" | "whyItMatters" | "recommendation"> &
  { evidence: (page: PageInput) => Record<string, unknown> | undefined };

function rule({ evidence, ...metadata }: Diagnostic): AuditRuleDefinition {
  return {
    ...metadata, version: 1, category: "TECHNICAL", defaultSeverity: "NOTICE", defaultEffort: "EASY",
    weight: 2, confidence: 0.8,
    evaluate: (site) => site.pages.flatMap((page) => {
      if (page.statusCode !== 200 || page.fetchError || !page.htmlDiagnostics) return [];
      const result = evidence(page);
      return result ? [occurrence(page, result)] : [];
    }),
  };
}

export const siteDiagnosticsRules = [
  rule({
    key: "missing-document-language", name: "Document language not declared",
    description: "The original markup has no document language on the html element.",
    whyItMatters: "The language helps assistive technologies choose pronunciation rules.",
    recommendation: "Set the html lang attribute to the primary language of the document.",
    evidence: (page) => page.htmlDiagnostics?.markup?.documentLanguageDeclared === false ? { attribute: "lang" } : undefined,
  }),
  rule({
    key: "iframe-label-needs-review", name: "Iframe label needs review",
    description: "An iframe has no title, aria-label or aria-labelledby in the original markup.",
    whyItMatters: "A navigable frame needs an understandable name for assistive technology.",
    recommendation: "Check the frame's accessible name and add a descriptive title where appropriate.",
    evidence: (page) => {
      const count = page.htmlDiagnostics?.markup?.untitledFrames ?? 0;
      return count ? { count } : undefined;
    },
  }),
  rule({
    key: "viewport-restricts-zoom", name: "Viewport restricts zoom",
    description: "The viewport requests disabled scaling or a maximum scale below 2.",
    whyItMatters: "Some browsers may respect the constraint, making content harder to enlarge.",
    recommendation: "Remove zoom restrictions and verify the page at enlarged text and viewport settings.",
    evidence: (page) => page.htmlDiagnostics?.markup?.zoomRestricted ? { source: "meta viewport" } : undefined,
  }),
  rule({
    key: "amp-required-markup", name: "AMP document lacks required markup",
    description: "An AMP document is missing an HTTP(S) canonical or the asynchronous AMP runtime.",
    whyItMatters: "These elements are required for an AMP document.",
    recommendation: "Add the missing canonical or runtime and verify the result with the official AMP validator.",
    evidence: (page) => {
      const markup = page.htmlDiagnostics?.markup;
      if (!markup?.amp) return;
      const canonical = page.canonicalUrl && /^https?:\/\//i.test(page.canonicalUrl);
      const missing = [...(canonical ? [] : ["canonical"]), ...(markup.ampRuntimePresent ? [] : ["AMP runtime"])];
      return missing.length ? { missing } : undefined;
    },
  }),
  rule({
    key: "invalid-amp-alternate", name: "AMP alternate has an invalid URL",
    description: "A link with rel=amphtml has no valid HTTP(S) destination.",
    whyItMatters: "An invalid target prevents discovery of the declared AMP version.",
    recommendation: "Point the amphtml link to a valid AMP page URL.",
    evidence: (page) => {
      const invalid = page.htmlDiagnostics?.markup?.ampAlternates.filter((url) => url === null).length ?? 0;
      return invalid ? { invalid } : undefined;
    },
  }),
  rule({
    key: "https-hsts-not-observed", name: "HSTS not observed on HTTPS response",
    description: "The observed HTTPS document response did not declare a positive HSTS max-age.",
    whyItMatters: "HSTS can help browsers use HTTPS on later requests.",
    recommendation: "Review HTTPS readiness and deployment policy before enabling or increasing HSTS.",
    evidence: (page) => {
      const headers = page.htmlDiagnostics?.securityHeaders;
      return headers?.https && !headers.hsts ? { header: "Strict-Transport-Security" } : undefined;
    },
  }),
  rule({
    key: "nosniff-not-observed", name: "MIME-sniffing protection not observed",
    description: "The document response did not declare X-Content-Type-Options: nosniff.",
    whyItMatters: "This header instructs browsers to use the declared MIME type.",
    recommendation: "Verify your resource MIME types and review adding X-Content-Type-Options: nosniff.",
    evidence: (page) => page.htmlDiagnostics?.securityHeaders?.nosniff === false ? { header: "X-Content-Type-Options" } : undefined,
  }),
];

export const observedAmpDestinationRule: AuditRuleDefinition = {
  key: "amp-alternate-not-amp", version: 1, category: "TECHNICAL", defaultSeverity: "LOW",
  defaultEffort: "MEDIUM", weight: 3, confidence: 0.9,
  name: "Crawled AMP alternate is missing the AMP marker",
  description: "An AMP alternate was crawled as HTML and has no AMP attribute on its html element.",
  whyItMatters: "A published AMP alternate should identify itself as an AMP document.",
  recommendation: "Review the declared AMP target and make sure it serves the intended markup.",
  evaluate: (site) => {
    const pages = site.pages.filter((page) => page.statusCode === 200 && !page.fetchError && page.htmlDiagnostics?.markup);
    const observed = new Map(pages.filter((page) => !page.redirectChain.length).map((page) => [page.url, page]));
    return pages.flatMap((page) => {
      const targets = (page.htmlDiagnostics?.markup?.ampAlternates ?? []).filter((target) =>
        target && observed.get(normalizeUrl(target))?.htmlDiagnostics?.markup?.amp === false);
      return targets.length ? [occurrence(page, { targets })] : [];
    });
  },
};
