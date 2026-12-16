"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@searchanvil/ui";
import { normalizeUrl } from "@searchanvil/shared";
import { parseResearch, type SearchObservation } from "@/lib/search-research";

function observations(input: string, url: string): SearchObservation[] {
  return parseResearch(input).searches
    .filter((row) => row.url && normalizeUrl(row.url) === url && (row.clicks !== undefined || row.impressions !== undefined))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.clicks ?? 0) - (a.clicks ?? 0))
    .slice(0, 10);
}

export function PageSearchTraffic({ projectId, siteId, url }: { projectId: string; siteId: string; url: string }) {
  const [rows, setRows] = useState<SearchObservation[]>([]);
  useEffect(() => {
    let active = true;
    const bridge = window.searchAnvilDesktop;
    async function read() {
      try {
        const input = bridge?.readResearch
          ? await bridge.readResearch(projectId, siteId)
          : localStorage.getItem(`searchanvil:research:1:${projectId}:${siteId}`);
        if (active) setRows(input ? observations(input, normalizeUrl(url)) : []);
      } catch {
        if (active) setRows([]);
      }
    }
    void read();
    return () => { active = false; };
  }, [projectId, siteId, url]);

  if (!rows.length) return null;
  return (
    <Card>
      <CardHeader><CardTitle>Search traffic observations</CardTitle></CardHeader>
      <CardContent className="space-y-2">
        <p className="text-sm text-steel-400">Up to ten recent imported observations for this exact URL. Each line retains its original search context.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr>{["Query", "Date", "Search context", "Clicks", "Impressions"].map((item) => <th key={item} scope="col" className="p-2">{item}</th>)}</tr></thead>
            <tbody>{rows.map((row, index) => <tr key={index} className="border-t border-forge-800">
              <td className="p-2">{row.keyword}</td><td className="p-2">{row.date}</td>
              <td className="p-2">{row.engine} · {row.location} · {row.device}</td>
              <td className="p-2">{row.clicks ?? "—"}</td><td className="p-2">{row.impressions ?? "—"}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
