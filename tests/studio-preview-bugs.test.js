const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const http = require("http");
const puppeteer = require("puppeteer");

const CoverTemplate = require("../src/cover-template");
const { renderTemplateHtml } = require("../src/templates");
const { createApp } = require("../src/server");
const { resolveExecutablePath } = require("../src/renderer");

function makeTinyPngDataUrl() {
  return (
    "data:image/png;base64," +
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
  );
}

describe("Studio preview editing overlay & no-black-flash cache", () => {
  it("keeps the editing overlay and 4 arrows in Studio HTML and never in exported cover HTML", () => {
    const indexHtml = fs.readFileSync(path.resolve(__dirname, "..", "public", "index.html"), "utf8");
    assert.ok(indexHtml.includes('id="pv-edit-overlay"'));
    assert.ok(indexHtml.includes('id="pv-arrow-up"'));
    assert.ok(indexHtml.includes('id="pv-arrow-down"'));
    assert.ok(indexHtml.includes('id="pv-arrow-left"'));
    assert.ok(indexHtml.includes('id="pv-arrow-right"'));
    assert.ok(indexHtml.includes('id="pv-tag-hitbox"'));
    assert.ok(indexHtml.includes('id="pv-cover-frames"'));
    assert.ok(indexHtml.includes('id="pv-preview-error"'));
    assert.ok(indexHtml.includes('id="pv-retry-btn"'));

    const exportedHtml = renderTemplateHtml("portrait", {
      mainImage: makeTinyPngDataUrl(),
      headline: "Bugatti unveils tourbillon",
      subheadline: "A 1,800 hp masterpiece.",
      category: "CARS",
      imageX: 42,
      imageY: 28,
    });
    assert.equal(exportedHtml, CoverTemplate.renderCoverHtml({
      mainImage: makeTinyPngDataUrl(),
      headline: "Bugatti unveils tourbillon",
      subheadline: "A 1,800 hp masterpiece.",
      category: "CARS",
      imageX: 42,
      imageY: 28,
    }));
    assert.ok(!exportedHtml.includes("pv-edit-overlay"));
    assert.ok(!exportedHtml.includes("pv-img-arrow"));
    assert.ok(!exportedHtml.includes("pv-tag-hitbox"));
    assert.ok(!exportedHtml.includes("pv-preview-error"));
  });

  it("moves Pos by 1% (Shift=5%) on arrow clicks, updates Pos on drag, and avoids black flash on 1->2->3->1", async () => {
    const app = createApp({
      storage: {
        IMAGES_DIR: path.resolve(__dirname, "..", "data", "images"),
        LOGOS_DIR: path.resolve(__dirname, "..", "assets", "logos"),
        getSettings: () => ({ brandText: "TMC", ai: {} }),
        getHistory: () => [],
        getQueue: () => [],
        getStorageStats: () => ({}),
        listHistory: () => [],
        listQueue: () => [],
        listLogos: () => [],
      },
    });
    const srv = await new Promise((resolve) => {
      const s = http.createServer(app).listen(0, "127.0.0.1", () => resolve(s));
    });

    const executablePath = resolveExecutablePath();
    const browser = await puppeteer.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });

    try {
      const port = srv.address().port;
      const page = await browser.newPage();
      await page.setViewport({ width: 1440, height: 960 });
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "networkidle0" });
      await page.click('.nav-item[data-page="studio"]');

      // Wait for initial cover iframe in #pv-cover-frames
      await page.waitForSelector("#pv-cover-frames iframe.pv-cover-iframe");

      // 1. Check 4 arrows: 1% click, 5% Shift+click
      const readPos = () => page.$eval("#img-pos-readout", (el) => el.textContent);
      assert.equal(await readPos(), "Pos: 50%, 35%");

      await page.click("#pv-arrow-right");
      assert.equal(await readPos(), "Pos: 51%, 35%");

      await page.click("#pv-arrow-left");
      assert.equal(await readPos(), "Pos: 50%, 35%");

      await page.click("#pv-arrow-up");
      assert.equal(await readPos(), "Pos: 50%, 34%");

      await page.click("#pv-arrow-down");
      assert.equal(await readPos(), "Pos: 50%, 35%");

      await page.keyboard.down("Shift");
      await page.click("#pv-arrow-right");
      await page.click("#pv-arrow-down");
      await page.keyboard.up("Shift");
      assert.equal(await readPos(), "Pos: 55%, 40%");

      // 2. Drag image on #pv-edit-overlay and verify Pos updates
      const overlayBox = await page.$eval("#pv-edit-overlay", (el) => {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.3, w: r.width, h: r.height };
      });
      await page.mouse.move(overlayBox.x, overlayBox.y);
      await page.mouse.down();
      await page.mouse.move(overlayBox.x + overlayBox.w * 0.1, overlayBox.y - overlayBox.h * 0.1, { steps: 4 });
      await page.mouse.up();
      const afterDragPos = await readPos();
      assert.notEqual(afterDragPos, "Pos: 55%, 40%");

      // 3. Add slides 2 and 3, switch 1 -> 2 -> 3 -> 1 repeatedly, and verify Slide 1 iframe is reused (no srcdoc reload)
      await page.click("#add-slide-btn");
      await page.click("#add-slide-btn");
      await page.waitForFunction(() => document.querySelectorAll("#slide-strip button").length >= 3);

      // Switch back to slide 1 and mark its iframe DOM node
      await page.click("#slide-strip > *:nth-child(1)");
      await page.evaluate(() => {
        const iframe = document.querySelector("#pv-cover-frames iframe.pv-cover-iframe:not(.hidden)");
        if (!iframe) throw new Error("Missing slide 1 iframe");
        window.__slide1Iframe = iframe;
        window.__slide1Reloads = 0;
        const origDesc = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, "srcdoc");
        Object.defineProperty(iframe, "srcdoc", {
          get() { return origDesc.get.call(this); },
          set(v) {
            window.__slide1Reloads += 1;
            return origDesc.set.call(this, v);
          },
        });
      });

      // Cycle 1 -> 2 -> 3 -> 1 twice
      for (let cycle = 0; cycle < 2; cycle += 1) {
        await page.click("#slide-strip > *:nth-child(2)");
        await page.click("#slide-strip > *:nth-child(3)");
        await page.click("#slide-strip > *:nth-child(1)");
      }

      const check = await page.evaluate(() => {
        const active = document.querySelector("#pv-cover-frames iframe.pv-cover-iframe:not(.hidden)");
        return {
          sameNode: active === window.__slide1Iframe,
          reloads: window.__slide1Reloads,
        };
      });
      assert.equal(check.sameNode, true);
      assert.equal(check.reloads, 0);
    } finally {
      await browser.close();
      await new Promise((resolve) => srv.close(resolve));
    }
  });
});
