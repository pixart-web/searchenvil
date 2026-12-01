import { Injectable } from "@nestjs/common";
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
