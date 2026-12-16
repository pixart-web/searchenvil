const { randomUUID } = require("node:crypto");
const { mkdir, readFile, rename, rm, stat, writeFile } = require("node:fs/promises");
const path = require("node:path");

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const maxBytes = 2_000_000;

function createResearchStore(profile) {
  const directory = path.join(profile, "research");

  function filename(projectId, siteId) {
    if (
      typeof projectId !== "string" ||
      typeof siteId !== "string" ||
      !uuid.test(projectId) ||
      !uuid.test(siteId)
    ) {
      throw new Error("Invalid research dataset identifiers.");
    }
    return path.join(directory, `${projectId.toLowerCase()}-${siteId.toLowerCase()}.json`);
  }

  return {
    async read(projectId, siteId) {
      const file = filename(projectId, siteId);
      try {
        if ((await stat(file)).size > maxBytes) throw new Error("The saved dataset exceeds 2 MB.");
        return await readFile(file, "utf8");
      } catch (error) {
        if (error.code === "ENOENT") return null;
        throw error;
      }
    },
    async write(projectId, siteId, dataset) {
      const file = filename(projectId, siteId);
      if (typeof dataset !== "string" || Buffer.byteLength(dataset, "utf8") > maxBytes) {
        throw new Error("The dataset must be a JSON string up to 2 MB.");
      }
      JSON.parse(dataset);
      await mkdir(directory, { recursive: true, mode: 0o700 });
      const temporary = `${file}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporary, dataset, { flag: "wx", mode: 0o600 });
        await rename(temporary, file);
      } finally {
        await rm(temporary, { force: true });
      }
    },
  };
}

module.exports = { createResearchStore };
