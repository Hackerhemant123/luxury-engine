const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");

const storageMod = require("../src/storage");
const { createReadyPostsService } = require("../src/ready-posts");
const { createBufferService, toUtcIsoFromKolkata } = require("../src/buffer");
const { createApp } = require("../src/server");

function makeTmpStorage(tmpDir) {
  const settingsPath = path.join(tmpDir, "settings.json");
  const readyPostsPath = path.join(tmpDir, "ready-posts.json");
  return {
    ...storageMod,
    getSettings: () => storageMod.getSettings(settingsPath),
    saveSettings: (next) => storageMod.saveSettings(next, settingsPath),
    getReadyPosts: () => storageMod.getReadyPosts(readyPostsPath),
    saveReadyPosts: (posts) => storageMod.saveReadyPosts(posts, readyPostsPath),
  };
}

describe("Buffer + Cloudinary scheduling & settings persistence", () => {
  it("converts Asia/Kolkata date and time to UTC ISO string", () => {
    const iso = toUtcIsoFromKolkata("2026-12-15", "18:30");
    assert.equal(iso, "2026-12-15T13:00:00.000Z");
    assert.throws(() => toUtcIsoFromKolkata("bad-date", "18:30"), /Valid date/);
    assert.throws(() => toUtcIsoFromKolkata("2026-12-15", "99"), /Valid time/);
  });

  it("tests Buffer connection, lists Instagram channels, uploads to Cloudinary, and schedules carousel", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-buf-"));
    try {
      const storage = makeTmpStorage(tmpDir);
      storage.saveSettings({
        buffer: { apiKey: "buf_secret_key_1234" },
        cloudinary: { cloudName: "demo-cloud", apiKey: "cld_key_1", apiSecret: "cld_sec_1" },
      });

      const outputsDir = path.join(tmpDir, "outputs");
      const readyDir = path.join(tmpDir, "ready");
      fs.mkdirSync(outputsDir, { recursive: true });
      const slide1 = path.join(outputsDir, "s1.png");
      const slide2 = path.join(outputsDir, "s2.png");
      fs.writeFileSync(slide1, Buffer.from("png1"));
      fs.writeFileSync(slide2, Buffer.from("png2"));

      const readyPostsService = createReadyPostsService({ storage, outputsDir, readyDir });
      const { post } = readyPostsService.upsertPost({
        title: "Patek Philippe Nautilus",
        category: "WATCHES",
        caption: "Editorial caption #TrillionairesMensClub",
        renderedFiles: [
          { slideNumber: 1, filename: "s1.png" },
          { slideNumber: 2, filename: "s2.png" },
        ],
      });

      const calls = [];
      const mockFetch = async (url, opts) => {
        calls.push({ url, method: opts?.method, headers: opts?.headers, body: opts?.body });
        if (url.includes("api.cloudinary.com")) {
          const idx = calls.filter((c) => c.url.includes("api.cloudinary.com")).length;
          return {
            ok: true,
            status: 200,
            json: async () => ({ secure_url: `https://res.cloudinary.com/demo-cloud/image/upload/v1/slide-${idx}.png` }),
          };
        }
        const parsed = JSON.parse(opts.body);
        if (parsed.query.includes("GetOrganizations")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({ data: { account: { organizations: [{ id: "org-1", name: "Luxury Org" }] } } }),
          };
        }
        if (parsed.query.includes("GetChannels")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                channels: [
                  { id: "ch-x", name: "X", displayName: "@x", service: "twitter" },
                  { id: "ch-ig", name: "IG", displayName: "@trillionairesmensclub", service: "instagram" },
                ],
              },
            }),
          };
        }
        if (parsed.query.includes("CreateInstagramCarousel")) {
          assert.equal(parsed.variables.input.channelId, "ch-ig");
          assert.equal(parsed.variables.input.mode, "customScheduled");
          assert.equal(parsed.variables.input.dueAt, "2026-12-15T13:00:00.000Z");
          assert.equal(parsed.variables.input.assets.length, 2);
          assert.deepEqual(
            parsed.variables.input.assets,
            [
              { image: { url: "https://res.cloudinary.com/demo-cloud/image/upload/v1/slide-1.png" } },
              { image: { url: "https://res.cloudinary.com/demo-cloud/image/upload/v1/slide-2.png" } },
            ],
          );
          assert.equal(parsed.variables.input.text, "Updated caption #Watches");
          return {
            ok: true,
            status: 200,
            json: async () => ({
              data: {
                createPost: {
                  __typename: "PostActionSuccess",
                  post: { id: "buf-post-99", text: parsed.variables.input.text, dueAt: parsed.variables.input.dueAt, status: "scheduled" },
                },
              },
            }),
          };
        }
        throw new Error(`Unexpected URL: ${url}`);
      };

      const bufferService = createBufferService({ storage, readyPostsService, fetchImpl: mockFetch });
      const testRes = await bufferService.testConnection();
      assert.equal(testRes.ok, true);
      assert.equal(testRes.instagramCount, 1);

      const { channels } = await bufferService.listChannels();
      assert.equal(channels[0].service, "instagram");

      const schedRes = await bufferService.scheduleReadyPost({
        postId: post.id,
        channelId: "ch-ig",
        date: "2026-12-15",
        time: "18:30",
        caption: "Updated caption #Watches",
      });
      assert.equal(schedRes.post.status, "buffer-scheduled");
      assert.equal(schedRes.post.bufferPostId, "buf-post-99");
      assert.equal(schedRes.imageUrls.length, 2);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("masks Buffer and Cloudinary secrets in /api/settings while persisting them", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-buf-srv-"));
    try {
      const storage = makeTmpStorage(tmpDir);
      const app = createApp({ storage, envPath: null });
      const server = http.createServer(app);
      await new Promise((r) => server.listen(0, "127.0.0.1", r));
      const baseUrl = `http://127.0.0.1:${server.address().port}`;

      const saveRes = await fetch(`${baseUrl}/api/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buffer: { apiKey: "buf_live_secret_9876" },
          cloudinary: { cloudName: "my-cloud", apiKey: "cld_123456", apiSecret: "sec_abcdef" },
        }),
      }).then((r) => r.json());

      assert.equal(saveRes.success, true);
      assert.equal(saveRes.data.buffer.hasApiKey, true);
      assert.ok(!saveRes.data.buffer.apiKey.includes("buf_live_secret_9876"));
      assert.equal(saveRes.data.cloudinary.cloudName, "my-cloud");
      assert.ok(!saveRes.data.cloudinary.apiSecret.includes("sec_abcdef"));

      // Re-saving masked values preserves real secrets on disk
      await fetch(`${baseUrl}/api/settings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          buffer: { apiKey: saveRes.data.buffer.apiKey },
          cloudinary: { cloudName: "my-cloud", apiKey: saveRes.data.cloudinary.apiKey, apiSecret: saveRes.data.cloudinary.apiSecret },
        }),
      });

      const persisted = storage.getSettings();
      assert.equal(persisted.buffer.apiKey, "buf_live_secret_9876");
      assert.equal(persisted.cloudinary.apiSecret, "sec_abcdef");

      server.close();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
