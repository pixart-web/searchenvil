ALTER TABLE "crawls" ADD COLUMN "robotsFingerprint" TEXT;

CREATE TABLE "site_monitors" (
    "siteId" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "intervalMinutes" INTEGER NOT NULL DEFAULT 1440,
    "adaptive" BOOLEAN NOT NULL DEFAULT true,
    "maxPages" INTEGER NOT NULL DEFAULT 100,
    "priorityPaths" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "cssSelectors" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "sourceTerms" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "nextRunAt" TIMESTAMP(3),
    "dispatchCrawlId" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "site_monitors_pkey" PRIMARY KEY ("siteId"),
    CONSTRAINT "site_monitors_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "sites"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "site_monitors_interval_check" CHECK ("intervalMinutes" BETWEEN 60 AND 10080),
    CONSTRAINT "site_monitors_max_pages_check" CHECK ("maxPages" BETWEEN 1 AND 1000)
);

CREATE INDEX "site_monitors_enabled_nextRunAt_idx" ON "site_monitors"("enabled", "nextRunAt");
CREATE INDEX "site_monitors_dispatchCrawlId_idx" ON "site_monitors"("dispatchCrawlId");
