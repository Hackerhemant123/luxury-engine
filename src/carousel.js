const {
  renderTemplateHtml,
  escapeHtml,
  buildBrandHtml,
  SAFE_RIGHT,
  SAFE_BOTTOM,
} = require("./templates");

const DEFAULT_CTA_TEXT =
  "Follow for more legendary moments from the worlds of luxury, wealth and global events";

const SLIDE_TYPES = [
  { id: "cover", name: "A. Cover" },
  { id: "photo-text", name: "P. Photo + Text" },
  { id: "text-framed", name: "B. Text + Framed" },
  { id: "text-fullbleed", name: "C. Text + Full-Bleed" },
  { id: "collage", name: "D. Collage" },
  { id: "photo-caption", name: "E. Photo + Caption" },
  { id: "split-caption", name: "F. Split Caption" },
  { id: "cta", name: "G. CTA (Last)" },
  { id: "listicle-item", name: "H. Listicle Item" },
  { id: "fact-box", name: "I. Fact Box" },
  { id: "quote", name: "J. Quote" },
];

function buildListicleSlides(coverHeadline, listText, reverseOrder = false) {
  const lines = String(listText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) return [];

  const total = lines.length;
  const items = lines.map((line, idx) => {
    const [rawTitle, rawSub] = line.split("|");
    return {
      type: "listicle-item",
      listNumber: String(idx + 1).padStart(2, "0"),
      headline: (rawTitle || "").replace(/^\d+[.)]\s*/, "").trim(),
      subheadline: (rawSub || "").trim(),
    };
  });

  if (reverseOrder) items.reverse();

  return [
    { type: "cover", headline: coverHeadline || `${total} Iconic Luxury Highlights` },
    ...items,
    { type: "cta", headline: DEFAULT_CTA_TEXT },
  ];
}

/**
 * Formats body text into up to 4 HTML paragraphs:
 * - Escapes HTML first (XSS-safe)
 * - Converts **bold** into <strong>
 * - Optionally auto-bolds numbers, currency, percentages, and 4-digit years
 */
function formatBodyParagraphs(rawText, options = {}) {
  const { autoBoldNumbers = true } = options;
  const text = String(rawText || "").trim();
  if (!text) return "";

  const blocks = text
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .slice(0, 4);

  return blocks
    .map((block) => {
      let safe = escapeHtml(block).replace(/\n/g, "<br/>");
      // Replace **bold** first
      safe = safe.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

      if (autoBoldNumbers) {
        // Bold numbers/currency/years outside existing <strong> tags
        safe = safe
          .split(/(<strong>.*?<\/strong>|<br\/>)/g)
          .map((part) => {
            if (part.startsWith("<strong>") || part === "<br/>") return part;
            return part.replace(
              /(^|[\s(])([$€£]?\d+(?:[,.]\d+)*(?:[BMKbm%]+)?)(?=[\s.,;:!?)]|$)/g,
              "$1<strong>$2</strong>"
            );
          })
          .join("");
      }

      return `<p class="body-p">${safe}</p>`;
    })
    .join("");
}

/**
 * Splits a pasted multi-line story into Cover + Content slides + CTA.
 */
function splitStoryIntoSlides(rawStory) {
  const lines = String(rawStory || "")
    .split(/\n\s*\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];
  if (lines.length === 1) {
    return [{ type: "cover", headline: lines[0] }];
  }

  const layouts = ["text-framed", "text-fullbleed", "collage", "photo-caption", "split-caption"];
  const slides = [{ type: "cover", headline: lines[0] }];

  for (let i = 1; i < lines.length - 1; i++) {
    const type = layouts[(i - 1) % layouts.length];
    slides.push({
      type,
      bodyText: lines[i],
      headline: lines[i].slice(0, 80),
    });
  }

  const last = lines[lines.length - 1];
  slides.push({
    type: "cta",
    headline: last,
  });

  return slides;
}

