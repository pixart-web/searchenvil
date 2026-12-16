"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "@searchanvil/ui";
import { LocalRankGrid } from "@/components/local-rank-grid";
import { apiFetch } from "@/lib/api-client";
import { useProjectSite } from "@/lib/project-site";
import { resolveProjectOrg } from "@/lib/resolve-project-org";
import type { ProjectOverview } from "@/lib/types";
import {
  backlinkCoverage,
  commonReferrers,
  compareDevicePositions,
  linkChanges,
  organicCompetitors,
  thematicClusters,
  domainOf,
  editorialCheck,
  emptyResearch,
  parseResearch,
  positionMovement,
  searchCoverage,
  type ResearchDataset,
  type SearchObservation,
} from "@/lib/search-research";

function download(name: string, value: string, type: string) {
  const url = URL.createObjectURL(new Blob([value], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const contextOf = (row: SearchObservation) => `${row.engine} · ${row.location} · ${row.device}`;
const question =
  /^(how|what|when|who|why|where|which|can|is|como|qual|quais|quando|quem|onde|por que|porque|o que)\b/i;

function Table({ headings, rows }: { headings: string[]; rows: React.ReactNode[][] }) {
  const [offset, setOffset] = useState(0);
  const start = Math.min(offset, Math.max(0, Math.ceil(rows.length / 30) - 1) * 30);
  if (!rows.length) return <p className="text-sm text-steel-400">No matching observations.</p>;
  return (
    <div className="min-w-0 space-y-3">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-steel-400">
            <tr>
              {headings.map((title) => (
                <th key={title} scope="col" className="p-2">
                  {title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(start, start + 30).map((row, index) => (
              <tr key={start + index} className="border-t border-steel-800">
                {row.map((cell, column) => (
                  <td key={column} className="max-w-72 break-words p-2 align-top">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 30 && (
        <div className="flex items-center gap-3 text-sm">
          <Button variant="secondary" disabled={!start} onClick={() => setOffset(start - 30)}>
            Previous
          </Button>
          <span>
            {start + 1}–{Math.min(start + 30, rows.length)} of {rows.length}
          </span>
          <Button
            variant="secondary"
            disabled={start + 30 >= rows.length}
            onClick={() => setOffset(start + 30)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

const reportOptions = [
  "Organic competitors",
  "Top pages",
  "Backlink profile",
  "Link history",
  "Keyword clusters",
  "Acquisition",
] as const;
type ReportSection = (typeof reportOptions)[number];

const sectionInfo = {
  local: [
    "Local Rank Tracker",
    "Review imported local positions by query, date and geographic coordinates.",
  ],
  reporting: [
    "Report Builder",
    "Choose which research results to include in a portable Markdown report.",
  ],
  search: [
    "Keywords Explorer",
    "Research queries, compare search results and follow position changes.",
  ],
  acquisition: ["Acquisition", "Review imported paid-search and traffic observations by date."],
  explorer: ["Site Explorer", "Explore imported organic results by domain, subdomain or page."],
  links: [
    "Backlink Explorer",
    "Review external links, compare sources and inspect dated link changes.",
  ],
  content: [
    "Editorial tools",
    "Group observed queries, review draft text and export an editorial brief.",
  ],
} as const;

export function ResearchWorkspace({
  projectId,
  section,
}: {
  projectId: string;
  section: keyof typeof sectionInfo;
}) {
  const siteId = useProjectSite();
  const storageKey = siteId ? `searchanvil:research:1:${projectId}:${siteId}` : "";
  const [domain, setDomain] = useState("");
  const [dataset, setDataset] = useState<ResearchDataset>(emptyResearch);
  const [error, setError] = useState("");
  const [reportSections, setReportSections] = useState<ReportSection[]>([...reportOptions]);
  const [acquisitionDate, setAcquisitionDate] = useState("");
  const [scope, setScope] = useState<"host" | "subdomains" | "url">("host");
  const [scopeUrl, setScopeUrl] = useState("");
  const [linkView, setLinkView] = useState<
    "profile" | "anchors" | "broken" | "history" | "intersect"
  >("profile");
  const [context, setContext] = useState("");
  const [rival, setRival] = useState("");
  const [query, setQuery] = useState("");
  const [onlyQuestions, setOnlyQuestions] = useState(false);
  const [text, setText] = useState("");
  const [topic, setTopic] = useState("");
  const [notice, setNotice] = useState("");
  const [view, setView] = useState<
    "latest" | "history" | "gap" | "pages" | "movement" | "devices" | "serp"
  >("latest");
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!siteId) return;
    let active = true;
    const bridge = window.searchAnvilDesktop;
    async function load() {
      try {
        const value =
          bridge?.readResearch && siteId
            ? await bridge.readResearch(projectId, siteId)
            : localStorage.getItem(storageKey);
        if (active && value) setDataset(parseResearch(value));
      } catch {
        if (active)
          setError("Could not read the saved research dataset. Import a valid file to replace it.");
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [projectId, siteId, storageKey]);

  useEffect(() => {
    let active = true;
    if (siteId)
      void resolveProjectOrg(projectId, (org) =>
        apiFetch<ProjectOverview>(`/organizations/${org}/projects/${projectId}/overview`),
      )
        .then((result) => {
          const site = result.sites.find((value) => value.id === siteId);
          if (active && site) setDomain(domainOf(site.rootUrl));
        })
        .catch(() => {
          if (active) setError("Could not load the active website.");
        });
    return () => {
      active = false;
    };
  }, [projectId, siteId]);

  const contexts = useMemo(() => [...new Set(dataset.searches.map(contextOf))].sort(), [dataset]);
  const activeContext = contexts.includes(context) ? context : contexts[0];
  const competitors = useMemo(
    () =>
      [
        ...new Set([
          ...dataset.searches.map((row) => row.domain),
          ...dataset.backlinks.map((row) => domainOf(row.targetUrl)),
        ]),
      ]
        .filter((value) => value !== domain)
        .sort(),
    [dataset, domain],
  );
  const competitor = competitors.includes(rival) ? rival : (competitors[0] ?? "");
  const search = useMemo(() => {
    const scoped = dataset.searches.filter((row) => contextOf(row) === activeContext);
    const coverage = searchCoverage(scoped, domain, competitor);
    const matches = (row: SearchObservation) =>
      row.keyword.toLowerCase().includes(query.trim().toLowerCase()) &&
      (!onlyQuestions || question.test(row.keyword));
    const pageGroups = new Map<string, Set<string>>();
    for (const row of coverage.own) {
      if (!row.url || !matches(row)) continue;
      const keywords = pageGroups.get(row.url) ?? new Set<string>();
      keywords.add(row.keyword.toLowerCase());
      pageGroups.set(row.url, keywords);
    }
    return {
      ...coverage,
      results: coverage.snapshot
        .filter(matches)
        .sort((a, b) => a.keyword.localeCompare(b.keyword) || a.position - b.position),
      history: scoped
        .filter((row) => (row.domain === domain || row.domain === competitor) && matches(row))
        .sort((a, b) => b.date.localeCompare(a.date) || a.position - b.position),
      serp: scoped
        .filter(matches)
        .sort(
          (a, b) =>
            b.date.localeCompare(a.date) ||
            a.keyword.localeCompare(b.keyword) ||
            a.position - b.position,
        ),
      devices: compareDevicePositions(
        dataset.searches.filter(
          (row) =>
            (row.domain === domain || row.domain === competitor) &&
            matches(row) &&
            row.engine === scoped[0]?.engine &&
            row.location === scoped[0]?.location,
        ),
      ),
      gap: coverage.opportunities.filter(matches),
      movement: positionMovement(
        scoped.filter((row) => row.domain === domain || row.domain === competitor).filter(matches),
      ),
      pages: [...pageGroups].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0])),
    };
  }, [dataset, activeContext, domain, competitor, query, onlyQuestions]);
  const exploration = useMemo(() => {
    const scoped = search.snapshot.filter((row) => {
      if (scope === "url") return Boolean(row.url && row.url === scopeUrl);
      if (scope === "subdomains") return row.domain === domain || row.domain.endsWith("." + domain);
      return row.domain === domain;
    });
    const pages = new Map<string, number>();
    for (const row of scoped) {
      if (row.url && row.estimatedVisits !== undefined) {
        pages.set(row.url, Math.max(pages.get(row.url) ?? 0, row.estimatedVisits));
      }
    }
    const scopedDomains = new Set(scoped.map((row) => row.domain));
    const rivals = organicCompetitors(
      search.snapshot.filter((row) => !scopedDomains.has(row.domain)),
      scoped,
      domain,
    );
    return {
      scoped,
      rivals,
      pages: [...pages].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    };
  }, [scope, scopeUrl, search.snapshot, domain]);
  const links = useMemo(
    () => backlinkCoverage(dataset.backlinks, domain, competitor),
    [dataset, domain, competitor],
  );
  const linkDetails = useMemo(() => {
    const current = [...links.profile.values()].flat();
    const anchors = new Map<string, number>();
    for (const row of current) {
      if (row.anchor !== undefined) anchors.set(row.anchor, (anchors.get(row.anchor) ?? 0) + 1);
    }
    return {
      anchors: [...anchors].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
      broken: current.filter((row) => row.targetStatus !== undefined && row.targetStatus >= 400),
      history: linkChanges(dataset.backlinks, domain),
      intersect: commonReferrers(dataset.backlinks, domain),
    };
  }, [dataset, domain, links]);
  const dates = useMemo(
    () =>
      [
        ...new Set([
          ...(dataset.traffic ?? []).map((row) => row.date),
          ...(dataset.paid ?? []).map((row) => row.date),
        ]),
      ]
        .sort()
        .reverse(),
    [dataset],
  );
  const effectiveDate = dates.includes(acquisitionDate) ? acquisitionDate : dates[0];
  const clusters = useMemo(
    () => thematicClusters(dataset.searches.map((row) => row.keyword)),
    [dataset],
  );
  const metrics = useMemo(() => editorialCheck(text, topic), [text, topic]);
  const related = useMemo(() => {
    const terms = topic.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return terms.length
      ? [
          ...new Set(
            dataset.searches
              .map((row) => row.keyword)
              .filter((keyword) => terms.some((term) => keyword.toLowerCase().includes(term))),
          ),
        ]
          .sort()
          .slice(0, 20)
      : [];
  }, [dataset, topic]);

  async function importFile(file: File) {
    setError("");
    setNotice("");
    try {
      if (file.size > 2_000_000) throw new Error("Use a JSON file smaller than 2 MB.");
      const next = parseResearch(await file.text());
      const serialized = JSON.stringify(next);
      const bridge = window.searchAnvilDesktop;
      if (bridge?.writeResearch && siteId)
        await bridge.writeResearch(projectId, siteId, serialized);
      else localStorage.setItem(storageKey, serialized);
      setDataset(next);
      setNotice("Dataset imported.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Import failed.");
    }
  }

  function exportReport() {
    const lines: Record<ReportSection, string[]> = {
      "Organic competitors": exploration.rivals.map(
        ([host, shared]) => `${host} · ${shared.size} shared queries`,
      ),
      "Top pages": exploration.pages.map(([url, visits]) => `${url} · ${visits} estimated visits`),
      "Backlink profile": [...links.profile].map(
        ([host, rows]) => `${host} · ${rows.length} backlinks`,
      ),
      "Link history": linkDetails.history.map(
        ({ row, change }) => `${row.observedOn} · ${change} · ${row.sourceUrl} → ${row.targetUrl}`,
      ),
      "Keyword clusters": clusters.map(([term, members]) => `${term} · ${[...members].join(", ")}`),
      Acquisition: [
        ...(dataset.traffic ?? []).map(
          (row) =>
            `${row.date} · ${row.channel} · ${row.source ?? "Unknown source"} · ${row.sessions} sessions`,
        ),
        ...(dataset.paid ?? []).map(
          (row) =>
            `${row.date} · ${row.keyword} · ${row.landingUrl} · ${row.clicks ?? "Unknown"} clicks`,
        ),
      ],
    };
    download(
      "search-research-report.md",
      [
        `# Search research · ${domain}`,
        `Source: ${dataset.source}`,
        `Organic snapshot: ${search.date || "Unavailable"} · ${activeContext ?? "No search context"} · Exact host`,
        ...reportOptions
          .filter((option) => reportSections.includes(option))
          .map(
            (option) =>
              `## ${option}\n\n${lines[option].map((line) => "- " + line.replace(/\s+/g, " ")).join("\n") || "No observations."}`,
          ),
      ].join("\n\n") + "\n",
      "text/markdown",
    );
  }

  const searchRows =
    view === "gap"
      ? search.gap
      : view === "history"
        ? search.history
        : view === "serp"
          ? search.serp
          : search.results;

  return (
    <div className="min-w-0 space-y-5">
      <header className="space-y-2">
        <h1 className="text-xl font-semibold">{sectionInfo[section][0]}</h1>
        <p className="text-sm text-steel-400">
          {sectionInfo[section][1]} Data comes from the active site’s imported dataset.
        </p>
      </header>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={!storageKey || !domain}
          onClick={() => fileInput.current?.click()}
        >
          {dataset.source ? "Replace dataset" : "Import JSON dataset"}
        </Button>
        <input
          ref={fileInput}
          hidden
          type="file"
          accept=".json,application/json"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void importFile(file);
            event.target.value = "";
          }}
        />
        <Button
          variant="secondary"
          onClick={() =>
            download(
              "research-template.json",
              JSON.stringify(
                {
                  version: 1,
                  source: "Example only",
                  localRanks: [
                    {
                      keyword: "example local query",
                      date: "2026-01-01",
                      latitude: 38.72,
                      longitude: -9.14,
                      position: 3,
                    },
                  ],
                  paid: [
                    {
                      date: "2026-01-01",
                      keyword: "example paid query",
                      landingUrl: "https://example.com/",
                      adTitle: "Example ad",
                      impressions: 120,
                      clicks: 4,
                    },
                  ],
                  traffic: [
                    {
                      date: "2026-01-01",
                      channel: "organic search",
                      source: "Example engine",
                      pageUrl: "https://example.com/",
                      sessions: 25,
                    },
                  ],
                  searches: [
                    {
                      keyword: "example query",
                      domain: "example.com",
                      date: "2026-01-01",
                      device: "desktop",
                      engine: "google",
                      location: "PT",
                      position: 8,
                      url: "https://example.com/",
                      volume: 100,
                      difficulty: 20,
                      estimatedVisits: 15,
                      trafficPotential: 40,
                      cpc: 0.9,
                      currency: "EUR",
                      intent: "informational",
                      features: ["featured snippet"],
                    },
                  ],
                  backlinks: [
                    {
                      sourceUrl: "https://example.org/article",
                      targetUrl: "https://example.com/",
                      anchor: "Example",
                      status: 200,
                      targetStatus: 200,
                      observedOn: "2026-01-01",
                      state: "present",
                    },
                  ],
                },
                null,
                2,
              ),
              "application/json",
            )
          }
        >
          Download format example
        </Button>
        {dataset.source && (
          <Button
            variant="secondary"
            onClick={() =>
              download(
                "research-dataset.json",
                JSON.stringify(dataset, null, 2),
                "application/json",
              )
            }
          >
            Export dataset
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm">
          {notice}
        </p>
      )}
      {dataset.source && (
        <p className="text-sm text-steel-400">
          Source {dataset.source} · {dataset.searches.length} search observations ·{" "}
          {dataset.backlinks.length} backlink observations · {(dataset.paid ?? []).length} paid
          observations · {(dataset.traffic ?? []).length} traffic observations
        </p>
      )}

      {(section === "search" || section === "links") && competitors.length > 0 && (
        <div>
          <Label htmlFor="research-competitor">Compare with</Label>
          <select
            id="research-competitor"
            className="command-site-picker block"
            value={competitor}
            onChange={(event) => setRival(event.target.value)}
          >
            {competitors.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </div>
      )}
      {section === "search" && (
        <Card>
          <CardHeader>
            <CardTitle>Search observations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-end gap-3">
              <div>
                <Label htmlFor="research-keyword">Filter keywords</Label>
                <Input
                  id="research-keyword"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              {activeContext && (
                <div>
                  <Label htmlFor="research-context">Engine, location and device</Label>
                  <select
                    id="research-context"
                    className="command-site-picker block"
                    value={activeContext}
                    onChange={(event) => setContext(event.target.value)}
                  >
                    {contexts.map((value) => (
                      <option key={value}>{value}</option>
                    ))}
                  </select>
                </div>
              )}
              <label className="flex items-center gap-2 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={onlyQuestions}
                  onChange={(event) => setOnlyQuestions(event.target.checked)}
                />{" "}
                Questions only
              </label>
            </div>
            <div>
              <Label htmlFor="research-view">View</Label>
              <select
                id="research-view"
                className="command-site-picker block"
                value={view}
                onChange={(event) => setView(event.target.value as typeof view)}
              >
                <option value="latest">Latest results & keyword metrics</option>
                <option value="history">Position history</option>
                <option value="devices">Desktop vs mobile</option>
                <option value="serp">SERP history · all domains</option>
                <option value="movement">Position movement</option>
                <option value="gap">Competitor keyword gap</option>
                <option value="pages">Pages by observed keywords</option>
              </select>
            </div>
            {search.date &&
              view !== "history" &&
              view !== "movement" &&
              view !== "devices" &&
              view !== "serp" && (
                <p className="text-sm text-steel-400">
                  Snapshot {search.date}
                  {view === "gap" &&
                    " · A gap means the keyword appeared for the competitor only in this dataset."}
                </p>
              )}
            {view === "devices" ? (
              <div className="space-y-3">
                <p className="text-sm text-steel-400">
                  Best positions observed on both desktop and mobile for the same query, date,
                  engine and location.
                </p>
                <Table
                  key={view}
                  headings={["Query", "Domain", "Date", "Location", "Engine", "Desktop", "Mobile"]}
                  rows={search.devices.map((row) => [
                    row.keyword,
                    row.domain,
                    row.date,
                    row.location,
                    row.engine,
                    row.desktop,
                    row.mobile,
                  ])}
                />
              </div>
            ) : view === "movement" ? (
              <div className="space-y-3">
                <p className="text-sm text-steel-400">
                  Position movement compares the best position of each keyword and domain observed
                  on both dates in the current selection.
                </p>
                {search.movement.average !== undefined && (
                  <p className="text-sm">
                    {search.movement.previous} to {search.movement.current} · Mean absolute movement{" "}
                    {search.movement.average.toFixed(1)} positions
                  </p>
                )}
                <Table
                  key={view}
                  headings={["Keyword", "Domain", "Previous", "Latest", "Movement"]}
                  rows={search.movement.changes.map(({ row, previous, change }) => [
                    row.keyword,
                    row.domain,
                    previous,
                    row.position,
                    change > 0 ? "+" + change : change,
                  ])}
                />
              </div>
            ) : view === "gap" && !search.comparable ? (
              <p className="text-sm text-steel-400">
                Import results for both domains on the latest date in this search context to
                compare.
              </p>
            ) : view === "pages" ? (
              <Table
                key={view}
                headings={["Result page", "Distinct keywords"]}
                rows={search.pages.map(([url, keywords]) => [url, keywords.size])}
              />
            ) : (
              <Table
                key={view}
                headings={[
                  "Keyword",
                  "Domain / page",
                  "Date",
                  "Position",
                  "Volume",
                  "Traffic potential",
                  "Difficulty",
                  "CPC",
                  "Intent",
                  "SERP features",
                  "Clicks / impressions",
                ]}
                rows={searchRows.map((row) => [
                  row.keyword,
                  row.url ?? row.domain,
                  row.date,
                  row.position,
                  row.volume ?? "—",
                  row.trafficPotential ?? "—",
                  row.difficulty ?? "—",
                  row.cpc === undefined ? "—" : `${row.cpc} ${row.currency}`,
                  row.intent ?? "—",
                  row.features?.join(", ") || "—",
                  row.clicks === undefined && row.impressions === undefined
                    ? "—"
                    : `${row.clicks ?? "—"} / ${row.impressions ?? "—"}`,
                ])}
              />
            )}
          </CardContent>
        </Card>
      )}
      {section === "local" && <LocalRankGrid rows={dataset.localRanks ?? []} />}
      {section === "reporting" && (
        <Card>
          <CardHeader>
            <CardTitle>Research report sections</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <fieldset className="space-y-2">
              <legend className="sr-only">Choose sections</legend>
              {reportOptions.map((option) => (
                <label key={option} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={reportSections.includes(option)}
                    onChange={(event) => {
                      const checked = event.target.checked;
                      setReportSections((current) =>
                        checked
                          ? [...current, option]
                          : current.filter((value) => value !== option),
                      );
                    }}
                  />{" "}
                  {option}
                </label>
              ))}
            </fieldset>
            <Button
              variant="secondary"
              disabled={!domain || !dataset.source || !reportSections.length}
              onClick={exportReport}
            >
              Export research report
            </Button>
          </CardContent>
        </Card>
      )}
      {section === "acquisition" && (
        <div className="space-y-4">
          {effectiveDate && (
            <div>
              <Label htmlFor="acquisition-date">Observation date</Label>
              <select
                id="acquisition-date"
                className="command-site-picker block"
                value={effectiveDate}
                onChange={(event) => setAcquisitionDate(event.target.value)}
              >
                {dates.map((date) => (
                  <option key={date}>{date}</option>
                ))}
              </select>
            </div>
          )}
          <Card>
            <CardHeader>
              <CardTitle>Traffic Explorer</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-steel-400">
                Sessions by channel, acquisition source and landing page as supplied in the dataset.
              </p>
              <Table
                key={effectiveDate}
                headings={["Channel", "Source", "Landing page", "Sessions"]}
                rows={(dataset.traffic ?? [])
                  .filter((row) => row.date === effectiveDate)
                  .sort((a, b) => b.sessions - a.sessions)
                  .map((row) => [row.channel, row.source ?? "—", row.pageUrl ?? "—", row.sessions])}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Paid Search</CardTitle>
            </CardHeader>
            <CardContent>
              <Table
                key={effectiveDate}
                headings={["Keyword", "Ad title", "Landing page", "Impressions", "Clicks"]}
                rows={(dataset.paid ?? [])
                  .filter((row) => row.date === effectiveDate)
                  .map((row) => [
                    row.keyword,
                    row.adTitle ?? "—",
                    row.landingUrl,
                    row.impressions ?? "—",
                    row.clicks ?? "—",
                  ])}
              />
            </CardContent>
          </Card>
        </div>
      )}
      {section === "explorer" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div>
              <Label htmlFor="explorer-scope">Analysis scope</Label>
              <select
                id="explorer-scope"
                className="command-site-picker block"
                value={scope}
                onChange={(event) => setScope(event.target.value as typeof scope)}
              >
                <option value="host">Exact host</option>
                <option value="subdomains">Host and subdomains</option>
                <option value="url">Exact URL</option>
              </select>
            </div>
            {scope === "url" && (
              <div>
                <Label htmlFor="explorer-url">Observed URL</Label>
                <select
                  id="explorer-url"
                  className="command-site-picker block max-w-xs"
                  value={scopeUrl}
                  onChange={(event) => setScopeUrl(event.target.value)}
                >
                  <option value="">Select a page</option>
                  {[...new Set(search.snapshot.flatMap((row) => (row.url ? [row.url] : [])))]
                    .sort()
                    .map((url) => (
                      <option key={url}>{url}</option>
                    ))}
                </select>
              </div>
            )}
            {activeContext && (
              <div>
                <Label htmlFor="explorer-context">Engine, location and device</Label>
                <select
                  id="explorer-context"
                  className="command-site-picker block"
                  value={activeContext}
                  onChange={(event) => setContext(event.target.value)}
                >
                  {contexts.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          {search.date && (
            <p className="text-sm text-steel-400">
              Snapshot {search.date} · {exploration.scoped.length} organic observations in scope
            </p>
          )}
          <Card>
            <CardHeader>
              <CardTitle>Organic competitors</CardTitle>
            </CardHeader>
            <CardContent>
              <Table
                headings={["Domain", "Shared queries"]}
                rows={exploration.rivals.map(([host, shared]) => [host, shared.size])}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Top pages by imported traffic estimate</CardTitle>
            </CardHeader>
            <CardContent>
              <Table headings={["URL", "Estimated visits"]} rows={exploration.pages} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Organic keywords in scope</CardTitle>
            </CardHeader>
            <CardContent>
              <Table
                headings={["Keyword", "Page or host", "Position", "Clicks", "Impressions"]}
                rows={exploration.scoped.map((row) => [
                  row.keyword,
                  row.url ?? row.domain,
                  row.position,
                  row.clicks ?? "—",
                  row.impressions ?? "—",
                ])}
              />
            </CardContent>
          </Card>
        </div>
      )}
      {section === "links" && (
        <div className="space-y-4">
          <div>
            <Label htmlFor="link-view">Link analysis</Label>
            <select
              id="link-view"
              className="command-site-picker block"
              value={linkView}
              onChange={(event) => setLinkView(event.target.value as typeof linkView)}
            >
              <option value="profile">Profile & referring domains</option>
              <option value="anchors">Anchor distribution</option>
              <option value="broken">Broken backlink targets</option>
              <option value="history">Link history</option>
              <option value="intersect">Link intersect</option>
            </select>
          </div>
          {linkView === "anchors" && (
            <Table
              key={linkView}
              headings={["Anchor", "Links"]}
              rows={linkDetails.anchors.map(([anchor, count]) => [anchor || "Empty", count])}
            />
          )}
          {linkView === "broken" && (
            <div className="space-y-3">
              <p className="text-sm text-steel-400">
                Uses the imported HTTP status of the destination page.
              </p>
              <Table
                key={linkView}
                headings={["Source URL", "Broken target", "Target HTTP"]}
                rows={linkDetails.broken.map((row) => [
                  row.sourceUrl,
                  row.targetUrl,
                  row.targetStatus,
                ])}
              />
            </div>
          )}
          {linkView === "history" && (
            <div className="space-y-3">
              <p className="text-sm text-steel-400">
                Uses explicit dated link states. Missing rows do not imply a lost link.
              </p>
              <Table
                key={linkView}
                headings={["Date", "Change", "Source", "Target"]}
                rows={linkDetails.history.map(({ row, change }) => [
                  row.observedOn,
                  change,
                  row.sourceUrl,
                  row.targetUrl,
                ])}
              />
            </div>
          )}
          {linkView === "intersect" && (
            <div className="space-y-3">
              <p className="text-sm text-steel-400">
                Domains observed linking to at least two other sites and absent from the active
                site’s imported profile.
              </p>
              <Table
                key={linkView}
                headings={["Referring domain", "Sites linked"]}
                rows={linkDetails.intersect.map(([host, targets]) => [
                  host,
                  [...targets].sort().join(", "),
                ])}
              />
            </div>
          )}
          {linkView === "profile" && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Backlink profile · {links.profile.size} referring domains</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-steel-400">
                    HTTP errors and missing context are review signals. Browse the original anchor
                    and imported status before taking action.
                  </p>
                  <Table
                    headings={[
                      "Referring domain",
                      "Source",
                      "Target",
                      "Anchor",
                      "Imported HTTP",
                      "Link attribute",
                      "Review signal",
                    ]}
                    rows={[...links.profile].flatMap(([source, rows]) =>
                      rows.map((row) => [
                        source,
                        row.sourceUrl,
                        row.targetUrl,
                        row.anchor === undefined ? "Unknown" : row.anchor || "Empty",
                        row.status ?? "—",
                        row.nofollow === undefined
                          ? "Unknown"
                          : row.nofollow
                            ? "nofollow"
                            : "follow",
                        row.status !== undefined && row.status >= 400
                          ? "Source HTTP error"
                          : row.anchor === ""
                            ? "Empty anchor"
                            : "—",
                      ]),
                    )}
                  />
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Backlink gap</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="text-sm text-steel-400">
                    Referring domains observed for {competitor || "the selected competitor"} only in
                    this dataset.
                  </p>
                  <Table headings={["Referring domain"]} rows={links.gap.map((value) => [value])} />
                </CardContent>
              </Card>
            </>
          )}
        </div>
      )}
      {section === "content" && (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Keyword clusters</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-steel-400">
                Queries can appear in more than one group. Groups share a term from the imported
                dataset.
              </p>
              <Table
                headings={["Shared term", "Queries", "Examples"]}
                rows={clusters.map(([term, members]) => [
                  term,
                  members.size,
                  [...members].slice(0, 8).join(", "),
                ])}
              />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Editorial brief & writing checks</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="research-topic">Primary topic or keyword</Label>
                <Input
                  id="research-topic"
                  value={topic}
                  maxLength={200}
                  onChange={(event) => setTopic(event.target.value)}
                />
              </div>
              {related.length > 0 && (
                <p className="break-words text-sm">Related observations · {related.join(", ")}</p>
              )}
              <div>
                <Label htmlFor="research-draft">Draft (plain text or Markdown)</Label>
                <textarea
                  id="research-draft"
                  className="block min-h-44 w-full rounded border border-steel-700 bg-transparent p-3"
                  value={text}
                  maxLength={50000}
                  onChange={(event) => setText(event.target.value)}
                />
              </div>
              <p className="text-sm text-steel-400" aria-live="polite">
                {metrics.words} words · {metrics.mentions} keyword mentions · {metrics.headings}{" "}
                Markdown headings
              </p>
              <Button
                variant="secondary"
                disabled={!topic.trim()}
                onClick={() =>
                  download(
                    "editorial-brief.md",
                    `# Editorial brief\n\nPrimary topic: ${topic.trim()}\n\n## Related observed queries\n\n${related.map((value) => "- " + value).join("\n") || "No related queries imported."}\n\n## Outline\n\n- Answer the main question directly.\n- Group related questions under descriptive headings.\n- Add examples and cite verifiable sources.\n\n## Draft checks\n\n- Words: ${metrics.words}\n- Primary keyword mentions: ${metrics.mentions}\n- Markdown headings: ${metrics.headings}\n`,
                    "text/markdown",
                  )
                }
              >
                Export editorial brief
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
