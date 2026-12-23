const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const { extractImageMetadata } = require("../src/image-metadata");
const { checkImageLicense, loadLicenseConfig } = require("../src/license-checker");
const { createApp } = require("../src/server");

function buildPngWithTextChunk(key, value) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const textPayload = Buffer.concat([Buffer.from(key, "latin1"), Buffer.from([0]), Buffer.from(value, "utf8")]);
  const chunkHeader = Buffer.alloc(8);
  chunkHeader.writeUInt32BE(textPayload.length, 0);
  chunkHeader.write("tEXt", 4, 4, "ascii");
  const crc = Buffer.alloc(4);
  const iendHeader = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0, 0, 0, 0]);
  return Buffer.concat([sig, chunkHeader, textPayload, crc, iendHeader]);
}

function startServer(app) {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
  });
}

describe("Image License Check", () => {
  it("loads editable whitelist and red-flag domain lists from config/license-domains.json", () => {
    const cfg = loadLicenseConfig();
    assert.ok(cfg.whitelist.stockFree.includes("images.unsplash.com"));
    assert.ok(cfg.whitelist.pressRooms.includes("press.ferrari.com"));
    assert.ok(cfg.redFlags.stockAgencies.includes("gettyimages.com"));
    assert.ok(cfg.redFlags.majorPublications.includes("nytimes.com"));
  });

  it("marks whitelisted stock-free and brand press-room domains GREEN", async () => {
    const unsplash = await checkImageLicense({
      sourceUrl: "https://images.unsplash.com/photo-12345?w=1200",
      env: {},
    });
    assert.equal(unsplash.verdict, "GREEN");

    const ferrari = await checkImageLicense({
      sourceUrl: "https://press.ferrari.com/media/hero.jpg",
      env: {},
    });
    assert.equal(ferrari.verdict, "GREEN");
  });

  it("confirms Wikimedia Commons license via API and defaults to YELLOW if API fails", async () => {
    const okFetch = async () => ({
      ok: true,
      json: async () => ({
        query: {
          pages: {
            1: {
              imageinfo: [{ extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" }, Copyrighted: { value: "True" } } }],
            },
          },
        },
      }),
    });
    const green = await checkImageLicense({
      sourceUrl: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Example.jpg",
      fetchImpl: okFetch,
      env: {},
    });
    assert.equal(green.verdict, "GREEN");
    assert.match(green.reason, /CC BY-SA 4\.0/);

    const failFetch = async () => {
      throw new Error("network down");
    };
    const yellow = await checkImageLicense({
      sourceUrl: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Example.jpg",
      fetchImpl: failFetch,
      env: {},
    });
    assert.equal(yellow.verdict, "YELLOW");
  });

  it("extracts PNG copyright metadata and marks image RED", async () => {
    const pngBuf = buildPngWithTextChunk("Copyright", "© 2026 Getty Images / John Doe");
    const meta = extractImageMetadata(pngBuf);
    assert.equal(meta.hasCopyrightNotice, true);
    assert.match(meta.copyright, /Getty Images/);

    const res = await checkImageLicense({
      sourceUrl: "https://unknown-blog.example.com/photo.png",
      fetchImpl: async () => ({
        ok: true,
        arrayBuffer: async () => pngBuf.buffer.slice(pngBuf.byteOffset, pngBuf.byteOffset + pngBuf.byteLength),
      }),
      env: {},
    });
    assert.equal(res.verdict, "RED");
    assert.equal(res.sourceType, "metadata");
  });

  it("marks RED when Google Vision Web Detection finds Getty or a major publication", async () => {
    const mockFetch = async (url) => {
      if (url.includes("vision.googleapis.com")) {
        return {
          ok: true,
          json: async () => ({
            responses: [
              {
                webDetection: {
                  pagesWithMatchingImages: [{ url: "https://www.gettyimages.com/detail/photo/123" }],
                },
              },
            ],
          }),
        };
      }
      return { ok: false, status: 404 };
    };

    const res = await checkImageLicense({
      sourceUrl: "https://cdn.example-blog.com/supercar.jpg",
      env: { GOOGLE_VISION_API_KEY: "test-vision-key" },
      fetchImpl: mockFetch,
    });
    assert.equal(res.verdict, "RED");
    assert.ok(res.redFlagMatches.includes("gettyimages.com"));
  });

  it("falls back to TinEye when Google Vision fails and defaults to YELLOW when all keys missing or failing", async () => {
    const tineyeFetch = async (url) => {
      if (url.includes("vision.googleapis.com")) throw new Error("vision down");
      if (url.includes("api.tineye.com")) {
        return {
          ok: true,
          json: async () => ({
            results: {
              matches: [{ backlinks: [{ url: "https://www.shutterstock.com/image-photo/999" }] }],
            },
          }),
        };
      }
      return { ok: false, status: 404 };
    };

    const red = await checkImageLicense({
      sourceUrl: "https://cdn.example-blog.com/watch.jpg",
      env: { GOOGLE_VISION_API_KEY: "k1", TINEYE_API_KEY: "k2" },
      fetchImpl: tineyeFetch,
    });
    assert.equal(red.verdict, "RED");
    assert.ok(red.redFlagMatches.includes("shutterstock.com"));

    const noKey = await checkImageLicense({
      sourceUrl: "https://cdn.example-blog.com/watch.jpg",
      env: {},
      fetchImpl: async () => ({ ok: false, status: 404 }),
    });
    assert.equal(noKey.verdict, "YELLOW");

    const failedApi = await checkImageLicense({
      sourceUrl: "https://cdn.example-blog.com/watch.jpg",
      env: { GOOGLE_VISION_API_KEY: "k1" },
      fetchImpl: async () => {
        throw new Error("timeout");
      },
    });
    assert.equal(failedApi.verdict, "YELLOW");
  });

  it("exposes POST /api/license-check without breaking existing routes", async () => {
    const app = createApp({
      licenseChecker: {
        checkImageLicense: async ({ sourceUrl }) => ({
          verdict: sourceUrl.includes("unsplash") ? "GREEN" : "YELLOW",
          reason: sourceUrl.includes("unsplash") ? "Whitelisted source" : "Source unknown",
          sourceType: "test",
          metadata: { copyright: "", creator: "", credit: "" },
          matchedPages: [],
          redFlagMatches: [],
        }),
      },
    });
    const { server, baseUrl } = await startServer(app);
    try {
      const res = await fetch(`${baseUrl}/api/license-check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          articleUrl: "https://example.com/story",
          images: [
            { url: "/data/images/1/a.jpg", sourceUrl: "https://images.unsplash.com/photo-1" },
            { url: "/data/images/1/b.jpg", sourceUrl: "https://unknown.example.com/b.jpg" },
          ],
        }),
      }).then((r) => r.json());
      assert.equal(res.success, true);
      assert.equal(res.data.results.length, 2);
      assert.equal(res.data.results[0].verdict, "GREEN");
      assert.equal(res.data.results[1].verdict, "YELLOW");
    } finally {
      await new Promise((r) => server.close(r));
    }
  });
});
