const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const os = require("os");

const { createReadyPostsService } = require("../src/ready-posts");
const { createInstagramService, validateCaption } = require("../src/instagram");
const { createScheduler } = require("../src/scheduler");
const { createApp } = require("../src/server");

describe("instagram OAuth, publish, and scheduler", () => {
  let tmpRoot;
  let outputsDir;
  let readyDir;
  let metadataPath;
  let settingsState;
  let readyPostsService;

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "luxury-ig-test-"));
    outputsDir = path.join(tmpRoot, "outputs");
    readyDir = path.join(tmpRoot, "output", "ready");
    metadataPath = path.join(tmpRoot, "data", "ready-posts.json");
    fs.mkdirSync(outputsDir, { recursive: true });
    fs.writeFileSync(path.join(outputsDir, "p1.png"), Buffer.from("PNG1"));
    fs.writeFileSync(path.join(outputsDir, "p2.png"), Buffer.from("PNG2"));

    settingsState = {
      instagram: {
        appId: "ig-app-123",
        appSecret: "super-secret-xyz",
        publicBaseUrl: "https://luxury.ngrok-free.app",
        userId: "",
        username: "",
        accessToken: "",
        expiresAt: "",
      },
    };

    readyPostsService = createReadyPostsService({ readyDir, outputsDir, metadataPath });
  });

  afterEach(() => {
    if (tmpRoot && fs.existsSync(tmpRoot)) {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  function mockHelpers() {
    return {
      getSettings: () => settingsState,
      saveSettings: (patch) => {
        settingsState = {
          ...settingsState,
          ...patch,
          instagram: { ...settingsState.instagram, ...(patch.instagram || {}) },
        };
        return settingsState;
      },
      readyPostsService,
      convertPngFilesToJpeg: async (pngPaths, destDir) =>
        pngPaths.map((_, i) => {
          const name = `ig-slide-${String(i + 1).padStart(2, "0")}.jpg`;
          fs.writeFileSync(path.join(destDir, name), Buffer.from("JPEG"));
          return name;
        }),
      sleep: async () => {},
      pollIntervalMs: 1,
      pollTimeoutMs: 500,
    };
  }

  it("validates OAuth state, exchanges code for long-lived token, and hides secret from public settings", async () => {
    const calls = [];
    const fetchImpl = async (url, opts) => {
      calls.push({ url, opts });
      if (url.startsWith("https://api.instagram.com/oauth/access_token")) {
        return { ok: true, status: 200, json: async () => ({ access_token: "short-tok-1", user_id: "17841" }) };
      }
      if (url.startsWith("https://graph.instagram.com/access_token")) {
        return { ok: true, status: 200, json: async () => ({ access_token: "long-tok-60d", expires_in: 5184000 }) };
      }
      if (url.startsWith("https://graph.instagram.com/me")) {
        return { ok: true, status: 200, json: async () => ({ user_id: "17841", username: "trillionairesmensclub" }) };
      }
      throw new Error(`Unexpected fetch: ${url}`);
    };

    const ig = createInstagramService({ ...mockHelpers(), fetchImpl, now: () => 1700000000000 });
    const { state, authUrl, redirectUri } = ig.startOAuth("http://localhost:3000");
    assert.equal(redirectUri, "https://luxury.ngrok-free.app/oauth/instagram/callback");
    assert.ok(authUrl.includes("instagram_business_content_publish"));

    // Invalid state rejected
    await assert.rejects(() => ig.handleOAuthCallback({ code: "abc", state: "wrong-state" }), /Invalid or expired OAuth state/);

    // Valid state completes flow
    const res = await ig.handleOAuthCallback({ code: "auth-code-99", state });
    assert.equal(res.ok, true);
    assert.equal(res.username, "trillionairesmensclub");
    assert.equal(settingsState.instagram.accessToken, "long-tok-60d");

    // Reusing consumed state fails
    await assert.rejects(() => ig.handleOAuthCallback({ code: "auth-code-99", state }), /Invalid or expired OAuth state/);

    // Public settings never expose appSecret or full accessToken
    const pub = ig.getPublicSettings();
    assert.equal(pub.connected, true);
    assert.equal(pub.username, "trillionairesmensclub");
    assert.equal(pub.appSecret, undefined);
    assert.ok(pub.accessToken.startsWith("••••"));
    assert.equal(pub.expiresInDays, 60);
  });

  it("handles user-cancelled OAuth callback cleanly", async () => {
    const ig = createInstagramService({ ...mockHelpers(), fetchImpl: async () => ({ ok: true, json: async () => ({}) }) });
    const { state } = ig.startOAuth();
    const res = await ig.handleOAuthCallback({ state, error: "access_denied", error_reason: "user_denied" });
    assert.equal(res.ok, false);
    assert.equal(res.cancelled, true);
  });

  it("refreshes long-lived token only when expiring within 10 days", async () => {
    let nowMs = 1700000000000;
    settingsState.instagram.accessToken = "old-long-tok";
    settingsState.instagram.userId = "17841";
    settingsState.instagram.expiresAt = new Date(nowMs + 20 * 86400000).toISOString();

    const ig = createInstagramService({
      ...mockHelpers(),
      now: () => nowMs,
      fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ access_token: "new-refreshed-tok", expires_in: 5184000 }) }),
    });

    const skipped = await ig.refreshTokenIfNeeded();
    assert.equal(skipped.refreshed, false);

    // Move clock forward so only 5 days remain
    nowMs += 15 * 86400000;
    const refreshed = await ig.refreshTokenIfNeeded();
    assert.equal(refreshed.refreshed, true);
    assert.equal(settingsState.instagram.accessToken, "new-refreshed-tok");
  });

  it("validates caption length (max 2,200) and hashtag count (max 30)", () => {
    assert.throws(() => validateCaption("a".repeat(2201)), /2200/);
    const tooManyTags = Array.from({ length: 31 }, (_, i) => `#tag${i}`).join(" ");
    assert.throws(() => validateCaption(tooManyTags), /30 hashtags/);
    assert.equal(validateCaption("Valid caption #Luxury #Watches"), "Valid caption #Luxury #Watches");
  });

  it("publishes single image and multi-slide carousel with container status polling and double-post lock", async () => {
    settingsState.instagram.accessToken = "tok-live";
    settingsState.instagram.userId = "17841";

    let pollCount = 0;
    const actions = [];
    const fetchImpl = async (url, opts = {}) => {
      if (opts.method === "POST" && url.endsWith("/17841/media")) {
        const params = new URLSearchParams(opts.body);
        const type = params.get("media_type") || (params.get("is_carousel_item") ? "CHILD" : "SINGLE");
        actions.push(`create:${type}`);
        return { ok: true, status: 200, json: async () => ({ id: `cont-${actions.length}` }) };
      }
      if (opts.method === "POST" && url.endsWith("/17841/media_publish")) {
        actions.push("publish");
        return { ok: true, status: 200, json: async () => ({ id: "media-999" }) };
      }
      if (url.includes("fields=status_code")) {
        pollCount += 1;
        actions.push(`poll:${pollCount}`);
        return {
          ok: true,
          status: 200,
          json: async () => ({ status_code: pollCount === 1 ? "IN_PROGRESS" : "FINISHED" }),
        };
      }
      if (url.includes("permalink")) {
        return { ok: true, status: 200, json: async () => ({ id: "media-999", permalink: "https://instagram.com/p/xyz/" }) };
      }
      throw new Error(`Unexpected call: ${url}`);
    };

    const ig = createInstagramService({ ...mockHelpers(), fetchImpl });

    // Single image publish
    const single = readyPostsService.upsertPost({
      title: "Single Post",
      renderedFiles: [{ index: 0, type: "cover", filename: "p1.png" }],
      caption: "Hello #Luxury",
    }).post;
    const publishedSingle = await ig.publishReadyPost(single.id);
    assert.equal(publishedSingle.status, "posted");
    assert.equal(publishedSingle.igMediaId, "media-999");
    assert.equal(publishedSingle.permalink, "https://instagram.com/p/xyz/");
    assert.ok(actions.includes("create:SINGLE"));
    assert.ok(actions.includes("poll:1"));
    assert.ok(actions.includes("poll:2"));
    assert.ok(actions.includes("publish"));

    // Multi-slide carousel publish
    actions.length = 0;
    const carousel = readyPostsService.upsertPost({
      title: "Carousel Post",
      renderedFiles: [
        { index: 0, type: "cover", filename: "p1.png" },
        { index: 1, type: "photo-text", filename: "p2.png" },
      ],
      caption: "Two slides #Watches",
    }).post;
    const publishedCarousel = await ig.publishReadyPost(carousel.id);
    assert.equal(publishedCarousel.status, "posted");
    assert.deepEqual(
      actions.filter((a) => a.startsWith("create:") || a === "publish"),
      ["create:CHILD", "create:CHILD", "create:CAROUSEL", "publish"]
    );

    // Double-post lock while status === "publishing"
    readyPostsService.patchPost(carousel.id, { status: "publishing" });
    await assert.rejects(() => ig.publishReadyPost(carousel.id), /currently publishing/);
  });

  it("scheduler publishes due posts, marks >15m overdue as missed, and skips publishing posts", async () => {
    settingsState.instagram.accessToken = "tok-live";
    settingsState.instagram.userId = "17841";
    const baseNow = 1700000000000;

    const duePost = readyPostsService.upsertPost({
      title: "Due Post",
      renderedFiles: [{ index: 0, type: "cover", filename: "p1.png" }],
      caption: "Due now",
    }).post;
    readyPostsService.schedulePost(duePost.id, new Date(baseNow - 2 * 60000).toISOString());

    const missedPost = readyPostsService.upsertPost({
      title: "Missed Post",
      renderedFiles: [{ index: 0, type: "cover", filename: "p2.png" }],
      caption: "Too late",
    }).post;
    readyPostsService.schedulePost(missedPost.id, new Date(baseNow - 20 * 60000).toISOString());

    const lockedPost = readyPostsService.upsertPost({
      title: "In Flight",
      renderedFiles: [{ index: 0, type: "cover", filename: "p1.png" }],
      caption: "Locked",
    }).post;
    readyPostsService.patchPost(lockedPost.id, { status: "publishing", scheduledAt: new Date(baseNow - 60000).toISOString() });

    const fetchImpl = async (url, opts = {}) => {
      if (opts.method === "POST" && url.endsWith("/media")) return { ok: true, json: async () => ({ id: "c1" }) };
      if (opts.method === "POST" && url.endsWith("/media_publish")) return { ok: true, json: async () => ({ id: "m1" }) };
      if (url.includes("fields=status_code")) return { ok: true, json: async () => ({ status_code: "FINISHED" }) };
      if (url.includes("permalink")) return { ok: true, json: async () => ({ id: "m1", permalink: "https://instagram.com/p/m1/" }) };
      return { ok: true, json: async () => ({}) };
    };

    const ig = createInstagramService({ ...mockHelpers(), fetchImpl, now: () => baseNow });
    const scheduler = createScheduler({ readyPostsService, instagramService: ig, now: () => baseNow });
    const tickRes = await scheduler.tick();

    assert.deepEqual(tickRes.published, [duePost.id]);
    assert.deepEqual(tickRes.missed, [missedPost.id]);
    assert.equal(readyPostsService.getById(duePost.id).status, "posted");
    assert.equal(readyPostsService.getById(missedPost.id).status, "missed");
    assert.equal(readyPostsService.getById(lockedPost.id).status, "publishing");
  });

  it("never exposes appSecret or full accessToken in /api/settings", async () => {
    const ig = createInstagramService({ ...mockHelpers() });
    const app = createApp({ readyPostsService, instagramService: ig });
    const srv = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
    try {
      const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/settings`).then((r) => r.json());
      assert.equal(res.data.instagram.appSecret, undefined);
      assert.equal(res.data.instagram.hasSecret, true);
    } finally {
      await new Promise((r) => srv.close(r));
    }
  });
});
