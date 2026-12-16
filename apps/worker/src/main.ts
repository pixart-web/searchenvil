import { scheduleMonitoring } from "./monitoring/scheduler";
import {
  createTypedQueue,
  createTypedWorker,
  QUEUE_NAMES,
  type AuditJobData,
  type CrawlJobData,
  type PerformanceJobData,
} from "@searchanvil/queue";
import { runCrawl } from "@searchanvil/crawler";
import { createPlaywrightCollector } from "@searchanvil/performance";
import { prisma } from "@searchanvil/database";
import { INTERRUPTED, reconcileDesktopWork } from "./desktop-recovery";
import { logger } from "./logger";
import { processCrawlJob } from "./crawl/process-crawl-job";
import { processAuditJob } from "./audit/process-audit-job";
import { processPerformanceJob } from "./performance/process-performance-job";

const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6380";
const CONCURRENCY = Number(process.env.WORKER_CONCURRENCY ?? 5);
// Deliberately independent of, and much lower than, WORKER_CONCURRENCY — each
// performance job launches a real browser; see docs/PERFORMANCE.md for why
// this queue is bounded separately from crawl/audit.
const PERFORMANCE_CONCURRENCY = Number(process.env.PERFORMANCE_WORKER_CONCURRENCY ?? 1);
const desktop = process.env.SEARCHANVIL_DESKTOP_CAPABILITY !== undefined;
const CHROMIUM_EXECUTABLE_PATH = process.env.CHROMIUM_EXECUTABLE_PATH;

const auditQueue = createTypedQueue(QUEUE_NAMES.AUDIT, REDIS_URL);
const performanceQueue = createTypedQueue(QUEUE_NAMES.PERFORMANCE, REDIS_URL);

async function handleCrawlJob(job: { id?: string; data: CrawlJobData }): Promise<void> {
  if (
    desktop &&
    (await prisma.crawl.findUnique({ where: { id: job.data.crawlId } }))?.status !== "PENDING"
  )
    return;
  logger.info("processing crawl job", { jobId: job.id, crawlId: job.data.crawlId });
  await processCrawlJob(
    {
      prisma,
      runCrawl,
      enqueueAuditJob: async (crawlId) => {
        await auditQueue.add("audit", { crawlId }, desktop ? { jobId: crawlId } : undefined);
      },
      enqueuePerformanceJob: CHROMIUM_EXECUTABLE_PATH
        ? async (crawlId) => {
            await performanceQueue.add(
              "performance",
              { crawlId },
              desktop ? { jobId: crawlId } : undefined,
            );
          }
        : undefined,
    },
    job.data.crawlId,
  );
}

async function handleAuditJob(job: { id?: string; data: AuditJobData }): Promise<void> {
  if (
    desktop &&
    (await prisma.auditRun.findUnique({ where: { crawlId: job.data.crawlId } }))?.errorMessage ===
      INTERRUPTED
  )
    return;
  logger.info("processing audit job", { jobId: job.id, crawlId: job.data.crawlId });
  await processAuditJob({ prisma }, job.data.crawlId);
}

async function handlePerformanceJob(job: { id?: string; data: PerformanceJobData }): Promise<void> {
  if (
    desktop &&
    (await prisma.pagePerformance.findFirst({
      where: { page: { crawlId: job.data.crawlId }, errorMessage: INTERRUPTED },
      select: { id: true },
    }))
  )
    return;
  logger.info("processing performance job", { jobId: job.id, crawlId: job.data.crawlId });
  if (!CHROMIUM_EXECUTABLE_PATH) {
    logger.error("performance job skipped: CHROMIUM_EXECUTABLE_PATH not configured", {
      crawlId: job.data.crawlId,
    });
    return;
  }
  await processPerformanceJob(
    {
      prisma,
      collector: createPlaywrightCollector(CHROMIUM_EXECUTABLE_PATH),
      preserveRecordedSamples: desktop,
    },
    job.data.crawlId,
  );
}

