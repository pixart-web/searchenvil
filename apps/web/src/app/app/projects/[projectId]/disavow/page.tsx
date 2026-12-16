"use client";

import { useState } from "react";
import { Button, Card, CardContent, CardHeader, CardTitle, Label } from "@searchanvil/ui";
import { disavowFile } from "@/lib/disavow";

export default function DisavowPage() {
  const [lines, setLines] = useState("");
  const [error, setError] = useState("");
  const [entries, setEntries] = useState<number>();
  function exportFile() {
    setError("");
    setEntries(undefined);
    try {
      const result = disavowFile(lines);
      const url = URL.createObjectURL(
        new Blob([result.text], { type: "text/plain;charset=utf-8" }),
      );
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "disavow.txt";
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setEntries(result.entries);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not export the file.");
    }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Disavow</h1>
      <Card>
        <CardHeader>
          <CardTitle>Prepare a backlink disavow file</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-steel-400">
            Enter reviewed backlink URLs or domain: entries, one per line. The downloaded file is
            ready for manual review before any upload to Google Search Console.
          </p>
          <Label htmlFor="disavow-lines">URLs and domains</Label>
          <textarea
            id="disavow-lines"
            rows={10}
            maxLength={2_000_000}
            value={lines}
            onChange={(event) => {
              setLines(event.target.value);
              setError("");
              setEntries(undefined);
            }}
            className="w-full rounded border border-forge-800 bg-transparent p-3 font-mono text-sm"
          />
          <Button disabled={!lines.trim()} onClick={exportFile}>
            Download disavow.txt
          </Button>
          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          {entries !== undefined && (
            <p role="status" className="text-sm">
              {entries} unique entries exported.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
