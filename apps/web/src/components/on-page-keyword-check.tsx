"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, Input, Label } from "@searchanvil/ui";
import { editorialCheck } from "@/lib/search-research";
import type { CrawlPageDetail } from "@/lib/types";

export function OnPageKeywordCheck({ page }: { page: CrawlPageDetail }) {
  const [keyword, setKeyword] = useState("");
  const fields: [string, string | null][] = [
    ["Title", page.title],
    ["Meta description", page.metaDescription],
    ["First H1", page.h1],
    [
      "Other headings",
      page.headings
        ?.filter(({ level }) => level > 1)
        .map(({ text }) => text)
        .join("\n") ?? null,
    ],
    ["URL path", new URL(page.finalUrl).pathname],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>On-page keyword review</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <Label htmlFor="page-target-keyword">Target keyword</Label>
        <Input
          id="page-target-keyword"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          maxLength={200}
        />
        {/[\p{L}\p{N}]/u.test(keyword) && (
          <dl className="space-y-1 text-sm" aria-live="polite">
            {fields.map(([label, value]) => {
              const count = value ? editorialCheck(value, keyword).mentions : 0;
              return (
                <div key={label} className="flex justify-between gap-3">
                  <dt>{label}</dt>
                  <dd className="text-steel-400">
                    {!value ? "Unavailable" : count ? "Phrase found" : "Phrase absent"}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
      </CardContent>
    </Card>
  );
}
