import { validExtractionSelector } from "@searchanvil/crawler";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsString,
  MinLength,
  Matches,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { normalizeUrl } from "@searchanvil/shared";
import { OrgRolesGuard } from "../auth/guards/org-roles.guard";
import { RequireRole } from "../auth/decorators/require-role.decorator";
import { PrismaService } from "../common/prisma/prisma.service";
import { SitesService } from "./sites.service";
import { comparePageChanges, pageChangeSelection } from "../crawls/page-changes";

class MonitorDto {
  @IsBoolean()
  enabled!: boolean;

  @IsInt()
  @Min(60)
  @Max(10080)
  intervalMinutes!: number;

  @IsInt()
  @Min(1)
  @Max(1000)
  maxPages!: number;

  @IsBoolean()
  adaptive!: boolean;

  @IsArray()
  @ArrayMaxSize(20)
  @Matches(/^\/(?!\/)[^\s#\\]*$/, { each: true })
  @MaxLength(256, { each: true })
  priorityPaths!: string[];

  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(120, { each: true })
  cssSelectors!: string[];

  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MinLength(1, { each: true })
  @MaxLength(120, { each: true })
  sourceTerms!: string[];
}

class HistoryDto {
  @IsString()
  @MaxLength(2048)
  url!: string;
}

@Controller("organizations/:organizationId/projects/:projectId/sites/:siteId/monitoring")
@UseGuards(OrgRolesGuard)
@RequireRole("MEMBER")
export class SiteMonitoringController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sites: SitesService,
  ) {}

  @Put()
  async configure(
    @Param("organizationId") org: string,
    @Param("projectId") project: string,
    @Param("siteId") siteId: string,
    @Body() input: MonitorDto,
  ) {
    await this.sites.getOrThrow(org, project, siteId);
    const paths = [...new Set(input.priorityPaths)];
    if (paths.length > input.maxPages)
      throw new BadRequestException("Priority paths exceed the crawl page limit.");
    if (input.cssSelectors.some((selector) => !validExtractionSelector(selector))) {
      throw new BadRequestException("Use simple CSS selectors for monitored elements.");
    }
    const data = {
      enabled: input.enabled,
      adaptive: input.adaptive,
      intervalMinutes: input.intervalMinutes,
      maxPages: input.maxPages,
      priorityPaths: paths,
      cssSelectors: input.cssSelectors,
      sourceTerms: input.sourceTerms,
      nextRunAt: input.enabled ? new Date() : null,
    };
    return this.prisma.siteMonitor.upsert({
      where: { siteId },
      create: { siteId, ...data },
      update: data,
    });
  }

