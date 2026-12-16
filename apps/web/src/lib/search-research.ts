export interface SearchObservation {
  keyword: string;
  domain: string;
  date: string;
  location: string;
  device: "desktop" | "mobile" | "tablet";
  engine: string;
  position: number;
  url?: string;
  features?: string[];
  volume?: number;
  difficulty?: number;
  cpc?: number;
  currency?: string;
  intent?: string;
  clicks?: number;
  impressions?: number;
  trafficPotential?: number;
  estimatedVisits?: number;
}

export interface BacklinkObservation {
  sourceUrl: string;
  targetUrl: string;
  anchor?: string;
  nofollow?: boolean;
  status?: number;
  targetStatus?: number;
  observedOn?: string;
  state?: "present" | "lost";
}

export interface PaidObservation {
  date: string;
  keyword: string;
  landingUrl: string;
  adTitle?: string;
  impressions?: number;
  clicks?: number;
}

export interface TrafficObservation {
  date: string;
  channel: string;
  sessions: number;
  source?: string;
  pageUrl?: string;
}

export interface LocalRankObservation {
  keyword: string;
  date: string;
  latitude: number;
  longitude: number;
  position: number | null;
}

export interface ResearchDataset {
  version: 1;
  source: string;
  searches: SearchObservation[];
  backlinks: BacklinkObservation[];
  paid?: PaidObservation[];
  localRanks?: LocalRankObservation[];
  traffic?: TrafficObservation[];
}

export const emptyResearch: ResearchDataset = {
  version: 1,
  source: "",
  searches: [],
  backlinks: [],
};

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Expected an object.");
  return value as Record<string, unknown>;
}

function label(value: unknown, max = 200): string {
  if (typeof value !== "string" || !value.trim() || value.length > max)
    throw new Error("Invalid text field.");
  return value.trim();
}

function number(value: unknown, min: number, max: number, integer = true): number {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isInteger(value))
  ) {
    throw new Error("Invalid numeric field.");
  }
  return value;
}

function url(value: unknown): string {
  const parsed = new URL(label(value, 2048));
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password)
    throw new Error("Expected a public-facing HTTP or HTTPS URL without credentials.");
  parsed.hash = "";
  return parsed.href;
}

function list(value: unknown, max: number): unknown[] {
  if (!Array.isArray(value) || value.length > max)
    throw new Error(`Expected an array with at most ${max} entries.`);
  return value;
}

export function domainOf(value: string): string {
  return new URL(value).hostname.replace(/^www\./, "").toLowerCase();
}

function dateLabel(value: unknown): string {
  const date = label(value, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date)
    throw new Error("Use a valid YYYY-MM-DD date.");
  return date;
}

function parseSearch(value: unknown): SearchObservation {
  const row = object(value);
  const domain = label(row.domain, 253)
    .toLowerCase()
    .replace(/^www\./, "");
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]+$/.test(domain))
    throw new Error("Invalid domain.");
  const date = dateLabel(row.date);
  const device = row.device;
  if (device !== "desktop" && device !== "mobile" && device !== "tablet")
    throw new Error("Invalid device.");
  const pageUrl = row.url === undefined ? undefined : url(row.url);
  if (pageUrl && domainOf(pageUrl) !== domain)
    throw new Error("The result URL must match its domain.");
  const cpc = row.cpc === undefined ? undefined : number(row.cpc, 0, 1_000_000, false);
  const currency = row.currency === undefined ? undefined : label(row.currency, 3).toUpperCase();
  if (cpc !== undefined && (!currency || !/^[A-Z]{3}$/.test(currency)))
    throw new Error("CPC requires a three-letter currency.");
  return {
    keyword: label(row.keyword),
    domain,
    date,
    device,
    location: label(row.location, 80).toLowerCase(),
    engine: label(row.engine, 40).toLowerCase(),
    position: number(row.position, 1, 1000),
    url: pageUrl,
    features:
      row.features === undefined
        ? undefined
        : list(row.features, 30).map((feature) => label(feature, 80)),
    volume: row.volume === undefined ? undefined : number(row.volume, 0, 1_000_000_000),
    difficulty: row.difficulty === undefined ? undefined : number(row.difficulty, 0, 100, false),
    cpc,
    currency,
    intent: row.intent === undefined ? undefined : label(row.intent, 80),
    clicks: row.clicks === undefined ? undefined : number(row.clicks, 0, 1_000_000_000),
    impressions:
      row.impressions === undefined ? undefined : number(row.impressions, 0, 1_000_000_000),
    estimatedVisits:
      row.estimatedVisits === undefined ? undefined : number(row.estimatedVisits, 0, 1_000_000_000),
    trafficPotential:
      row.trafficPotential === undefined
        ? undefined
        : number(row.trafficPotential, 0, 1_000_000_000),
  };
}

