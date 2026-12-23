const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");
const puppeteer = require("puppeteer");

const CategorySnap = require("../public/category-snap");
const { renderTemplateHtml } = require("../src/templates");
const { renderGraphic, resolveExecutablePath } = require("../src/renderer");
const { createApp } = require("../src/server");

function makeTinyPngDataUrl() {
  return (
    "data:image/png;base64," +
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
  );
}

describe("movable category tag", () => {
  it("detects saved positions and keeps tags inside 4:5 / 1:1 safe zones", () => {
    assert.equal(CategorySnap.hasSavedCategoryPosition({}), false);
    assert.equal(CategorySnap.hasSavedCategoryPosition({ categoryX: null, categoryY: null }), false);
    assert.equal(CategorySnap.hasSavedCategoryPosition({ categoryX: 10, categoryY: 20 }), true);

    const tpl = { width: 1080, height: 1350 };
    const bounds = CategorySnap.getCategorySafeBounds(tpl, 180, 36);
    assert.equal(bounds.minX, 96);
    assert.equal(bounds.maxX, 804); // 1080 - 96 - 180
    assert.equal(bounds.minY, 48);
    assert.equal(bounds.maxY, 1266); // 1350 - 48 - 36

    const clampedLow = CategorySnap.clampCategoryPosition(-20, -10, tpl, 180, 36);
    assert.equal(clampedLow.xPct, bounds.minXPct);
    assert.equal(clampedLow.yPct, bounds.minYPct);

    const clampedHigh = CategorySnap.clampCategoryPosition(99, 99, tpl, 180, 36);
    assert.equal(clampedHigh.xPct, bounds.maxXPct);
    assert.equal(clampedHigh.yPct, bounds.maxYPct);
  });

  it("provides 5 snap points and snaps only when close, allowing free drag otherwise", () => {
    const tpl = { width: 1080, height: 1350 };
    const defaultPos = { xPct: 4.63, yPct: 76.0 };
    const snaps = CategorySnap.getCategorySnapPoints(tpl, 180, 36, defaultPos);
    assert.deepEqual(
      snaps.map((s) => s.id),
      ["default", "top-left", "top-right", "bottom-left", "bottom-right"]
    );

    // Near top-right -> snaps to top-right
    const tr = snaps.find((s) => s.id === "top-right");
    const snappedTr = CategorySnap.snapCategoryPosition(tr.xPct - 1.2, tr.yPct + 0.8, tpl, 180, 36, defaultPos, 36);
    assert.equal(snappedTr.snappedId, "top-right");
    assert.equal(snappedTr.xPct, tr.xPct);
    assert.equal(snappedTr.yPct, tr.yPct);

    // Near default -> snaps to default
    const snappedDef = CategorySnap.snapCategoryPosition(5.1, 75.5, tpl, 180, 36, defaultPos, 36);
    assert.equal(snappedDef.snappedId, "default");

    // Center of canvas -> free drag, no snap
    const free = CategorySnap.snapCategoryPosition(42.5, 45.25, tpl, 180, 36, defaultPos, 36);
    assert.equal(free.snappedId, null);
    assert.equal(free.xPct, 42.5);
    assert.equal(free.yPct, 45.25);

    // Outside safe-zone (top-left corner and near bottom) -> snaps back inside safe zone
    const bounds = CategorySnap.getCategorySafeBounds(tpl, 180, 36);
    const topEdge = CategorySnap.snapCategoryPosition(1.0, 2.0, tpl, 180, 36, defaultPos, 36);
    assert.equal(topEdge.xPct, bounds.minXPct);
    assert.equal(topEdge.yPct, bounds.minYPct);

    const bottomEdge = CategorySnap.snapCategoryPosition(30.0, 98.0, tpl, 180, 36, defaultPos, 36);
    assert.equal(bottomEdge.xPct, 30);
    assert.equal(bottomEdge.yPct, bounds.maxYPct);
  });

  it("renders default flow when no position is saved and absolute position when saved", () => {
    const defaultHtml = renderTemplateHtml("portrait", {
      mainImage: makeTinyPngDataUrl(),
      headline: "Test Headline",
      category: "REAL ESTATE",
    });
    assert.ok(!defaultHtml.includes('<div class="category-pill category-pill-positioned"'));
    assert.ok(defaultHtml.includes('<div class="editorial-block">'));
    assert.ok(/<div class="category-pill"[^>]*>REAL ESTATE<\/div>/.test(defaultHtml));

    const customHtml = renderTemplateHtml("portrait", {
      mainImage: makeTinyPngDataUrl(),
      headline: "Test Headline",
      category: "REAL ESTATE",
      categoryX: 74.07,
      categoryY: 11.19,
    });
    assert.ok(customHtml.includes('<div class="category-pill category-pill-positioned"'));
    assert.ok(customHtml.includes("left: 74.07%; top: 11.19%;"));
  });

  it("forwards categoryX/categoryY in POST /api/render and places tag at exact relative position in 2160x2700 PNG export", async () => {
    let capturedArgs = null;
    const mockRenderer = {
      renderGraphic: async (args) => {
        capturedArgs = args;
        return { filename: "tag.png", outputPath: "/tmp/tag.png", width: 2160, height: 2700 };
      },
      renderCarousel: async () => ({ slides: [], zipFilename: "a.zip" }),
    };

    const app = createApp({ renderer: mockRenderer });
    const srv = await new Promise((resolve) => {
      const s = app.listen(0, "127.0.0.1", () => resolve(s));
    });
    try {
      const res = await fetch(`http://127.0.0.1:${srv.address().port}/api/render`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          template: "portrait",
          main_image: makeTinyPngDataUrl(),
          showCircle: false,
          headline: "Malibu Penthouse",
          category: "REAL ESTATE",
          categoryX: 74.07,
          categoryY: 11.19,
        }),
      }).then((r) => r.json());
      assert.equal(res.success, true);
      assert.equal(capturedArgs.categoryX, 74.07);
      assert.equal(capturedArgs.categoryY, 11.19);
    } finally {
      await new Promise((r) => srv.close(r));
    }

    // Verify rendered Puppeteer 2160x2700 PNG export + exact relative position inside headless browser
    const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-tag-render-"));
    try {
      const rendered = await renderGraphic({
        templateId: "portrait",
        mainImage: makeTinyPngDataUrl(),
        showCircle: false,
        headline: "Malibu Penthouse",
        category: "REAL ESTATE",
        categoryX: 74.07,
        categoryY: 11.19,
        outputDir: outDir,
      });
      assert.equal(rendered.width, 2160);
      assert.equal(rendered.height, 2700);
      assert.equal(rendered.buffer.readUInt32BE(16), 2160);
      assert.equal(rendered.buffer.readUInt32BE(20), 2700);

      // Verify DOM layout coordinates at 2x viewport scale match preview percentages
      const html = renderTemplateHtml("portrait", {
        mainImage: makeTinyPngDataUrl(),
        headline: "Malibu Penthouse",
        category: "REAL ESTATE",
        categoryX: 74.07,
        categoryY: 11.19,
      });
      const executablePath = resolveExecutablePath();
      const browser = await puppeteer.launch({
        headless: true,
        ...(executablePath ? { executablePath } : {}),
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
      });
      try {
        const page = await browser.newPage();
        await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: 2 });
        await page.setContent(html, { waitUntil: "load" });
        const box = await page.evaluate(() => {
          const el = document.querySelector(".category-pill-positioned");
          const r = el.getBoundingClientRect();
          return { leftPct: (r.left / 1080) * 100, topPct: (r.top / 1350) * 100 };
        });
        assert.ok(Math.abs(box.leftPct - 74.07) < 0.05, `leftPct was ${box.leftPct}`);
        assert.ok(Math.abs(box.topPct - 11.19) < 0.05, `topPct was ${box.topPct}`);
      } finally {
        await browser.close();
      }
    } finally {
      fs.rmSync(outDir, { recursive: true, force: true });
    }
  });
});
