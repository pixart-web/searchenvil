"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { IssueDetails } from "@/components/issue-details";
import { Badge, Input, Spinner, StatusState, type BadgeSeverity } from "@searchanvil/ui";
import { useProjectSite } from "@/lib/project-site";
import { apiFetch } from "@/lib/api-client";
import { resolveProjectOrg } from "@/lib/resolve-project-org";
import { formatCategoryLabel } from "@/lib/format";
import type { IssueCategory, IssueListItem, IssueSeverity } from "@/lib/types";

type LoadState = "loading" | "ready" | "error";

const SEVERITIES: IssueSeverity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "NOTICE"];
const CATEGORIES: IssueCategory[] = [
  "TECHNICAL",
  "INDEXABILITY",
  "CONTENT",
  "INTERNAL_LINKING",
  "STRUCTURED_DATA",
];

export default function IssuesPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}): React.ReactElement {
  const { projectId } = use(params);
  const siteId = useProjectSite();
  const [state, setState] = useState<LoadState>("loading");
  const [issues, setIssues] = useState<IssueListItem[]>([]);
  const [severityFilter, setSeverityFilter] = useState<IssueSeverity | "">("");
  const [categoryFilter, setCategoryFilter] = useState<IssueCategory | "">("");
  const [issueId, setIssueId] = useState<string>();
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      try {
        const params = new URLSearchParams();
        if (severityFilter) params.set("severity", severityFilter);
        if (categoryFilter) params.set("category", categoryFilter);
        if (search) params.set("search", search);
        if (siteId) params.set("siteId", siteId);
        const query = params.toString() ? `?${params.toString()}` : "";

        const data = await resolveProjectOrg(projectId, (id) =>
          apiFetch<IssueListItem[]>(`/organizations/${id}/projects/${projectId}/issues${query}`),
        );
        if (!cancelled) {
          setIssues(data);
          setState("ready");
        }
      } catch {
        if (!cancelled) setState("error");
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [projectId, severityFilter, categoryFilter, search, siteId]);

  if (state === "loading" && issues.length === 0) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  if (state === "error") {
    return (
      <StatusState
        kind="error"
        title="Couldn't load issues"
        description="It may not exist, or you may not have access to it."
      />
    );
  }

  const selected = issues.find(issue => issue.id === issueId) ?? issues[0];
  return (
    <div className="anvil-page">
      <h1 className="text-xl font-semibold text-steel-100">Forge Priorities</h1>

      <div className="flex flex-wrap items-center gap-3">
        <Input
          aria-label="Search issues"
          placeholder="Search issues…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs"
        />
        <select
          aria-label="Filter by severity"
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as IssueSeverity | "")}
          className="h-10 rounded border border-forge-800 bg-forge-900 px-3 text-sm text-steel-100"
        >
          <option value="">All severities</option>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as IssueCategory | "")}
          className="h-10 rounded border border-forge-800 bg-forge-900 px-3 text-sm text-steel-100"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {formatCategoryLabel(c)}
            </option>
          ))}
        </select>
      </div>

      {issues.length === 0 ? (
        <StatusState
          kind="empty"
          title="No issues match these filters"
          description={
            severityFilter || categoryFilter || search
              ? "Try clearing a filter."
              : "No issues found on the latest audit — nice work."
          }
        />
      ) : (
        <div className="anvil-triage">
          <section aria-label="Findings" className="anvil-panel">
            <h2 className="anvil-section-heading">{issues.length} findings</h2>
            <ul className="anvil-finding-list">
              {issues.map(issue => (
                <li key={issue.id}>
                  <button type="button" className="anvil-finding" aria-pressed={selected?.id === issue.id}
                    onClick={() => setIssueId(issue.id)}>
                    <Badge severity={issue.severity.toLowerCase() as BadgeSeverity}>{issue.severity}</Badge>
                    <strong>{issue.title}</strong>
                    <span>{formatCategoryLabel(issue.rule.category)} · {issue.affectedPageCount} pages</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          {selected && <section aria-label="Selected finding" className="anvil-panel anvil-finding-detail">
            <div className="anvil-section-heading anvil-table-tools">
              <h2>Finding details</h2>
              <Link className="anvil-control" href={`/app/projects/${projectId}/issues/${selected.id}`}>Open full finding</Link>
            </div>
            <div className="anvil-panel-body">
              <IssueDetails key={selected.id} projectId={projectId} issueId={selected.id} embedded />
            </div>
          </section>}
        </div>
      )}
    </div>
  );
}
