import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { prisma } from "@searchanvil/database";
import { createTestApp, extractCookieHeader, extractCookieValue, uniqueEmail } from "./test-app";

interface Session {
  cookieHeader: string;
  csrfToken: string;
  organizationId: string;
}

async function registerAndGetSession(server: unknown, label: string): Promise<Session> {
  const res = await request(server as never)
    .post("/api/v1/auth/register")
    .send({
      email: uniqueEmail(label),
      password: "correct horse battery staple",
      name: label,
      organizationName: `${label} Org`,
    });
  const cookies = res.headers["set-cookie"] as unknown as string[];
  const cookieHeader = extractCookieHeader(cookies);
  const orgs = await request(server as never).get("/api/v1/organizations").set("Cookie", cookieHeader);
  return {
    cookieHeader,
    csrfToken: extractCookieValue(cookies, "searchanvil_csrf") ?? "",
    organizationId: orgs.body[0].id,
  };
}

describe("Performance (e2e)", () => {
  let app: INestApplication;
  let alice: Session;
  let bob: Session;
  let projectId: string;
  let siteId: string;
  let sampledPageId: string;

  const performanceBase = (session: Session) =>
    `/api/v1/organizations/${session.organizationId}/projects/${projectId}/performance`;

  beforeAll(async () => {
    app = await createTestApp();
    const server = app.getHttpServer();
    alice = await registerAndGetSession(server, "perfalice");
    bob = await registerAndGetSession(server, "perfbob");

    const projectRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "Performance Test Project" });
    projectId = projectRes.body.id;

    const siteRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects/${projectId}/sites`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ displayName: "Site", rootUrl: "https://perf-test.example.com" });

    siteId = siteRes.body.id;
    const crawl = await prisma.crawl.create({
      data: { siteId: siteRes.body.id, status: "COMPLETED", config: {}, maxPages: 200, maxDepth: 5 },
    });

    const sampled = await prisma.crawlPage.create({
      data: {
        crawlId: crawl.id,
        requestedUrl: "https://perf-test.example.com/",
        normalizedUrl: "https://perf-test.example.com/",
        finalUrl: "https://perf-test.example.com/",
        statusCode: 200,
        title: "Home",
        responseTimeMs: 120,
        isIndexable: true,
      },
    });
    sampledPageId = sampled.id;
    // A second crawled page that was never sampled (beyond the sampling cap) —
    // it must count toward totalPagesCrawled but never appear in `samples`.
    await prisma.crawlPage.create({
      data: {
        crawlId: crawl.id,
        requestedUrl: "https://perf-test.example.com/unsampled",
        normalizedUrl: "https://perf-test.example.com/unsampled",
        finalUrl: "https://perf-test.example.com/unsampled",
        responseTimeMs: 280,
        statusCode: 200,
        isIndexable: true,
      },
    });

    await prisma.pagePerformance.create({
      data: {
        pageId: sampled.id,
        status: "COMPLETED",
        ttfbMs: 120,
        domContentLoadedMs: 300,
        loadTimeMs: 320,
        lcpMs: 1500,
        cls: 0.02,
        analyzedAt: new Date(),
      },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns sampled performance rows plus the true total crawled-page count", async () => {
    const server = app.getHttpServer();
    const res = await request(server).get(performanceBase(alice)).set("Cookie", alice.cookieHeader);
    expect(res.status).toBe(200);
    expect(res.body.totalPagesCrawled).toBe(2);
    expect(res.body.httpTiming).toEqual({ samples: 2, meanMs: 200, slowestMs: 280 });
    expect(res.body.samples).toHaveLength(1);
    expect(res.body.samples[0].status).toBe("COMPLETED");
    expect(res.body.samples[0].lcpMs).toBe(1500);
    expect(res.body.samples[0].page.normalizedUrl).toBe("https://perf-test.example.com/");
  });

  it("blocks a foreign user from viewing performance data for this project", async () => {
    const server = app.getHttpServer();
    const res = await request(server).get(performanceBase(alice)).set("Cookie", bob.cookieHeader);
    expect(res.status).toBe(403);
  });

  it("returns an empty sample set for a project with no completed crawl", async () => {
    const server = app.getHttpServer();
    const otherProjectRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "No Crawl Project" });

    const res = await request(server)
      .get(`/api/v1/organizations/${alice.organizationId}/projects/${otherProjectRes.body.id}/performance`)
      .set("Cookie", alice.cookieHeader);
    expect(res.status).toBe(200);
    expect(res.body.crawlId).toBeNull();
    expect(res.body.samples).toHaveLength(0);
  });

  it("requests scoped laboratory and field results, preserving real zeroes and lab/field separation", async () => {
    const key = "test_key_for_google_request";
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
      const endpoint = new URL(String(input));
      expect(endpoint.searchParams.get("key")).toBe(key);
      if (endpoint.hostname === "www.googleapis.com") {
        expect(endpoint.searchParams.get("url")).toBe("https://perf-test.example.com/");
        expect(endpoint.searchParams.get("strategy")).toBe("mobile");
        expect(endpoint.searchParams.getAll("category")).toEqual(["performance", "accessibility", "best-practices", "seo"]);
        return Response.json({ lighthouseResult: {
          configSettings: { throttlingMethod: "simulate" },
          categories: { performance: { score: 0.9, auditRefs: [{ id: "unused-javascript" }] } },
          audits: {
            "first-contentful-paint": { numericValue: 700 },
            "total-blocking-time": { numericValue: 0 },
            "server-response-time": { numericValue: 201 },
            metrics: { details: { items: [{ timeToFirstByte: 420 }] } },
            "unused-javascript": { title: "Reduce unused JavaScript", score: 0.5,
              details: { overallSavingsBytes: 1200, items: [{ url: "https://perf-test.example.com/script.js" }] } },
          },
        }});
      }
      const payload = JSON.parse(String(init?.body));
      expect(payload.formFactor).toBe("PHONE");
      if (payload.url) return new Response(null, { status: 404 });
      expect(payload.origin).toBe("https://perf-test.example.com");
      return Response.json({ record: {
        collectionPeriod: { firstDate: {year:2026,month:12,day:1}, lastDate: {year:2026,month:12,day:14} },
        metrics: { interaction_to_next_paint: { percentiles: { p75: 180 } },
          cumulative_layout_shift: { percentiles: { p75: "0.00" } } },
      }});
    });
    try {
      const result = await request(app.getHttpServer()).post(`${performanceBase(alice)}/insights`)
        .set("Cookie", alice.cookieHeader).set("x-csrf-token", alice.csrfToken)
        .send({ siteId, pageId: sampledPageId, device: "mobile", apiKey: key });
      expect(result.status).toBe(200);
      expect(result.headers["cache-control"]).toBe("no-store");
      expect(result.text).not.toContain(key);
      expect(result.body).toMatchObject({
        laboratory: { status:"ready", scores:{performance:90}, throttlingMethod:"simulate",
          metrics:{fcp:700,tbt:0,ttfb:420},
          findings:[{id:"unused-javascript",savingsBytes:1200,examples:["https://perf-test.example.com/script.js"]}] },
        field: {status:"ready",scope:"origin",p75:{inp:180,cls:0},period:{first:"2026-12-01",last:"2026-12-14"}},
      });
      expect(result.body.laboratory.metrics.inp).toBeUndefined();
      expect(fetch).toHaveBeenCalledTimes(3);
    } finally { fetch.mockRestore(); }
  });

  it("rejects foreign organizations and unknown pages before sending requests to Google", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Unexpected request"));
    try {
      const server = app.getHttpServer();
      const endpoint = `${performanceBase(alice)}/insights`;
      const foreign = await request(server).post(endpoint)
        .set("Cookie", bob.cookieHeader).set("x-csrf-token", bob.csrfToken)
        .send({ siteId, device:"desktop" });
      expect(foreign.status).toBe(403);
      const unknown = await request(server).post(endpoint)
        .set("Cookie", alice.cookieHeader).set("x-csrf-token", alice.csrfToken)
        .send({ siteId, pageId: projectId, device:"desktop" });
      expect(unknown.status).toBe(404);
      expect(fetch).not.toHaveBeenCalled();
    } finally { fetch.mockRestore(); }
  });

});