function buildArrowSvg(slide) {
  if (!slide.showArrow) return "";
  const x = Number.isFinite(Number(slide.arrowX)) ? Number(slide.arrowX) : 68;
  const y = Number.isFinite(Number(slide.arrowY)) ? Number(slide.arrowY) : 34;
  const rot = Number.isFinite(Number(slide.arrowRotation)) ? Number(slide.arrowRotation) : 15;

  return `<svg class="curved-arrow-svg" viewBox="0 0 160 160" style="left: ${x}%; top: ${y}%; transform: rotate(${rot}deg);">
    <path d="M 20 20 Q 115 28 118 125" fill="none" stroke="#ffffff" stroke-width="5" stroke-dasharray="10 9" stroke-linecap="round"/>
    <path d="M 96 108 L 118 130 L 138 106" fill="none" stroke="#ffffff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`;
}

function buildTornEdgeSvg(show) {
  if (!show) return "";
  return `<svg class="torn-edge-svg" viewBox="0 0 1080 44" preserveAspectRatio="none">
    <path d="M0,0 L1080,0 L1080,22 Q1020,40 960,18 T840,24 T720,16 T600,26 T480,15 T360,25 T240,18 T120,24 T0,18 Z" fill="#000000"/>
  </svg>`;
}

function buildCarouselFooter(isCover, isLast, brandText, brandLogo, sourceCredit, slide = {}, meta = {}) {
  if (slide.type === "cta") {
    const handle = slide.showCtaHandle
      ? `<div class="cta-handle">${escapeHtml(slide.brandHandle || "@trillionairesmensclub")}</div>`
      : "";
    const creditHtml =
      isLast && sourceCredit
        ? `<div class="source-credit">Source: ${escapeHtml(sourceCredit)}</div>`
        : "";
    return `${creditHtml}${handle}`;
  }

  const brandHtml =
    isCover && (brandText || brandLogo)
      ? buildBrandHtml(
          brandText,
          brandLogo,
          meta.brandPosition ?? slide.brandPosition ?? "bottom-left",
          meta.brandStyle ?? slide.brandStyle ?? "classic-sans",
          {
            brandLogoSize: meta.brandLogoSize ?? slide.brandLogoSize,
            brandLogoX: meta.brandLogoX ?? slide.brandLogoX,
            brandLogoY: meta.brandLogoY ?? slide.brandLogoY,
            brandLogoOpacity: meta.brandLogoOpacity ?? slide.brandLogoOpacity,
          }
        )
      : "";

  const creditHtml =
    isLast && sourceCredit
      ? `<div class="source-credit">Source: ${escapeHtml(sourceCredit)}</div>`
      : "";

  const swipeHtml = slide.type !== "cta"
    ? `<div class="swipe-cta">SWIPE LEFT &rarr;</div>`
    : "";

  return `${brandHtml}${creditHtml}${swipeHtml}`;
}

/**
 * Renders any carousel slide (types A through G) into a 1080x1350 HTML document.
 */
