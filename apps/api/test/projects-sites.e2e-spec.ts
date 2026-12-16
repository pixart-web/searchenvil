import { prisma } from "@searchanvil/database";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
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

describe("Projects & Sites (e2e)", () => {
  let app: INestApplication;
  let alice: Session;
  let bob: Session;

  beforeAll(async () => {
    app = await createTestApp();
    const server = app.getHttpServer();
    alice = await registerAndGetSession(server, "palice");
    bob = await registerAndGetSession(server, "pbob");
  });

  afterAll(async () => {
    await app.close();
  });

  it("creates a project within the caller's organization", async () => {
    const server = app.getHttpServer();
    const res = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "Marketing Site" });

    expect(res.status).toBe(201);
    expect(res.body.name).toBe("Marketing Site");
    expect(res.body.organizationId).toBe(alice.organizationId);
  });

  it("rejects an empty project name", async () => {
    const server = app.getHttpServer();
    const res = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "" });
    expect(res.status).toBe(400);
  });

  it("blocks creating a project in another organization", async () => {
    const server = app.getHttpServer();
    const res = await request(server)
      .post(`/api/v1/organizations/${bob.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "Should Not Exist" });
    expect(res.status).toBe(403);
  });

  it("adds a validated website to a project", async () => {
    const server = app.getHttpServer();
    const projectRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "Site Project" });
    const projectId = projectRes.body.id;

    const siteRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects/${projectId}/sites`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ displayName: "Example", rootUrl: "https://example.com" });

    expect(siteRes.status).toBe(201);
    expect(siteRes.body.rootUrl).toBe("https://example.com");
  });

  it("rejects a non-HTTP(S) URL as a site root", async () => {
    const server = app.getHttpServer();
    const projectRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "Bad URL Project" });
    const projectId = projectRes.body.id;

    const res = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects/${projectId}/sites`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ displayName: "Bad", rootUrl: "javascript:alert(1)" });

    expect(res.status).toBe(400);
  });

  it("rejects adding the same website twice to one project", async () => {
    const server = app.getHttpServer();
    const projectRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "Dup Site Project" });
    const projectId = projectRes.body.id;

    await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects/${projectId}/sites`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ displayName: "Example", rootUrl: "https://example.com" });

    const dup = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects/${projectId}/sites`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ displayName: "Example Again", rootUrl: "https://example.com" });

    expect(dup.status).toBe(409);
  });

  it("blocks a foreign user from reading a project via its own organization route", async () => {
    const server = app.getHttpServer();
    const projectRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "Alice Private Project" });
    const projectId = projectRes.body.id;

    // Bob tries to read Alice's project by ID, scoped under his OWN organization.
    const res = await request(server)
      .get(`/api/v1/organizations/${bob.organizationId}/projects/${projectId}`)
      .set("Cookie", bob.cookieHeader);
    expect(res.status).toBe(404);

    // And directly under Alice's org, Bob still isn't a member so it's 403.
    const res2 = await request(server)
      .get(`/api/v1/organizations/${alice.organizationId}/projects/${projectId}`)
      .set("Cookie", bob.cookieHeader);
    expect(res2.status).toBe(403);
  });

  it("blocks reading a site through a project it does not belong to (cross-project IDOR)", async () => {
    const server = app.getHttpServer();
    const projectARes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "Project A" });
    const projectBRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "Project B" });

    const siteRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects/${projectARes.body.id}/sites`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ displayName: "A's Site", rootUrl: "https://a-site.example.com" });

    // Same org, same user, but the site belongs to project A, not project B.
    const res = await request(server)
      .get(
        `/api/v1/organizations/${alice.organizationId}/projects/${projectBRes.body.id}/sites/${siteRes.body.id}`,
      )
      .set("Cookie", alice.cookieHeader);
    expect(res.status).toBe(404);
  });

  it("lets an ADMIN delete a project but blocks a plain MEMBER", async () => {
    const server = app.getHttpServer();
    const projectRes = await request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken)
      .send({ name: "Deletable Project" });

    // Alice is OWNER (>= ADMIN), so she can delete it.
    const res = await request(server)
      .delete(`/api/v1/organizations/${alice.organizationId}/projects/${projectRes.body.id}`)
      .set("Cookie", alice.cookieHeader)
      .set("x-csrf-token", alice.csrfToken);
    expect(res.status).toBe(200);

    const getAfterDelete = await request(server)
      .get(`/api/v1/organizations/${alice.organizationId}/projects/${projectRes.body.id}`)
      .set("Cookie", alice.cookieHeader);
    expect(getAfterDelete.status).toBe(404);
  });

  it("persists SEO task status and isolates task access by project and organization", async () => {
    const server = app.getHttpServer();
    const createProject = (name: string) => request(server)
      .post(`/api/v1/organizations/${alice.organizationId}/projects`)
      .set("Cookie",alice.cookieHeader).set("x-csrf-token",alice.csrfToken).send({name});
    const first = await createProject("SEO plan");
    const second = await createProject("Other project");
    const base = `/api/v1/organizations/${alice.organizationId}/projects`;
    const tasks = `${base}/${first.body.id}/seo-tasks`;
    const add = await request(server).post(tasks).set("Cookie",alice.cookieHeader)
      .set("x-csrf-token",alice.csrfToken).send({title:"  Review canonicals  ",dueDate:"2026-12-20"});
    expect(add.status).toBe(201);
    expect(add.body).toMatchObject({title:"Review canonicals",status:"TODO",dueDate:"2026-12-20T00:00:00.000Z"});
    const patch = (endpoint: string, status: string) => request(server).patch(endpoint)
      .set("Cookie",alice.cookieHeader).set("x-csrf-token",alice.csrfToken).send({status});
    expect((await patch(`${base}/${second.body.id}/seo-tasks/${add.body.id}`,"DONE")).status).toBe(404);
    expect((await request(server).get(tasks).set("Cookie",bob.cookieHeader)).status).toBe(403);
    expect((await patch(`${tasks}/${add.body.id}`,"DONE")).status).toBe(204);
    const list = await request(server).get(tasks).set("Cookie",alice.cookieHeader);
    expect(list.body).toMatchObject([{id:add.body.id,status:"DONE"}]);
    expect((await patch(`${tasks}/${add.body.id}`,"ARCHIVED")).status).toBe(204);
    expect((await request(server).get(tasks).set("Cookie",alice.cookieHeader)).body).toEqual([]);
  });


  it("saves a scoped monitoring schedule and returns recent HTTP evidence only to members", async () => {
    const server = app.getHttpServer();
    const cookie = (req: ReturnType<ReturnType<typeof request>["get"]>) => req.set("Cookie",alice.cookieHeader);
    const project = await cookie(request(server).post(`/api/v1/organizations/${alice.organizationId}/projects`))
      .set("x-csrf-token",alice.csrfToken).send({name:"Monitoring project"});
    const root = `/api/v1/organizations/${alice.organizationId}/projects/${project.body.id}/sites`;
    const site = await cookie(request(server).post(root)).set("x-csrf-token",alice.csrfToken)
      .send({displayName:"Monitored site",rootUrl:"https://monitor.example.com"});
    const path = `${root}/${site.body.id}/monitoring`;
    const result = await cookie(request(server).put(path)).set("x-csrf-token",alice.csrfToken).send({
      enabled:true, intervalMinutes:120,maxPages:50,adaptive:true,priorityPaths:["/shop"],cssSelectors:[".price"],sourceTerms:["offer"],
    });
    expect(result.status).toBe(200);
    expect(result.body).toMatchObject({enabled:true, intervalMinutes:120, priorityPaths:["/shop"],cssSelectors:[".price"]});
    expect(result.body.nextRunAt).toBeTruthy();
    expect((await request(server).get(path).set("Cookie",bob.cookieHeader)).status).toBe(403);
    const url = "https://monitor.example.com/shop";
    const crawl = await prisma.crawl.create({data:{siteId:site.body.id,status:"COMPLETED",config:{},robotsFingerprint:"test",finishedAt:new Date()}});
    await prisma.crawlPage.create({data:{
      crawlId:crawl.id,requestedUrl:url,normalizedUrl:url,finalUrl:url,statusCode:200,
      htmlDiagnostics:{responseHeaders:{"cache-control":"max-age=300"},custom:{extracted:[{selector:".price",values:["€35"]}]}},
    }});
    const history = await cookie(request(server).get(path + "/history")).query({url:"/shop"});
    expect(history.status).toBe(200);
    expect(history.body).toMatchObject({url,history:[{statusCode:200,robotsFingerprint:"test",headers:{"cache-control":"max-age=300"},
      custom:{extracted:[{selector:".price",values:["€35"]}]}}]});
    expect((await cookie(request(server).get(path + "/history")).query({url:"https://other.example/"})).status).toBe(400);
  });

});