function parseBacklink(value: unknown): BacklinkObservation {
  const row = object(value);
  if (row.nofollow !== undefined && typeof row.nofollow !== "boolean")
    throw new Error("nofollow must be true or false.");
  const state = row.state;
  if (state !== undefined && state !== "present" && state !== "lost")
    throw new Error("Link state must be present or lost.");
  if (state && row.observedOn === undefined)
    throw new Error("A link state requires an observation date.");
  return {
    sourceUrl: url(row.sourceUrl),
    targetUrl: url(row.targetUrl),
    anchor:
      row.anchor === undefined
        ? undefined
        : typeof row.anchor === "string" && !row.anchor.trim()
          ? ""
          : label(row.anchor),
    nofollow: row.nofollow,
    status: row.status === undefined ? undefined : number(row.status, 100, 599),
    targetStatus: row.targetStatus === undefined ? undefined : number(row.targetStatus, 100, 599),
    observedOn: row.observedOn === undefined ? undefined : dateLabel(row.observedOn),
    state,
  };
}

function parsePaid(value: unknown): PaidObservation {
  const row = object(value);
  return {
    date: dateLabel(row.date),
    keyword: label(row.keyword),
    landingUrl: url(row.landingUrl),
    adTitle: row.adTitle === undefined ? undefined : label(row.adTitle),
    impressions:
      row.impressions === undefined ? undefined : number(row.impressions, 0, 1_000_000_000),
    clicks: row.clicks === undefined ? undefined : number(row.clicks, 0, 1_000_000_000),
  };
}

function parseTraffic(value: unknown): TrafficObservation {
  const row = object(value);
  return {
    date: dateLabel(row.date),
    channel: label(row.channel, 80).toLowerCase(),
    sessions: number(row.sessions, 0, 1_000_000_000),
    source: row.source === undefined ? undefined : label(row.source),
    pageUrl: row.pageUrl === undefined ? undefined : url(row.pageUrl),
  };
}

function parseLocalRank(value: unknown): LocalRankObservation {
  const row = object(value);
  return {
    keyword: label(row.keyword),
    date: dateLabel(row.date),
    latitude: number(row.latitude, -90, 90, false),
    longitude: number(row.longitude, -180, 180, false),
    position: row.position === null ? null : number(row.position, 1, 1000),
  };
}

function parseRows<T>(value: unknown, field: string, parse: (row: unknown) => T): T[] {
  return list(value, 10000).map((row, index) => {
    try {
      return parse(row);
    } catch (error) {
      throw new Error(
        `${field}, row ${index + 1}. ${error instanceof Error ? error.message : "Invalid value."}`,
      );
    }
  });
}

export function parseResearch(text: string): ResearchDataset {
  if (text.length > 2_000_000) throw new Error("Use a JSON file smaller than 2 MB.");
  const data = object(JSON.parse(text));
  if (data.version !== 1) throw new Error("Expected dataset version 1.");
  const searches = parseRows(data.searches, "Searches", parseSearch);
  const backlinks = parseRows(data.backlinks, "Backlinks", parseBacklink);
  const paid = data.paid === undefined ? undefined : parseRows(data.paid, "Paid search", parsePaid);
  const traffic =
    data.traffic === undefined ? undefined : parseRows(data.traffic, "Traffic", parseTraffic);
  const localRanks =
    data.localRanks === undefined
      ? undefined
      : parseRows(data.localRanks, "Local ranks", parseLocalRank);
  if (localRanks) {
    const points = new Set(
      localRanks.map((row) =>
        JSON.stringify([row.keyword.toLowerCase(), row.date, row.latitude, row.longitude]),
      ),
    );
    if (points.size !== localRanks.length)
      throw new Error("Duplicate local rank point for the same query and date.");
  }
  if (
    !searches.length &&
    !backlinks.length &&
    !paid?.length &&
    !traffic?.length &&
    !localRanks?.length
  )
    throw new Error("Add at least one observation.");
  const keys = new Set<string>();
  for (const row of searches) {
    const key = JSON.stringify([
      row.keyword.toLowerCase(),
      row.domain,
      row.date,
      row.engine,
      row.location,
      row.device,
      row.position,
      row.url ?? "",
    ]);
    if (keys.has(key)) throw new Error("The dataset contains a duplicate search observation.");
    keys.add(key);
  }
  return { version: 1, source: label(data.source), searches, backlinks, paid, traffic, localRanks };
}

