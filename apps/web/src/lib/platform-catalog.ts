export const stages = [
  { id: "discover", label: "Discover", description: "Find pages, queries and opportunities." },
  {
    id: "analyze",
    label: "Analyze",
    description: "Diagnose technical, content and competitive signals.",
  },
  {
    id: "understand",
    label: "Understand",
    description: "Interpret observed signals and explain what matters.",
  },
  { id: "prioritize", label: "Prioritize", description: "Rank findings and plan interventions." },
  {
    id: "execute",
    label: "Execute",
    description: "Create tasks and produce materials for reviewed changes.",
  },
  { id: "validate", label: "Validate", description: "Recrawl and compare results after changes." },
  {
    id: "monitor",
    label: "Monitor",
    description: "Schedule audits and track changes and positions.",
  },
  {
    id: "learn",
    label: "Learn",
    description: "Review historical results and update recommendations.",
  },
] as const;

export type Stage = (typeof stages)[number]["id"];
export type Availability = "available" | "partial" | "planned";

type WorkspaceRoute =
  | ""
  | "websites"
  | "audits"
  | "issues"
  | "pages"
  | "research"
  | "explorer"
  | "backlinks"
  | "editorial"
  | "ai"
  | "performance"
  | "local-rank"
  | "monitoring"
  | "acquisition"
  | "reports"
  | "report-builder"
  | "portfolio"
  | "seo-plan"
  | "disavow";

interface CatalogEntry {
  name: string;
  status: Availability;
  summary: string;
  reference?: string;
  tools?: { route: WorkspaceRoute; label: string }[];
}

interface FunctionalModule extends CatalogEntry {
  id: string;
  reference: string;
  stages: Stage[];
}

function tool(route: WorkspaceRoute, label: string) {
  return { route, label };
}