function renderCarouselSlideHtml(slide, meta = {}) {
  const index = meta.index || 0;
  const total = meta.total || 1;
  const isCover = index === 0 || slide.type === "cover";
  const isLast = index === total - 1;

  if (slide.type === "cover" || (index === 0 && !slide.type)) {
    return renderTemplateHtml(slide.template || "portrait", {
      ...slide,
      isCover: true,
      brandText: meta.brandText ?? slide.brandText,
      brandLogo: meta.brandLogo ?? slide.brandLogo,
      brandPosition: meta.brandPosition ?? slide.brandPosition,
      brandStyle: meta.brandStyle ?? slide.brandStyle,
      brandLogoSize: meta.brandLogoSize ?? slide.brandLogoSize,
      brandLogoX: meta.brandLogoX ?? slide.brandLogoX,
      brandLogoY: meta.brandLogoY ?? slide.brandLogoY,
      brandLogoOpacity: meta.brandLogoOpacity ?? slide.brandLogoOpacity,
      showSwipe: !isLast,
    });
  }

  const bodyHtml = formatBodyParagraphs(slide.bodyText || "", {
    autoBoldNumbers: slide.autoBoldNumbers !== false,
  });

  const mainSrc = escapeHtml(slide.mainImage || "");
  const secSrc = escapeHtml(slide.secondaryImage || slide.mainImage || "");
  const collageImgs = Array.isArray(slide.collageImages) && slide.collageImages.length > 0
    ? slide.collageImages
    : [slide.mainImage, slide.secondaryImage || slide.mainImage, slide.circleImage || slide.mainImage, slide.mainImage].filter(Boolean);

  const circleHtml =
    slide.showCircle && slide.circleImage
      ? `<div class="circle-image ${slide.circle1LogoMode ? "logo-mode" : ""}" style="width: ${slide.circleSize || 180}px; height: ${slide.circleSize || 180}px; left: ${slide.circleX ?? 72}%; top: ${slide.circleY ?? 46}%;"><img src="${escapeHtml(slide.circleImage)}" alt="" /></div>`
      : "";

  let stageHtml = "";

  const imgX = Number.isFinite(Number(slide.imageX)) ? Number(slide.imageX) : 50;
  const imgY = Number.isFinite(Number(slide.imageY)) ? Number(slide.imageY) : 50;
  const zoom = Number.isFinite(Number(slide.imageZoom)) ? Number(slide.imageZoom) : 100;
  const focalCss = `object-position: ${imgX}% ${imgY}%; transform: scale(${zoom / 100}); transform-origin: ${imgX}% ${imgY}%;`;
  const gradOp = (Number.isFinite(Number(slide.gradientOpacity)) ? Math.min(100, Math.max(0, Number(slide.gradientOpacity))) : 100) / 100;

  if (slide.type === "text-framed") {
    stageHtml = `
      <div class="slide-body slide-text-framed">
        <div id="text-zone" class="text-zone">${bodyHtml}</div>
        <div class="framed-card-wrap">
          <div class="framed-card"><img src="${mainSrc}" style="${focalCss}" alt="" /></div>
        </div>
      </div>`;
  } else if (slide.type === "text-fullbleed") {
    stageHtml = `
      <div class="slide-body slide-text-fullbleed">
        <div id="text-zone" class="text-zone">${bodyHtml}</div>
        <div class="fullbleed-bottom">
          <img src="${mainSrc}" style="${focalCss}" alt="" />
          <div class="seam-blend"></div>
          ${buildTornEdgeSvg(slide.showTornEdge)}
        </div>
      </div>`;
  } else if (slide.type === "collage") {
    const preset = slide.collagePreset || "3-grid";
    const items = collageImgs.slice(0, preset === "2-overlap" ? 2 : preset === "4-grid" ? 4 : 3);
    const cards = items
      .map((src, i) => `<div class="collage-card c-${i + 1}"><img src="${escapeHtml(src)}" alt="" /></div>`)
      .join("");
    stageHtml = `
      <div class="slide-body slide-collage">
        <div id="text-zone" class="text-zone">${bodyHtml}</div>
        <div class="collage-stage collage-${escapeHtml(preset)}">${cards}</div>
      </div>`;
  } else if (slide.type === "photo-text") {
    stageHtml = `
      <div class="slide-body slide-photo-text">
        <img class="full-bg" src="${mainSrc}" style="${focalCss}" alt="" />
        <div class="taller-bottom-scrim" style="opacity: ${gradOp};"></div>
        <div id="text-zone" class="photo-text-zone">${bodyHtml}</div>
      </div>`;
  } else if (slide.type === "photo-caption") {
    stageHtml = `
      <div class="slide-body slide-photo-caption">
        <img class="full-bg" src="${mainSrc}" style="${focalCss}" alt="" />
        <div class="bottom-scrim" style="opacity: ${gradOp};"></div>
        <div class="caption-block">
          <div class="caption-title">${escapeHtml(slide.headline || "")}</div>
          ${slide.subheadline ? `<div class="caption-sub">${escapeHtml(slide.subheadline)}</div>` : ""}
        </div>
      </div>`;
  } else if (slide.type === "split-caption") {
    stageHtml = `
      <div class="slide-body slide-split-caption">
        <div class="split-half top"><img src="${mainSrc}" style="${focalCss}" alt="" /></div>
        <div class="split-half bottom">
          <img src="${secSrc}" alt="" />
          <div class="bottom-scrim" style="opacity: ${gradOp};"></div>
          <div class="caption-block">
            <div class="caption-title">${escapeHtml(slide.headline || "")}</div>
            ${slide.subheadline ? `<div class="caption-sub">${escapeHtml(slide.subheadline)}</div>` : ""}
          </div>
        </div>
      </div>`;
  } else if (slide.type === "cta") {
    const ctaSize = Math.min(88, Math.max(44, Number(slide.ctaTextSize) || 66));
    const ctaOffset = Math.min(260, Math.max(40, Number(slide.ctaBottomOffset) || 90));
    const ctaFocalCss = Number.isFinite(Number(slide.imageY))
      ? focalCss
      : `object-position: ${imgX}% 35%; transform: scale(${zoom / 100}); transform-origin: ${imgX}% 35%;`;

    stageHtml = `
      <div class="slide-body slide-cta">
        <img class="cta-fullbleed-bg" src="${mainSrc}" alt="" style="${ctaFocalCss}" />
        <div class="cta-gradient" style="opacity: ${gradOp};"></div>
        <div class="cta-text-wrap" style="bottom: ${ctaOffset}px;">
          <div id="cta-headline" class="cta-headline" style="font-size: ${ctaSize}px;">${escapeHtml(slide.headline || DEFAULT_CTA_TEXT)}</div>
        </div>
      </div>`;
  } else if (slide.type === "listicle-item") {
    const numBadge = escapeHtml(slide.listNumber || String(index).padStart(2, "0"));
    stageHtml = `
      <div class="slide-body slide-listicle">
        <img class="full-bg" src="${mainSrc}" style="${focalCss}" alt="" />
        <div class="bottom-scrim" style="opacity: ${gradOp};"></div>
        <div class="listicle-badge">${numBadge}</div>
        <div class="caption-block">
          <div class="caption-title">${escapeHtml(slide.headline || "")}</div>
          ${slide.subheadline ? `<div class="caption-sub">${escapeHtml(slide.subheadline)}</div>` : ""}
        </div>
      </div>`;
  } else if (slide.type === "fact-box") {
    const stats = Array.isArray(slide.factStats) && slide.factStats.length > 0
      ? slide.factStats.slice(0, 4)
      : [{ number: "$4.9M", label: "Auction Price" }, { number: "59", label: "Pieces Worldwide" }];
    const layoutClass = stats.length === 1 ? "cols-1" : stats.length === 2 ? "cols-2" : "cols-grid";
    const blocks = stats
      .map(
        (st) => `<div class="fact-stat-cell">
          <div class="fact-stat-num">${escapeHtml(st.number || "")}</div>
          <div class="fact-stat-label">${escapeHtml(st.label || "")}</div>
        </div>`
      )
      .join("");
    const strip = slide.showFactImageStrip && mainSrc
      ? `<div class="fact-bottom-strip"><img src="${mainSrc}" alt="" /></div>`
      : "";
    stageHtml = `
      <div class="slide-body slide-fact-box">
        <div class="fact-grid ${layoutClass}">${blocks}</div>
        ${strip}
      </div>`;
  } else if (slide.type === "quote") {
    const bgMode = slide.quoteBgMode || "black";
    const bgLayer =
      bgMode === "black"
        ? ""
        : `<img class="quote-bg-img ${bgMode === "blurred" ? "blurred" : ""}" src="${mainSrc}" alt="" /><div class="quote-bg-overlay"></div>`;
    const portrait = slide.circleImage
      ? `<img class="quote-portrait" src="${escapeHtml(slide.circleImage)}" alt="" />`
      : "";
    stageHtml = `
      <div class="slide-body slide-quote">
        ${bgLayer}
        <div class="quote-content">
          <div class="quote-mark">&ldquo;</div>
          <div id="quote-text" class="quote-text">${escapeHtml(slide.headline || "")}</div>
          <div class="quote-author-row">
            ${portrait}
            <div>
              <div class="quote-author">${escapeHtml(slide.quoteAuthor || "")}</div>
              ${slide.quoteTitle ? `<div class="quote-role">${escapeHtml(slide.quoteTitle)}</div>` : ""}
            </div>
          </div>
        </div>
      </div>`;
  }

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<style>
  body {
    margin: 0;
    width: 1080px;
    height: 1350px;
    position: relative;
    background: #000000;
    color: #ffffff;
    font-family: "Inter", "Helvetica Neue", Arial, sans-serif;
    overflow: hidden;
  }
  .slide-body {
    position: relative;
    width: 1080px;
    height: 1350px;
    display: flex;
    flex-direction: column;
  }
  .text-zone {
    padding: 58px 50px 28px 50px;
    font-size: 34px;
    font-weight: 300;
    line-height: 1.25;
    color: rgba(255,255,255,0.92);
    z-index: 4;
  }
  .body-p {
    margin: 0 0 12px 0;
  }
  .body-p:last-child {
    margin-bottom: 0;
  }
  .body-p strong {
    font-weight: 700;
    color: #ffffff;
  }
  /* Type B: Framed Card */
  .framed-card-wrap {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 12px 50px 92px 50px;
  }
  .framed-card {
    width: 80%;
    height: 100%;
    max-height: 680px;
    border-radius: 10px;
    border: 1px solid rgba(255,255,255,0.15);
    overflow: hidden;
    box-shadow: 0 24px 60px rgba(0,0,0,0.65);
  }
  .framed-card img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  /* Type C: Full-bleed bottom */
  .fullbleed-bottom {
    position: relative;
    margin-top: auto;
    height: 54%;
    width: 100%;
    overflow: hidden;
  }
  .fullbleed-bottom img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .seam-blend {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 110px;
    background: linear-gradient(to bottom, #000000 0%, rgba(0,0,0,0) 100%);
  }
  .torn-edge-svg {
    position: absolute;
    top: -1px;
    left: 0;
    width: 100%;
    height: 44px;
    z-index: 5;
  }
  /* Type D: Collage */
  .collage-stage {
    flex: 1;
    position: relative;
    margin: 12px 50px 92px 50px;
  }
  .collage-card {
    position: absolute;
    border-radius: 8px;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.18);
    box-shadow: 0 18px 44px rgba(0,0,0,0.7);
  }
  .collage-card img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .collage-2-overlap .c-1 { left: 4%; top: 4%; width: 58%; height: 72%; z-index: 1; }
  .collage-2-overlap .c-2 { right: 4%; bottom: 4%; width: 58%; height: 72%; z-index: 2; }
  .collage-3-grid .c-1 { left: 0; top: 0; width: 54%; height: 100%; }
  .collage-3-grid .c-2 { right: 0; top: 0; width: 43%; height: 48%; }
  .collage-3-grid .c-3 { right: 0; bottom: 0; width: 43%; height: 48%; }
  .collage-4-grid .c-1 { left: 0; top: 0; width: 48.5%; height: 48.5%; }
  .collage-4-grid .c-2 { right: 0; top: 0; width: 48.5%; height: 48.5%; }
  .collage-4-grid .c-3 { left: 0; bottom: 0; width: 48.5%; height: 48.5%; }
  .collage-4-grid .c-4 { right: 0; bottom: 0; width: 48.5%; height: 48.5%; }

  /* Type E & F: Photo/Split Caption */
  .full-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .split-half {
    position: relative;
    flex: 1;
    overflow: hidden;
  }
  .split-half.top {
    border-bottom: 3px solid #000000;
  }
  .split-half img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .bottom-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.75) 35%, rgba(0,0,0,0) 75%);
  }
  .taller-bottom-scrim {
    position: absolute;
    inset: 0;
    background: linear-gradient(to top, rgba(0,0,0,0.98) 0%, rgba(0,0,0,0.85) 34%, rgba(0,0,0,0) 70%);
  }
  .photo-text-zone {
    position: absolute;
    bottom: 92px;
    left: 50px;
    right: 50px;
    font-size: 34px;
    font-weight: 300;
    line-height: 1.25;
    color: rgba(255,255,255,0.92);
    z-index: 5;
  }
  .caption-block {
    position: absolute;
    bottom: 92px;
    left: 50px;
    right: 50px;
    z-index: 5;
  }
  .caption-title {
    font-size: 44px;
    font-weight: 800;
    line-height: 1.1;
    letter-spacing: -0.02em;
    color: #ffffff;
  }
  .caption-sub {
    margin-top: 12px;
    font-size: 24px;
    font-weight: 300;
    color: rgba(255,255,255,0.85);
  }
  /* Type G: CTA (full-bleed moody photo + bottom-anchored centered text) */
  .slide-cta {
    position: relative;
  }
  .cta-fullbleed-bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .cta-gradient {
    position: absolute;
    inset: 0;
    background: linear-gradient(
      to bottom,
      rgba(0,0,0,0.10) 0%,
      rgba(0,0,0,0.10) 45%,
      rgba(0,0,0,0.70) 70%,
      rgba(0,0,0,1) 85%,
      rgba(0,0,0,1) 100%
    );
    pointer-events: none;
  }
  .cta-text-wrap {
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    width: 86%;
    text-align: center;
    z-index: 6;
  }
  .cta-headline {
    font-weight: 800;
    line-height: 1.05;
    letter-spacing: -0.025em;
    color: #ffffff;
    text-shadow: 0 2px 14px rgba(0,0,0,0.5);
    word-break: break-word;
  }
  .cta-handle {
    position: absolute;
    bottom: 30px;
    left: 50%;
    transform: translateX(-50%);
    font-size: 14px;
    font-weight: 600;
    letter-spacing: 0.3em;
    color: rgba(255,255,255,0.7);
    white-space: nowrap;
    z-index: 10;
  }
  /* Decorations & Footer */
  .curved-arrow-svg {
    position: absolute;
    width: 150px;
    height: 150px;
    z-index: 8;
    pointer-events: none;
    filter: drop-shadow(0 4px 12px rgba(0,0,0,0.65));
  }
  .circle-image {
    position: absolute;
    border-radius: 50%;
    border: 3px solid #ffffff;
    overflow: hidden;
    box-shadow: 0 12px 32px rgba(0,0,0,0.55);
    z-index: 7;
    background: #141418;
  }
  .circle-image img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .circle-image.logo-mode {
    background: #000000;
    padding: 15%;
    box-sizing: border-box;
  }
  .circle-image.logo-mode img {
    object-fit: contain;
  }
  .brand-badge {
    position: absolute;
    z-index: 10;
  }
  .brand-logo-img {
    height: 28px;
    max-width: 180px;
    object-fit: contain;
  }
  .brand-text {
    font-size: 26px;
    font-weight: 800;
    letter-spacing: 0.3em;
    line-height: 1;
    text-transform: uppercase;
  }
  .brand-stacked {
    display: inline-flex;
    flex-direction: column;
    align-items: flex-end;
    line-height: 1;
    text-shadow: 0 2px 10px rgba(0,0,0,0.65);
  }
  .brand-stacked-top {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 17px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: #ffffff;
    text-transform: uppercase;
  }
  .brand-stacked-sub {
    font-family: Georgia, "Times New Roman", serif;
    font-size: 11px;
    font-weight: 400;
    letter-spacing: 0.02em;
    color: rgba(255,255,255,0.88);
    margin-top: 2px;
  }
  .swipe-cta {
    position: absolute;
    bottom: ${SAFE_BOTTOM}px;
    right: ${SAFE_RIGHT}px;
    font-size: 26px;
    font-weight: 600;
    letter-spacing: 0.12em;
    line-height: 1;
    color: rgba(255,255,255,0.92);
    z-index: 10;
  }
  .source-credit {
    position: absolute;
    bottom: 40px;
    left: 50px;
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.08em;
    color: rgba(255,255,255,0.55);
    z-index: 10;
  }
  .image-credit-label {
    position: absolute;
    font-size: 12px;
    font-weight: 500;
    color: rgba(255,255,255,0.7);
    text-shadow: 0 1px 6px rgba(0,0,0,0.85);
    z-index: 12;
  }
  /* Type H: Listicle */
  .listicle-badge {
    position: absolute;
    top: 46px;
    left: 50px;
    min-width: 78px;
    height: 78px;
    padding: 0 18px;
    border: 2px solid #ffffff;
    background: rgba(0,0,0,0.62);
    color: #ffffff;
    font-size: 40px;
    font-weight: 900;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 8;
  }
  /* Type I: Fact Box */
  .slide-fact-box {
    background: #000000;
    justify-content: space-between;
  }
  .fact-grid {
    flex: 1;
    display: grid;
    padding: 70px 50px 90px 50px;
    gap: 1px;
    background: rgba(255,255,255,0.16);
  }
  .fact-grid.cols-1 { grid-template-columns: 1fr; }
  .fact-grid.cols-2 { grid-template-columns: 1fr 1fr; }
  .fact-grid.cols-grid { grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; }
  .fact-stat-cell {
    background: #000000;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 28px;
    text-align: center;
  }
  .fact-stat-num {
    font-size: 112px;
    font-weight: 800;
    line-height: 1;
    letter-spacing: -0.03em;
    color: #ffffff;
  }
  .fact-stat-label {
    margin-top: 14px;
    font-size: 30px;
    font-weight: 300;
    color: rgba(255,255,255,0.82);
  }
  .fact-bottom-strip {
    height: 260px;
    width: 100%;
    overflow: hidden;
    border-top: 1px solid rgba(255,255,255,0.2);
  }
  .fact-bottom-strip img { width: 100%; height: 100%; object-fit: cover; }
  /* Type J: Quote */
  .slide-quote {
    background: #000000;
    justify-content: center;
  }
  .quote-bg-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
  .quote-bg-img.blurred { filter: blur(18px) scale(1.1); }
  .quote-bg-overlay { position: absolute; inset: 0; background: rgba(0,0,0,0.62); }
  .quote-content {
    position: relative;
    z-index: 6;
    padding: 70px 64px;
    display: flex;
    flex-direction: column;
    gap: 24px;
  }
  .quote-mark { font-family: Georgia, serif; font-size: 140px; line-height: 0.6; color: rgba(255,255,255,0.35); }
  .quote-text { font-size: 52px; font-weight: 700; line-height: 1.18; color: #ffffff; }
  .quote-author-row { display: flex; align-items: center; gap: 18px; margin-top: 12px; }
  .quote-portrait { width: 76px; height: 76px; border-radius: 50%; object-fit: cover; border: 2px solid #ffffff; }
  .quote-author { font-size: 24px; font-weight: 700; color: #ffffff; }
  .quote-role { font-size: 18px; font-weight: 300; color: rgba(255,255,255,0.75); margin-top: 4px; }
</style>
</head>
<body>
  ${stageHtml}
  ${circleHtml}
  ${buildArrowSvg(slide)}
  ${slide.showImageCredit && slide.imageCredit ? `<div class="image-credit-label" style="${slide.imageCreditPosition === "bottom-left" ? "bottom: 14px; left: 50px;" : "top: 16px; left: 50px;"}">Image: ${escapeHtml(slide.imageCredit)}</div>` : ""}
  ${buildCarouselFooter(isCover, isLast, meta.brandText || "", meta.brandLogo || "", slide.showSourceCredit ? slide.sourceCredit : "", slide, meta)}
  <script>
    (function fitBodyText() {
      var zone = document.getElementById("text-zone");
      if (zone) {
        var size = 34;
        while (size > 26 && zone.scrollHeight > 490) {
          size -= 2;
          zone.style.fontSize = size + "px";
        }
      }
      var cta = document.getElementById("cta-headline");
      if (cta) {
        var cSize = parseInt(cta.style.fontSize || "66", 10);
        while (cSize > 44 && cta.scrollHeight > cSize * 1.05 * 4.18) {
          cSize -= 2;
          cta.style.fontSize = cSize + "px";
        }
      }
    })();
  </script>
</body>
</html>`;
}

// CRC32 table for pure-Node ZIP creation
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Creates a standard uncompressed (STORE) ZIP buffer from { name, data: Buffer } entries.
 */
function createZipBuffer(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, "utf8");
    const dataBuf = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(entry.data);
    const crc = crc32(dataBuf);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8); // STORE
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(dataBuf.length, 18);
    localHeader.writeUInt32LE(dataBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, dataBuf);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(dataBuf.length, 20);
    centralHeader.writeUInt32LE(dataBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + dataBuf.length;
  }

  const centralSize = centralParts.reduce((s, b) => s + b.length, 0);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralSize, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, endRecord]);
}

module.exports = {
  SLIDE_TYPES,
  formatBodyParagraphs,
  splitStoryIntoSlides,
  buildListicleSlides,
  renderCarouselSlideHtml,
  createZipBuffer,
};
