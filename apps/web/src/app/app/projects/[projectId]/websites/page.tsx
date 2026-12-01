"use client";

import { use, useEffect, useState, type FormEvent } from "react";
import { Button, Input, Label, Spinner } from "@searchanvil/ui";
import { apiFetch } from "@/lib/api-client";
import { resolveProjectOrg } from "@/lib/resolve-project-org";
import type { Site } from "@/lib/types";

export default function Websites({ params }: { params: Promise<{ projectId: string }> }): React.ReactElement {
  const { projectId } = use(params);
  const [sites, setSites] = useState<Site[]>();
  const [path, setPath] = useState("");
  const [editing, setEditing] = useState<string>();
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void resolveProjectOrg(projectId, async (organizationId) => {
      const endpoint = `/organizations/${organizationId}/projects/${projectId}/sites`;
      return { endpoint, sites: await apiFetch<Site[]>(endpoint) };
    }).then((result) => {
      if (!active) return;
      setSites(result.sites);
      setPath(result.endpoint);
    }).catch(() => { if (active) setError("Could not load websites."); });
    return () => { active = false; };
  }, [projectId]);

  function select(site?: Site): void {
    setEditing(site?.id);
    setName(site?.displayName ?? "");
    setUrl(site?.rootUrl ?? "");
    setError("");
  }

  async function save(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!path || busy) return;
    setBusy(true);
    setError("");
    try {
      const saved = await apiFetch<Site>(editing ? `${path}/${editing}` : path, {
        method: editing ? "PATCH" : "POST",
        body: editing ? { displayName: name.trim() } : { displayName: name.trim(), rootUrl: url.trim() },
      });
      setSites((current) => editing ? current?.map((site) => site.id === saved.id ? saved : site) : [...(current ?? []), saved]);
      select();
      window.dispatchEvent(new Event("searchanvil:websites-changed"));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save the website.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Websites</h1>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {!sites && !error && <Spinner />}
      <ul className="space-y-2">
        {sites?.map((site) => (
          <li key={site.id} className="flex items-center justify-between gap-4 border border-forge-800 p-3">
            <div className="min-w-0">
              <p>{site.displayName}</p>
              <p className="break-all text-sm text-steel-400">{site.rootUrl}</p>
            </div>
            <Button variant="secondary" disabled={busy} onClick={() => select(site)}>Rename</Button>
          </li>
        ))}
      </ul>
      {path && (
        <form onSubmit={(event) => void save(event)} className="max-w-xl space-y-3 border border-forge-800 p-4">
          <h2 className="font-medium">{editing ? "Rename website" : "Add website"}</h2>
          <Label htmlFor="website-name">Name</Label>
          <Input id="website-name" required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} />
          {!editing && <>
            <Label htmlFor="website-url">Website URL</Label>
            <Input id="website-url" type="url" required maxLength={2048} placeholder="https://example.com" value={url} onChange={(event) => setUrl(event.target.value)} />
          </>}
          <div className="flex gap-2">
            <Button type="submit" isLoading={busy} disabled={busy}>{editing ? "Save name" : "Add website"}</Button>
            {editing && <Button type="button" variant="secondary" disabled={busy} onClick={() => select()}>Cancel</Button>}
          </div>
        </form>
      )}
    </div>
  );
}
