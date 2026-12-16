import { cn } from "../lib/cn";
import { DefaultLink, type LinkComponent, type NavItemDefinition } from "./types";

export interface SidebarProps {
  items: NavItemDefinition[];
  currentPath: string;
  linkComponent?: LinkComponent;
  className?: string;
  /** Rendered above the nav list — typically the ProjectSwitcher. */
  header?: React.ReactNode;
  /** Whether the sidebar is in its collapsed (icon-only / hidden) mobile state. */
  isOpen?: boolean;
  onNavigate?: () => void;
}

export function isActive(item: NavItemDefinition, currentPath: string): boolean {
  const prefix = item.matchPrefix ?? item.href;
  return currentPath === item.href || (!item.exact && currentPath.startsWith(`${prefix}/`));
}

export function Sidebar({
  items,
  currentPath,
  linkComponent: Link = DefaultLink,
  className,
  header,
  isOpen = true,
  onNavigate,
}: SidebarProps): React.ReactElement {
  return (
    <aside
      aria-label="Primary"
      data-open={isOpen}
      className={cn(
        "flex w-64 shrink-0 flex-col border-r border-forge-800 bg-forge-900",
        "fixed inset-y-0 left-0 z-40 -translate-x-full transition-transform lg:static lg:translate-x-0",
        isOpen && "translate-x-0",
        className,
      )}
    >
      {header ? <div className="border-b border-forge-800 p-4">{header}</div> : null}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item, index) => {
          const active = isActive(item, currentPath);
          return (
            <div key={item.href}>
              {item.section && item.section !== items[index - 1]?.section && (
                <p className="px-3 pb-1 pt-3 font-mono text-xs text-steel-400">{item.section}</p>
              )}
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "block rounded px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-forge-800 text-steel-100"
                  : "text-steel-400 hover:bg-forge-850 hover:text-steel-100",
              )}
            >
              {item.label}
            </Link>
            </div>
          );
        })}
      </nav>
    </aside>
  );
}

export const PROJECT_NAV_ITEMS = (projectId: string): NavItemDefinition[] => {
  const base = `/app/projects/${projectId}`;
  return [
    { label: "Search Health", href: base, section: "Overview & properties", exact: true },
    { label: "Platform modules", href: `${base}/modules`, section: "Overview & properties" },
    { label: "Websites", href: `${base}/websites`, section: "Overview & properties" },
    { label: "Portfolio", href: `${base}/portfolio`, section: "Overview & properties" },
    { label: "Crawl & audit history", href: `${base}/audits`, section: "Audit & fix" },
    { label: "Website monitoring", href: `${base}/monitoring`, section: "Audit & fix" },
    { label: "Forge Priorities", href: `${base}/issues`, section: "Audit & fix" },
    { label: "SEO plan", href: `${base}/seo-plan`, section: "Audit & fix" },
    { label: "Page Intelligence", href: `${base}/pages`, section: "Audit & fix" },
    { label: "Website Performance", href: `${base}/performance`, section: "Audit & fix" },
    { label: "Site Explorer", href: `${base}/explorer`, section: "Research & competitors" },
    { label: "Keywords Explorer", href: `${base}/research`, section: "Research & competitors" },
    { label: "Local Rank Tracker", href: `${base}/local-rank`, section: "Research & competitors" },
    { label: "Acquisition", href: `${base}/acquisition`, section: "Traffic & acquisition" },
    { label: "Backlink Explorer", href: `${base}/backlinks`, section: "Links & opportunities" },
    { label: "Disavow", href: `${base}/disavow`, section: "Links & opportunities" },
    { label: "Editorial tools", href: `${base}/editorial`, section: "Content & AI" },
    { label: "SearchAnvil AI", href: `${base}/ai`, section: "Content & AI" },
    { label: "Reports", href: `${base}/reports`, section: "Reporting & exports" },
    { label: "Report Builder", href: `${base}/report-builder`, section: "Reporting & exports" },
  ];
};
