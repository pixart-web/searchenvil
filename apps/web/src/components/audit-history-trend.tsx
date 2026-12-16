import { Card, CardContent, CardHeader, CardTitle } from "@searchanvil/ui";
import type { RecentCrawlSummary } from "@/lib/types";

export function AuditHistoryTrend({ crawls }: { crawls: RecentCrawlSummary[] }) {
  const history = crawls
    .flatMap((crawl) => crawl.overallScore === null || !crawl.finishedAt || crawl.status !== "COMPLETED"
      ? [] : [{ id: crawl.id, date: crawl.finishedAt, score: crawl.overallScore, pages: crawl.pagesCrawled }])
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-20);
  if (!history.length) return null;
  const maximumPages = Math.max(1, ...history.map(({ pages }) => pages));
  const recent = history.at(-1)!;
  const previous = history.at(-2);
  const change = previous ? recent.score - previous.score : null;

  return (
    <Card>
      <CardHeader><CardTitle>Audit trends</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-steel-400">
          {history.length} scored {history.length === 1 ? "audit" : "audits"} · Latest Search Health {recent.score}/100
          {change !== null && ` · ${change >= 0 ? "+" : ""}${change} since the previous scored audit`}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-80 text-left text-sm">
            <thead>
              <tr><th scope="col" className="py-2 pr-3">Finished</th><th scope="col">Search Health</th><th scope="col">Pages crawled</th></tr>
            </thead>
            <tbody>{history.map(({ id, date, score, pages }) => (
              <tr key={id} className="border-t border-forge-800">
                <th scope="row" className="whitespace-nowrap py-2 pr-3 font-medium">
                  <time dateTime={date}>{new Date(date).toLocaleString()}</time>
                </th>
                <td className="min-w-24 py-2 pr-3">
                  {score}/100<div aria-hidden="true" className="h-1 bg-forge-800"><div className="h-full bg-cyan-400" style={{ width: `${score}%` }} /></div>
                </td>
                <td className="min-w-24 py-2 pr-3">
                  {pages}<div aria-hidden="true" className="h-1 bg-forge-800"><div className="h-full bg-amber-400" style={{ width: `${pages / maximumPages * 100}%` }} /></div>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
