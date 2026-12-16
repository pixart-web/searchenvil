import type { PrismaClient } from "@searchanvil/database";

const activeCrawl = ["PENDING", "DISCOVERING", "CRAWLING", "ANALYZING", "SCORING"] as const;
const minute = 60_000;

export async function scheduleMonitoring(
  prisma: PrismaClient,
  enqueue: (crawlId: string) => Promise<void>,
  now = new Date(),
): Promise<void> {
  const due = await prisma.siteMonitor.findMany({
    where: { enabled: true, nextRunAt: { lte: now }, dispatchCrawlId: null },
    orderBy: { nextRunAt: "asc" },
    take: 20,
  });
  for (const monitor of due) {
    await prisma.$transaction(async (tx) => {
      // The update claims this scheduled occurrence across concurrent workers.
      const claimed = await tx.siteMonitor.updateMany({
        where: {
          siteId: monitor.siteId,
          enabled: true,
          nextRunAt: monitor.nextRunAt,
          dispatchCrawlId: null,
        },
        data: { nextRunAt: new Date(now.getTime() + 5 * minute) },
      });
      if (!claimed.count) return;
      const active = await tx.crawl.findMany({
        where: { siteId: monitor.siteId, status: { in: [...activeCrawl] } },
        select: { status: true, config: true },
      });
      const hasImmediateRun = active.some(({ status, config }) => {
        if (status !== "PENDING" || !config || typeof config !== "object" || Array.isArray(config))
          return true;
        const scheduled =
          typeof config.scheduledAt === "string" ? Date.parse(config.scheduledAt) : NaN;
        return !Number.isFinite(scheduled) || scheduled <= now.getTime();
      });
      if (hasImmediateRun) return;

      const previous = await tx.crawl.findFirst({
        where: { siteId: monitor.siteId, status: { in: ["COMPLETED", "FAILED"] } },
        orderBy: { createdAt: "desc" },
        select: { status: true },
      });
      const interval =
        monitor.adaptive && previous?.status === "FAILED"
          ? Math.max(30, Math.floor(monitor.intervalMinutes / 2))
          : monitor.intervalMinutes;
      const crawl = await tx.crawl.create({
        data: {
          siteId: monitor.siteId,
          status: "PENDING",
          maxPages: monitor.maxPages,
          config: {
            monitor: true,
            priorityPaths: monitor.priorityPaths,
            cssSelectors: monitor.cssSelectors,
            sourceTerms: monitor.sourceTerms,
          },
        },
        select: { id: true },
      });
      await tx.siteMonitor.update({
        where: { siteId: monitor.siteId },
        data: { dispatchCrawlId: crawl.id, nextRunAt: new Date(now.getTime() + interval * minute) },
      });
    });
  }

  // The pending dispatch is durable if Redis is unavailable or the worker exits between writes.
  const pending = await prisma.siteMonitor.findMany({
    where: { dispatchCrawlId: { not: null } },
    orderBy: { updatedAt: "asc" },
    take: 20,
  });
  for (const monitor of pending) {
    const crawlId = monitor.dispatchCrawlId;
    if (!crawlId) continue;
    const crawl = await prisma.crawl.findUnique({
      where: { id: crawlId },
      select: { status: true },
    });
    if (crawl?.status === "PENDING") await enqueue(crawlId);
    await prisma.siteMonitor.updateMany({
      where: { siteId: monitor.siteId, dispatchCrawlId: crawlId },
      data: { dispatchCrawlId: null },
    });
  }
}
