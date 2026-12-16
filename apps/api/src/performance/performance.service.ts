import { isIP } from "node:net";
import { isBlockedAddress } from "@searchanvil/crawler";
import { collectGooglePerformance } from "./google-performance";
import type { PerformanceInsightsDto } from "./performance-insights.dto";
import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../common/prisma/prisma.service";
import { ProjectsService } from "../projects/projects.service";

/**
 * Performance is bounded/sampled by design (docs/PERFORMANCE.md) — a project
 * typically has a handful of PagePerformance rows, not one per crawled page.
 * This service surfaces exactly what was sampled; it never claims coverage
 * of the whole site.
 */
@Injectable()
export class PerformanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
  ) {}

  async insights(organizationId: string, projectId: string, input: PerformanceInsightsDto) {
    await this.projectsService.getOrThrow(organizationId, projectId);
    const site = await this.prisma.site.findFirst({
      where: { id: input.siteId, projectId }, select: { id: true, rootUrl: true },
    });
    if (!site) throw new NotFoundException("Website not found.");
    const root = new URL(site.rootUrl);
    const page = input.pageId ? await this.prisma.crawlPage.findFirst({
      where: { id: input.pageId, crawl: { siteId: site.id, status: "COMPLETED" } },
      select: { finalUrl: true },
    }) : null;
    if (input.pageId && !page) throw new NotFoundException("Page not found for this website.");
    const target = page ? new URL(page.finalUrl) : root;
    const host = target.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
    const publicHost = isIP(host) ? !isBlockedAddress(host) : host.includes(".") && !/\.(?:local|localhost|internal|test|invalid)$/.test(host);
    if (!publicHost || !["http:", "https:"].includes(target.protocol) || target.origin !== root.origin ||
        target.username || target.password) {
      throw new BadRequestException("Performance Insights requires a public URL on the selected website.");
    }
    target.search = "";
    target.hash = "";
    return collectGooglePerformance(target, input.device, input.apiKey ?? (process.env.GOOGLE_PERFORMANCE_API_KEY?.trim() || undefined));
  }

  async list(organizationId: string, projectId: string, siteId?: string) {
    await this.projectsService.getOrThrow(organizationId, projectId);
    const crawl = await this.findLatestCompletedCrawl(projectId, siteId);
    if (!crawl) {
      return { crawlId: null, totalPagesCrawled: 0, samples: [] };
    }

    const timing = await this.prisma.crawlPage.aggregate({
      where: { crawlId: crawl.id },
      _count: { _all: true, responseTimeMs: true },
      _avg: { responseTimeMs: true },
      _max: { responseTimeMs: true },
    });

    const samples = await this.prisma.pagePerformance.findMany({
      where: { page: { crawlId: crawl.id } },
      include: { page: { select: { id: true, normalizedUrl: true, title: true } } },
      orderBy: { analyzedAt: "desc" },
    });

    return {
      crawlId: crawl.id,
      totalPagesCrawled: timing._count._all,
      httpTiming: {
        samples: timing._count.responseTimeMs,
        meanMs: timing._avg.responseTimeMs,
        slowestMs: timing._max.responseTimeMs,
      },
      samples: samples.map((sample) => ({
        id: sample.id,
        status: sample.status,
        ttfbMs: sample.ttfbMs,
        domContentLoadedMs: sample.domContentLoadedMs,
        loadTimeMs: sample.loadTimeMs,
        lcpMs: sample.lcpMs,
        cls: sample.cls,
        errorMessage: sample.errorMessage,
        analyzedAt: sample.analyzedAt,
        page: sample.page,
      })),
    };
  }

  private async findLatestCompletedCrawl(projectId: string, siteId?: string) {
    const site = await this.prisma.site.findFirst({
      where: { projectId, id: siteId },
      orderBy: { createdAt: "asc" },
    });
    if (!site) return null;

    return this.prisma.crawl.findFirst({
      where: { siteId: site.id, status: "COMPLETED" },
      orderBy: { createdAt: "desc" },
    });
  }
}
