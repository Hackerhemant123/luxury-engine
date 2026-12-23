const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const zlib = require("zlib");

const { getImageDimensions } = require("../src/image-utils");
const {
  fetchArticle,
  parseLargestSrcsetEntry,
  normalizeImageDedupeKey,
  downloadAndFilterImages,
} = require("../src/article-fetcher");
const { normalizeImageSrc, renderGraphic } = require("../src/renderer");
const { createApp } = require("../src/server");
const storage = require("../src/storage");

function makePngBuffer(width, height, fillByte = 128) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB

  const row = Buffer.alloc(1 + Math.min(width, 64) * 3, fillByte);
  row[0] = 0;
  // Use zlib compressed payload large enough to pass >= 1024 bytes minimum check
  const rawScanlines = Buffer.alloc(Math.max(1200, (1 + width * 3) * Math.min(height, 4)), fillByte);
  const idat = zlib.deflateSync(rawScanlines, { level: 0 });

  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, "ascii");
    const crc = Buffer.alloc(4);
    return Buffer.concat([len, typeBuf, data, crc]);
  }

  return Buffer.concat([signature, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

function makeTiny1x1Png() {
  return Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64"
  );
}

describe("extracted images & local serving", () => {
  it("parses PNG, JPEG, GIF, and SVG headers cleanly", () => {
    const png = makePngBuffer(1920, 1080);
    const dPng = getImageDimensions(png);
    assert.equal(dPng.format, "png");
    assert.equal(dPng.width, 1920);
    assert.equal(dPng.height, 1080);

    // Minimal valid JPEG SOF0 header
    const jpeg = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
      0x00, 0x01, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x05, 0x46, 0x04, 0x38, 0x03, 0x01, 0x11,
      0x00, 0xff, 0xd9,
    ]);
    const dJpg = getImageDimensions(jpeg);
    assert.equal(dJpg.format, "jpeg");
    assert.equal(dJpg.width, 1080);
    assert.equal(dJpg.height, 1350);

    const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"></svg>');
    assert.equal(getImageDimensions(svg).format, "svg");
  });

  it("picks largest srcset entry even with commas in CDN URLs", () => {
    const picked = parseLargestSrcsetEntry(
      "https://cdn.example.com/w_400,q_80/car.jpg 400w, https://cdn.example.com/w_1920,q_80/car.jpg 1920w",
      "https://example.com"
    );
    assert.equal(picked.url, "https://cdn.example.com/w_1920,q_80/car.jpg");
    assert.equal(picked.widthHint, 1920);
  });

  it("normalizes size variants to the same dedupe key", () => {
    assert.equal(
      normalizeImageDedupeKey("https://cdn.example.com/photos/yacht-768x512.jpg?quality=80"),
      normalizeImageDedupeKey("https://cdn.example.com/photos/yacht-1600x1067.jpg?quality=90")
    );
    assert.equal(
      normalizeImageDedupeKey("https://cdn.example.com/villa.jpg?w=640&q=75"),
      normalizeImageDedupeKey("https://cdn.example.com/villa.jpg?w=1920&q=90")
    );
  });

  it("extracts og:image, twitter:image, lazy-load & srcset images, filters junk/<600px, downloads locally, and deduplicates", async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-art-imgs-"));
    const body = "Bugatti unveiled a bespoke hypercar at Villa d'Este with coachbuilt carbon bodywork. ".repeat(10);
    const html = `<!DOCTYPE html><html><head>
      <title>Bugatti Villa d'Este</title>
      <meta property="og:image" content="https://cdn.example.com/hero.png?w=1920" />
      <meta name="twitter:image" content="https://cdn.example.com/hero.png?w=800" />
    </head><body>
      <nav><img src="https://cdn.example.com/nav-banner.png" width="1200" height="400" /></nav>
      <article>
        <p>${body}</p>
        <img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" data-src="/media/interior.png" />
        <img data-lazy-src="/media/engine-lowres.png" />
        <picture>
          <source srcset="/media/cockpit-600w.png 600w, /media/cockpit-1400w.png 1400w" />
          <img src="/media/cockpit-600w.png" />
        </picture>
        <img src="/media/too-small.png" />
        <img src="/media/broken-404.png" />
        <img src="/media/vector.svg" />
        <img src="/media/site-logo.png" width="1200" height="400" />
        <img src="/media/ad_banner.png" width="1200" height="400" />
        <img class="author-avatar" src="/media/writer.png" width="800" height="800" />
      </article>
    </body></html>`;

    const img1920 = makePngBuffer(1920, 1080, 10);
    const img800 = makePngBuffer(800, 450, 20);
    const imgInterior = makePngBuffer(1600, 1200, 30);
    const imgLowRes = makePngBuffer(900, 600, 40);
    const imgCockpit1400 = makePngBuffer(1400, 933, 50);
    const imgTooSmall = makePngBuffer(500, 400, 60);

    const binaryMap = new Map([
      ["https://cdn.example.com/hero.png?w=1920", img1920],
      ["https://cdn.example.com/hero.png?w=800", img800],
      ["https://news.example.com/media/interior.png", imgInterior],
      ["https://news.example.com/media/engine-lowres.png", imgLowRes],
      ["https://news.example.com/media/cockpit-1400w.png", imgCockpit1400],
      ["https://news.example.com/media/too-small.png", imgTooSmall],
    ]);

    const mockFetch = async (url) => {
      if (url === "https://news.example.com/story") {
        return {
          ok: true,
          status: 200,
          url,
          headers: { get: () => null },
          text: async () => html,
        };
      }
      if (binaryMap.has(url)) {
        const buf = binaryMap.get(url);
        return {
          ok: true,
          status: 200,
          headers: { get: (k) => (k.toLowerCase() === "content-type" ? "image/png" : null) },
          arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
        };
      }
      return { ok: false, status: 404, headers: { get: () => null } };
    };

    try {
      const res = await fetchArticle("https://news.example.com/story", {
        fetchImpl: mockFetch,
        disableHeadless: true,
        downloadImages: true,
        imagesDir: tempDir,
        articleId: "art-test-01",
      });

      assert.equal(res.images.length, 4);
      // Largest hero kept (1920x1080), 800w duplicate skipped
      assert.equal(res.images[0].width, 1920);
      assert.equal(res.images[0].height, 1080);
      assert.equal(res.images[0].lowRes, false);
      assert.ok(res.images[0].url.startsWith("/data/images/art-test-01/"));

      // Interior 1600x1200 from data-src
      assert.equal(res.images[1].width, 1600);
      assert.equal(res.images[1].lowRes, false);

      // Low-res 900x600 (>=600 kept, <1080 flagged lowRes)
      assert.equal(res.images[2].width, 900);
      assert.equal(res.images[2].lowRes, true);

      // Largest srcset entry (1400w)
      assert.equal(res.images[3].width, 1400);
      assert.equal(res.images[3].sourceUrl, "https://news.example.com/media/cockpit-1400w.png");

      // Verify files actually exist in data/images/art-test-01/
      for (const img of res.images) {
        const fileName = path.basename(img.url);
        assert.equal(fs.existsSync(path.join(tempDir, "art-test-01", fileName)), true);
      }
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("handles failed downloads quietly without failing", async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-art-fail-"));
    try {
      const images = await downloadAndFilterImages(
        [{ url: "https://blocked.example.com/hotlink.jpg", width: 1200, height: 800 }],
        {
          articleUrl: "https://blocked.example.com/post",
          imagesDir: tempDir,
          articleId: "art-fail",
          fetchImpl: async () => {
            throw new Error("403 Forbidden");
          },
        }
      );
      assert.deepEqual(images, []);
      assert.equal(fs.existsSync(path.join(tempDir, "art-fail")), false);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it("serves local /data/images/<article-id>/ files, resolves them in renderer, and exports PNG", async () => {
    const articleDir = path.join(storage.IMAGES_DIR, "test-article-render");
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-render-out-"));
    fs.mkdirSync(articleDir, { recursive: true });
    const imgFile = path.join(articleDir, "sample.png");
    fs.writeFileSync(imgFile, makeTiny1x1Png());

    try {
      const localUrl = "/data/images/test-article-render/sample.png";
      const normalized = normalizeImageSrc(localUrl);
      assert.ok(normalized.startsWith("data:image/png;base64,"));

      // Verify HTTP static serving
      const app = createApp();
      const srv = await new Promise((resolve) => {
        const s = app.listen(0, "127.0.0.1", () => resolve(s));
      });
      try {
        const res = await fetch(`http://127.0.0.1:${srv.address().port}${localUrl}`);
        assert.equal(res.status, 200);
      } finally {
        await new Promise((r) => srv.close(r));
      }

      // Verify actual Puppeteer PNG export with local image
      const rendered = await renderGraphic({
        templateId: "portrait",
        mainImage: localUrl,
        circleImage: localUrl,
        headline: "Local Image Export Test",
        category: "WATCHES",
        outputDir: outDir,
      });
      assert.equal(rendered.width, 2160);
      assert.equal(rendered.height, 2700);
      assert.ok(rendered.buffer.length > 1000);
      assert.equal(fs.existsSync(rendered.outputPath), true);
    } finally {
      fs.rmSync(articleDir, { recursive: true, force: true });
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });
});
