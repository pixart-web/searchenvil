"use client";

import { use, useCallback, useEffect, useRef, useState } from "react";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@searchanvil/ui";
import { apiFetch } from "@/lib/api-client";
import { resolveProjectOrg } from "@/lib/resolve-project-org";
import type { ProjectOverview } from "@/lib/types";

const running = new Set(["PENDING", "DISCOVERING", "CRAWLING", "ANALYZING", "SCORING"]);

export default function PortfolioPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = use(params);
  const [portfolio, setPortfolio] = useState<{ overview: ProjectOverview; base: string }>();
  const [selected, setSelected] = useState<string[]>([]);
  const [outcomes, setOutcomes] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const busy = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(
    () =>
      resolveProjectOrg(projectId, async (org) => {
        const base = `/organizations/${org}/projects/${projectId}`;
        return { base, overview: await apiFetch<ProjectOverview>(base + "/overview") };
      }),
    [projectId],
  );

  useEffect(() => {
    let active = true;
    void load()
      .then((result) => {
        if (active) setPortfolio(result);
      })
      .catch(() => {
        if (active) setError("Could not load the project portfolio.");
      });
    return () => {
      active = false;
    };
  }, [load]);

  async function refresh() {
    try {
      setPortfolio(await load());
      setError("");
    } catch {
      setError("Could not refresh the project portfolio.");
    }
  }

  const sites = portfolio?.overview.sites ?? [];
  const eligible = sites.filter(
    (site) => !site.recentCrawls.some((crawl) => running.has(crawl.status)),
  );
  const ready = eligible.filter((site) => selected.includes(site.id));

  async function startBatch() {
    if (!portfolio || !ready.length || busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setOutcomes({});
    const results: Record<string, string> = {};
    const queued: string[] = [];
    // Submit sequentially and retain the result of each request if a later site fails.
    try {
      for (const site of ready) {
        try {
          await apiFetch(`${portfolio.base}/sites/${site.id}/crawls`, {
            method: "POST",
            body: { maxPages: 100, maxDepth: 5 },
          });
          queued.push(site.id);
          results[site.id] = "Crawl submitted";
        } catch (failure) {
          results[site.id] = failure instanceof Error ? failure.message : "Could not submit crawl";
        }
        setOutcomes({ ...results });
      }
      setSelected((current) => current.filter((id) => !queued.includes(id)));
      await refresh();
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Portfolio & batch audits</h1>
      <p className="text-sm text-steel-400">
        Compare the latest audit across this project’s websites and queue audits for selected sites.
      </p>
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
      <Card>
        <CardHeader>
          <CardTitle>Project websites</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {!portfolio && !error && <p role="status">Loading websites…</p>}
          {portfolio && !sites.length && <p>No websites in this project.</p>}
          {sites.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr>
                    {[
                      "Select",
                      "Website",
                      "Search Health",
                      "Pages in scored audit",
                      "Latest crawl",
                      "Batch result",
                    ].map((item) => (
                      <th key={item} scope="col" className="p-2">
                        {item}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sites.map((site) => (
                    <tr key={site.id} className="border-t border-steel-700">
                      <td className="p-2">
                        <input
                          type="checkbox"
                          aria-label={`Select ${site.displayName}`}
                          disabled={submitting || !eligible.includes(site)}
                          checked={selected.includes(site.id)}
                          onChange={(event) => {
                            const checked = event.target.checked;
                            setSelected((current) =>
                              checked
                                ? [...current, site.id]
                                : current.filter((id) => id !== site.id),
                            );
                          }}
                        />
                      </td>
                      <td className="p-2">
                        {site.displayName}
                        <br />
                        <small className="break-all text-steel-400">{site.rootUrl}</small>
                      </td>
                      <td className="p-2">{site.latestCrawl?.score.overallScore ?? "—"}</td>
                      <td className="p-2">{site.latestCrawl?.pagesCrawled ?? "—"}</td>
                      <td className="p-2">{site.recentCrawls[0]?.status ?? "—"}</td>
                      <td className="p-2" aria-live="polite">
                        {outcomes[site.id] ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="flex flex-wrap gap-3">
            <Button disabled={submitting || !ready.length} onClick={() => void startBatch()}>
              Queue selected audits ({ready.length})
            </Button>
            <Button disabled={submitting} variant="secondary" onClick={() => void refresh()}>
              Refresh status
            </Button>
          </div>
          <p className="text-sm text-steel-400">
            Each queued site has a limit of 100 pages and five levels of depth. Site crawl history
            shows audit results as they become available.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
