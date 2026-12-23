const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  generatePostFromTopic,
  buildFallbackContent,
  generateStoryBreakdown,
  regenerateSingleSlide,
  extractFactCheckNumbers,
  generateCaption,
  inferCategoryFromText,
} = require("../src/ai-pipeline");

describe("ai-pipeline", () => {
  it("generates fallback headline and SVG data URLs when no API key is set", async () => {
    const result = await generatePostFromTopic("Malibu penthouse sells for $20M", {
      env: {},
    });

    assert.equal(result.provider, "local-fallback");
    assert.ok(result.headline.length > 0);
    assert.ok(result.headline.toUpperCase().includes("MALIBU") || result.headline.includes("Malibu"));
    assert.ok(result.mainImage.startsWith("data:image/svg+xml;base64,"));
    assert.ok(result.circleImage.startsWith("data:image/svg+xml;base64,"));
  });

  it("rejects empty or non-string topics", async () => {
    await assert.rejects(() => generatePostFromTopic("", { env: {} }), /Topic is required/);
    await assert.rejects(() => generatePostFromTopic("   ", { env: {} }), /Topic is required/);
    await assert.rejects(() => generatePostFromTopic(null, { env: {} }), /Topic is required/);
  });

  it("uses OpenAI provider when OPENAI_API_KEY is configured and fetch succeeds", async () => {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: "Inside the $45M Beverly Hills Estate" } }],
      }),
    });

    const result = await generatePostFromTopic("Beverly Hills mansion", {
      env: { OPENAI_API_KEY: "test-key" },
      fetchImpl: mockFetch,
    });

    assert.equal(result.provider, "openai");
    assert.equal(result.headline, "Inside the $45M Beverly Hills Estate");
  });

  it("falls back gracefully if external AI provider fails", async () => {
    const failingFetch = async () => {
      throw new Error("Network timeout");
    };

    const result = await generatePostFromTopic("Monaco Yacht Show", {
      env: { OPENAI_API_KEY: "test-key" },
      fetchImpl: failingFetch,
    });

    assert.equal(result.provider, "local-fallback");
    assert.ok(result.headline.length > 0);
  });

  it("buildFallbackContent formats clean headlines without mutating input", () => {
    const out = buildFallbackContent("bugatti tourbillon");
    assert.ok(out.headline.includes("Bugatti Tourbillon"));
  });

  it("generateStoryBreakdown defaults to 5-slide Isha Ambani structure without inventing numbers", async () => {
    const article =
      "In 2026, Jacob & Co. unveiled a $2.7 million tourbillon watch in Geneva. Only 18 pieces exist worldwide. The timepiece was inspired by the Bugatti Chiron and worn by Jensen Huang at a private gala. Collectors waited 3 years for delivery.";

    const result = await generateStoryBreakdown(article, { env: {} });
    assert.equal(result.slides.length, 5);
    assert.equal(result.slides[0].type, "cover");
    assert.equal(result.slides[1].type, "photo-text");
    assert.equal(result.slides[2].type, "photo-text");
    assert.equal(result.slides[3].type, "photo-caption");
    assert.equal(result.slides[4].type, "cta");

    for (const s of result.slides) {
      assert.ok(s.imageSuggestion && s.imageSuggestion.length > 0);
      const words = (s.bodyText || s.headline || "").trim().split(/\s+/).length;
      assert.ok(words <= 45, `Slide too long: ${words} words`);
    }

    assert.ok(Array.isArray(result.factCheck));
    const nums = result.factCheck.map((f) => f.value);
    assert.ok(nums.some((n) => n.includes("2026") || n.includes("2.7") || n.includes("18")));
  });

  it("regenerateSingleSlide updates only the requested slide", async () => {
    const updated = await regenerateSingleSlide(
      "In 2026, Ferrari reached $9.5 billion in valuation.",
      1,
      { type: "photo-text", role: "What Happened" },
      { env: {} }
    );
    assert.ok(updated.bodyText.length > 0);
    assert.ok(updated.imageSuggestion.length > 0);
  });

  it("extractFactCheckNumbers flags numbers present vs missing in source", () => {
    const checks = extractFactCheckNumbers(
      "In 2026, the watch cost $2.7M.",
      [{ bodyText: "In **2026**, it cost **$2.7M** and **999** units were made." }]
    );
    const byVal = new Map(checks.map((c) => [c.value, c.inSource]));
    assert.equal(byVal.get("2026"), true);
    assert.equal(byVal.get("$2.7M"), true);
    assert.equal(byVal.get("999"), false);
  });

  it("uses OpenRouter provider when OPENROUTER_API_KEY is configured", async () => {
    const mockFetch = async (url) => {
      assert.ok(url.includes("openrouter.ai"));
      return {
        ok: true,
        json: async () => ({
          choices: [{ message: { content: "Inside the $45M Monaco Estate" } }],
        }),
      };
    };

    const result = await generatePostFromTopic("Monaco mansion", {
      env: { OPENROUTER_API_KEY: "test-or-key" },
      fetchImpl: mockFetch,
    });

    assert.equal(result.provider, "openrouter");
    assert.equal(result.headline, "Inside the $45M Monaco Estate");
  });

  it("inferCategoryFromText maps buckets and extra tags with 3x title weighting", () => {
    assert.equal(inferCategoryFromText("Ferrari F1 Grand Prix victory in Monaco"), "FORMULA 1");
    assert.equal(
      inferCategoryFromText("Jacob & Co. Tourbillon Watch Review\nInspired by the Bugatti Chiron car engine."),
      "WATCHES"
    );
    assert.equal(inferCategoryFromText("Dior unveils $55,000 diamond perfume bottle fragrance"), "FRAGRANCES");
    assert.equal(inferCategoryFromText("Malibu penthouse estate hits market for $85M"), "REAL ESTATE");
  });

  it("generateCaption creates 7-paragraph template, #TrillionairesMensClub hashtags, and credits", async () => {
    const res = await generateCaption({
      slides: [{ headline: "Jacob & Co. Unveils $2.7M Watch", bodyText: "Only 18 pieces exist worldwide." }],
      category: "Watches",
      credits: ["Getty Images"],
      sourceName: "Hodinkee",
      env: {},
    });
    assert.ok(res.caption.includes("#TrillionairesMensClub"));
    assert.ok(res.caption.includes("#Watches"));
    assert.ok(res.caption.includes("Image: Getty Images"));
    assert.ok(res.caption.includes("Source: Hodinkee"));
    const bodyParagraphs = res.caption.split("\n\n").slice(0, 7);
    assert.equal(bodyParagraphs.length, 7);
  });

  it("enforces last slide as type cta even when AI returns photo-caption for slideCount=4", async () => {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                slides: [
                  { type: "cover", category: "FASHION", headline: "Gigi Hadid Steps Out in Paris" },
                  { type: "photo-text", bodyText: "Point one" },
                  { type: "photo-text", bodyText: "Point two" },
                  { type: "photo-caption", headline: "Wrong last slide type" },
                ],
              }),
            },
          },
        ],
      }),
    });
    const res = await generateStoryBreakdown("Gigi Hadid attended Paris Fashion Week in 2026.", {
      slideCount: 4,
      env: { OPENROUTER_API_KEY: "test-key" },
      fetchImpl: mockFetch,
    });
    assert.equal(res.slides.length, 4);
    assert.equal(res.slides[0].type, "cover");
    assert.equal(res.slides[3].type, "cta");
    assert.ok(res.slides[3].headline.includes("Follow"));
  });

  it("generateCaption credits both article author/source and distinct image photographer", async () => {
    const res = await generateCaption({
      slides: [{ headline: "Rolex Unveils Platinum Chronograph", bodyText: "Crafted in Geneva." }],
      category: "Watches",
      credits: ["Marco Rossi / Getty Images", "Marco Rossi / Getty Images"],
      author: "Jane Smith",
      sourceName: "Luxury Daily",
      env: {},
    });
    assert.ok(res.caption.includes("Image: Marco Rossi / Getty Images"));
    assert.ok(res.caption.includes("Author: Jane Smith"));
    assert.ok(res.caption.includes("Source: Luxury Daily"));
  });
});
