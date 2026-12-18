"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from "@searchanvil/ui";
import { apiFetch } from "@/lib/api-client";
import { useProjectSite } from "@/lib/project-site";
import { resolveProjectOrg } from "@/lib/resolve-project-org";

type Settings = {
  enabled: boolean;
  intervalMinutes: number;
  maxPages: number;
  adaptive: boolean;
  priorityPaths: string[];
  cssSelectors: string[];
  sourceTerms: string[];
  nextRunAt: string | null;
};
type Overview = {
  settings: Settings | null;
  recent: { id: string; status: string; pagesCrawled: number; createdAt: string }[];
  alerts: { crawlId: string; kind: string; detail: string }[];
};
type History = {
  url: string;
  history: {
    crawlId: string;
    pageId: string;
    observedAt: string | null;
    statusCode: number | null;
    finalUrl: string;
    title: string | null;
    metaDescription: string | null;
    canonicalUrl: string | null;
    isIndexable: boolean;
    robotsFingerprint: string | null;
    headers: Record<string, string> | null;
    custom: unknown;
    rendered: unknown;
  }[];
};
const blank: Settings = {
  enabled: false,
  intervalMinutes: 1440,
  maxPages: 100,
  adaptive: true,
  priorityPaths: [],
  cssSelectors: [],
  sourceTerms: [],
  nextRunAt: null,
};
const lines = (input: string) =>
  input
    .split(/\r?\n/)
    .map((value) => value.trim())
    .filter(Boolean);