export function searchCoverage(rows: SearchObservation[], domain: string, competitor: string) {
  const date = rows.reduce((latest, row) => (row.date > latest ? row.date : latest), "");
  const snapshot = rows.filter((row) => row.date === date);
  const byDomain = (value: string) => snapshot.filter((row) => row.domain === value);
  const own = byDomain(domain);
  const compared = byDomain(competitor);
  const comparable = own.length > 0 && compared.length > 0;
  const ranked = new Set(own.map((row) => row.keyword.toLowerCase()));
  const opportunities = new Map<string, SearchObservation>();
  for (const row of comparable ? compared : []) {
    const key = row.keyword.toLowerCase();
    if (
      !ranked.has(key) &&
      (!opportunities.has(key) || row.position < (opportunities.get(key)?.position ?? Infinity))
    ) {
      opportunities.set(key, row);
    }
  }
  return {
    date,
    snapshot,
    own,
    comparable,
    opportunities: [...opportunities.values()].sort((a, b) => a.position - b.position),
  };
}

export function backlinkCoverage(rows: BacklinkObservation[], domain: string, competitor: string) {
  const profile = new Map<string, BacklinkObservation[]>();
  const rivals = new Set<string>();
  const seen = new Set<string>();
  for (const row of latestBacklinks(rows)) {
    if (row.state === "lost") continue;
    const source = domainOf(row.sourceUrl);
    const target = domainOf(row.targetUrl);
    if (source === target) continue;
    if (target === competitor) rivals.add(source);
    if (target !== domain) continue;
    const key = JSON.stringify([row.sourceUrl, row.targetUrl, row.anchor ?? ""]);
    if (seen.has(key)) continue;
    seen.add(key);
    const group = profile.get(source) ?? [];
    group.push(row);
    profile.set(source, group);
  }
  return { profile, gap: [...rivals].filter((source) => !profile.has(source)).sort() };
}

