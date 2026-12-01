"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@searchanvil/ui";
import { apiFetch } from "@/lib/api-client";
import type { Organization } from "@/lib/types";
import Link from "next/link";
import { useDesktopStatus } from "@/components/desktop-shell";

type Member = { id: string; role: Organization["myRole"]; user: { name: string; email: string } };

export default function DesktopSettings(): React.ReactElement {
  const status = useDesktopStatus();
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<Organization[]>([]);
  const [workspaceId, setWorkspaceId] = useState("");
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const owner = workspaces.find((space) => space.id === workspaceId)?.myRole === "OWNER";

  useEffect(() => {
    let active = true;
    void apiFetch<Organization[]>("/organizations").then((items) => {
      if (!active) return;
      setWorkspaces(items);
      setWorkspaceId(items[0]?.id ?? "");
    }).catch(() => { if (active) setError("Sign in to manage workspace users."); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    if (workspaceId) {
      void apiFetch<Member[]>(`/organizations/${workspaceId}/members`).then((items) => {
        if (active) setMembers(items);
      }).catch(() => { if (active) setError("Could not load workspace users."); });
    }
    return () => { active = false; };
  }, [workspaceId]);

  async function changeRole(id: string, role: Member["role"]): Promise<void> {
    setBusy(true);
    setError("");
    try {
      const updated = await apiFetch<Member>(`/organizations/${workspaceId}/members/${id}`, { method: "PATCH", body: { role } });
      setMembers((items) => items.map((item) => item.id === id ? { ...item, role: updated.role } : item));
      setWorkspaces(await apiFetch<Organization[]>("/organizations"));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not change role.");
    } finally {
      setBusy(false);
    }
  }

  async function signOut(): Promise<void> {
    setBusy(true);
    try {
      await apiFetch("/auth/logout", { method: "POST" });
      router.replace("/login");
    } catch {
      setError("Could not sign out.");
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-3xl px-8 py-12">
      <Link className="text-sm text-ember-400" href="/app/projects">
        All projects
      </Link>
      <h1 className="my-6 text-2xl font-semibold">Settings</h1>
      <section
        className="border border-forge-800 bg-forge-900 p-5"
        aria-labelledby="runtime-heading"
      >
        <h2 id="runtime-heading" className="mb-4 text-base font-medium">
          Local runtime
        </h2>
        <dl className="grid grid-cols-2 gap-y-3 text-sm">
          <dt className="text-steel-400">Application</dt>
          <dd className="font-mono">{status?.version ?? "Unavailable"}</dd>
          <dt className="text-steel-400">Runtime</dt>
          <dd>{status ? "Ready" : "Unavailable"}</dd>
          <dt className="text-steel-400">Data storage</dt>
          <dd>{status ? "macOS Application Support" : "Unavailable"}</dd>
        </dl>
        {status && <p className="mt-4 text-sm text-steel-400">To update, quit SearchAnvil and replace the app in Applications using the new DMG.</p>}
      </section>
      {error && <p role="alert" className="my-4 text-sm text-danger">{error}</p>}
      {workspaces.length > 0 && (
        <section className="mt-5 space-y-3 border border-forge-800 bg-forge-900 p-5">
          <h2 className="font-medium">Workspace users</h2>
          <label className="block text-sm">Workspace
            <select className="command-site-picker ml-2" disabled={busy} value={workspaceId} onChange={(event) => {
              setMembers([]);
              setError("");
              setWorkspaceId(event.target.value);
            }}>
              {workspaces.map((space) => <option key={space.id} value={space.id}>{space.name}</option>)}
            </select>
          </label>
          <ul className="divide-y divide-forge-800">
            {members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>{member.user.name} · {member.user.email}</span>
                {owner ? (
                  <select className="command-site-picker" aria-label={`Role for ${member.user.email}`} disabled={busy} value={member.role} onChange={(event) => void changeRole(member.id, event.target.value as Member["role"])}>
                    <option value="OWNER">Owner</option><option value="ADMIN">Admin</option><option value="MEMBER">Member</option>
                  </select>
                ) : <span>{member.role}</span>}
              </li>
            ))}
          </ul>
          <Button variant="secondary" disabled={busy} onClick={() => void signOut()}>Sign out</Button>
        </section>
      )}
    </main>
  );
}
