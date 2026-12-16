const assert = require("node:assert/strict");
const { mkdtemp, readdir, rm } = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { test } = require("node:test");
const { createResearchStore } = require("./research-store.cjs");

const project = "00000000-0000-0000-0000-000000000001";
const site = "00000000-0000-0000-0000-000000000002";
const otherSite = "00000000-0000-0000-0000-000000000003";

test("persists research across store instances and isolates sites", async (t) => {
  const profile = await mkdtemp(path.join(os.tmpdir(), "searchanvil-research-store-"));
  t.after(() => rm(profile, { recursive: true, force: true }));
  const store = createResearchStore(profile);
  assert.equal(await store.read(project, site), null);
  await store.write(project, site, '{"version":1}');
  await store.write(project, site, '{"version":1,"source":"replacement"}');
  const reopened = createResearchStore(profile);
  assert.equal(await reopened.read(project, site), '{"version":1,"source":"replacement"}');
  assert.equal(await reopened.read(project, otherSite), null);
  assert.equal((await readdir(path.join(profile, "research"))).length, 1);
  await assert.rejects(store.read(project, "../outside"), /identifiers/);
  await assert.rejects(store.write(project, site, "x".repeat(2_000_001)), /2 MB/);
  await assert.rejects(store.write(project, site, "invalid"), SyntaxError);
  assert.equal(await reopened.read(project, site), '{"version":1,"source":"replacement"}');
});
