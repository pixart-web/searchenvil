"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Spinner, StatusState } from "@searchanvil/ui";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { Organization, Project } from "@/lib/types";

type LoadState = "loading" | "ready" | "error";

/**
 * The entry point after login/register — not per-project, so it doesn't
 * live under [projectId]. A user with no projects yet is sent straight to
 * onboarding (the "create your first project" flow); a user who already has
 * one or more sees a real list instead of being funneled back through
 * onboarding every time they sign in.
 */
export default function ProjectsListPage(): React.ReactElement {
  const router = useRouter();
  const [state, setState] = useState<LoadState>("loading");
  const [projects, setProjects] = useState<Array<Project & { workspace: string }>>([]);

  useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      try {
        const orgs = await apiFetch<Organization[]>("/organizations");
        if (!orgs.length) {
          if (!cancelled) router.push("/onboarding");
          return;
        }
        const groups = await Promise.all(orgs.map(async (org) => {
          const items = await apiFetch<Project[]>(`/organizations/${org.id}/projects`);
          return items.map((project) => ({ ...project, workspace: org.name }));
        }));
        const projectList = groups.flat();
        if (cancelled) return;
        if (projectList.length === 0) {
          router.push("/onboarding");
          return;
        }
        setProjects(projectList);
        setState("ready");
      } catch (error) {
        if (cancelled) return;
        if (
          process.env.NEXT_PUBLIC_SEARCHANVIL_DESKTOP === "1" &&
          error instanceof ApiError &&
          error.status === 401
        ) {
          router.replace("/login");
          return;
        }
        setState("error");
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (state === "loading") {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Spinner />
      </main>
    );
  }

  if (state === "error") {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <StatusState
          kind="error"
          title="Couldn't load your projects"
          description="Please try signing in again."
        />
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-steel-100">Your projects</h1>
        <Link
          href="/onboarding"
          className="inline-flex h-9 items-center justify-center rounded bg-ember-500 px-4 text-sm font-medium text-forge-950 transition-colors hover:bg-ember-400"
        >
          New project
        </Link>
      </div>
      <p className="mb-4 text-sm text-steel-400">{projects.length} projects · {projects.reduce((sum, project) => sum + (project._count?.sites ?? 0), 0)} websites</p>
      <div className="space-y-2">
        {projects.map((project) => (
          <Link
            key={project.id}
            href={`/app/projects/${project.id}`}
            className="block rounded border border-forge-800 px-4 py-3 text-sm font-medium text-steel-100 hover:border-steel-500"
          >
            <span className="block">{project.name}</span>
            <span className="text-xs text-steel-400">{project.workspace} · {project._count?.sites ?? 0} websites</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
