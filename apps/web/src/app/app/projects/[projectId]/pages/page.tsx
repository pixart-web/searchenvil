"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Input, Spinner, StatusState } from "@searchanvil/ui";
import { AnvilDataTable, type TableDensity } from "@/components/anvil-data-table";
import { AnvilDialog } from "@/components/anvil-dialog";
import { PageDetails } from "@/components/page-details";
import { useProjectSite } from "@/lib/project-site";
import { apiFetch } from "@/lib/api-client";
import { resolveProjectOrg } from "@/lib/resolve-project-org";
import type { CrawlPageListItem, PagedResult } from "@/lib/types";

type LoadState = "loading" | "ready" | "error";

function statusTone(statusCode: number | null): "success" | "warning" | "danger" | "neutral" {
  if (statusCode === null) return "neutral";
  if (statusCode >= 200 && statusCode < 300) return "success";
  if (statusCode >= 300 && statusCode < 400) return "warning";
  if (statusCode >= 400) return "danger";
  return "neutral";
}

export default function PagesListPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}): React.ReactElement {
  const { projectId } = use(params);
  const siteId = useProjectSite();
  const [state, setState] = useState<LoadState>("loading");
  const [result, setResult] = useState<PagedResult<CrawlPageListItem> | undefined>();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [inspect, setInspect] = useState<string>();
  const [density, setDensity] = useState<TableDensity>("compact");
  const [descending, setDescending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      try {
        const params = new URLSearchParams({ page: String(page) });
        if (search) params.set("search", search);
        if (siteId) params.set("siteId", siteId);

        const data = await resolveProjectOrg(projectId, (orgId) =>
          apiFetch<PagedResult<CrawlPageListItem>>(
            `/organizations/${orgId}/projects/${projectId}/pages?${params.toString()}`,
          ),
        );
        if (!cancelled) {
          setResult(data);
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
  }, [projectId, search, page, siteId]);

  if (state === "loading" && !result) {
    return (
      <div className="flex justify-center py-16">
        <Spinner />
      </div>
    );
  }

  if (state === "error" || !result) {
    return (
      <StatusState
        kind="error"
        title="Couldn't load pages"
        description="It may not exist, or you may not have access to it."
      />
    );
  }

  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));
  const desktop = process.env.NEXT_PUBLIC_SEARCHANVIL_DESKTOP === "1";
  const displayedRows = [...result.items].sort((a, b) => {
    const order = a.normalizedUrl.localeCompare(b.normalizedUrl);
    return descending ? -order : order;
  });
  const filter = (
    <Input
      aria-label="Search pages by URL"
      placeholder="Search by URL…"
      value={search}
      onChange={(event) => {
        setSearch(event.target.value);
        setPage(1);
      }}
      className="max-w-xs"
    />
  );

  return (
    <div className={desktop ? "anvil-page" : "space-y-4"}>
      <header className={desktop ? "anvil-page-heading" : undefined}>
        <div>
          <h1 className="text-xl font-semibold text-steel-100">Pages</h1>
          {desktop && <p>{result.total.toLocaleString()} URLs in the inventory</p>}
        </div>
      </header>
      <div className={desktop ? "anvil-table-tools" : undefined}>
        {filter}
        {desktop && <select aria-label="Row density" className="anvil-control" value={density}
          onChange={event => setDensity(event.target.value as TableDensity)}>
          <option value="compact">Compact rows</option>
          <option value="standard">Standard rows</option>
          <option value="comfortable">Comfortable rows</option>
        </select>}
      </div>
      {inspect && <AnvilDialog title="Page Inspector" inspector onClose={() => setInspect(undefined)}>
        <PageDetails projectId={projectId} pageId={inspect} embedded />
      </AnvilDialog>}
      {result.items.length === 0 ? (
        <StatusState
          kind="empty"
          title="No pages found"
          description={search ? "Try a different search." : "Run a crawl to see pages here."}
        />
      ) : (
        <>
          {desktop ? <AnvilDataTable label="URL inventory" density={density} headings={<>
            <th scope="col" aria-sort={descending ? "descending" : "ascending"}>
              <button type="button" onClick={() => setDescending(!descending)} title="Sort URLs on this page">
                URL <span aria-hidden="true">{descending ? "↓" : "↑"}</span>
              </button>
            </th>
            <th scope="col">Title</th><th scope="col">HTTP</th><th scope="col">Indexability</th>
            <th scope="col">Depth</th><th scope="col">Details</th>
          </>}>
            {displayedRows.map(row => <tr key={row.id}>
              <td><Link className="anvil-url" href={`/app/projects/${projectId}/pages/${row.id}`}>{row.normalizedUrl}</Link></td>
              <td>{row.title ?? "—"}</td>
              <td><Badge tone={statusTone(row.statusCode)}>{row.statusCode ?? "—"}</Badge></td>
              <td>{row.isIndexable ? "Indexable" : "Not indexable"}</td><td>{row.depth}</td>
              <td><button type="button" className="anvil-control" onClick={() => setInspect(row.id)}>Inspect</button></td>
            </tr>)}
          </AnvilDataTable> : (
          <div className="space-y-2">
            {result.items.map((crawlPage) => (
              <Link
                key={crawlPage.id}
                href={`/app/projects/${projectId}/pages/${crawlPage.id}`}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded border border-forge-800 px-4 py-3 hover:border-steel-500"
              >
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate text-sm font-medium text-steel-100">
                    {crawlPage.title ?? "(no title)"}
                  </p>
                  <p className="truncate text-xs text-steel-500">{crawlPage.normalizedUrl}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!crawlPage.isIndexable ? <Badge tone="warning">NOINDEX</Badge> : null}
                  <Badge tone={statusTone(crawlPage.statusCode)}>{crawlPage.statusCode ?? "—"}</Badge>
                </div>
              </Link>
            ))}
          </div>
          )}


          {totalPages > 1 ? (
            <div className="flex items-center justify-between text-sm text-steel-400">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="disabled:opacity-40"
              >
                ← Previous
              </button>
              <span>
                Page {result.page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