export const modules: FunctionalModule[] = [
  {
    id: "01",
    name: "Website Crawler",
    reference: "Screaming Frog",
    status: "available",
    stages: ["discover", "analyze", "validate"],
    summary:
      "Run website and URL-list crawls with scope, pacing, robots rules, extraction and scheduling.",
    tools: [tool("audits", "Crawl & audit history")],
  },
  {
    id: "02",
    name: "Technical SEO Intelligence",
    reference: "Screaming Frog / Sitebulb",
    status: "available",
    stages: ["analyze", "prioritize", "validate"],
    summary:
      "Review technical findings and evidence across HTTP, indexability, markup and internal links.",
    tools: [tool("issues", "Forge Priorities"), tool("audits", "Crawl comparisons")],
  },
  {
    id: "03",
    name: "On-Page SEO Intelligence",
    reference: "Semrush",
    status: "available",
    stages: ["analyze", "prioritize"],
    summary: "Inspect titles, descriptions, headings and target phrase presence on crawled pages.",
    tools: [tool("pages", "Page Intelligence")],
  },
  {
    id: "04",
    name: "Page Intelligence",
    reference: "Sitebulb",
    status: "available",
    stages: ["analyze", "understand", "validate"],
    summary: "Review URL evidence and compare original HTML with sampled Chromium DOM fields.",
    tools: [tool("pages", "Page Intelligence")],
  },
  {
    id: "05",
    name: "Keyword Intelligence",
    reference: "Semrush / Ahrefs",
    status: "partial",
    stages: ["discover", "analyze"],
    summary:
      "Explore imported queries, difficulty, intent, volume and CPC. External keyword discovery is pending.",
    tools: [tool("research", "Keywords Explorer")],
  },
  {
    id: "06",
    name: "SERP Intelligence",
    reference: "Semrush / SE Ranking",
    status: "partial",
    stages: ["analyze", "understand", "monitor"],
    summary: "Explore imported SERP history and features. Automated capture is pending.",
    tools: [tool("research", "SERP history")],
  },
  {
    id: "07",
    name: "Rank Tracker",
    reference: "SE Ranking",
    status: "partial",
    stages: ["monitor", "learn"],
    summary:
      "Compare imported captures by date, device, engine and location. Daily collection is pending.",
    tools: [tool("research", "Position history")],
  },
  {
    id: "08",
    name: "Competitor Intelligence",
    reference: "Ahrefs / Semrush",
    status: "partial",
    stages: ["discover", "analyze", "prioritize"],
    summary: "Use imported observations to compare organic rivals, keyword gaps and top pages.",
    tools: [tool("explorer", "Site Explorer"), tool("research", "Keyword gap")],
  },
  {
    id: "09",
    name: "Backlink Intelligence",
    reference: "Ahrefs",
    status: "partial",
    stages: ["analyze", "monitor"],
    summary:
      "Analyse imported backlink profiles, anchors, broken targets and explicit link history.",
    tools: [tool("backlinks", "Backlink Explorer")],
  },
  {
    id: "10",
    name: "Link Building Intelligence",
    reference: "Ahrefs / Semrush",
    status: "partial",
    stages: ["discover", "prioritize", "execute"],
    summary:
      "Find referral opportunities through imported gaps and intersections. Outreach workflows are pending.",
    tools: [tool("backlinks", "Backlink gap and intersect")],
  },
  {
    id: "11",
    name: "Content Intelligence",
    reference: "Surfer SEO",
    status: "partial",
    stages: ["discover", "understand", "prioritize"],
    summary:
      "Review related imported queries, page evidence and briefing material. Competitive content benchmarks are pending.",
    tools: [tool("editorial", "Editorial tools"), tool("pages", "Page Intelligence")],
  },
  {
    id: "12",
    name: "Content Editor",
    reference: "Surfer SEO",
    status: "partial",
    stages: ["execute", "validate"],
    summary:
      "Check draft phrases and headings and export a briefing. Persistent collaborative editing is pending.",
    tools: [tool("editorial", "Editorial tools")],
  },
  {
    id: "13",
    name: "Semantic Intelligence",
    reference: "Surfer SEO",
    status: "partial",
    stages: ["analyze", "understand"],
    summary:
      "Review lexical query clusters and approximate text duplication. Semantic similarity using embeddings is pending.",
    tools: [tool("editorial", "Keyword clusters"), tool("issues", "Content findings")],
  },
  {
    id: "14",
    name: "Topical Authority",
    reference: "Surfer SEO",
    status: "planned",
    stages: ["understand", "prioritize", "learn"],
    summary: "Track topic coverage and evidence of authority across pages and competitors.",
  },
  {
    id: "15",
    name: "Internal Linking Intelligence",
    reference: "Screaming Frog",
    status: "available",
    stages: ["discover", "analyze", "prioritize"],
    summary:
      "Inspect internal connections, orphan pages, redirects and broken targets observed in the crawl.",
    tools: [tool("audits", "Architecture graph"), tool("issues", "Link findings")],
  },
  {
    id: "16",
    name: "Performance Intelligence",
    reference: "PageSpeed Insights",
    status: "available",
    stages: ["analyze", "validate", "monitor"],
    summary:
      "Inspect Chromium samples, Lighthouse diagnostics and CrUX field metrics for eligible pages.",
    tools: [tool("performance", "Website Performance")],
  },
  {
    id: "17",
    name: "Accessibility Intelligence",
    reference: "Lighthouse / Sitebulb",
    status: "partial",
    stages: ["analyze", "validate"],
    summary:
      "Review crawl checks and Lighthouse accessibility findings. Full WCAG assessment is pending.",
    tools: [tool("performance", "Lighthouse accessibility"), tool("issues", "Crawl findings")],
  },
  {
    id: "18",
    name: "Structured Data Intelligence",
    reference: "Screaming Frog / Sitebulb",
    status: "partial",
    stages: ["analyze", "validate"],
    summary:
      "Inspect JSON-LD and syntax errors. Vocabulary and rich-result eligibility checks are pending.",
    tools: [tool("pages", "Structured data by page"), tool("issues", "Audit findings")],
  },
  {
    id: "19",
    name: "International SEO",
    reference: "Screaming Frog",
    status: "partial",
    stages: ["analyze", "validate", "monitor"],
    summary:
      "Review HTML hreflang, reciprocal declarations and observed changes. Header and sitemap hreflang are pending.",
    tools: [tool("pages", "Language declarations"), tool("issues", "Audit findings")],
  },
  {
    id: "20",
    name: "Local SEO Intelligence",
    reference: "Semrush / SE Ranking",
    status: "partial",
    stages: ["analyze", "monitor"],
    summary:
      "View imported local positions by coordinate. Profile, directory and review integrations are pending.",
    tools: [tool("local-rank", "Local Rank Tracker")],
  },
  {
    id: "21",
    name: "E-commerce SEO",
    reference: "Semrush / Conductor",
    status: "partial",
    stages: ["discover", "analyze", "monitor"],
    summary:
      "Monitor selected product elements with CSS extraction. Dedicated catalogue and feed diagnostics are pending.",
    tools: [tool("monitoring", "Monitor product elements")],
  },
  {
    id: "22",
    name: "GEO & AEO Intelligence",
    reference: "Semrush / Ahrefs / Surfer",
    status: "planned",
    stages: ["discover", "understand", "monitor"],
    summary: "Measure citations, answer presence and brand visibility in AI results.",
  },
  {
    id: "23",
    name: "Website Monitoring",
    reference: "ContentKing",
    status: "available",
    stages: ["monitor", "validate"],
    summary:
      "Schedule recurring audits, prioritise paths, collect observations and review recent in-app alerts.",
    tools: [tool("monitoring", "Website monitoring")],
  },
  {
    id: "24",
    name: "Change Intelligence",
    reference: "ContentKing",
    status: "available",
    stages: ["validate", "monitor", "learn"],
    summary: "Compare observed changes and review recorded page signals by crawl.",
    tools: [tool("monitoring", "Page history"), tool("audits", "Compare audits")],
  },
  {
    id: "25",
    name: "Log File Intelligence",
    reference: "Conductor",
    status: "planned",
    stages: ["discover", "analyze", "monitor"],
    summary: "Analyse server logs and distinguish search-engine, AI crawler and user traffic.",
  },
  {
    id: "26",
    name: "Traffic & Market Intelligence",
    reference: "Semrush",
    status: "partial",
    stages: ["analyze", "understand", "learn"],
    summary:
      "Review imported search traffic, sessions and channel data. Regional market and audience estimates are pending.",
    tools: [tool("acquisition", "Traffic Explorer"), tool("explorer", "Top pages")],
  },
  {
    id: "27",
    name: "Advertising Intelligence",
    reference: "Semrush / Ahrefs",
    status: "partial",
    stages: ["analyze", "monitor"],
    summary:
      "Review imported paid keywords, ad titles and destinations. Campaign integrations and ad indexes are pending.",
    tools: [tool("acquisition", "Paid Search")],
  },
  {
    id: "28",
    name: "Social & Brand Intelligence",
    reference: "Semrush",
    status: "planned",
    stages: ["discover", "analyze", "monitor"],
    summary: "Track brand mentions, social performance and publishing activity.",
  },
  {
    id: "29",
    name: "Reporting & Agency Management",
    reference: "SE Ranking",
    status: "partial",
    stages: ["prioritize", "execute", "validate", "learn"],
    summary:
      "Create reports, group websites and manage project tasks. White label, scheduled distribution and client portals are pending.",
    tools: [
      tool("reports", "Audit reports"),
      tool("report-builder", "Report Builder"),
      tool("portfolio", "Portfolio"),
      tool("seo-plan", "SEO plan"),
    ],
  },
  {
    id: "30",
    name: "Digital PR Intelligence",
    reference: "Semrush",
    status: "planned",
    stages: ["discover", "prioritize", "execute"],
    summary: "Discover editorial opportunities and track outreach and coverage.",
  },
];

