"use client";

import { use, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AppShell, PROJECT_NAV_ITEMS, ProjectSwitcher } from "@searchanvil/ui";
import { DesktopShell } from "@/components/desktop-shell";
import { NavLink } from "@/components/nav-link";
import { ProjectSiteContext } from "@/lib/project-site";
import { apiFetch } from "@/lib/api-client";
import { resolveProjectOrg } from "@/lib/resolve-project-org";
import type { ProjectOverview } from "@/lib/types";

export default function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ projectId: string }>;
}): React.ReactElement {
  const pathname = usePathname();
  const router = useRouter();
  const { projectId } = use(params);
  const [overview, setOverview] = useState<ProjectOverview>();
  const [selectedId, setSelectedId] = useState<string>();
  const sites = overview?.project.id === projectId ? overview.sites : [];
  const activeSite = sites.find((site) => site.id === selectedId) ?? sites[0];
  const projectName = overview?.project.id === projectId ? overview.project.name : "Project";
  const selector = sites.length > 0 ? (
    <select
      className="command-site-picker"
      aria-label="Active website"
      value={activeSite?.id}
      onChange={(event) => {
        setSelectedId(event.target.value);
        if (pathname.split("/").length > 5) router.push(`/app/projects/${projectId}`);
      }}
    >
      {sites.map((site) => <option key={site.id} value={site.id}>{site.displayName} · {site.rootUrl}</option>)}
    </select>
  ) : null;
  const content = (
    <ProjectSiteContext.Provider key={activeSite?.id ?? projectId} value={activeSite?.id}>
      {children}
    </ProjectSiteContext.Provider>
  );

  useEffect(() => {
    let cancelled = false;
    const refresh = () => resolveProjectOrg(projectId, (orgId) =>
      apiFetch<ProjectOverview>(`/organizations/${orgId}/projects/${projectId}/overview`),
    )
      .then((project) => {
        if (!cancelled) setOverview(project);
      })
      .catch(() => {
        // Left as the "Project" fallback; the page body shows the real error state.
      });
    void refresh();
    const polling = process.env.NEXT_PUBLIC_SEARCHANVIL_DESKTOP === "1" ? window.setInterval(refresh, 15000) : undefined;
    window.addEventListener("searchanvil:websites-changed", refresh);
    return () => {
      window.removeEventListener("searchanvil:websites-changed", refresh);
      window.clearInterval(polling);
      cancelled = true;
    };
  }, [projectId, pathname]);

  if (process.env.NEXT_PUBLIC_SEARCHANVIL_DESKTOP === "1") {
    return (
      <DesktopShell
        activity={activeSite?.recentCrawls}
        projectName={projectName}
        websiteSelector={selector}
        items={PROJECT_NAV_ITEMS(projectId)}
        pathname={pathname}
      >
        {content}
      </DesktopShell>
    );
  }

  return (
    <AppShell
      sidebar={{
        items: PROJECT_NAV_ITEMS(projectId),
        currentPath: pathname,
        linkComponent: NavLink,
        header: (
          <div className="space-y-2">
            <ProjectSwitcher currentProjectName={projectName} onOpen={() => router.push("/app/projects")} />
            {selector}
          </div>
        ),
      }}
      topbar={{}}
    >
      {content}
    </AppShell>
  );
}
