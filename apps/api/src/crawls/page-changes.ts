import type { Prisma } from "@searchanvil/database";

export const pageChangeSelection = {
  statusCode: true,
  finalUrl: true,
  title: true,
  metaDescription: true,
  h1: true,
  canonicalUrl: true,
  isIndexable: true,
  htmlDiagnostics: true,
  metaRobots: true,
  xRobotsTag: true,
} satisfies Prisma.CrawlPageSelect;

type Snapshot = Prisma.CrawlPageGetPayload<{ select: typeof pageChangeSelection }>;

export interface PageChange {
  field: string;
  before?: string | number | boolean | null;
  after?: string | number | boolean | null;
}

function diagnostic(page: Snapshot, key: string): Prisma.JsonValue | undefined {
  const diagnostics = page.htmlDiagnostics;
  if (!diagnostics || typeof diagnostics !== "object" || Array.isArray(diagnostics))
    return undefined;
  return diagnostics[key];
}

const fields = [
  ["HTTP status", "statusCode"],
  ["Final URL", "finalUrl"],
  ["Title", "title"],
  ["Meta description", "metaDescription"],
  ["First H1", "h1"],
  ["Canonical", "canonicalUrl"],
  ["Indexable", "isIndexable"],
  ["Meta robots", "metaRobots"],
  ["X-Robots-Tag", "xRobotsTag"],
] as const;

export function comparePageChanges(before: Snapshot, after: Snapshot): PageChange[] {
  const bounded = (value: string | number | boolean | null) =>
    typeof value === "string" ? value.slice(0, 512) : value;
  const changes = fields.flatMap(([field, key]) => {
    if (before[key] === after[key]) return [];
    if (
      !["statusCode", "finalUrl"].includes(key) &&
      (before.statusCode !== 200 || after.statusCode !== 200)
    )
      return [];
    return [{ field, before: bounded(before[key]), after: bounded(after[key]) }];
  }) as PageChange[];
  if (before.statusCode !== 200 || after.statusCode !== 200) return changes;
  const comparisons = [
    ["hreflang declarations", "alternates"],
    ["Structured data fingerprint", "structuredDataFingerprint"],
    ["Response headers", "responseHeaders"],
    ["Custom extraction observations", "custom"],
  ] as const;
  // Prisma JSONB may reorder object keys, so compare a stable representation.
  const stable = (value: Prisma.JsonValue): string => {
    if (Array.isArray(value)) return "[" + value.map(stable).join(",") + "]";
    if (value && typeof value === "object")
      return (
        "{" +
        Object.keys(value)
          .sort()
          .map((key) => JSON.stringify(key) + ":" + stable(value[key] ?? null))
          .join(",") +
        "}"
      );
    return JSON.stringify(value);
  };
  for (const [field, key] of comparisons) {
    const original = diagnostic(before, key);
    const updated = diagnostic(after, key);
    if (original !== undefined && updated !== undefined && stable(original) !== stable(updated))
      changes.push({ field });
  }
  const previous = diagnostic(before, "contentFingerprint");
  const current = diagnostic(after, "contentFingerprint");
  if (
    before.statusCode === 200 &&
    after.statusCode === 200 &&
    typeof previous === "string" &&
    typeof current === "string" &&
    previous !== current &&
    previous.split(":")[0] === current.split(":")[0]
  ) {
    changes.push({ field: "Main text fingerprint" });
  }
  return changes;
}