async function start(): Promise<void> {
  const crawlQueue = createTypedQueue(QUEUE_NAMES.CRAWL, REDIS_URL);
  if (desktop) {
    await reconcileDesktopWork(prisma);
    const queued = await prisma.crawl.findMany({
      where: { status: "PENDING" },
      select: { id: true, config: true },
    });
    for (const { id, config } of queued) {
      const scheduledAt =
        config &&
        typeof config === "object" &&
        !Array.isArray(config) &&
        typeof config.scheduledAt === "string"
          ? Date.parse(config.scheduledAt)
          : NaN;
      await crawlQueue.add(
        "crawl",
        { crawlId: id },
        {
          jobId: id,
          delay: Number.isFinite(scheduledAt) ? Math.max(0, scheduledAt - Date.now()) : 0,
        },
      );
    }
  }
  const crawlWorker = createTypedWorker(QUEUE_NAMES.CRAWL, REDIS_URL, handleCrawlJob, {
    concurrency: CONCURRENCY,
  });
  const auditWorker = createTypedWorker(QUEUE_NAMES.AUDIT, REDIS_URL, handleAuditJob, {
    concurrency: CONCURRENCY,
  });
  const performanceWorker = createTypedWorker(
    QUEUE_NAMES.PERFORMANCE,
    REDIS_URL,
    handlePerformanceJob,
    {
      concurrency: PERFORMANCE_CONCURRENCY,
    },
  );

  crawlWorker.on("completed", (job) => {
    logger.info("crawl job completed", { jobId: job.id });
  });
  crawlWorker.on("failed", (job, error) => {
    logger.error("crawl job failed", { jobId: job?.id, error: error.message });
  });
  auditWorker.on("completed", (job) => {
    logger.info("audit job completed", { jobId: job.id });
  });
  auditWorker.on("failed", (job, error) => {
    logger.error("audit job failed", { jobId: job?.id, error: error.message });
  });
  performanceWorker.on("completed", (job) => {
    logger.info("performance job completed", { jobId: job.id });
  });
  performanceWorker.on("failed", (job, error) => {
    logger.error("performance job failed", { jobId: job?.id, error: error.message });
  });

  if (!CHROMIUM_EXECUTABLE_PATH) {
    logger.warn(
      "CHROMIUM_EXECUTABLE_PATH is not set — performance analysis is disabled for this worker instance (crawls/audits are unaffected). See docs/PERFORMANCE.md.",
    );
  }

  logger.info("worker started", {
    queues: [QUEUE_NAMES.CRAWL, QUEUE_NAMES.AUDIT, QUEUE_NAMES.PERFORMANCE],
    concurrency: CONCURRENCY,
    performanceConcurrency: PERFORMANCE_CONCURRENCY,
  });

  let monitoringTick: Promise<void> | undefined;
  const tick = () => {
    if (monitoringTick) return;
    monitoringTick = scheduleMonitoring(prisma, async (id) => {
      await crawlQueue.add("crawl", { crawlId: id }, { jobId: id });
    })
      .catch((error: unknown) => {
        logger.error("monitoring tick failed", {
          message: error instanceof Error ? error.message : String(error),
        });
      })
      .finally(() => {
        monitoringTick = undefined;
      });
  };
  const monitoringTimer = setInterval(tick, 60_000);
  monitoringTimer.unref();
  tick();

  async function shutdown(signal: string): Promise<void> {
    logger.info("shutting down", { signal });
    clearInterval(monitoringTimer);
    await monitoringTick;
    await Promise.all([
      crawlWorker.close(),
      auditWorker.close(),
      performanceWorker.close(),
      crawlQueue.close(),
      auditQueue.close(),
      performanceQueue.close(),
    ]);
    await prisma.$disconnect();
    process.exit(0);
  }

  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));

  await Promise.all([
    crawlWorker.waitUntilReady(),
    auditWorker.waitUntilReady(),
    performanceWorker.waitUntilReady(),
  ]);
  if (process.connected) process.send?.("ready");
}
void start().catch((error) => {
  logger.error("worker startup failed", {
    message: error instanceof Error ? error.message : String(error),
  });
  process.exit(1);
});
