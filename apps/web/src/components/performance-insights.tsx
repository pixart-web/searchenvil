"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from "@searchanvil/ui";
import type {
  InsightCategory,
  InsightDevice,
  InsightMetric,
  PerformanceInsights,
} from "@searchanvil/shared";
import { apiFetch } from "@/lib/api-client";
import type { PerformanceSample } from "@/lib/types";

const labels: Record<InsightCategory, string> = {
  performance: "Performance",
  accessibility: "Accessibility",
  "best-practices": "Best practices",
  seo: "SEO",
};
const metricLabels: Record<InsightMetric, string> = {
  lcp: "LCP",
  inp: "INP",
  cls: "CLS",
  fcp: "FCP",
  ttfb: "TTFB",
  tbt: "TBT",
  speedIndex: "Speed Index",
};
const thresholds: Partial<Record<InsightMetric, [number, number]>> = {
  lcp: [2500, 4000],
  inp: [200, 500],
  cls: [0.1, 0.25],
  fcp: [1800, 3000],
  ttfb: [800, 1800],
};
const messages = {
  unavailable: "Provide a Google API key enabled for CrUX to retrieve field data.",
  credentials:
    "Google rejected access. Check that the relevant API is enabled and the key permits requests.",
  quota: "Google’s API quota was reached. Try again later.",
  failed: "Google did not return usable results for this request.",
  "no-data": "CrUX has no eligible data for this page or its origin on this device.",
};

function Metrics({
  values,
  classify,
}: {
  values: Partial<Record<InsightMetric, number>>;
  classify?: boolean;
}) {
  return (
    <dl className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {(Object.keys(metricLabels) as InsightMetric[])
        .filter((key) => (classify ? thresholds[key] : key !== "inp"))
        .map((key) => {
          const value = values[key];
          const range = classify ? thresholds[key] : undefined;
          const classification =
            range && value !== undefined
              ? value <= range[0]
                ? "Good"
                : value <= range[1]
                  ? "Needs improvement"
                  : "Poor"
              : undefined;
          return (
            <div className="min-w-0 rounded border border-forge-800 p-2" key={key}>
              <dt className="text-sm text-steel-400">{metricLabels[key]}</dt>
              <dd className="text-sm">
                {value === undefined
                  ? "Unavailable"
                  : key === "cls"
                    ? value.toFixed(3)
                    : `${Math.round(value)} ms`}
                {classification && (
                  <span className="ml-2 text-xs text-steel-400">{classification}</span>
                )}
              </dd>
            </div>
          );
        })}
    </dl>
  );
}

