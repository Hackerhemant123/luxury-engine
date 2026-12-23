const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  formatBodyParagraphs,
  renderCarouselSlideHtml,
  createZipBuffer,
  splitStoryIntoSlides,
  buildListicleSlides,
} = require("../src/carousel");

describe("carousel", () => {
  it("formats inline **bold** markup and auto-bolds numbers/years safely", () => {
    const html = formatBodyParagraphs(
      "In 2026, **Ferrari** reached $9.5B.\n\nOnly 25 units exist.",
      { autoBoldNumbers: true }
    );
    assert.ok(html.includes("<strong>Ferrari</strong>"));
    assert.ok(html.includes("<strong>2026</strong>"));
    assert.ok(html.includes("<strong>$9.5B</strong>"));
    assert.ok(html.includes("<strong>25</strong>"));
  });

  it("escapes XSS in body text before applying bold formatting", () => {
    const html = formatBodyParagraphs("<script>alert(1)</script> **Safe**");
    assert.ok(!html.includes("<script>"));
    assert.ok(html.includes("&lt;script&gt;"));
    assert.ok(html.includes("<strong>Safe</strong>"));
  });

  it("renders Text + Framed Image (B), Text + Full-Bleed (C), Collage (D), and CTA (G)", () => {
    const b = renderCarouselSlideHtml(
      {
        type: "text-framed",
        bodyText: "Paragraph one with **bold**.",
        mainImage: "data:image/png;base64,AAA",
        showArrow: true,
      },
      { index: 1, total: 8, brandText: "LUXURIOUS" }
    );
    assert.ok(b.includes("slide-text-framed"));
    assert.ok(b.includes("SWIPE LEFT"));
    assert.ok(!b.includes("LUXURIOUS")); // brand only on cover
    assert.ok(b.includes("curved-arrow-svg"));

    const c = renderCarouselSlideHtml(
      {
        type: "text-fullbleed",
        bodyText: "Full bleed slide",
        mainImage: "data:image/png;base64,AAA",
        showTornEdge: true,
      },
      { index: 2, total: 8 }
    );
    assert.ok(c.includes("slide-text-fullbleed"));
    assert.ok(c.includes("torn-edge-svg"));

    const d = renderCarouselSlideHtml(
      {
        type: "collage",
        bodyText: "Collage slide",
        collagePreset: "3-grid",
        collageImages: ["data:image/png;base64,A", "data:image/png;base64,B", "data:image/png;base64,C"],
      },
      { index: 3, total: 8 }
    );
    assert.ok(d.includes("collage-3-grid"));

    const g = renderCarouselSlideHtml(
      {
        type: "cta",
        headline: "Follow for more legendary moments from the worlds of luxury, wealth and global events",
        mainImage: "data:image/png;base64,AAA",
        ctaTextSize: 66,
        ctaBottomOffset: 90,
        showCtaHandle: true,
        brandHandle: "@trillionairesmensclub",
      },
      { index: 7, total: 8 }
    );
    assert.ok(g.includes("slide-cta"));
    assert.ok(g.includes("cta-fullbleed-bg"));
    assert.ok(g.includes("bottom: 90px"));
    assert.ok(g.includes("font-size: 66px"));
    assert.ok(g.includes("@trillionairesmensclub"));
    assert.ok(!g.includes("SWIPE LEFT")); // hidden on last slide
  });

  it("splits pasted story lines into cover + body slides + CTA", () => {
    const story = [
      "The $20M Hypercar Story",
      "First paragraph about the engine.",
      "Second paragraph about the design.",
      "Third paragraph about the owner.",
      "Follow for more luxury stories",
    ].join("\n\n");

    const slides = splitStoryIntoSlides(story);
    assert.equal(slides.length, 5);
    assert.equal(slides[0].type, "cover");
    assert.equal(slides[0].headline, "The $20M Hypercar Story");
    assert.equal(slides[4].type, "cta");
  });

  it("creates a valid ZIP buffer containing all slide entries", () => {
    const zip = createZipBuffer([
      { name: "slide-01.png", data: Buffer.from("PNG1") },
      { name: "slide-02.png", data: Buffer.from("PNG2") },
    ]);
    assert.equal(zip.slice(0, 2).toString("ascii"), "PK");
    assert.ok(zip.includes(Buffer.from("slide-01.png")));
    assert.ok(zip.includes(Buffer.from("slide-02.png")));
  });

  it("builds listicle slides (with reverse order) and renders listicle-item, fact-box, and quote", () => {
    const listSlides = buildListicleSlides("Top 2 Watches", "Patek | Geneva icon\nRolex | Classic steel", true);
    assert.equal(listSlides.length, 4);
    assert.equal(listSlides[1].listNumber, "02");
    assert.equal(listSlides[2].listNumber, "01");

    const h = renderCarouselSlideHtml(listSlides[1], { index: 1, total: 4 });
    assert.ok(h.includes("listicle-badge"));

    const i = renderCarouselSlideHtml(
      { type: "fact-box", factStats: [{ number: "$4.9M", label: "Price" }, { number: "59", label: "Units" }] },
      { index: 2, total: 4 }
    );
    assert.ok(i.includes("fact-stat-num"));
    assert.ok(i.includes("$4.9M"));

    const j = renderCarouselSlideHtml(
      { type: "quote", headline: "Simplicity is the ultimate sophistication.", quoteAuthor: "Leonardo", quoteTitle: "Creator", quoteBgMode: "blurred", mainImage: "data:image/png;base64,A" },
      { index: 3, total: 4 }
    );
    assert.ok(j.includes("quote-mark"));
    assert.ok(j.includes("Leonardo"));

    const pt = renderCarouselSlideHtml(
      { type: "photo-text", bodyText: "In **2026**, this **iconic** piece debuted.", mainImage: "data:image/png;base64,A" },
      { index: 4, total: 5 }
    );
    assert.ok(pt.includes("slide-photo-text"));
    assert.ok(pt.includes("SWIPE LEFT"));
  });
});
