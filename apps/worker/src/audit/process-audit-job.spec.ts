import { afterAll, afterEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { prisma } from "@searchanvil/database";
import type { SiteInput } from "@searchanvil/audit-engine";
import { processAuditJob } from "./process-audit-job";

async function seedCompletedCrawl(): Promise<{ crawlId: string; cleanup: () => Promise<void> }> {
  const suffix = randomUUID();
  const user = await prisma.user.create({
    data: { email: `audit-test-${suffix}@searchanvil.test`, name: "Audit Test", passwordHash: "x" },
  });
  const org = await prisma.organization.create({
    data: {
      name: `Audit Test Org ${suffix}`,
      slug: `audit-test-org-${suffix}`,
      members: { create: { userId: user.id, role: "OWNER" } },
    },
  });
  const project = await prisma.project.create({
    data: { organizationId: org.id, name: "Audit Test Project" },
  });
  const site = await prisma.site.create({
    data: {
      projectId: project.id,
      displayName: "Test Site",
      rootUrl: `https://audit-${suffix}.example.com`,
    },
  });
  const crawl = await prisma.crawl.create({
    data: { siteId: site.id, status: "COMPLETED", config: {}, maxPages: 200, maxDepth: 5 },
  });

  return {
    crawlId: crawl.id,
    cleanup: async () => {
      await prisma.organization.delete({ where: { id: org.id } });
    },
  };
}

describe("processAuditJob", () => {
  const cleanups: (() => Promise<void>)[] = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      const cleanup = cleanups.pop();
      await cleanup?.();
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it.each([
    ["broken-internal-link", 1],
    ["broken-internal-link", 2],
    ["internal-link-to-redirect", 1],
    ["internal-link-to-redirect", 2],
  ])("retains %s evidence for %i distinct affected pages", async (ruleKey, sourceCount) => {
    const isBroken = ruleKey === "broken-internal-link";
    const { crawlId, cleanup } = await seedCompletedCrawl();
    cleanups.push(cleanup);
    const [source, first, second, secondarySource] = await Promise.all(
      ["/", "/first", "/second", "/secondary"].map((pathname, index) => {
        const url = "https://example.com" + pathname;
        return prisma.crawlPage.create({
          data: {
            crawlId,
            requestedUrl: url,
            normalizedUrl: url,
            finalUrl: url,
            statusCode: isBroken && (index === 1 || index === 2) ? 404 : 200,
          },
        });
      }),
    );
    const site: SiteInput = {
      robotsTxtFound: true,
      sitemapUrls: [],
      pages: [source!, first!, second!, secondarySource!].map((page) => ({
        id: page.id,
        url: page.finalUrl,
        statusCode: page.statusCode ?? undefined,
        contentType: "text/html",
        title: "Example",
        metaDescription: undefined,
        canonicalUrl: undefined,
        metaRobots: undefined,
        xRobotsTag: undefined,
        language: undefined,
        wordCount: undefined,
        fetchError: undefined,
        performance: undefined,
        headings: [],
        images: [],
        structuredData: [],
        redirectChain:
          !isBroken && (page.id === first!.id || page.id === second!.id)
            ? [page.finalUrl + "/redirect"]
            : [],
        depth: 0,
        isIndexable: true,
        outboundLinks:
          page.id === source!.id || (sourceCount === 2 && page.id === secondarySource!.id)
            ? (page.id === source!.id ? [first!, second!] : [first!]).map((target) => ({
                targetPageId: target.id,
                targetUrl: isBroken ? target.finalUrl : target.finalUrl + "/redirect",
                isInternal: true,
                anchorText: "Target link",
              }))
            : [],
      })),
    };
    await processAuditJob({ prisma, buildSiteInput: async () => site }, crawlId);
    const run = await prisma.auditRun.findUniqueOrThrow({
      where: { crawlId },
      include: { score: true, issues: { include: { rule: true, occurrences: true } } },
    });
    expect(run.status).toBe("COMPLETED");
    expect(run.score).not.toBeNull();
    const issue = run.issues.find(({ rule }) => rule.ruleKey === ruleKey);
    const evidenceFor = ({ finalUrl }: { finalUrl: string }) =>
      isBroken
        ? { targetUrl: finalUrl, targetStatusCode: 404, anchorText: "Target link" }
        : { targetUrl: finalUrl + "/redirect", finalUrl };
    expect(issue?.affectedPageCount).toBe(sourceCount);
    expect(issue?.occurrences).toHaveLength(sourceCount);
    expect(issue?.occurrences.find(({ pageId }) => pageId === source!.id)).toMatchObject({
      pageId: source!.id,
      evidence: {
        findings: [first!, second!].map(evidenceFor),
      },
    });
    if (sourceCount === 2) {
      expect(
        issue?.occurrences.find(({ pageId }) => pageId === secondarySource!.id)?.evidence,
      ).toEqual(evidenceFor(first!));
    }
    const penalty = (
      run.score?.explanation as { issuePenalties: { ruleKey: string; affectedPageCount: number }[] }
    ).issuePenalties;
    expect(penalty.find((entry) => entry.ruleKey === ruleKey)?.affectedPageCount).toBe(sourceCount);

    await processAuditJob({ prisma, buildSiteInput: async () => site }, crawlId);
    expect(await prisma.auditScore.count({ where: { auditRunId: run.id } })).toBe(1);
    expect(await prisma.auditOccurrence.count({ where: { auditIssueId: issue!.id } })).toBe(
      sourceCount,
    );
  });

  it("creates an AuditRun with AuditIssues and AuditOccurrences for a fixture site with known defects", async () => {
    const { crawlId, cleanup } = await seedCompletedCrawl();
    cleanups.push(cleanup);

    // AuditOccurrence.pageId is a real foreign key to CrawlPage, so the
    // fixture needs an actual persisted page row, not just a SiteInput
    // fabricated in memory.
    const crawlPage = await prisma.crawlPage.create({
      data: {
        crawlId,
        requestedUrl: "https://example.com/",
        normalizedUrl: "https://example.com/",
        finalUrl: "https://example.com/",
        statusCode: 200,
        isIndexable: true,
      },
    });

    const fakeSite: SiteInput = {
      sitemapUrls: [],
      robotsTxtFound: true,
      pages: [
        {
          id: crawlPage.id,
          url: "https://example.com/",
          statusCode: 200,
          contentType: "text/html",
          title: undefined, // deliberate: missing title
          metaDescription:
            "A perfectly fine description within the recommended length range for this page.",
          headings: [],
          canonicalUrl: "https://example.com/",
          metaRobots: undefined,
          xRobotsTag: undefined,
          language: "en",
          wordCount: 500,
          isIndexable: true,
          depth: 0,
          fetchError: undefined,
          redirectChain: [],
          images: [],
          structuredData: [],
          outboundLinks: [],
          performance: undefined,
        },
      ],
    };

    await processAuditJob({ prisma, buildSiteInput: async () => fakeSite }, crawlId);

    const auditRun = await prisma.auditRun.findUniqueOrThrow({ where: { crawlId } });
    expect(auditRun.status).toBe("COMPLETED");
    expect(auditRun.finishedAt).toBeTruthy();

    const issues = await prisma.auditIssue.findMany({
      where: { auditRunId: auditRun.id },
      include: { rule: true },
    });
    const missingTitleIssue = issues.find((i) => i.rule.ruleKey === "missing-title");
    expect(missingTitleIssue).toBeTruthy();
    expect(missingTitleIssue?.affectedPageCount).toBe(1);

    const missingH1Issue = issues.find((i) => i.rule.ruleKey === "missing-h1");
    expect(missingH1Issue).toBeTruthy();

    const occurrences = await prisma.auditOccurrence.findMany({
      where: { auditIssueId: missingTitleIssue?.id },
    });
    expect(occurrences).toHaveLength(1);
    expect(occurrences[0]?.pageId).toBe(crawlPage.id);

    expect(missingTitleIssue?.severity).toBe("HIGH");
    expect(missingTitleIssue?.priorityScore).toBeGreaterThan(0);
    expect(["HIGH", "MEDIUM", "LOW"]).toContain(missingTitleIssue?.impact);

    const score = await prisma.auditScore.findUniqueOrThrow({ where: { auditRunId: auditRun.id } });
    expect(score.overallScore).toBeGreaterThanOrEqual(0);
    expect(score.overallScore).toBeLessThan(100); // this fixture has real defects
    expect(score.categoryScores).toHaveProperty("CONTENT");
    expect(score.explanation).toHaveProperty("scoringVersion");
  });

  it("produces no AuditIssue rows for a clean site", async () => {
    const { crawlId, cleanup } = await seedCompletedCrawl();
    cleanups.push(cleanup);

    const cleanSite: SiteInput = {
      sitemapUrls: ["https://example.com/sitemap.xml"],
      robotsTxtFound: true,
      pages: [
        {
          id: "home",
          url: "https://example.com/",
          statusCode: 200,
          contentType: "text/html",
          title: "A Perfectly Reasonable Title For This Page",
          metaDescription:
            "A meta description of a perfectly reasonable length that sits comfortably within the recommended range.",
          headings: [{ level: 1, text: "Welcome" }],
          canonicalUrl: "https://example.com/",
          metaRobots: undefined,
          xRobotsTag: undefined,
          language: "en",
          wordCount: 500,
          isIndexable: true,
          depth: 0,
          fetchError: undefined,
          redirectChain: [],
          images: [],
          structuredData: [],
          outboundLinks: [],
          performance: undefined,
        },
      ],
    };

    await processAuditJob({ prisma, buildSiteInput: async () => cleanSite }, crawlId);

    const auditRun = await prisma.auditRun.findUniqueOrThrow({ where: { crawlId } });
    const issues = await prisma.auditIssue.findMany({ where: { auditRunId: auditRun.id } });
    expect(issues).toHaveLength(0);
    expect(auditRun.status).toBe("COMPLETED");

    const score = await prisma.auditScore.findUniqueOrThrow({ where: { auditRunId: auditRun.id } });
    expect(score.overallScore).toBe(100);
  });

  it("marks the AuditRun FAILED when building the site input throws", async () => {
    const { crawlId, cleanup } = await seedCompletedCrawl();
    cleanups.push(cleanup);

    await processAuditJob(
      {
        prisma,
        buildSiteInput: async () => {
          throw new Error("could not load pages");
        },
      },
      crawlId,
    );

    const auditRun = await prisma.auditRun.findUniqueOrThrow({ where: { crawlId } });
    expect(auditRun.status).toBe("FAILED");
    expect(auditRun.errorMessage).toBe("could not load pages");
  });

  it("does not create a second AuditRun for a crawl that already has a completed one", async () => {
    const { crawlId, cleanup } = await seedCompletedCrawl();
    cleanups.push(cleanup);

    const site: SiteInput = { sitemapUrls: [], robotsTxtFound: true, pages: [] };
    await processAuditJob({ prisma, buildSiteInput: async () => site }, crawlId);
    await processAuditJob({ prisma, buildSiteInput: async () => site }, crawlId);

    const runs = await prisma.auditRun.findMany({ where: { crawlId } });
    expect(runs).toHaveLength(1);
  });
});
