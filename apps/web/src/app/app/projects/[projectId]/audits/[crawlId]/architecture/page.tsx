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

  useEffect(() => {
    if (!siteId) return;
    let active = true;
    void resolveProjectOrg(projectId, (org) => apiFetch<Architecture>(
      `/organizations/${org}/projects/${projectId}/sites/${siteId}/crawls/${crawlId}/architecture`,
    )).then((result) => { if (active) setGraph(result); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [crawlId, projectId, siteId]);

  const levels = new Map<number, number>();
  const columns = [...new Set(graph?.nodes.map((node) => node.depth))];
  const positions = new Map(graph?.nodes.map((node) => {
    const row = levels.get(node.depth) ?? 0;
    levels.set(node.depth, row + 1);
    return [node.id, { x: 70 + columns.indexOf(node.depth) * 145, y: 64 + row * 28 }];
  }));

  return (
    <div className="space-y-4">
      <Link href={`/app/projects/${projectId}/audits`} className="text-sm text-steel-400">← Back to audits</Link>
      <h1 className="text-xl font-semibold">Crawl architecture</h1>
      {error && <p role="alert">Could not load architecture for this audit and website.</p>}
      {!graph && !error && <p role="status">Loading architecture…</p>}
      {graph && <>
        <p className="text-sm text-steel-400">Showing {graph.nodes.length} of {graph.totalPages} crawled pages and {graph.edges.length} distinct connections from {graph.totalEdges} recorded internal link occurrences. Nodes are grouped by crawl depth.</p>
        <div className="max-h-[55vh] overflow-auto rounded border border-forge-800">
          <svg width={Math.max(500, columns.length * 145)} height={Math.max(150, ...[...levels.values()].map((count) => count * 28 + 64))}
            role="img" aria-label="Internal links between crawled pages grouped by depth">
            {columns.map((depth, index) => <text key={depth} x={70 + index * 145} y={28} textAnchor="middle" fill="#a9bac6" fontSize="12">Depth {depth}</text>)}
            {graph.edges.map(({ sourcePageId, targetPageId }) => {
              const from = positions.get(sourcePageId);
              const to = targetPageId ? positions.get(targetPageId) : undefined;
              return from && to && <line key={`${sourcePageId}:${targetPageId}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke="#547282" opacity="0.5" />;
            })}
            {graph.nodes.map((node, index) => {
              const point = positions.get(node.id);
              return point && <g key={node.id}><title>{node.finalUrl}</title>
                <circle cx={point.x} cy={point.y} r={10} fill={node.statusCode && node.statusCode < 400 ? "#76d0d9" : "#ff9d67"} />
                <text x={point.x} y={point.y + 3.5} textAnchor="middle" fill="#111820" fontSize="9">{index + 1}</text>
              </g>;
            })}
          </svg>
        </div>
        <details className="rounded border border-forge-800 p-3"><summary className="cursor-pointer">URLs shown in the graph</summary>
          <ol className="list-decimal space-y-1 break-all pl-6 text-sm">
            {graph.nodes.map((node) => <li key={node.id}>{node.finalUrl} · depth {node.depth} · {node.statusCode ?? "No response"}</li>)}
          </ol>
        </details>
      </>}
    </div>
  );
}