export function editorialCheck(text: string, keyword: string) {
  const words = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  const query = keyword.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const normalized = words.map((word) => word.toLowerCase());
  let mentions = 0;
  if (query.length) {
    for (let index = 0; index <= normalized.length - query.length; index += 1) {
      if (query.every((word, offset) => word === normalized[index + offset])) mentions += 1;
    }
  }
  return { words: words.length, mentions, headings: (text.match(/^#{1,6}\s+\S/gm) ?? []).length };
}

export function positionMovement(rows: SearchObservation[]) {
  const dates = [...new Set(rows.map((row) => row.date))].sort().reverse().slice(0, 2);
  const [current, previous] = dates;
  if (!current || !previous) return { current, previous, changes: [], average: undefined };
  const best = (date: string) => {
    const positions = new Map<string, SearchObservation>();
    for (const row of rows) {
      if (row.date !== date) continue;
      const key = JSON.stringify([row.domain, row.keyword.toLowerCase()]);
      if (row.position < (positions.get(key)?.position ?? Infinity)) positions.set(key, row);
    }
    return positions;
  };
  const earlier = best(previous);
  const changes = [...best(current)]
    .flatMap(([key, row]) => {
      const baseline = earlier.get(key);
      return baseline
        ? [{ row, previous: baseline.position, change: baseline.position - row.position }]
        : [];
    })
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  const average = changes.length
    ? changes.reduce((sum, item) => sum + Math.abs(item.change), 0) / changes.length
    : undefined;
  return { current, previous, changes, average };
}

function linkKey(row: BacklinkObservation) {
  return JSON.stringify([row.sourceUrl, row.targetUrl, row.anchor ?? ""]);
}

export function latestBacklinks(rows: BacklinkObservation[]) {
  const latest = new Map<string, BacklinkObservation>();
  for (const row of rows) {
    const key = linkKey(row);
    const previous = latest.get(key);
    if (!previous || (row.observedOn ?? "") >= (previous.observedOn ?? "")) latest.set(key, row);
  }
  return [...latest.values()];
}

export function linkChanges(rows: BacklinkObservation[], domain: string) {
  const groups = new Map<string, BacklinkObservation[]>();
  for (const row of rows) {
    if (
      !row.state ||
      !row.observedOn ||
      domainOf(row.targetUrl) !== domain ||
      domainOf(row.sourceUrl) === domain
    )
      continue;
    const key = linkKey(row);
    const history = groups.get(key) ?? [];
    history.push(row);
    groups.set(key, history);
  }
  return [...groups.values()]
    .flatMap((history) => {
      const sorted = history.sort((a, b) => (a.observedOn ?? "").localeCompare(b.observedOn ?? ""));
      return sorted.flatMap((row, index) => {
        if (row.state === sorted[index - 1]?.state) return [];
        return [
          { row, change: row.state === "lost" ? "Lost" : index ? "Recovered" : "First observed" },
        ];
      });
    })
    .sort((a, b) => (b.row.observedOn ?? "").localeCompare(a.row.observedOn ?? ""));
}

export function commonReferrers(rows: BacklinkObservation[], domain: string) {
  const active = latestBacklinks(rows).filter((row) => row.state !== "lost");
  const own = new Set(
    active
      .filter((row) => domainOf(row.targetUrl) === domain)
      .map((row) => domainOf(row.sourceUrl)),
  );
  const rivals = new Map<string, Set<string>>();
  for (const row of active) {
    const source = domainOf(row.sourceUrl);
    const target = domainOf(row.targetUrl);
    if (target === domain || source === target || own.has(source)) continue;
    const group = rivals.get(source) ?? new Set<string>();
    group.add(target);
    rivals.set(source, group);
  }
  return [...rivals]
    .filter(([, domains]) => domains.size > 1)
    .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]));
}

export function organicCompetitors(
  snapshot: SearchObservation[],
  own: SearchObservation[],
  domain: string,
) {
  const queries = new Set(own.map((row) => row.keyword.toLowerCase()));
  const rivals = new Map<string, Set<string>>();
  for (const row of snapshot) {
    const query = row.keyword.toLowerCase();
    if (row.domain === domain || !queries.has(query)) continue;
    const shared = rivals.get(row.domain) ?? new Set<string>();
    shared.add(query);
    rivals.set(row.domain, shared);
  }
  return [...rivals].sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]));
}

const clusterStopWords = new Set(
  "a an and as at by for from in is of on or the to with de do da dos das e em o os ou para por um uma".split(
    " ",
  ),
);

export function thematicClusters(keywords: string[]) {
  const groups = new Map<string, Set<string>>();
  for (const keyword of new Set(keywords.map((value) => value.toLowerCase()))) {
    const terms = new Set(keyword.match(/[\p{L}\p{N}]{3,}/gu) ?? []);
    for (const term of terms) {
      if (clusterStopWords.has(term)) continue;
      const group = groups.get(term) ?? new Set<string>();
      group.add(keyword);
      groups.set(term, group);
    }
  }
  return [...groups]
    .filter(([, members]) => members.size > 1)
    .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]));
}

export function compareDevicePositions(rows: SearchObservation[]) {
  const pairs = new Map<
    string,
    {
      keyword: string;
      domain: string;
      date: string;
      engine: string;
      location: string;
      desktop?: number;
      mobile?: number;
    }
  >();
  for (const row of rows) {
    if (row.device === "tablet") continue;
    const key = JSON.stringify([
      row.keyword.toLowerCase(),
      row.domain,
      row.date,
      row.engine,
      row.location,
    ]);
    const entry = pairs.get(key) ?? {
      keyword: row.keyword,
      domain: row.domain,
      date: row.date,
      engine: row.engine,
      location: row.location,
    };
    entry[row.device] = Math.min(row.position, entry[row.device] ?? Infinity);
    pairs.set(key, entry);
  }
  return [...pairs.values()]
    .filter((row) => row.desktop !== undefined && row.mobile !== undefined)
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        a.keyword.localeCompare(b.keyword) ||
        a.domain.localeCompare(b.domain),
    );
}
