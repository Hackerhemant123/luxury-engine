const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const os = require("os");
const path = require("path");

const C = require("../src/cover-constants");
const CoverTemplate = require("../src/cover-template");
const { renderTemplateHtml } = require("../src/templates");
const {
  shortenBrandMark,
  shortenHeadline,
  protectHeadlineNames,
  validateAndFixCoverData,
} = require("../src/cover-validator");
const { renderGraphic } = require("../src/renderer");

function makeTinyPngDataUrl() {
  return (
    "data:image/png;base64," +
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
  );
}

describe("cover slide rulebook & validator", () => {
  it("exports single-source-of-truth safe zone constants", () => {
    assert.equal(C.CANVAS_WIDTH, 1080);
    assert.equal(C.CANVAS_HEIGHT, 1350);
    assert.equal(C.SAFE_LEFT, 96);
    assert.equal(C.SAFE_RIGHT, 96);
    assert.equal(C.SAFE_BOTTOM, 48);
    assert.equal(C.SAFE_WIDTH, 888);
    assert.equal(C.SAFE_RIGHT_X, 984);
    assert.equal(C.GAP_TAG_TO_HEADLINE, 24);
    assert.equal(C.GAP_HEADLINE_TO_SUBTEXT, 20);
    assert.equal(C.GAP_SUBTEXT_TO_FOOTER, 40);
  });

  it("protects capitalized names from splitting across lines and shortens long headlines", () => {
    const protectedText = protectHeadlineNames("How Max Verstappen won Monaco in style");
    assert.ok(protectedText.includes("Max\u00A0Verstappen"));
    assert.ok(!protectedText.includes("How\u00A0Max"));

    const short = shortenHeadline(
      "This is an extraordinarily long luxury headline that definitely exceeds sixty five characters",
      65
    );
    assert.ok(short.length <= 65);
  });

  it("shortens brand names longer than 14 characters", () => {
    assert.equal(shortenBrandMark("trillionairesmensclub"), "TMC");
    assert.equal(shortenBrandMark("LUXURY"), "LUXURY");
    assert.equal(shortenBrandMark("Super Long Luxury Brand").length <= 14, true);
  });

  it("auto-fixes cover data violations in validateAndFixCoverData", () => {
    const { data, fixed } = validateAndFixCoverData({
      headline: "Max Verstappen buys a $45M superyacht",
      headlineSize: 50,
      brandText: "trillionairesmensclub",
      brandPosition: "top-right",
      gradientOpacity: 20,
      showCircle: true,
      circleImage: makeTinyPngDataUrl(),
      categoryX: 1,
      categoryY: 99,
    });

    assert.equal(data.headlineSize, 68);
    assert.equal(data.brandText, "TMC");
    assert.equal(data.brandPosition, "bottom-left");
    assert.equal(data.gradientOpacity, 100);
    assert.equal(data.circleBorderWidth, 6);
    assert.ok(data.categoryX >= (C.SAFE_LEFT / C.CANVAS_WIDTH) * 100 - 0.05);
    assert.ok(fixed.length >= 5);
  });

  it("matches preview and rendered PNG for Cover 1: Andrew Garfield long headline", async () => {
    const input = {
      mainImage: makeTinyPngDataUrl(),
      category: "STYLE",
      headline: "Andrew Garfield's Bold Style Statement at SiriusXM Event",
      subheadline: "A sharp tailored look from his latest press tour.",
      brandText: "trillionairesmensclub",
      showSwipe: true,
    };

    const previewHtml = CoverTemplate.renderCoverHtml(input);
    const serverHtml = renderTemplateHtml("portrait", input);
    assert.equal(previewHtml, serverHtml);

    // Sentence case + curly apostrophe + no split name
    assert.ok(previewHtml.includes("Andrew\u00A0Garfield\u2019s"));
    assert.ok(previewHtml.includes("SiriusXM"));
    assert.ok(!previewHtml.includes("Statement")); // lowercased to "statement"
    assert.ok(previewHtml.includes("subheadline"));
    assert.ok(previewHtml.includes("margin-bottom: 24px;"));
    assert.ok(previewHtml.includes("margin-top: 20px;"));
    assert.ok(previewHtml.includes("bottom: 114px;")); // 48 + 26 + 40
    assert.ok(previewHtml.includes("rgba(0,0,0,1) 0%"));

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-cover-1-"));
    try {
      const rendered = await renderGraphic({
        template: "portrait",
        mainImage: input.mainImage,
        category: input.category,
        headline: input.headline,
        subheadline: input.subheadline,
        brandText: input.brandText,
        showSwipe: true,
        outputDir: tmpDir,
      });
      assert.equal(rendered.width, 2160);
      assert.equal(rendered.height, 2700);
      assert.equal(rendered.validation.passed, true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("matches preview and rendered PNG for Cover 2: Perona colon headline + Puneet Mangla subtext", async () => {
    const input = {
      mainImage: makeTinyPngDataUrl(),
      category: "FASHION",
      headline: "Perona: Redefining Luxury with Minimalist Mastery",
      subheadline: "Discover Puneet Mangla's vision for homegrown elegance.",
      brandText: "trillionairesmensclub",
      showSwipe: true,
    };

    const previewHtml = CoverTemplate.renderCoverHtml(input);
    const serverHtml = renderTemplateHtml("portrait", input);
    assert.equal(previewHtml, serverHtml);

    // Sentence case + colon bound with following word + curly apostrophe in subtext
    assert.ok(previewHtml.includes("Perona:\u00A0Redefining"));
    assert.ok(!previewHtml.includes("Minimalist"));
    assert.ok(previewHtml.includes("Puneet Mangla\u2019s"));
    assert.ok(previewHtml.includes("rgba(0,0,0,1) 0%"));

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-cover-2-"));
    try {
      const rendered = await renderGraphic({
        template: "portrait",
        mainImage: input.mainImage,
        category: input.category,
        headline: input.headline,
        subheadline: input.subheadline,
        brandText: input.brandText,
        showSwipe: true,
        outputDir: tmpDir,
      });
      assert.equal(rendered.width, 2160);
      assert.equal(rendered.height, 2700);
      assert.equal(rendered.validation.passed, true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("matches preview and rendered PNG for Cover 3: short headline (< 30 chars)", async () => {
    const input = {
      mainImage: makeTinyPngDataUrl(),
      category: "CARS",
      headline: "Bugatti's New V16 Hypercar",
      subheadline: "A naturally aspirated 1,800 hp masterpiece.",
      brandText: "TMC",
      showSwipe: true,
    };

    const previewHtml = CoverTemplate.renderCoverHtml(input);
    const serverHtml = renderTemplateHtml("portrait", input);
    assert.equal(previewHtml, serverHtml);

    assert.ok(previewHtml.includes("Bugatti\u2019s"));
    assert.ok(previewHtml.includes("V16"));
    assert.ok(previewHtml.includes("subheadline"));
    assert.ok(previewHtml.includes("rgba(0,0,0,1) 0%"));

    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "le-cover-3-"));
    try {
      const rendered = await renderGraphic({
        template: "portrait",
        mainImage: input.mainImage,
        category: input.category,
        headline: input.headline,
        subheadline: input.subheadline,
        brandText: input.brandText,
        showSwipe: true,
        outputDir: tmpDir,
      });
      assert.equal(rendered.width, 2160);
      assert.equal(rendered.height, 2700);
      assert.equal(rendered.validation.passed, true);
      assert.ok(rendered.validation.warnings.some((w) => w.code === "image_low_res"));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
