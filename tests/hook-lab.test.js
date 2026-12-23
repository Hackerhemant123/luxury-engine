const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");

const { scoreHook } = require("../src/hook-lab/scorer");
const { factCheckHook } = require("../src/hook-lab/fact-check");
const {
  generateBestHook,
  readHookLog,
  appendHookLog,
  getRecentFormulas,
} = require("../src/hook-lab");
const { createApp } = require("../src/server");
const defaultStorage = require("../src/storage");

function requestJson(baseUrl, method, reqPath, body) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : "";
    const req = http.request(
      `${baseUrl}${reqPath}`,
      {
        method,
        headers: payload
          ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) }
          : {},
      },
      (res) => {
        let raw = "";
        res.on("data", (chunk) => (raw += chunk));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, json: JSON.parse(raw) });
          } catch (err) {
            reject(err);
          }
        });
      }
    );
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe("Hook Lab", () => {
  it("scorer ranks a strong specific hook above a weak greeting hook", () => {
    const strong = scoreHook("$18,000 is what your missing clause just cost you.");
    const weak = scoreHook("Hey guys, in this video I want to talk about luxury watches.");

    assert.ok(strong.score > weak.score, `Expected strong (${strong.score}) > weak (${weak.score})`);
    assert.equal(strong.dealbreaker, null);
    assert.ok(strong.score >= 70, `Expected strong score >= 70, got ${strong.score}`);
    assert.ok(weak.dealbreaker !== null, "Expected weak greeting hook to have a dealbreaker");
  });

  it("fact-check rejects an invented number and accepts verified article facts", () => {
    const article =
      "Ferrari unveiled a $2,400,000 track-only hypercar in Maranello, limiting production to 20 units for VIP collectors.";

    const goodHook = factCheckHook("Why Ferrari limited this $2,400,000 hypercar to 20 units.", article);
    assert.equal(goodHook.pass, true);
    assert.equal(goodHook.offending.length, 0);

    const badNumberHook = factCheckHook("Why Ferrari limited this $9,900,000 hypercar to 50 units.", article);
    assert.equal(badNumberHook.pass, false);
    assert.ok(badNumberHook.offending.some((o) => o.value.includes("9,900,000")));
    assert.ok(badNumberHook.offending.some((o) => o.value === "50"));

    const badNameHook = factCheckHook("Why Lamborghini built this $2,400,000 hypercar.", article);
    assert.equal(badNameHook.pass, false);
    assert.ok(badNameHook.offending.some((o) => o.type === "name" && o.value === "Lamborghini"));
  });

  it("handles missing, empty, or corrupt hook-log.json without crashing and skips last 4 formulas", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "hook-log-test-"));
    const logPath = path.join(tmpDir, "hook-log.json");

    try {
      // Missing file -> creates and returns []
      assert.deepEqual(readHookLog(logPath), []);
      assert.ok(fs.existsSync(logPath));

      // Corrupt JSON -> returns [] without crashing
      fs.writeFileSync(logPath, "{not valid json!!!", "utf8");
      assert.deepEqual(readHookLog(logPath), []);

      // Empty file -> returns [] without crashing
      fs.writeFileSync(logPath, "", "utf8");
      assert.deepEqual(readHookLog(logPath), []);

      // Append 4 entries and verify getRecentFormulas(4)
      appendHookLog({ chosenHook: "H1", formula: "Cost Confession", score: 82 }, logPath);
      appendHookLog({ chosenHook: "H2", formula: "Nobody Tells You", score: 79 }, logPath);
      appendHookLog({ chosenHook: "H3", formula: "The Statistic", score: 85 }, logPath);
      appendHookLog({ chosenHook: "H4", formula: "The Replacement", score: 77 }, logPath);

      const recent = getRecentFormulas(4, logPath);
      assert.equal(recent.size, 4);
      assert.ok(recent.has("cost confession"));
      assert.ok(recent.has("nobody tells you"));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("generateBestHook falls back cleanly when the AI call throws", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "hook-lab-err-"));
    const logPath = path.join(tmpDir, "hook-log.json");
    try {
      const res = await generateBestHook(
        { text: "Patek Philippe sold a rare Nautilus for $450,000 at Geneva.", url: "https://example.com/patek" },
        {
          logPath,
          callAi: async () => {
            throw new Error("OpenRouter 503 unavailable");
          },
        }
      );
      assert.equal(res.ok, false);
      assert.match(res.reason, /503 unavailable/i);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("Hook Lab OFF produces identical output to standard /api/story-breakdown, and ON falls back cleanly on error", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "hook-lab-srv-"));
    const settingsPath = path.join(tmpDir, "settings.json");
    const readyPath = path.join(tmpDir, "ready-posts.json");
    const readyDir = path.join(tmpDir, "ready");
    fs.writeFileSync(
      settingsPath,
      JSON.stringify({
        aiConfig: { provider: "local" },
        hookLab: { enabled: false, minScore: 70, mode: "review" },
      }),
      "utf8"
    );

    const storageProxy = {
      ...defaultStorage,
      getSettings: () => defaultStorage.getSettings(settingsPath),
      saveSettings: (next) => defaultStorage.saveSettings(next, settingsPath),
      getReadyPosts: () => defaultStorage.getReadyPosts(readyPath),
      saveReadyPosts: (list) => defaultStorage.saveReadyPosts(list, readyPath),
      READY_POSTS_PATH: readyPath,
    };

    const app = createApp({ storage: storageProxy, envPath: null });
    const server = app.listen(0);
    const port = server.address().port;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      // 1. Hook Lab OFF -> identical to baseline (no hookLab key in data)
      const offRes = await requestJson(baseUrl, "POST", "/api/story-breakdown", {
        input: "Ferrari revealed a $2,400,000 track hypercar limited to 20 collectors worldwide.",
        slideCount: 4,
      });
      assert.equal(offRes.status, 200);
      assert.equal(offRes.json.success, true);
      assert.equal(offRes.json.data.hookLab, undefined);
      assert.equal(offRes.json.data.slides.length, 4);

      // 2. Hook Lab ON in local mode (AI returns null -> no hooks -> graceful fallback with needsReview)
      await requestJson(baseUrl, "POST", "/api/settings", {
        hookLab: { enabled: true, minScore: 70, mode: "review" },
      });
      const onFallbackRes = await requestJson(baseUrl, "POST", "/api/story-breakdown", {
        input: "Ferrari revealed a $2,400,000 track hypercar limited to 20 collectors worldwide.",
        slideCount: 4,
      });
      assert.equal(onFallbackRes.status, 200);
      assert.equal(onFallbackRes.json.success, true);
      assert.equal(onFallbackRes.json.data.hookLab.ok, false);
      assert.equal(onFallbackRes.json.data.hookLab.needsReview, true);
      assert.equal(onFallbackRes.json.data.slides.length, 4);
    } finally {
      server.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
