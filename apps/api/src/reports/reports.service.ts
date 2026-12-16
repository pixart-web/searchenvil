import { sitemapExport } from "./sitemap-export";
import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";
import { ProjectsService } from "../projects/projects.service";

/**
 * A Report is a deterministic, shareable snapshot of one crawl's Search
 * Health and issues — built entirely from already-stored AuditScore/
 * AuditIssue rows, same "no generated narrative" principle as Crawl
 * Comparison (docs/progress/PHASE-13.md). Scoped to the project's primary
 * site, same convention as Overview/Issues/Pages/Performance.
 */
@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
  ) {}

  async list(organizationId: string, projectId: string, siteId?: string) {
    await this.projectsService.getOrThrow(organizationId, projectId);
    const site = await this.findSite(projectId, siteId);
    if (!site) return [];

    // Capped — a site accumulates one crawl per audit run indefinitely, so this list otherwise
    // grows unbounded over a project's lifetime. The 50 most recent completed, scored crawls is
    // far more report history than anyone reasonably needs to browse from a single list.
    const crawls = await this.prisma.crawl.findMany({
      where: { siteId: site.id, status: "COMPLETED", auditRun: { score: { isNot: null } } },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { auditRun: { include: { score: true } } },
    });

    return crawls
      .filter((crawl) => crawl.auditRun?.score)
      .map((crawl) => ({
        crawlId: crawl.id,
        finishedAt: crawl.finishedAt,
        pagesCrawled: crawl.pagesCrawled,
        overallScore: crawl.auditRun!.score!.overallScore,
      }));
  }

  async get(organizationId: string, projectId: string, crawlId: string) {
    await this.projectsService.getOrThrow(organizationId, projectId);
    const crawl = await this.prisma.crawl.findFirst({
      where: { id: crawlId, site: { projectId } },
      include: { site: true, auditRun: { include: { score: true, issues: { include: { rule: true } } } } },
    });
    if (!crawl || !crawl.auditRun?.score) {
      throw new NotFoundException("Report not found.");
    }

    const site = crawl.site;
    const previousCrawl = await this.prisma.crawl.findFirst({
      where: { siteId: site.id, status: "COMPLETED", auditRun: { score: { isNot: null } }, createdAt: { lt: crawl.createdAt } },
      orderBy: { createdAt: "desc" },
      include: { auditRun: { include: { score: true } } },
    });

    const issues = crawl.auditRun.issues
      .map((issue) => ({
        ruleKey: issue.rule.ruleKey,
        category: issue.rule.category,
        title: issue.title,
        summary: issue.summary,
        severity: issue.severity,
        impact: issue.impact,
        effort: issue.effort,
        affectedPageCount: issue.affectedPageCount,
        priorityScore: issue.priorityScore,
        recommendation: issue.rule.recommendation,
      }))
      .sort((a, b) => b.priorityScore - a.priorityScore);

    return {
      site: { id: site.id, displayName: site.displayName, rootUrl: site.rootUrl },
      crawl: {
        id: crawl.id,
        startedAt: crawl.startedAt,
        finishedAt: crawl.finishedAt,
        pagesCrawled: crawl.pagesCrawled,
      },
      score: {
        overallScore: crawl.auditRun.score.overallScore,
        categoryScores: crawl.auditRun.score.categoryScores,
      },
      previousCrawl:
        previousCrawl?.auditRun?.score
          ? {
              id: previousCrawl.id,
              finishedAt: previousCrawl.finishedAt,
              overallScore: previousCrawl.auditRun.score.overallScore,
            }
          : null,
      scoreDelta: previousCrawl?.auditRun?.score
        ? crawl.auditRun.score.overallScore - previousCrawl.auditRun.score.overallScore
        : null,
      issues,
    };
  }

  async sitemap(organizationId: string, projectId: string, crawlId: string) {
    await this.projectsService.getOrThrow(organizationId, projectId);
    const crawl = await this.prisma.crawl.findFirst({
      where: { id: crawlId, status: "COMPLETED", site: { projectId } },
      select: { site: { select: { rootUrl: true } } },
    });
    if (!crawl) throw new NotFoundException("Completed crawl not found.");
    const pages = await this.prisma.crawlPage.findMany({
      where: { crawlId, statusCode: 200, isIndexable: true, contentType: { startsWith: "text/html", mode: "insensitive" } },
      select: { finalUrl: true, canonicalUrl: true },
    });
    return sitemapExport(crawl.site.rootUrl, pages);
  }

  private async findSite(projectId: string, siteId?: string) {
    return this.prisma.site.findFirst({ where: { projectId, id: siteId }, orderBy: { createdAt: "asc" } });
  }
}
