"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, Label } from "@searchanvil/ui";
import type { LocalRankObservation } from "@/lib/search-research";

export function LocalRankGrid({ rows }: { rows: LocalRankObservation[] }) {
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const queries = [...new Set(rows.map((row) => row.keyword.toLowerCase()))].sort();
  const activeQuery = queries.includes(query) ? query : queries[0];
  const scoped = rows.filter((row) => row.keyword.toLowerCase() === activeQuery);
  const dates = [...new Set(scoped.map((row) => row.date))].sort().reverse();
  const activeDate = dates.includes(date) ? date : dates[0];
  const sample = scoped.filter((row) => row.date === activeDate);
  const latitudes = [...new Set(sample.map((row) => row.latitude))].sort((a, b) => b - a);
  const longitudes = [...new Set(sample.map((row) => row.longitude))].sort((a, b) => a - b);
  const points = new Map(sample.map((row) => [`${row.latitude},${row.longitude}`, row.position]));
  const grid = latitudes.length <= 25 && longitudes.length <= 25;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Local positions by coordinate</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!rows.length ? (
          <p className="text-sm text-steel-400">Import local rank observations for this website.</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-3">
              <div>
                <Label htmlFor="local-query">Query</Label>
                <select
                  id="local-query"
                  className="command-site-picker block"
                  value={activeQuery}
                  onChange={(event) => setQuery(event.target.value)}
                >
                  {queries.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="local-date">Capture date</Label>
                <select
                  id="local-date"
                  className="command-site-picker block"
                  value={activeDate}
                  onChange={(event) => setDate(event.target.value)}
                >
                  {dates.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </div>
            </div>
            <p className="text-sm text-steel-400">
              {sample.length} imported points · North at the top · “Outside results” indicates an
              explicitly unranked observation.
            </p>
            {grid ? (
              <div className="overflow-x-auto">
                <table className="w-full text-center text-sm">
                  <thead>
                    <tr>
                      <th scope="col" className="p-2">
                        Latitude / longitude
                      </th>
                      {longitudes.map((value) => (
                        <th scope="col" key={value} className="p-2">
                          {value}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {latitudes.map((latitude) => (
                      <tr key={latitude} className="border-t border-forge-800">
                        <th scope="row" className="p-2">
                          {latitude}
                        </th>
                        {longitudes.map((longitude) => {
                          const value = points.get(`${latitude},${longitude}`);
                          const tone =
                            typeof value === "number" && value <= 3
                              ? "bg-emerald-900/60"
                              : typeof value === "number" && value <= 10
                                ? "bg-cyan-900/60"
                                : "";
                          return (
                            <td className={`border border-forge-800 p-2 ${tone}`} key={longitude}>
                              {value === undefined
                                ? "—"
                                : value === null
                                  ? "Outside results"
                                  : value}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="max-h-96 overflow-auto text-sm">
                <p className="pb-2 text-steel-400">
                  This capture has too many distinct coordinates to display as a grid.
                </p>
                <ul className="space-y-1">
                  {sample.map((row) => (
                    <li key={`${row.latitude},${row.longitude}`}>
                      {row.latitude}, {row.longitude} · {row.position ?? "Outside results"}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
