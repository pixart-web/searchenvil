"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api-client";
import { useProjectSite } from "@/lib/project-site";
import { resolveProjectOrg } from "@/lib/resolve-project-org";

interface Architecture {
  nodes: Array<{id: string; finalUrl: string; depth: number; statusCode: number | null}>;
  edges: Array<{sourcePageId: string; targetPageId: string | null}>;
  totalPages: number;
  totalEdges: number;
}

export default function ArchitecturePage({params}: {params: Promise<{projectId: string; crawlId: string}>}) {
  const { projectId, crawlId } = use(params);
  const siteId = useProjectSite();
  const [graph, setGraph] = useState<Architecture>();
  const [error, setError] = useState(false);
  const [depthLimit, setDepthLimit] = useState("");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>();

  useEffect(() => {
    if (!siteId) return;
    let active = true;
    void resolveProjectOrg(projectId, (org) => apiFetch<Architecture>(
      `/organizations/${org}/projects/${projectId}/sites/${siteId}/crawls/${crawlId}/architecture`,
    )).then((result) => { if (active) setGraph(result); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [crawlId, projectId, siteId]);

  const nodes = graph?.nodes.filter(node =>
    (!depthLimit || node.depth <= Number(depthLimit)) &&
    node.finalUrl.toLowerCase().includes(query.trim().toLowerCase()),
  ) ?? [];
  const selected = nodes.find(node => node.id === selectedId);
  const depths = [...new Set(graph?.nodes.map(node => node.depth))].sort((a, b) => a - b);
  const levels = new Map<number, number>();
  const columns = [...new Set(nodes.map((node) => node.depth))];
  const positions = new Map(nodes.map((node) => {
    const row = levels.get(node.depth) ?? 0;
    levels.set(node.depth, row + 1);
    return [node.id, { x: 70 + columns.indexOf(node.depth) * 145, y: 64 + row * 28 }];
  }));

  return (
    <div className="anvil-page">
      <Link href={`/app/projects/${projectId}/audits`} className="text-sm text-steel-400">← Back to audits</Link>
      <header className="anvil-module-heading"><h1>Website Architecture</h1></header>
      {error && <p role="alert">Could not load architecture for this audit and website.</p>}
      {!graph && !error && <p role="status">Loading architecture…</p>}
      {graph && <>
        <div className="anvil-table-tools anvil-panel-body anvil-panel">
          <input type="search" className="anvil-control" aria-label="Filter architecture URLs" placeholder="Find URL…" value={query} onChange={event => setQuery(event.target.value)} />
          <label>Maximum depth <select className="anvil-control" value={depthLimit} onChange={event => setDepthLimit(event.target.value)}>
            <option value="">All depths</option>
            {depths.map(depth => <option key={depth}>{depth}</option>)}
          </select></label>
          <span role="status">{nodes.length} of {graph.totalPages} pages · {graph.totalEdges} recorded links</span>
        </div>
        <div className="anvil-architecture-layout">
          <div className="anvil-graph anvil-panel" role="region" aria-label="Architecture graph" tabIndex={0}>
            {nodes.length === 0 ? <p className="anvil-panel-body">No URLs match these filters.</p> : (
              <svg width={Math.max(500, columns.length * 145)} height={Math.max(150, ...[...levels.values()].map(count => count * 28 + 64))}
                role="img" aria-label="Internal links between crawled pages grouped by depth">
                {columns.map((depth, index) => <text className="anvil-graph-label" key={depth} x={70 + index * 145} y={28} textAnchor="middle">Depth {depth}</text>)}
                {graph.edges.map(({ sourcePageId, targetPageId }) => {
                  const from = positions.get(sourcePageId);
                  const to = targetPageId ? positions.get(targetPageId) : undefined;
                  return from && to && <line className="anvil-graph-edge" key={`${sourcePageId}:${targetPageId}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />;
                })}
                {nodes.map((node, index) => {
                  const point = positions.get(node.id)!;
                  return <g key={node.id} className="anvil-graph-node" data-error={!node.statusCode || node.statusCode >= 400}
                    data-selected={selectedId === node.id} onClick={() => setSelectedId(node.id)}>
                    <title>{node.finalUrl}</title>
                    <circle cx={point.x} cy={point.y} r={10} />
                    <text x={point.x} y={point.y + 3.5} textAnchor="middle">{index + 1}</text>
                  </g>;
                })}
              </svg>
            )}
          </div>
          <aside className="anvil-panel" aria-label="Architecture details">
            <h2 className="anvil-section-heading">Page details</h2>
            <div className="anvil-panel-body space-y-3">
              {selected ? <>
                <p className="break-all font-mono">{selected.finalUrl}</p>
                <p>Depth {selected.depth} · HTTP {selected.statusCode ?? "No response"}</p>
                <Link className="anvil-control" href={`/app/projects/${projectId}/pages/${selected.id}`}>Inspect page</Link>
              </> : <p>Select a node or URL.</p>}
              <p className="text-steel-400">Blue · HTTP below 400</p>
              <p className="text-steel-400">Amber · HTTP error or no response</p>
            </div>
          </aside>
        </div>
        <details className="anvil-panel anvil-panel-body">
          <summary className="cursor-pointer">URLs in this view ({nodes.length})</summary>
          <ol className="list-decimal space-y-1 break-all pl-6">
            {nodes.map(node => <li key={node.id}><button type="button" className="text-left underline" onClick={() => setSelectedId(node.id)}>
              {node.finalUrl} · depth {node.depth} · {node.statusCode ?? "No response"}
            </button></li>)}
          </ol>
        </details>
      </>}
    </div>
  );
}