export const platformComponents: CatalogEntry[] = [
  {
    name: "SearchAnvil Core",
    status: "available",
    summary: "Projects, organisations, company roles and site scope.",
    tools: [tool("websites", "Websites"), tool("portfolio", "Portfolio")],
  },
  {
    name: "SearchAnvil AI Engine",
    status: "partial",
    summary: "Local model for audit summaries, explanations and action plans.",
    tools: [tool("ai", "SearchAnvil AI")],
  },
  {
    name: "SearchAnvil Knowledge Base",
    status: "partial",
    summary:
      "Audit rules include explanations and recommendations. A dedicated knowledge retrieval engine is pending.",
    tools: [tool("issues", "Rule evidence")],
  },
  {
    name: "SearchAnvil Skills Engine",
    status: "partial",
    summary: "Predefined local AI workflows. Configurable skills and compositions are pending.",
    tools: [tool("ai", "AI workflows")],
  },
  {
    name: "SearchAnvil Data Engine",
    status: "available",
    summary: "Crawl and browser pipelines, PostgreSQL and locally imported research.",
    tools: [tool("audits", "Crawl data"), tool("research", "Research imports")],
  },
  {
    name: "SearchAnvil Rules Engine",
    status: "available",
    summary: "Versioned checks produce findings and evidence from recorded facts.",
    tools: [tool("issues", "Rule findings")],
  },
  {
    name: "Search Health Score",
    status: "available",
    summary: "Technical score with categories and historical comparisons.",
    tools: [tool("", "Search Health")],
  },
  {
    name: "Forge Priorities",
    status: "available",
    summary: "Rank issues by severity, scope, impact and effort.",
    tools: [tool("issues", "Forge Priorities")],
  },
  {
    name: "Forge Actions",
    status: "partial",
    summary:
      "Manage reviewed changes as SEO tasks. Authorised publishing integrations are pending.",
    tools: [tool("seo-plan", "SEO plan")],
  },
  {
    name: "Forge Automation",
    status: "partial",
    summary:
      "Recurring crawls, batch audits and adaptive timing. General workflow authoring is pending.",
    tools: [tool("monitoring", "Monitoring schedule"), tool("portfolio", "Batch audits")],
  },
  {
    name: "SearchAnvil API",
    status: "available",
    summary: "Authenticated REST endpoints scoped to organisations, projects and sites.",
  },
  {
    name: "SearchAnvil MCP",
    status: "planned",
    summary: "Expose selected capabilities to AI assistants through a dedicated MCP server.",
  },
];
