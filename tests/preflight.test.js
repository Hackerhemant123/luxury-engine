const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");

const { runPreflight } = require("../src/preflight");
const { createApp } = require("../src/server");
const storageMod = require("../src/storage");

describe("Startup Preflight Health Check", () => {
  it("reports error when Buffer is configured without Cloudinary and warns when AI/IG are missing", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-pre-"));
    try {
      const settingsPath = path.join(tmpDir, "settings.json");
      const storage = {
        ...storageMod,
        getSettings: () => ({
          buffer: { apiKey: "buf_key_123" },
          cloudinary: { cloudName: "", apiKey: "", apiSecret: "" },
          instagram: {},
          aiConfig: {},
        }),
        saveSettings: (next) => storageMod.saveSettings(next, settingsPath),
      };

      const report = await runPreflight({
        storage,
        renderer: { resolveExecutablePath: () => "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe" },
        bufferService: { testConnection: async () => ({ ok: true, instagramCount: 1 }) },
      });

      assert.equal(report.overall, "error");
      assert.equal(report.errorCount, 1);
      const cld = report.checks.find((c) => c.id === "cloudinary");
      assert.equal(cld.status, "error");
      const buf = report.checks.find((c) => c.id === "buffer");
      assert.equal(buf.status, "ok");
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("exposes GET /api/preflight without leaking secrets", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-pre-srv-"));
    try {
      const settingsPath = path.join(tmpDir, "settings.json");
      const storage = {
        ...storageMod,
        getSettings: () => ({
          buffer: { apiKey: "super_secret_buf_key" },
          cloudinary: { cloudName: "my-cloud", apiKey: "cld_secret_1", apiSecret: "cld_sec_2" },
          instagram: { accessToken: "ig_secret_tok", publicBaseUrl: "https://example.ngrok.app", username: "lux" },
          aiConfig: { provider: "openrouter", apiKey: "or_secret_key" },
        }),
        saveSettings: (next) => storageMod.saveSettings(next, settingsPath),
      };

      const app = createApp({ storage, envPath: null });
      const server = http.createServer(app);
      await new Promise((r) => server.listen(0, "127.0.0.1", r));
      const baseUrl = `http://127.0.0.1:${server.address().port}`;

      const res = await fetch(`${baseUrl}/api/preflight`).then((r) => r.json());
      server.close();

      assert.equal(res.success, true);
      assert.ok(Array.isArray(res.data.checks));
      const raw = JSON.stringify(res);
      assert.ok(!raw.includes("super_secret_buf_key"));
      assert.ok(!raw.includes("cld_secret_1"));
      assert.ok(!raw.includes("ig_secret_tok"));
      assert.ok(!raw.includes("or_secret_key"));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
