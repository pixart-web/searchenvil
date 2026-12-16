export type InsightDevice = "mobile" | "desktop";
export type InsightMetric = "lcp" | "inp" | "cls" | "fcp" | "ttfb" | "tbt" | "speedIndex";
export type InsightCategory = "performance" | "accessibility" | "best-practices" | "seo";
export type InsightFailure = "unavailable" | "credentials" | "quota" | "failed";

export interface LighthouseFinding {
  id: string;
  title: string;
  description: string;
  displayValue: string | null;
  score: number | null;
  category: InsightCategory;
  savingsMs: number | null;
  savingsBytes: number | null;
  examples: string[];
}

export interface PerformanceInsights {
  url: string;
  device: InsightDevice;
  laboratory:
    | {
        status: "ready";
        finalUrl: string;
        throttlingMethod: string | null;
        scores: Partial<Record<InsightCategory, number>>;
        metrics: Partial<Record<InsightMetric, number>>;
        findings: LighthouseFinding[];
      }
    | { status: InsightFailure };
  field:
    | {
        status: "ready";
        scope: "page" | "origin";
        target: string;
        period: { first: string; last: string } | null;
        p75: Partial<Record<InsightMetric, number>>;
      }
    | { status: InsightFailure | "no-data" };
}
