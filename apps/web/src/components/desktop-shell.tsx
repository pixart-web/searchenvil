"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AnvilDialog } from "./anvil-dialog";
import type { RecentCrawlSummary } from "@/lib/types";
import type { PROJECT_NAV_ITEMS } from "@searchanvil/ui";

interface DesktopStatus {
  runtime: "ready";
  storage: "local";
  version: string;
}

declare global {
  interface Window {
    searchAnvilDesktop?: {
      status(): Promise<DesktopStatus>;
      readResearch?(projectId: string, siteId: string): Promise<string | null>;
      writeResearch?(projectId: string, siteId: string, dataset: string): Promise<void>;
      selectAIModel(): Promise<boolean>;
      generateAuditDraft(input: { purpose: string; locale: string; evidence: string }): Promise<string>;
    };
  }
}

export function useDesktopStatus(): DesktopStatus | undefined {
  const [status, setStatus] = useState<DesktopStatus>();
  useEffect(() => {
    let mounted = true;
    void window.searchAnvilDesktop
      ?.status()
      .then((value) => {
        if (mounted) setStatus(value);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);
  return status;
}

type Theme = "system" | "dark" | "light";

function fuzzyMatch(label: string, value: string): boolean {
  const title = label.toLowerCase();
  let last = -1;
  for (const letter of value.trim().toLowerCase()) {
    last = title.indexOf(letter, last + 1);
    if (last < 0) return false;
  }
  return true;
}

export function DesktopShell({
  projectName, target, websiteSelector, items, pathname, activity = [], children,
}: {
  projectName: string;
  target?: string;
  websiteSelector?: ReactNode;
  items: ReturnType<typeof PROJECT_NAV_ITEMS>;
  pathname: string;
  activity?: RecentCrawlSummary[];
  children: ReactNode;
}): React.ReactElement {
  const status = useDesktopStatus();
  const router = useRouter();
  const [theme, setTheme] = useState<Theme>("system");
  const [collapsed, setCollapsed] = useState(false);
  const [hiddenGroups, setHiddenGroups] = useState<string[]>([]);
  const [dialog, setDialog] = useState<"commands" | "activity">();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const isActive = (item: (typeof items)[number]) =>
    pathname === item.href || (!item.exact && pathname.startsWith(item.href + "/"));
  const active = items.find(isActive);
  const groups = [...new Set(items.map(item => item.section ?? "Workspace"))];
  const running = activity.filter(crawl => ["PENDING", "DISCOVERING", "CRAWLING", "ANALYZING", "SCORING"].includes(crawl.status));
  const openCommands = () => {
    setQuery("");
    setSelected(0);
    setDialog("commands");
  };
  const commands = [
    { label: "Switch project", href: "/app/projects" },
    ...items,
    { label: "Settings", href: "/app/settings" },
  ].filter(item => fuzzyMatch(item.label, query));
  const navigate = (href: string) => {
    setDialog(undefined);
    router.push(href);
  };

  useEffect(() => {
    const savedTheme = localStorage.getItem("anvil-theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    setCollapsed(localStorage.getItem("anvil-rail") === "collapsed");
    try {
      const groups: unknown = JSON.parse(localStorage.getItem("anvil-closed-groups") ?? "[]");
      if (Array.isArray(groups)) setHiddenGroups(groups.filter((name): name is string => typeof name === "string"));
    } catch {
      // Ignore a malformed preference.
    }
    const shortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openCommands();
      }
    };
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  }, []);

  return (
    <div className="command-shell anvil-shell" data-theme={theme} data-collapsed={collapsed}>
      <a className="anvil-skip" href="#anvil-workspace">Skip to workspace</a>
      <header className="command-bar">
        <Link className="command-project" href="/app/projects" title="Switch project">{projectName}</Link>
        {active && <span className="anvil-crumb" aria-hidden="true">/ &nbsp; {active.label}</span>}
        {websiteSelector ?? (target && <span className="command-target" title={target}>{target}</span>)}
        <div className="anvil-toolbar-actions">
          <button type="button" className="anvil-control" onClick={openCommands}>
            Commands <kbd>⌘ K</kbd>
          </button>
          <button type="button" className="anvil-control" onClick={() => setDialog("activity")}>
            Activity{running.length ? ` (${running.length})` : ""}
          </button>
          <select aria-label="Theme" className="anvil-control" value={theme} onChange={(event) => {
            const next = event.target.value as Theme;
            localStorage.setItem("anvil-theme", next);
            window.dispatchEvent(new Event("anvil:theme"));
            setTheme(next);
          }}>
            <option value="system">System theme</option>
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </div>
      </header>
      <aside className="command-rail">
        <div className="anvil-brand-row">
          <Link className="command-brand" href="/app/projects" aria-label="SearchAnvil projects">
            <span aria-hidden="true" className="command-mark">SA</span>
            <span className="anvil-rail-label">SearchAnvil</span>
          </Link>
          <button type="button" className="anvil-rail-toggle" aria-label={collapsed ? "Expand navigation" : "Collapse navigation"} onClick={() => {
            localStorage.setItem("anvil-rail", collapsed ? "expanded" : "collapsed");
            setCollapsed(!collapsed);
          }}>{collapsed ? "»" : "«"}</button>
        </div>
        <nav aria-label="Project" className="command-nav">
          {groups.map(group => {
            const groupItems = items.filter(item => (item.section ?? "Workspace") === group);
            const expanded = collapsed || !hiddenGroups.includes(group);
            return (
              <div key={group} className="anvil-nav-group">
                {!collapsed && <button type="button" className="command-nav-section" aria-expanded={expanded} onClick={() => {
                  const next = expanded ? [...hiddenGroups, group] : hiddenGroups.filter(name => name !== group);
                  localStorage.setItem("anvil-closed-groups", JSON.stringify(next));
                  setHiddenGroups(next);
                }}>{group}<span aria-hidden="true">{expanded ? "−" : "+"}</span></button>}
                {expanded && groupItems.map(item => (
                  <Link key={item.href} href={item.href} title={collapsed ? item.label : undefined}
                    aria-label={collapsed ? item.label : undefined} aria-current={isActive(item) ? "page" : undefined}>
                    {collapsed ? item.label.split(" ").slice(0, 2).map(word => word[0]).join("") : item.label}
                  </Link>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="command-rail-footer">
          <Link href="/app/settings" aria-label="Settings" title="Settings">{collapsed ? "⚙" : "Settings"}</Link>
        </div>
      </aside>
      <main className="command-workspace" id="anvil-workspace" tabIndex={-1}>{children}</main>
      <footer className="command-status">
        <span>{status ? "● Local runtime ready" : "○ Runtime status unavailable"}</span>
        <span>{status ? "Local storage" : ""}</span>
        <span>{status?.version}</span>
      </footer>
      {dialog === "commands" && (
        <AnvilDialog title="Command palette" onClose={() => setDialog(undefined)}>
          <input type="search" data-dialog-initial-focus aria-label="Search commands" placeholder="Find a workspace or command…" className="anvil-control anvil-search" value={query} onChange={(event) => {
            setQuery(event.target.value);
            setSelected(0);
          }} onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const next = Math.max(0, Math.min(commands.length - 1, selected + (event.key === "ArrowDown" ? 1 : -1)));
              setSelected(next);
              document.getElementById(`anvil-command-${next}`)?.scrollIntoView({ block: "nearest" });
            } else if (event.key === "Enter" && commands[selected]) {
              event.preventDefault();
              navigate(commands[selected].href);
            }
          }} />
          {commands.length ? (
            <ul className="anvil-command-results">
              {commands.map((item, index) => <li key={item.href}>
                <button id={`anvil-command-${index}`} type="button" data-highlighted={index === selected} onClick={() => navigate(item.href)}>{item.label}</button>
              </li>)}
            </ul>
          ) : <p className="operations-empty" role="status">No matching commands.</p>}
        </AnvilDialog>
      )}
      {dialog === "activity" && (
        <AnvilDialog title="Crawl activity" onClose={() => setDialog(undefined)}>
          {activity.length ? <ul className="operations-history">{activity.map(crawl => <li key={crawl.id}>
            <span>{new Date(crawl.finishedAt ?? crawl.createdAt).toLocaleString()}</span>
            <strong>{crawl.status}</strong><span>{crawl.pagesCrawled} pages</span>
            {crawl.errorMessage && <p className="anvil-error">{crawl.errorMessage}</p>}
          </li>)}</ul> : <p className="operations-empty">No crawl activity for this website.</p>}
        </AnvilDialog>
      )}
    </div>
  );
}
