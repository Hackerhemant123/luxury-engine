const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  listTemplates,
  getTemplate,
  renderTemplateHtml,
  escapeHtml,
} = require("../src/templates");

describe("templates", () => {
  it("lists all nine built-in templates with dimensions", () => {
    const templates = listTemplates();
    assert.equal(templates.length, 9);
    const ids = templates.map((t) => t.id);
    assert.deepEqual(ids, [
      "portrait",
      "story",
      "landscape",
      "dark-editorial",
      "split",
      "cutout",
      "stack",
      "roundup",
      "versus",
    ]);
    for (const tpl of templates) {
      assert.ok(tpl.name);
      assert.ok(tpl.width > 0);
      assert.ok(tpl.height > 0);
    }
  });

  it("returns portrait template by default when id is omitted", () => {
    const tpl = getTemplate();
    assert.equal(tpl.id, "portrait");
    assert.equal(tpl.width, 1080);
    assert.equal(tpl.height, 1350);
  });

  it("throws an error for an unknown template id", () => {
    assert.throws(() => getTemplate("nonexistent"), /Unknown template/);
  });

  it("escapes HTML special characters in headline to prevent XSS", () => {
    const escaped = escapeHtml('<script>alert("xss")</script> & "test"');
    assert.equal(
      escaped,
      "&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &quot;test&quot;"
    );
  });

  it("renders template HTML with substituted images and escaped headline", () => {
    const html = renderTemplateHtml("story", {
      mainImage: "data:image/png;base64,AAA",
      circleImage: "data:image/png;base64,BBB",
      headline: "Luxury <Villa> Hits $12M",
      backgroundImage: "file:///bg.png",
    });

    assert.ok(html.includes("data:image/png;base64,AAA"));
    assert.ok(html.includes("data:image/png;base64,BBB"));
    assert.ok(html.includes("Luxury &lt;Villa&gt; Hits $12M"));
    assert.ok(html.includes("width: 1080px"));
    assert.ok(html.includes("height: 1920px"));
  });

  it("supports category pill, subheadline, custom circle position/size, headline size, and brand footer", () => {
    const html = renderTemplateHtml("portrait", {
      mainImage: "data:image/png;base64,AAA",
      circleImage: "data:image/png;base64,BBB",
      headline: "Porsche Unveils New Hypercar",
      subheadline: "Limited to 25 units worldwide",
      category: "CARS",
      headlineSize: 68,
      circleSize: 280,
      circleX: 70,
      circleY: 10,
      brandText: "LUXURIOUS",
      brandPosition: "bottom-left",
      showSwipe: true,
    });

    assert.ok(html.includes("CARS"));
    assert.ok(html.includes("Limited to 25 units worldwide"));
    assert.ok(html.includes("font-size: 68px"));
    assert.ok(html.includes("width: 280px"));
    assert.ok(html.includes("left: 70%"));
    assert.ok(html.includes("top: 10%"));
    assert.ok(html.includes("LUXURIOUS"));
    assert.ok(html.includes("SWIPE LEFT"));
  });

  it("hides circle image when showCircle is false", () => {
    const html = renderTemplateHtml("portrait", {
      mainImage: "data:image/png;base64,AAA",
      circleImage: "",
      headline: "No Circle Post",
      showCircle: false,
    });
    assert.ok(!html.includes('class="circle-image'));
  });

  it("supports 2 circles, logo mode, auto-fit script, tinted gradient, and split/cutout/stack templates", () => {
    const html = renderTemplateHtml("split", {
      mainImage: "data:image/png;base64,AAA",
      secondaryImage: "data:image/png;base64,SEC",
      circleImage: "data:image/png;base64,BBB",
      circle2Image: "data:image/png;base64,CCC",
      showCircle2: true,
      circle1LogoMode: true,
      headline: "Split Editorial Test",
      autoTint: true,
      tintColor: "rgb(38, 28, 20)",
      autoEnhance: true,
    });

    assert.ok(html.includes("data:image/png;base64,SEC"));
    assert.ok(html.includes("data:image/png;base64,CCC"));
    assert.ok(html.includes("logo-mode"));
    assert.ok(html.includes("rgba(38,28,20,1)"));
    assert.ok(html.includes("fitHeadline"));

    const cutoutHtml = renderTemplateHtml("cutout", {
      mainImage: "data:image/png;base64,AAA",
      headline: "Cutout Product",
      cutoutBgColor: "#1f2937",
    });
    assert.ok(cutoutHtml.includes("#1f2937"));
    assert.ok(cutoutHtml.includes("floor-shadow"));
  });

  it("renders roundup (3 strips), versus (VS badge + specs), 3 circles, and image credit", () => {
    const roundupHtml = renderTemplateHtml("roundup", {
      mainImage: "data:image/png;base64,A",
      secondaryImage: "data:image/png;base64,B",
      thirdImage: "data:image/png;base64,C",
      headline: "What just happened in the world of luxury in the last 24 hours?",
      brandText: "trillionairesmensclub",
      showSwipe: true,
    });
    assert.ok(roundupHtml.includes("roundup-grid"));
    assert.ok(roundupHtml.includes("roundup-arrow-btn"));

    const versusHtml = renderTemplateHtml("versus", {
      mainImage: "data:image/png;base64,A",
      secondaryImage: "data:image/png;base64,B",
      headline: "Bugatti vs Koenigsegg",
      versusLabel1: "Chiron",
      versusLabel2: "Jesko",
      versusSpecs: [{ left: "1,500 HP", label: "Power", right: "1,600 HP" }],
      circles: [
        { show: true, image: "data:image/png;base64,1", size: 120, x: 5, y: 5, style: "logo-white" },
        { show: true, image: "data:image/png;base64,2", size: 120, x: 25, y: 5, style: "logo-glass" },
        { show: true, image: "data:image/png;base64,3", size: 120, x: 45, y: 5, wavyFlag: true },
      ],
      showImageCredit: true,
      imageCredit: "Getty Images",
    });
    assert.ok(versusHtml.includes("versus-badge"));
    assert.ok(versusHtml.includes("1,500 HP"));
    assert.ok(versusHtml.includes("style-logo-white"));
    assert.ok(versusHtml.includes("style-logo-glass"));
    assert.ok(versusHtml.includes("flag-wavy-overlay"));
    assert.ok(versusHtml.includes("Image: Getty Images"));
  });

  it("renders stacked-editorial footer option (TRILLIONAIRES / Mens Club)", () => {
    const html = renderTemplateHtml("portrait", {
      mainImage: "data:image/png;base64,A",
      headline: "BMW Unveils New X3",
      showCircle: false,
      brandText: "trillionairesmensclub",
      brandStyle: "stacked-editorial",
    });
    assert.ok(html.includes("brand-stacked"));
    assert.ok(html.includes(">TRILLIONAIRES<"));
    assert.ok(html.includes(">Mens Club<"));
  });

  it("applies gradientOpacity to the cover scrim while defaulting to 1", () => {
    const defHtml = renderTemplateHtml("portrait", {
      mainImage: "https://example.com/a.jpg",
      headline: "Default Opacity",
    });
    assert.ok(defHtml.includes("opacity: 1;"));

    const customHtml = renderTemplateHtml("portrait", {
      mainImage: "https://example.com/a.jpg",
      headline: "Custom Opacity",
      gradientOpacity: 35,
    });
    assert.ok(customHtml.includes("opacity: 0.35;"));
  });
});
