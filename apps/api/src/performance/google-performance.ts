import type {
  InsightCategory,
  InsightDevice,
  InsightFailure,
  InsightMetric,
  LighthouseFinding,
  PerformanceInsights,
} from "@searchanvil/shared";

const categories = ["performance", "accessibility", "best-practices", "seo"] as const;
const labIds = {
  lcp: "largest-contentful-paint",
  cls: "cumulative-layout-shift",
  fcp: "first-contentful-paint",
  tbt: "total-blocking-time",
  speedIndex: "speed-index",
} as const;
const fieldIds = {
  lcp: "largest_contentful_paint",
  inp: "interaction_to_next_paint",
  cls: "cumulative_layout_shift",
  fcp: "first_contentful_paint",
  ttfb: "experimental_time_to_first_byte",
} as const;
const maxResponse = 16_000_000;
type JsonObject = Record<string, unknown>;
type Laboratory = PerformanceInsights["laboratory"];
type FieldData = PerformanceInsights["field"];

function object(value: unknown): JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function string(value: unknown, limit: number): string {
  return typeof value === "string" ? value.slice(0, limit) : "";
}

function numeric(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
}

function score(value: unknown): number | null {
  const result = numeric(value);
  return result !== undefined && result <= 1 ? result : null;
}

export function parseLaboratory(data: unknown, url: string): Laboratory {
  const result = object(object(data).lighthouseResult);
  const audits = object(result.audits);
  const groupData = object(result.categories);
  if (result.runtimeError || !Object.keys(audits).length) return { status: "failed" };
  const metrics: Partial<Record<InsightMetric, number>> = {};
  for (const [metric, id] of Object.entries(labIds)) {
    const audit = object(audits[id]);
    // The audits row contains the lab value. An error-valued or omitted audit has no measurement.
    const value = audit.scoreDisplayMode === "error" ? undefined : numeric(audit.numericValue);
    if (value !== undefined) metrics[metric as InsightMetric] = value;
  }
  const timingItems = object(object(audits.metrics).details).items;
  const ttfb = numeric(
    Array.isArray(timingItems) ? object(timingItems[0]).timeToFirstByte : undefined,
  );
  if (ttfb !== undefined) metrics.ttfb = ttfb;
  const scores: Partial<Record<InsightCategory, number>> = {};
  const findings: LighthouseFinding[] = [];
  for (const category of categories) {
    const group = object(groupData[category]);
    const categoryScore = score(group.score);
    if (categoryScore !== null) scores[category] = Math.round(categoryScore * 100);
    const refs = Array.isArray(group.auditRefs) ? group.auditRefs : [];
    const seen = new Set<string>();
    for (const ref of refs) {
      const id = string(object(ref).id, 120);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      const audit = object(audits[id]);
      const auditScore = score(audit.score);
      const mode = audit.scoreDisplayMode;
      if (
        mode === "notApplicable" ||
        mode === "manual" ||
        (auditScore === 1 && mode !== "informative")
      )
        continue;
      const title = string(audit.title, 220);
      if (!title) continue;
      const details = object(audit.details);
      findings.push({
        id,
        category,
        title,
        description: string(audit.description, 1000),
        displayValue: string(audit.displayValue, 180) || null,
        score: auditScore,
        savingsMs: numeric(details.overallSavingsMs) ?? null,
        savingsBytes: numeric(details.overallSavingsBytes) ?? null,
        examples: Array.isArray(details.items)
          ? details.items.slice(0, 5).flatMap((value) => {
              const item = object(value);
              const resource =
                string(item.url, 400) ||
                string(object(item.node).selector, 250) ||
                string(item.resourceType, 100) ||
                string(item.label, 150);
              return resource ? [resource] : [];
            })
          : [],
      });
    }
  }
  return {
    status: "ready",
    finalUrl: string(result.finalDisplayedUrl ?? result.finalUrl, 2048) || url,
    throttlingMethod: string(object(result.configSettings).throttlingMethod, 40) || null,
    scores,
    metrics,
    findings: findings.sort((a, b) => (a.score ?? 1) - (b.score ?? 1)).slice(0, 180),
  };
}

function date(value: unknown): string {
  const { year, month, day } = object(value);
  if (
    typeof year !== "number" ||
    typeof month !== "number" ||
    typeof day !== "number" ||
    ![year, month, day].every(Number.isInteger) ||
    year < 2000 ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  )
    return "";
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function parseField(data: unknown, target: string, scope: "page" | "origin"): FieldData {
  const record = object(object(data).record);
  const metrics = object(record.metrics);
  const p75: Partial<Record<InsightMetric, number>> = {};
  for (const [metric, id] of Object.entries(fieldIds)) {
    const value = object(object(metrics[id]).percentiles).p75;
    const parsed = numeric(
      typeof value === "string" && /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : value,
    );
    if (parsed !== undefined) p75[metric as InsightMetric] = parsed;
  }
  if (!Object.keys(record).length) return { status: "failed" };
  if (!Object.keys(p75).length) return { status: "no-data" };
  const period = object(record.collectionPeriod);
  const first = date(period.firstDate);
  const last = date(period.lastDate);
  return { status: "ready", scope, target, period: first && last ? { first, last } : null, p75 };
}

async function requestJson(
  url: URL,
  init: RequestInit,
  maxWait: number,
): Promise<{ status: number; data?: unknown }> {
  try {
    const response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(maxWait),
      redirect: "error",
    });
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      return { status: response.status };
    }
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > maxResponse) return { status: 502 };
      chunks.push(chunk);
    }
    return { status: response.status, data: JSON.parse(Buffer.concat(chunks).toString("utf8")) };
  } catch {
    // Provider errors can contain credential-bearing request URLs.
    return { status: 502 };
  }
}

function failure(status: number): InsightFailure {
  if (status === 429) return "quota";
  if (status === 401 || status === 403) return "credentials";
  return "failed";
}

export async function collectGooglePerformance(
  target: URL,
  device: InsightDevice,
  key?: string,
): Promise<PerformanceInsights> {
  const url = target.href;
  const psi = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
  psi.searchParams.set("url", url);
  psi.searchParams.set("strategy", device);
  for (const category of categories) psi.searchParams.append("category", category);
  if (key) psi.searchParams.set("key", key);

  async function collectField(): Promise<FieldData> {
    if (!key) return { status: "unavailable" };
    const endpoint = new URL("https://chromeuxreport.googleapis.com/v1/records:queryRecord");
    endpoint.searchParams.set("key", key);
    const query = (scope: "url" | "origin", value: string) =>
      requestJson(
        endpoint,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            [scope]: value,
            formFactor: device === "mobile" ? "PHONE" : "DESKTOP",
            metrics: Object.values(fieldIds),
          }),
        },
        10_000,
      );
    const page = await query("url", url);
    if (page.status === 200) return parseField(page.data, url, "page");
    if (page.status !== 404) return { status: failure(page.status) };
    const origin = await query("origin", target.origin);
    return origin.status === 200
      ? parseField(origin.data, target.origin, "origin")
      : { status: origin.status === 404 ? "no-data" : failure(origin.status) };
  }

  const [lab, field] = await Promise.all([requestJson(psi, {}, 85_000), collectField()]);
  return {
    url,
    device,
    laboratory:
      lab.status === 200 ? parseLaboratory(lab.data, url) : { status: failure(lab.status) },
    field,
  };
}
