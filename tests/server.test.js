const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { createApp } = require("../src/server");

function request(server, method, path, body) {
  return new Promise((resolve, reject) => {
    const addr = server.address();
    const payload = body ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port: addr.port,
        path,
        method,
        headers: payload
          ? {
              "Content-Type": "application/json",
              "Content-Length": Buffer.byteLength(payload),
            }
          : {},
      },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(data) });
          } catch {
            resolve({ status: res.statusCode, body: data });
          }
        });
      }
    );
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

describe("server API", () => {
  let server;
  let lastRenderArgs = null;

  before(async () => {
    const mockRenderer = {
      renderGraphic: async (args) => {
        lastRenderArgs = args;
        return {
          filename: "test-output.png",
          outputPath: "/tmp/test-output.png",
          buffer: Buffer.from("fake-png-bytes"),
        };
      },
      renderCarousel: async (slides) => ({
        slides: slides.map((_, idx) => ({
          filename: `slide-0${idx + 1}.png`,
          outputPath: `/tmp/slide-0${idx + 1}.png`,
        })),
        zipFilename: "carousel-test.zip",
        zipPath: "/tmp/carousel-test.zip",
      }),
    };
    const mockAi = {
      generatePostFromTopic: async (topic) => ({
        headline: `AI: ${topic}`,
        mainImage: "data:image/png;base64,AAA",
        circleImage: "data:image/png;base64,BBB",
        provider: "mock",
      }),
      generateStoryBreakdown: async (input) => ({
        provider: "mock",
        slides: [
          { type: "cover", category: "NEWS", headline: `Cover: ${input}`, subheadline: "Teaser", imageSuggestion: "Hero shot" },
          { type: "cta", headline: "Follow for more", imageSuggestion: "Moody shot" },
        ],
        factCheck: [{ value: "2026", inSource: true }],
      }),
      regenerateSingleSlide: async (_input, idx) => ({
        type: "text-framed",
        bodyText: `Regenerated slide ${idx + 1}`,
        imageSuggestion: "Close-up detail",
      }),
    };
    const mockArticleFetcher = {
      fetchArticle: async (url) => ({
        title: "Test Article",
        text: "Article body text",
        source: "Example News",
        date: "2026-11-25",
        images: [{ url: "https://example.com/img.jpg", width: 1080, height: 1350 }],
      }),
    };

    const app = createApp({ renderer: mockRenderer, aiPipeline: mockAi, articleFetcher: mockArticleFetcher });
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", resolve);
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("GET /api/templates returns all templates", async () => {
    const res = await request(server, "GET", "/api/templates");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.length, 9);
  });

  it("POST /api/render validates required headline", async () => {
    const res = await request(server, "POST", "/api/render", {
      main_image: "data:image/png;base64,AAA",
      circle_image: "data:image/png;base64,BBB",
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it("POST /api/render renders with selected template and returns output info", async () => {
    const res = await request(server, "POST", "/api/render", {
      template: "landscape",
      main_image: "data:image/png;base64,AAA",
      circle_image: "data:image/jpeg;base64,BBB",
      headline: "Test Headline",
      category: "WATCHES",
      headlineSize: 60,
      circleSize: 240,
      circleX: 65,
      circleY: 8,
      brandText: "LUXURIOUS",
      brandPosition: "bottom-left",
      showSwipe: true,
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.filename, "test-output.png");
    assert.equal(res.body.data.url, "/outputs/test-output.png");
    assert.equal(lastRenderArgs.templateId, "landscape");
    assert.equal(lastRenderArgs.category, "WATCHES");
    assert.equal(lastRenderArgs.headlineSize, 60);
    assert.equal(lastRenderArgs.circleSize, 240);
    assert.equal(lastRenderArgs.brandText, "LUXURIOUS");
  });

  it("POST /api/generate generates post content from topic", async () => {
    const res = await request(server, "POST", "/api/generate", {
      topic: "Monaco Grand Prix Yacht",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.headline, "AI: Monaco Grand Prix Yacht");
  });

  it("POST /api/generate returns 400 when topic is missing", async () => {
    const res = await request(server, "POST", "/api/generate", {});
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it("POST /api/render-carousel renders slides and returns ZIP URL", async () => {
    const res = await request(server, "POST", "/api/render-carousel", {
      slides: [
        { type: "cover", headline: "Cover", mainImage: "data:image/png;base64,AAA", circleImage: "data:image/png;base64,BBB" },
        { type: "text-framed", bodyText: "Slide 2", mainImage: "data:image/png;base64,AAA" },
      ],
      brandText: "LUXURIOUS",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.slides.length, 2);
    assert.equal(res.body.data.zipUrl, "/outputs/carousel-test.zip");
  });

  it("POST /api/story-breakdown returns structured slides and fact-check list", async () => {
    const res = await request(server, "POST", "/api/story-breakdown", {
      input: "In 2026, a rare watch sold for $5M.",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.slides.length, 2);
    assert.equal(res.body.data.factCheck[0].value, "2026");
  });

  it("POST /api/story-breakdown/regenerate-slide regenerates a single slide", async () => {
    const res = await request(server, "POST", "/api/story-breakdown/regenerate-slide", {
      input: "In 2026, a rare watch sold for $5M.",
      slideIndex: 1,
      slide: { type: "text-framed" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.slide.bodyText, "Regenerated slide 2");
  });

  it("POST /api/fetch-article extracts article metadata and images", async () => {
    const res = await request(server, "POST", "/api/fetch-article", {
      url: "https://example.com/story",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.title, "Test Article");
    assert.equal(res.body.data.source, "Example News");
    assert.equal(res.body.data.images.length, 1);
  });

  it("GET /api/stats and GET /api/storage-info return dashboard metrics", async () => {
    const statsRes = await request(server, "GET", "/api/stats");
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.success, true);
    assert.ok(typeof statsRes.body.data.renderedToday === "number");

    const storeRes = await request(server, "GET", "/api/storage-info");
    assert.equal(storeRes.status, 200);
    assert.equal(storeRes.body.success, true);
    assert.ok(storeRes.body.data.path);
  });
});
