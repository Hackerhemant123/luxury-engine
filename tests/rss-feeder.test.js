const { describe, it, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");

const { createApp } = require("../src/server");
const newsFinder = require("../src/news-finder");

function createTempStorage() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "le-rss-test-"));
  const settingsPath = path.join(dir, "settings.json");
  let settings = {
    brandText: "trillionairesmensclub",
    brandHandle: "@trillionairesmensclub",
    categoryPresets: {},
    targetMix: {},
    rssFeeds: [],
    appearance: { theme: "light", accent: "orange" },
    aiConfig: { provider: "local", apiKey: "", model: "", baseUrl: "" },
    instagram: {},
    buffer: {},
    cloudinary: {},
    hookLab: { enabled: false, minScore: 70, mode: "review" },
  };
  return {
    dir,
    getSettings: () => settings,
    saveSettings: (next) => {
      settings = next;
      fs.writeFileSync(settingsPath, JSON.stringify(next, null, 2), "utf8");
      return settings;
    },
    getHistory: () => [],
    getQueue: () => [],
    getCustomTemplates: () => [],
    getCachedDailyBrief: () => null,
    saveCachedDailyBrief: (b) => b,
    listRecentImages: () => [],
    getStorageStats: () => ({ path: dir, usedMb: 0 }),
  };
}

function startServer(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

describe("Custom RSS Feeder (Settings -> RSS Feeder & Homepage)", () => {
  const cleanups = [];

  afterEach(async () => {
    newsFinder.resetNewsCache();
    while (cleanups.length) {
      const fn = cleanups.pop();
      await fn();
    }
  });

  it("discoverRssFeed auto-discovers feed link from website HTML", async () => {
    const html = `<html><head><link rel="alternate" type="application/rss+xml" title="Lux Feed" href="/feed.xml" /></head><body></body></html>`;
    const xml = `<?xml version="1.0"?><rss version="2.0"><channel><title>Luxury Insider</title><item><title>Rolls-Royce unveils bespoke coupe</title><link>https://luxury.example.com/1</link><description>One-of-one bespoke launch.</description></item></channel></rss>`;

    const mockFetch = async (url) => {
      if (url === "https://luxury.example.com/") {
        return { ok: true, url, headers: { get: () => "text/html" }, text: async () => html };
      }
      if (url === "https://luxury.example.com/feed.xml") {
        return { ok: true, url, headers: { get: () => "application/rss+xml" }, text: async () => xml };
      }
      return { ok: false, status: 404, text: async () => "" };
    };

    const res = await newsFinder.discoverRssFeed("luxury.example.com", {
      category: "Cars",
      fetchImpl: mockFetch,
    });
    assert.equal(res.feed.name, "Luxury Insider");
    assert.equal(res.feed.category, "Cars");
    assert.equal(res.feed.url, "https://luxury.example.com/feed.xml");
    assert.equal(res.itemCount, 1);
  });

  it("GET /api/news returns empty when no custom feeds exist, and manages feeds via /api/rss-feeds", async () => {
    const storage = createTempStorage();
    const app = createApp({ storage });
    const { server, baseUrl } = await startServer(app);
    cleanups.push(() => new Promise((r) => server.close(r)));
    cleanups.push(async () => fs.rmSync(storage.dir, { recursive: true, force: true }));

    // 1. Empty by default (no built-in noisy feeds)
    const emptyNews = await fetch(`${baseUrl}/api/news`).then((r) => r.json());
    assert.equal(emptyNews.success, true);
    assert.deepEqual(emptyNews.data.feeds, []);
    assert.deepEqual(emptyNews.data.items, []);

    // 2. Add a feed directly via storage & delete/clear via API
    storage.saveSettings({
      ...storage.getSettings(),
      rssFeeds: [{ id: "hodinkee", name: "Hodinkee", category: "Watches", url: "https://www.hodinkee.com/articles.rss" }],
    });

    const listRes = await fetch(`${baseUrl}/api/rss-feeds`).then((r) => r.json());
    assert.equal(listRes.success, true);
    assert.equal(listRes.data.feeds.length, 1);
    assert.equal(listRes.data.feeds[0].id, "hodinkee");

    const delRes = await fetch(`${baseUrl}/api/rss-feeds/hodinkee`, { method: "DELETE" }).then((r) => r.json());
    assert.equal(delRes.success, true);
    assert.deepEqual(delRes.data.feeds, []);

    storage.saveSettings({
      ...storage.getSettings(),
      rssFeeds: [{ id: "a", name: "A", category: "Cars", url: "https://a.example.com/feed" }],
    });
    const clearRes = await fetch(`${baseUrl}/api/rss-feeds/clear`, { method: "POST" }).then((r) => r.json());
    assert.equal(clearRes.success, true);
    assert.deepEqual(clearRes.data.feeds, []);
  });

  it("auto-categorizes each article individually when feed category is Auto and supports PATCH /api/rss-feeds/:id", async () => {
    const multiXml = `<?xml version="1.0"?><rss version="2.0"><channel><title>Luxbook</title>
      <item><title>Patek Philippe unveils new perpetual calendar</title><link>https://luxbook.example.com/1</link><description>A rare tourbillon watch release.</description></item>
      <item><title>Ferrari launches 2026 V12 supercar</title><link>https://luxbook.example.com/2</link><description>New flagship hypercar.</description></item>
      <item><title>Aman opens ultra-luxury desert resort</title><link>https://luxbook.example.com/3</link><category>Hotels</category><description>Private villas and spa retreat.</description></item>
      <item><title>Dior Paris runway showcase</title><link>https://luxbook.example.com/4</link><description>Haute couture fashion collection.</description></item>
    </channel></rss>`;

    const items = newsFinder.parseRssXml(multiXml, { id: "luxbook", name: "Luxbook", category: "Auto" });
    assert.equal(items.length, 4);
    assert.equal(items[0].category, "Watches");
    assert.equal(items[1].category, "Cars");
    assert.equal(items[2].category, "Hotels");
    assert.equal(items[3].category, "Fashion");

    const storage = createTempStorage();
    storage.saveSettings({
      ...storage.getSettings(),
      rssFeeds: [{ id: "luxbook", name: "Luxbook", category: "Trending", url: "https://luxbook.in/feed/" }],
    });
    const app = createApp({ storage });
    const { server, baseUrl } = await startServer(app);
    cleanups.push(() => new Promise((r) => server.close(r)));
    cleanups.push(async () => fs.rmSync(storage.dir, { recursive: true, force: true }));

    const patchRes = await fetch(`${baseUrl}/api/rss-feeds/luxbook`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: "Auto" }),
    }).then((r) => r.json());
    assert.equal(patchRes.success, true);
    assert.equal(patchRes.data.feed.category, "Auto");
  });
});