  @Get()
  async overview(
    @Param("organizationId") org: string,
    @Param("projectId") project: string,
    @Param("siteId") siteId: string,
  ) {
    await this.sites.getOrThrow(org, project, siteId);
    const [settings, recent, completed] = await Promise.all([
      this.prisma.siteMonitor.findUnique({ where: { siteId } }),
      this.prisma.crawl.findMany({
        where: { siteId },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          id: true,
          status: true,
          finishedAt: true,
          createdAt: true,
          errorMessage: true,
          pagesCrawled: true,
        },
      }),
      this.prisma.crawl.findMany({
        where: { siteId, status: "COMPLETED" },
        orderBy: { createdAt: "desc" },
        take: 2,
        select: { id: true, robotsTxtFound: true, robotsFingerprint: true, sitemapUrls: true },
      }),
    ]);
    const alerts = recent
      .filter((run) => run.status === "FAILED")
      .map((run) => ({
        crawlId: run.id,
        kind: "Crawl failed",
        detail: run.errorMessage ?? "The crawl failed.",
      }));
    const [latest, previous] = completed;
    if (latest && previous) {
      const byCrawl = (crawlId: string) =>
        this.prisma.crawlPage.findMany({
          where: { crawlId },
          select: { normalizedUrl: true, ...pageChangeSelection },
          orderBy: { normalizedUrl: "asc" },
        });
      const [currentPages, previousPages] = await Promise.all([
        byCrawl(latest.id),
        byCrawl(previous.id),
      ]);
      const baseline = new Map(previousPages.map((page) => [page.normalizedUrl, page]));
      const seen = new Set(currentPages.map((page) => page.normalizedUrl));
      const added = currentPages.filter((page) => !baseline.has(page.normalizedUrl)).length;
      const absent = previousPages.filter((page) => !seen.has(page.normalizedUrl)).length;
      const notify = (kind: string, detail: string) =>
        alerts.push({ crawlId: latest.id, kind, detail });
      if (added)
        notify("Newly observed URLs", `${added} pages appeared in the latest completed crawl.`);
      if (absent)
        notify(
          "URLs absent from latest crawl",
          `${absent} previous URLs are absent from this crawl sample.`,
        );
      const changed = currentPages.flatMap((page) => {
        const original = baseline.get(page.normalizedUrl);
        const changes = original ? comparePageChanges(original, page) : [];
        return changes.length ? [{ url: page.normalizedUrl, changes }] : [];
      });
      if (changed.length)
        notify(
          "Page signals changed",
          `${changed.length} matched pages changed. Open crawl comparison or page history for evidence.`,
        );
      for (const page of changed
        .filter(({ changes }) =>
          changes.some(
            ({ field, after }) =>
              field === "HTTP status" && typeof after === "number" && after >= 400,
          ),
        )
        .slice(0, 10)) {
        notify("New HTTP error", page.url);
      }
      if (
        latest.robotsTxtFound !== previous.robotsTxtFound ||
        (latest.robotsFingerprint &&
          previous.robotsFingerprint &&
          latest.robotsFingerprint !== previous.robotsFingerprint)
      ) {
        notify(
          "Robots.txt observation changed",
          "The availability or content fingerprint differs between these crawls.",
        );
      }
      const sitemapKeys = (value: unknown) =>
        Array.isArray(value) ? JSON.stringify([...value].sort()) : undefined;
      if (sitemapKeys(latest.sitemapUrls) !== sitemapKeys(previous.sitemapUrls)) {
        notify(
          "Sitemap URL observations changed",
          "The set of page URLs collected from sitemaps differs.",
        );
      }
    }
    return { settings, recent, alerts };
  }

  @Get("history")
  async history(
    @Param("organizationId") org: string,
    @Param("projectId") project: string,
    @Param("siteId") siteId: string,
    @Query() input: HistoryDto,
  ) {
    const site = await this.sites.getOrThrow(org, project, siteId);
    let url: string;
    try {
      const origin = new URL(site.rootUrl).origin;
      const target = new URL(input.url, origin);
      if (target.origin !== origin || target.username || target.password) throw new Error();
      url = normalizeUrl(target.href);
    } catch {
      throw new BadRequestException("Enter a page URL from the selected website.");
    }

    const crawls = await this.prisma.crawl.findMany({
      where: { siteId, status: "COMPLETED" },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, finishedAt: true, robotsFingerprint: true },
    });
    const pages = await this.prisma.crawlPage.findMany({
      where: { crawlId: { in: crawls.map(({ id }) => id) }, normalizedUrl: url },
      select: {
        id: true,
        crawlId: true,
        ...pageChangeSelection,
        performance: { select: { rendered: true } },
      },
    });
    const byId = new Map(pages.map((page) => [page.crawlId, page]));
    const history = crawls.flatMap((crawl) => {
      const page = byId.get(crawl.id);
      if (!page) return [];
      const diagnostics = page.htmlDiagnostics;
      const facts =
        diagnostics && typeof diagnostics === "object" && !Array.isArray(diagnostics)
          ? diagnostics
          : {};
      return [
        {
          crawlId: crawl.id,
          pageId: page.id,
          observedAt: crawl.finishedAt,
          statusCode: page.statusCode,
          finalUrl: page.finalUrl,
          title: page.title,
          metaDescription: page.metaDescription,
          canonicalUrl: page.canonicalUrl,
          isIndexable: page.isIndexable,
          headers: facts.responseHeaders ?? null,
          custom: facts.custom ?? null,
          rendered: page.performance?.rendered ?? null,
          robotsFingerprint: crawl.robotsFingerprint,
        },
      ];
    });
    return { url, history };
  }
}
