"use client";

import { use, useEffect, useState } from "react";
import { Button, Label } from "@searchanvil/ui";
import { apiFetch } from "@/lib/api-client";
import { useProjectSite } from "@/lib/project-site";
import { resolveProjectOrg } from "@/lib/resolve-project-org";
import type { ProjectOverview } from "@/lib/types";

export default function LocalAI({ params }: { params: Promise<{ projectId: string }> }): React.ReactElement {
  const { projectId } = use(params);
  const siteId = useProjectSite();
  const [site, setSite] = useState<ProjectOverview["sites"][number]>();
  const [purpose, setPurpose] = useState("brief");
  const [locale, setLocale] = useState("pt-PT");
  const [model, setModel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const desktop = process.env.NEXT_PUBLIC_SEARCHANVIL_DESKTOP === "1";

  useEffect(() => {
    let active = true;
    if (desktop) {
      void resolveProjectOrg(projectId, (orgId) =>
        apiFetch<ProjectOverview>(`/organizations/${orgId}/projects/${projectId}/overview`),
      ).then((result) => {
        if (active) setSite(result.sites.find((value) => value.id === siteId) ?? result.sites[0]);
      }).catch(() => { if (active) setError("Could not load the website audit."); });
    }
    return () => { active = false; };
  }, [desktop, projectId, siteId]);

  async function run(action: "select" | "generate"): Promise<void> {
    const bridge = window.searchAnvilDesktop;
    if (!bridge || busy) return;
    setBusy(true);
    setError("");
    try {
      if (action === "select") {
        setModel(await bridge.selectAIModel());
      } else if (site?.latestCrawl) {
        setDraft("");
        const crawl = site.latestCrawl;
        const evidence = JSON.stringify({
          score: crawl.score,
          pages: crawl.pagesCrawled,
          issues: crawl.topIssues.slice(0, 5).map(({ ruleKey, title, severity, affectedPageCount, recommendation }) =>
            ({ ruleKey, title, severity, affectedPageCount, recommendation })),
          history: site.recentCrawls.slice(0, 8).map(({ finishedAt, overallScore }) => ({ finishedAt, overallScore })),
        });
        setDraft(await bridge.generateAuditDraft({ locale, purpose, evidence }));
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Local AI request failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold">SearchAnvil AI</h1>
      {!desktop ? <p className="text-sm text-steel-400">Local AI is available in the macOS app.</p> : (
        <>
          <p className="text-sm text-steel-400">Drafts use the active website’s most recent scored audit. Review claims before sharing.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" disabled={busy} onClick={() => void run("select")}>Select Qwen3-8B GGUF</Button>
            <span className="text-sm text-steel-400">{model ? "Model verified" : "Requires the official Q4_K_M file (5.03 GB)"}</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <div>
              <Label htmlFor="ai-purpose">Task</Label>
              <select id="ai-purpose" className="command-site-picker block" value={purpose} disabled={busy} onChange={(event) => setPurpose(event.target.value)}>
                <option value="brief">Executive summary</option>
                <option value="priorities">Optimization plan</option>
                <option value="explain">Explain findings</option>
                <option value="content">Content checks</option>
                <option value="trend">Score trend</option>
              </select>
            </div>
            <div>
              <Label htmlFor="ai-locale">Language</Label>
              <select id="ai-locale" className="command-site-picker block" value={locale} disabled={busy} onChange={(event) => setLocale(event.target.value)}>
                <option value="pt-PT">Português (Portugal)</option>
                <option value="en-GB">English</option>
              </select>
            </div>
          </div>
          {!site?.latestCrawl && <p className="text-sm text-steel-400">A scored audit is required to generate a draft.</p>}
          <Button isLoading={busy} disabled={busy || !model || !site?.latestCrawl} onClick={() => void run("generate")}>Generate local draft</Button>
          {error && <p role="alert" className="break-words text-sm text-danger">{error}</p>}
          {draft && <section className="whitespace-pre-wrap break-words border border-forge-800 p-4 text-sm" aria-label="Draft for review">{draft}</section>}
        </>
      )}
    </div>
  );
}
