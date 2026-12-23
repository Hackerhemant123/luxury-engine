const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { computeContentMix, DEFAULT_TARGET_MIX } = require("../src/analytics");
const { rankDailyBrief, DEFAULT_RSS_FEEDS, CONTENT_BUCKETS } = require("../src/news-finder");

describe("workflow helpers (mix tracker & daily brief)", () => {
  it("covers all 11 content buckets and 30+ curated luxury RSS sources", () => {
    assert.equal(CONTENT_BUCKETS.length, 11);
    assert.ok(DEFAULT_RSS_FEEDS.length >= 30);
    const sources = DEFAULT_RSS_FEEDS.map((f) => f.name);
    assert.ok(sources.includes("Hodinkee"));
    assert.ok(sources.includes("Autocar India"));
    assert.ok(sources.includes("Mansion Global"));
    assert.ok(sources.includes("r/watches"));
    assert.ok(sources.includes("Motorsport.com F1"));
  });
  it("computes content mix percentages, warnings, and suggested next category", () => {
    const now = new Date("2026-11-25T12:00:00Z").getTime();
    const history = [
      { category: "Cars", createdAt: "2026-11-24T10:00:00Z" },
      { category: "Cars", createdAt: "2026-11-23T10:00:00Z" },
      { category: "Cars", createdAt: "2026-11-22T10:00:00Z" },
      { category: "Watches", createdAt: "2026-11-01T10:00:00Z" },
    ];

    const mix = computeContentMix(history, DEFAULT_TARGET_MIX, 14, now);
    assert.equal(mix.total, 3);
    const carsRow = mix.breakdown.find((b) => b.category === "Cars");
    assert.equal(carsRow.actualPct, 100);
    assert.ok(mix.warnings.some((w) => w.includes("Cars is 100%")));
    assert.ok(mix.warnings.some((w) => w.includes("No Watches posts in 24 days")));
    assert.ok(mix.suggestedCategory !== "Cars");
  });

  it("ranks daily brief top 10 stories with mix category boost", () => {
    const now = new Date("2026-11-25T12:00:00Z").getTime();
    const items = [
      { id: "1", title: "Car News", category: "Cars", pubDate: "2026-11-25T11:00:00Z" },
      { id: "2", title: "Watch News", category: "Watches", pubDate: "2026-11-25T09:00:00Z" },
      { id: "3", title: "Old News", category: "Hotels", pubDate: "2026-11-20T09:00:00Z" },
    ];

    const ranked = rankDailyBrief(items, "Watches", now);
    assert.equal(ranked[0].id, "2"); // boosted by Watches mix need
  });
});