export default function MonitoringPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = use(params);
  const siteId = useProjectSite();
  const [base, setBase] = useState("");
  const [data, setData] = useState<Overview>();
  const [settings, setSettings] = useState(blank);
  const [priority, setPriority] = useState("");
  const [select, setSelect] = useState("");
  const [terms, setTerms] = useState("");
  const [mode, setMode] = useState("");
  const [query, setQuery] = useState("");
  const [history, setHistory] = useState<History>();
  const [busy, setBusy] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!siteId) return;
    let active = true;
    void resolveProjectOrg(projectId, async (org) => {
      const endpoint = `/organizations/${org}/projects/${projectId}/sites/${siteId}/monitoring`;
      return { endpoint, overview: await apiFetch<Overview>(endpoint) };
    })
      .then(({ endpoint, overview }) => {
        if (!active) return;
        const config = overview.settings ?? blank;
        setBase(endpoint);
        setData(overview);
        setSettings(config);
        setPriority(config.priorityPaths.join("\n"));
        setSelect(config.cssSelectors.join("\n"));
        setTerms(config.sourceTerms.join("\n"));
      })
      .catch(() => {
        if (active) setError("Could not load website monitoring.");
      });
    return () => {
      active = false;
    };
  }, [projectId, siteId]);

  useEffect(() => {
    if (!base) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const overview = await apiFetch<Overview>(base);
        if (active) setData(overview);
      } catch {
        if (active) setNotice("Live refresh is temporarily unavailable.");
      } finally {
        if (active) timer = setTimeout(() => void refresh(), 30_000);
      }
    }
    timer = setTimeout(() => void refresh(), 30_000);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [base]);

  async function save() {
    if (!base || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { enabled, adaptive, intervalMinutes, maxPages } = settings;
      const updated = await apiFetch<Settings>(base, {
        method: "PUT",
        body: {
          enabled,
          adaptive,
          intervalMinutes,
          maxPages,
          priorityPaths: lines(priority),
          cssSelectors: lines(select),
          sourceTerms: lines(terms),
        },
      });
      setSettings(updated);
      setData((current) => current && { ...current, settings: updated });
      setNotice(enabled ? "Monitoring schedule saved." : "Monitoring paused.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save monitoring.");
    } finally {
      setBusy(false);
    }
  }

  async function search() {
    if (!base || searching || !query.trim()) return;
    setSearching(true);
    setError("");
    setHistory(undefined);
    try {
      setHistory(
        await apiFetch<History>(base + "/history?url=" + encodeURIComponent(query.trim())),
      );
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not load page history.");
    } finally {
      setSearching(false);
    }
  }

  const alertKinds = [...new Set((data?.alerts ?? []).map(({ kind }) => kind))];
  const visibleAlerts = data?.alerts.filter(({ kind }) => !mode || mode === kind) ?? [];
  return (
    <div className="anvil-page">
      <header className="anvil-module-heading">
        <h1>Monitoring Center</h1>
        {data && <dl className="anvil-monitor-metrics">
          <div><dt>Schedule</dt><dd>{data.settings?.enabled ? "Enabled" : "Disabled"}</dd></div>
          <div><dt>Recent crawls</dt><dd>{data.recent.length}</dd></div>
          <div><dt>Recent events</dt><dd>{data.alerts.length}</dd></div>
        </dl>}
      </header>
      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-steel-400">
          {notice}
        </p>
      )}
      <div className="anvil-monitor-layout">
      <Card className="anvil-monitor-schedule">
        <CardHeader>
          <CardTitle>Crawl schedule</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-steel-400">
            Monitoring runs while the worker is available. The next crawl uses your priority paths
            before general discovery.
          </p>
          {data?.settings?.nextRunAt && (
            <p className="text-sm">Next due {new Date(data.settings.nextRunAt).toLocaleString()}</p>
          )}
          <form
            className="space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void save();
            }}
          >
            <div className="flex flex-wrap gap-4 text-sm">
              <label>
                <input
                  type="checkbox"
                  checked={settings.enabled}
                  onChange={(event) => setSettings({ ...settings, enabled: event.target.checked })}
                />{" "}
                Enable recurring crawls
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={settings.adaptive}
                  onChange={(event) => setSettings({ ...settings, adaptive: event.target.checked })}
                />{" "}
                Shorter intervals after crawl failures
              </label>
            </div>
            <div className="flex flex-wrap gap-3">
              <div>
                <Label htmlFor="monitor-interval">Interval (minutes)</Label>
                <Input
                  id="monitor-interval"
                  type="number"
                  min={60}
                  max={10080}
                  required
                  value={settings.intervalMinutes}
                  onChange={(event) =>
                    setSettings({ ...settings, intervalMinutes: Number(event.target.value) })
                  }
                />
              </div>
              <div>
                <Label htmlFor="monitor-limit">Page limit</Label>
                <Input
                  id="monitor-limit"
                  type="number"
                  min={1}
                  max={1000}
                  required
                  value={settings.maxPages}
                  onChange={(event) =>
                    setSettings({ ...settings, maxPages: Number(event.target.value) })
                  }
                />
              </div>
            </div>
            {(
              [
                ["monitor-paths", "Priority paths (one per line)", priority, setPriority],
                ["monitor-css", "CSS selectors (one per line)", select, setSelect],
                ["monitor-source", "Source strings (one per line)", terms, setTerms],
              ] as const
            ).map(([id, label, value, setter]) => (
              <div key={id}>
                <Label htmlFor={id}>{label}</Label>
                <textarea
                  id={id}
                  value={value}
                  onChange={(event) => setter(event.target.value)}
                  rows={2}
                  className="block w-full rounded border border-forge-800 bg-transparent p-2 text-sm"
                />
              </div>
            ))}
            <Button type="submit" disabled={!base || busy}>
              Save schedule
            </Button>
          </form>
        </CardContent>
      </Card>
      <Card className="anvil-monitor-alerts">
        <CardHeader>
          <CardTitle>Monitoring alerts</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <label>
            Event type{" "}
            <select
              className="command-site-picker"
              value={mode}
              onChange={(event) => setMode(event.target.value)}
            >
              <option value="">All events</option>
              {alertKinds.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          {!visibleAlerts.length && (
            <p className="text-steel-400">No matching alerts from recent crawls.</p>
          )}
          {visibleAlerts.map((item, index) => (
            <p key={index} className="break-words">
              <span className="font-medium">{item.kind}</span> · {item.detail}
            </p>
          ))}
          <ul className="space-y-1 text-steel-400">
            {data?.recent.map((crawl) => (
              <li key={crawl.id}>
                {new Date(crawl.createdAt).toLocaleString()} · {crawl.status} · {crawl.pagesCrawled}{" "}
                pages
              </li>
            ))}
          </ul>
          <Link className="text-ember-400" href={`/app/projects/${projectId}/audits`}>
            Open crawl history
          </Link>
        </CardContent>
      </Card>
      <Card className="anvil-monitor-history">
        <CardHeader>
          <CardTitle>Page history</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void search();
            }}
          >
            <div className="grow">
              <Label htmlFor="monitor-url">Page URL or path</Label>
              <Input
                id="monitor-url"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                maxLength={2048}
                required
              />
            </div>
            <Button type="submit" variant="secondary" disabled={!base || searching}>
              Find observations
            </Button>
          </form>
          {history && (
            <>
              <p className="break-all text-sm text-steel-400">
                {history.url} · {history.history.length} observations in the last 30 completed
                crawls
              </p>
              {history.history.map((item) => (
                <details className="rounded border border-forge-800 p-3 text-sm" key={item.crawlId}>
                  <summary className="cursor-pointer">
                    {item.observedAt ? new Date(item.observedAt).toLocaleString() : "Completed"} ·
                    HTTP {item.statusCode ?? "unavailable"} ·{" "}
                    {item.isIndexable ? "Indexable" : "Non-indexable"}
                  </summary>
                  <div className="mt-2 space-y-1 break-all">
                    <p>Final URL {item.finalUrl}</p>
                    <p>Title {item.title ?? "—"}</p>
                    <p>Meta description {item.metaDescription ?? "—"}</p>
                    <p>Canonical {item.canonicalUrl ?? "—"}</p>
                    {item.robotsFingerprint && (
                      <p>Robots.txt fingerprint {item.robotsFingerprint}</p>
                    )}
                    {item.headers && (
                      <div>
                        <p>Recorded response headers</p>
                        <pre className="whitespace-pre-wrap">
                          {JSON.stringify(item.headers, null, 2)}
                        </pre>
                      </div>
                    )}
                    {item.custom != null && (
                      <div>
                        <p>Custom extraction</p>
                        <pre className="whitespace-pre-wrap">
                          {JSON.stringify(item.custom, null, 2)}
                        </pre>
                      </div>
                    )}
                    {item.rendered != null && (
                      <div>
                        <p>Rendered page evidence</p>
                        <pre className="whitespace-pre-wrap">
                          {JSON.stringify(item.rendered, null, 2)}
                        </pre>
                      </div>
                    )}
                    <Link
                      className="text-ember-400"
                      href={`/app/projects/${projectId}/pages/${item.pageId}`}
                    >
                      Open page details
                    </Link>
                  </div>
                </details>
              ))}
            </>
          )}
        </CardContent>
      </Card>
      </div>
    </div>
  );
}