export function PerformanceInsightsPanel({
  base,
  siteId,
  samples,
}: {
  base: string;
  siteId: string;
  samples: PerformanceSample[];
}) {
  const [device, setDevice] = useState<InsightDevice>("mobile");
  const [pageId, setPageId] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [result, setResult] = useState<PerformanceInsights>();
  const [category, setCategory] = useState<InsightCategory>("performance");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run() {
    if (busy) return;
    setBusy(true);
    setError("");
    setResult(undefined);
    try {
      const key = apiKey.trim();
      setApiKey("");
      setResult(
        await apiFetch<PerformanceInsights>(base + "/insights", {
          method: "POST",
          body: { siteId, device, pageId: pageId || undefined, apiKey: key || undefined },
        }),
      );
    } catch (failure) {
      setError(
        failure instanceof Error ? failure.message : "Could not request Performance Insights.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Performance Insights</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-sm text-steel-400">
          Run Lighthouse on Google’s infrastructure and retrieve real-user CrUX data when available.
          Starting an analysis sends the selected URL path to Google. Query strings and fragments
          are removed.
        </p>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void run();
          }}
        >
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <Label htmlFor="insights-device">Device</Label>
              <select
                id="insights-device"
                value={device}
                disabled={busy}
                onChange={(event) =>
                  setDevice(event.target.value === "desktop" ? "desktop" : "mobile")
                }
                className="command-site-picker block"
              >
                <option value="mobile">Mobile</option>
                <option value="desktop">Desktop</option>
              </select>
            </div>
            <div className="min-w-0">
              <Label htmlFor="insights-page">Page to analyse</Label>
              <select
                id="insights-page"
                value={pageId}
                disabled={busy}
                onChange={(event) => setPageId(event.target.value)}
                className="command-site-picker block w-full"
              >
                <option value="">Website start URL</option>
                {samples.map(({ page }) => (
                  <option key={page.id} value={page.id}>
                    {page.title || page.normalizedUrl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="insights-key">Google API key (optional)</Label>
              <Input
                id="insights-key"
                type="password"
                autoComplete="off"
                maxLength={128}
                value={apiKey}
                disabled={busy}
                onChange={(event) => setApiKey(event.target.value)}
              />
            </div>
          </div>
          <Button type="submit" isLoading={busy} disabled={busy}>
            Run Google analysis
          </Button>
        </form>
        {busy && (
          <p role="status" className="text-sm text-steel-400">
            Waiting for Lighthouse and CrUX…
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        {result && (
          <>
            <p className="break-all text-sm text-steel-400">
              {result.url} · {result.device}
            </p>
            <section className="space-y-3">
              <h2 className="font-medium">Lighthouse laboratory results</h2>
              {result.laboratory.status !== "ready" ? (
                <p className="text-sm text-steel-400">{messages[result.laboratory.status]}</p>
              ) : (
                <>
                  {result.laboratory.finalUrl !== result.url && (
                    <p className="break-all text-sm text-steel-400">
                      Final URL {result.laboratory.finalUrl}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(result.laboratory.scores).map(([key, value]) => (
                      <Badge
                        key={key}
                        tone={value >= 90 ? "success" : value >= 50 ? "warning" : "danger"}
                      >
                        {labels[key as InsightCategory]} {value}/100
                      </Badge>
                    ))}
                  </div>
                  {result.laboratory.throttlingMethod && (
                    <p className="text-sm text-steel-400">
                      Network throttling method {result.laboratory.throttlingMethod}
                    </p>
                  )}
                  <Metrics values={result.laboratory.metrics} />
                  <div>
                    <Label htmlFor="insights-category">Diagnostics and recommendations</Label>
                    <select
                      id="insights-category"
                      className="command-site-picker block"
                      value={category}
                      onChange={(event) => setCategory(event.target.value as InsightCategory)}
                    >
                      {Object.entries(labels).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {result.laboratory.findings
                    .filter((finding) => finding.category === category)
                    .map((finding) => (
                      <details key={finding.id} className="rounded border border-forge-800 p-3">
                        <summary className="cursor-pointer break-words text-sm font-medium">
                          {finding.title}
                          {finding.displayValue && ` · ${finding.displayValue}`}
                        </summary>
                        <p className="mt-2 break-words text-sm text-steel-400">
                          {finding.description}
                        </p>
                        {finding.examples.length > 0 && (
                          <ul className="mt-2 list-disc space-y-1 break-all pl-5 text-xs text-steel-400">
                            {finding.examples.map((example, index) => (
                              <li key={index}>{example}</li>
                            ))}
                          </ul>
                        )}
                        {(finding.savingsMs !== null || finding.savingsBytes !== null) && (
                          <p className="mt-1 text-xs text-steel-400">
                            Estimated savings{" "}
                            {[
                              finding.savingsMs !== null && `${Math.round(finding.savingsMs)} ms`,
                              finding.savingsBytes !== null &&
                                `${Math.round(finding.savingsBytes / 1024)} KiB`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                        )}
                      </details>
                    ))}
                  {!result.laboratory.findings.some((finding) => finding.category === category) && (
                    <p className="text-sm text-steel-400">
                      No actionable diagnostics returned for this category.
                    </p>
                  )}
                </>
              )}
            </section>
            <section className="space-y-3">
              <h2 className="font-medium">CrUX field data · 75th percentile</h2>
              {result.field.status === "ready" ? (
                <>
                  <p className="break-all text-sm text-steel-400">
                    {result.field.scope === "origin" ? "Origin fallback" : "Page data"} ·{" "}
                    {result.field.target}
                    {result.field.period &&
                      ` · ${result.field.period.first} to ${result.field.period.last}`}
                  </p>
                  <Metrics values={result.field.p75} classify />
                </>
              ) : (
                <p className="text-sm text-steel-400">{messages[result.field.status]}</p>
              )}
            </section>
          </>
        )}
      </CardContent>
    </Card>
  );
}
