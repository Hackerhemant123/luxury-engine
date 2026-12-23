const path = require("path");
const fs = require("fs");
const C = require("./cover-constants");
const { renderCoverHtml } = require("./cover-template");

const CANVAS_WIDTH = C.CANVAS_WIDTH;
const CANVAS_HEIGHT = C.CANVAS_HEIGHT;
const SAFE_LEFT = C.SAFE_LEFT;
const SAFE_RIGHT = C.SAFE_RIGHT;
const SAFE_BOTTOM = C.SAFE_BOTTOM;
const SAFE_WIDTH = C.SAFE_WIDTH;
const SAFE_RIGHT_X = C.SAFE_RIGHT_X;

const TEMPLATES = [
  {
    id: "portrait",
    name: "Luxury Portrait",
    description: "1080×1350 editorial news post (2x crisp)",
    width: CANVAS_WIDTH,
    height: CANVAS_HEIGHT,
    defaultHeadlineSize: C.HEADLINE_DEFAULT_SIZE,
    defaultCircleSize: C.CIRCLE_DEFAULT_SIZE,
    imageSlots: 1,
    buildCss: () => `
      body { margin: 0; width: 1080px; height: 1350px; position: relative; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; overflow: hidden; background: #0a0a0c; }
    `,
  },
  {
    id: "story",
    name: "Story / Reels",
    description: "1080×1920 vertical full-screen story",
    width: 1080,
    height: 1920,
    defaultHeadlineSize: 84,
    defaultCircleSize: 250,
    imageSlots: 1,
    buildCss: () => `
      body { margin: 0; width: 1080px; height: 1920px; position: relative; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; overflow: hidden; background: #0a0a0c; }
      .editorial-block { bottom: 160px; }
    `,
  },
  {
    id: "landscape",
    name: "Landscape Editorial",
    description: "1200×630 wide format for X & LinkedIn",
    width: 1200,
    height: 630,
    defaultHeadlineSize: 56,
    defaultCircleSize: 160,
    imageSlots: 1,
    buildCss: () => `
      body { margin: 0; width: 1200px; height: 630px; position: relative; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; overflow: hidden; background: #0a0a0c; }
      .editorial-block { bottom: 86px; width: 820px; }
    `,
  },
  {
    id: "dark-editorial",
    name: "Dark Editorial",
    description: "1080×1350 dark luxury frame with gold accent",
    width: 1080,
    height: 1350,
    defaultHeadlineSize: 78,
    defaultCircleSize: 200,
    imageSlots: 1,
    buildCss: () => `
      body { margin: 0; width: 1080px; height: 1350px; position: relative; font-family: Georgia, "Times New Roman", serif; overflow: hidden; background: #09090b; }
      .main-image-wrap { top: 50px !important; left: 50px !important; width: 980px !important; height: 820px !important; border: 2px solid rgba(212, 175, 55, 0.55); }
      .headline { color: #f5f0e6 !important; }
    `,
  },
  {
    id: "split",
    name: "Split Comparison",
    description: "Left person + right product with shared gradient",
    width: 1080,
    height: 1350,
    defaultHeadlineSize: 84,
    defaultCircleSize: 210,
    imageSlots: 2,
    buildCss: () => `
      body { margin: 0; width: 1080px; height: 1350px; position: relative; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; overflow: hidden; background: #0a0a0c; }
      .split-grid { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 3px; background: #000000; }
      .split-pane { position: relative; width: 100%; height: 100%; overflow: hidden; }
      .split-pane img { width: 100%; height: 100%; object-fit: cover; }
    `,
  },
  {
    id: "cutout",
    name: "Cutout Studio",
    description: "Centered product on tinted backdrop + floor shadow",
    width: 1080,
    height: 1350,
    defaultHeadlineSize: 84,
    defaultCircleSize: 210,
    imageSlots: 1,
    buildCss: () => `
      body { margin: 0; width: 1080px; height: 1350px; position: relative; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; overflow: hidden; background: #141418; }
      .cutout-stage { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; padding: 90px 90px 360px 90px; }
      .cutout-img { max-width: 100%; max-height: 100%; object-fit: contain; position: relative; z-index: 2; filter: drop-shadow(0 28px 40px rgba(0,0,0,0.45)); }
      .floor-shadow { position: absolute; bottom: 390px; left: 50%; transform: translateX(-50%); width: 520px; height: 56px; border-radius: 50%; background: radial-gradient(ellipse at center, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0) 72%); z-index: 1; }
    `,
  },
  {
    id: "stack",
    name: "Vertical Stack",
    description: "Two stacked images with clean editorial divider",
    width: 1080,
    height: 1350,
    defaultHeadlineSize: 84,
    defaultCircleSize: 210,
    imageSlots: 2,
    buildCss: () => `
      body { margin: 0; width: 1080px; height: 1350px; position: relative; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; overflow: hidden; background: #0a0a0c; }
      .stack-grid { position: absolute; inset: 0; display: grid; grid-template-rows: 1fr 1fr; gap: 4px; background: rgba(255,255,255,0.85); }
      .stack-pane { position: relative; width: 100%; height: 100%; overflow: hidden; }
      .stack-pane img { width: 100%; height: 100%; object-fit: cover; }
    `,
  },
  {
    id: "roundup",
    name: "Roundup (3 Strips)",
    description: "3 vertical strips, centered 66px headline, top-right brand",
    width: 1080,
    height: 1350,
    defaultHeadlineSize: 66,
    defaultCircleSize: 0,
    imageSlots: 3,
    buildCss: () => `
      body { margin: 0; width: 1080px; height: 1350px; position: relative; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; overflow: hidden; background: #000000; }
      .roundup-grid { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1px; background: #0a0a0c; }
      .roundup-strip { position: relative; width: 100%; height: 100%; overflow: hidden; }
      .roundup-strip img { width: 100%; height: 100%; object-fit: cover; }
      .roundup-top-tint { position: absolute; inset: 0; background: rgba(0,0,0,0.35); pointer-events: none; z-index: 2; }
      .roundup-scrim { position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0.88) 28%, rgba(0,0,0,0) 62%); pointer-events: none; z-index: 3; }
      .roundup-brand { position: absolute; top: 38px; right: 44px; font-size: 14px; font-weight: 800; letter-spacing: 0.3em; color: rgba(255,255,255,0.8); text-transform: uppercase; z-index: 10; }
      .roundup-headline-wrap { position: absolute; bottom: 90px; left: 50px; right: 50px; text-align: center; z-index: 6; }
      .roundup-arrow-btn { position: absolute; bottom: 38px; right: 46px; width: 46px; height: 46px; border-radius: 50%; background: #ffffff; color: #000000; display: flex; align-items: center; justify-content: center; font-size: 22px; font-weight: 800; z-index: 10; box-shadow: 0 6px 18px rgba(0,0,0,0.45); }
    `,
  },
  {
    id: "versus",
    name: "Versus Comparison",
    description: "50/50 split with VS badge, labels, and optional specs",
    width: 1080,
    height: 1350,
    defaultHeadlineSize: 72,
    defaultCircleSize: 0,
    imageSlots: 2,
    buildCss: () => `
      body { margin: 0; width: 1080px; height: 1350px; position: relative; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; overflow: hidden; background: #0a0a0c; }
      .versus-grid { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 1fr; gap: 1px; background: rgba(255,255,255,0.45); }
      .versus-grid.stacked { grid-template-columns: 1fr; grid-template-rows: 1fr 1fr; }
      .versus-pane { position: relative; width: 100%; height: 100%; overflow: hidden; }
      .versus-pane img { width: 100%; height: 100%; object-fit: cover; }
      .versus-label { position: absolute; top: 44px; left: 50%; transform: translateX(-50%); background: rgba(0,0,0,0.72); border: 1px solid rgba(255,255,255,0.65); padding: 8px 18px; font-size: 20px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #ffffff; z-index: 6; white-space: nowrap; }
      .versus-badge { position: absolute; top: 44%; left: 50%; transform: translate(-50%, -50%); width: 84px; height: 84px; border-radius: 50%; background: #000000; border: 3px solid #ffffff; color: #ffffff; font-size: 28px; font-weight: 900; display: flex; align-items: center; justify-content: center; z-index: 8; box-shadow: 0 10px 28px rgba(0,0,0,0.65); }
      .versus-specs { position: absolute; bottom: 290px; left: 50px; right: 50px; background: rgba(0,0,0,0.78); border: 1px solid rgba(255,255,255,0.22); z-index: 7; }
      .versus-spec-row { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; padding: 10px 18px; border-bottom: 1px solid rgba(255,255,255,0.14); font-size: 20px; color: #ffffff; }
      .versus-spec-row:last-child { border-bottom: none; }
      .versus-spec-left { text-align: left; font-weight: 700; }
      .versus-spec-mid { text-align: center; font-size: 14px; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255,255,255,0.65); padding: 0 16px; }
      .versus-spec-right { text-align: right; font-weight: 700; }
    `,
  },
];

const TEMPLATE_MAP = new Map(TEMPLATES.map((t) => [t.id, t]));

const BRAND_POSITIONS = {
  "bottom-left": `bottom: ${SAFE_BOTTOM}px; left: ${SAFE_LEFT}px;`,
  "bottom-right": `bottom: ${SAFE_BOTTOM}px; right: ${SAFE_RIGHT}px;`,
  "top-left": `top: ${SAFE_BOTTOM}px; left: ${SAFE_LEFT}px;`,
  "top-right": `top: ${SAFE_BOTTOM}px; right: ${SAFE_RIGHT}px;`,
};

function clampNumber(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hexToRgb(hex) {
  const clean = String(hex || "").replace("#", "");
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function parseRgbString(str) {
  const m = String(str || "").match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return hexToRgb(str);
}

function resolveTintGradientCss(autoTint, tintColor, presetTint) {
  const autoRgb = parseRgbString(tintColor);
  const presetRgb = parseRgbString(presetTint);
  let rgb = [0, 0, 0];

  if (autoTint === false) {
    rgb = presetRgb || [0, 0, 0];
  } else if (autoRgb && presetRgb) {
    rgb = [
      Math.round((autoRgb[0] + presetRgb[0]) / 2),
      Math.round((autoRgb[1] + presetRgb[1]) / 2),
      Math.round((autoRgb[2] + presetRgb[2]) / 2),
    ];
  } else {
    rgb = autoRgb || presetRgb || [14, 14, 18];
  }

  const [r, g, b] = rgb;
  return `linear-gradient(to top, rgba(${r},${g},${b},1) 0%, rgba(${r},${g},${b},0.85) 18%, rgba(${r},${g},${b},0) 40%)`;
}

function listTemplates() {
  return TEMPLATES.map(({ id, name, description, width, height, defaultHeadlineSize, defaultCircleSize, imageSlots }) => ({
    id,
    name,
    description,
    width,
    height,
    defaultHeadlineSize,
    defaultCircleSize,
    imageSlots,
  }));
}

function getTemplate(templateId = "portrait") {
  const id = templateId || "portrait";
  const found = TEMPLATE_MAP.get(id);
  if (!found) throw new Error(`Unknown template: ${id}`);
  return found;
}

function formatStackedBrandParts(brandText) {
  const clean = String(brandText || "").trim().replace(/^@/, "");
  if (!clean) return { top: "", bottom: "" };
  const compact = clean.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (compact === "trillionairesmensclub") {
    return { top: "TRILLIONAIRES", bottom: "Mens Club" };
  }
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length > 1) {
    return { top: words[0].toUpperCase(), bottom: words.slice(1).join(" ") };
  }
  return { top: clean.toUpperCase(), bottom: "" };
}

function buildBrandHtml(brandText, brandLogo, brandPosition, brandStyle = "classic-sans", logoOpts = {}) {
  if (!brandText && !brandLogo) return "";
  const posCss = BRAND_POSITIONS[brandPosition] || BRAND_POSITIONS["bottom-left"];
  let content;
  let extraBadgeCss = "";
  if (brandLogo) {
    const logoSize = clampNumber(logoOpts.brandLogoSize, 20, 200, 52);
    const logoX = clampNumber(logoOpts.brandLogoX, -300, 300, 0);
    const logoY = clampNumber(logoOpts.brandLogoY, -300, 300, 0);
    const logoOpacity = clampNumber(logoOpts.brandLogoOpacity, 10, 100, 100) / 100;
    extraBadgeCss = ` transform: translate(${logoX}px, ${logoY}px); opacity: ${logoOpacity};`;
    content = `<img class="brand-logo-img" src="${escapeHtml(brandLogo)}" alt="" style="height: ${logoSize}px; max-width: ${Math.round(logoSize * 5)}px;" />`;
  } else if (brandStyle === "stacked-editorial") {
    const { top, bottom } = formatStackedBrandParts(brandText);
    content = `<span class="brand-stacked"><span class="brand-stacked-top">${escapeHtml(top)}</span>${bottom ? `<span class="brand-stacked-sub">${escapeHtml(bottom)}</span>` : ""}</span>`;
  } else {
    content = `<span class="brand-text">${escapeHtml(brandText)}</span>`;
  }
  return `<div class="brand-badge" style="${posCss}${extraBadgeCss}">${content}</div>`;
}

function buildCircleNode(circle, idx) {
  if (!circle || !circle.show || !circle.image) return "";
  const size = clampNumber(circle.size, 60, 460, 220);
  const x = clampNumber(circle.x, -20, 95, 5);
  const y = clampNumber(circle.y, -20, 95, 4);
  const borderWidth = clampNumber(circle.borderWidth, 0, 12, 6);
  const zIndex = clampNumber(circle.zIndex, 1, 20, 5 + idx);
  const shadow = circle.shadow === false ? "none" : "0 12px 32px rgba(0,0,0,0.55)";
  const styleClass = circle.style || (circle.logoMode ? "logo-black" : "photo");
  const wavy = circle.wavyFlag ? `<div class="flag-wavy-overlay"></div>` : "";

  return `<div class="circle-image circle-${idx + 1} style-${escapeHtml(styleClass)}" style="width: ${size}px; height: ${size}px; left: ${x}%; top: ${y}%; border-width: ${borderWidth}px; box-shadow: ${shadow}; z-index: ${zIndex};">
    <img src="${escapeHtml(circle.image)}" alt="" />
    ${wavy}
  </div>`;
}

function buildImageCreditHtml(data) {
  if (!data.showImageCredit || !data.imageCredit || !String(data.imageCredit).trim()) return "";
  const pos = data.imageCreditPosition === "bottom-left" ? "bottom: 14px; left: 50px;" : "top: 16px; left: 50px;";
  return `<div class="image-credit-label" style="${pos}">Image: ${escapeHtml(String(data.imageCredit).trim())}</div>`;
}

function buildMediaLayerHtml(tpl, data, filterCss, focalStyle) {
  const mainSrc = escapeHtml(data.mainImage);
  const secSrc = escapeHtml(data.secondaryImage || data.mainImage);
  const thirdSrc = escapeHtml(data.thirdImage || data.secondaryImage || data.mainImage);

  if (tpl.id === "roundup") {
    const f2 = `object-position: ${clampNumber(data.image2X, 0, 100, 50)}% ${clampNumber(data.image2Y, 0, 100, 35)}%; transform: scale(${clampNumber(data.image2Zoom, 100, 220, 100) / 100});`;
    const f3 = `object-position: ${clampNumber(data.image3X, 0, 100, 50)}% ${clampNumber(data.image3Y, 0, 100, 35)}%; transform: scale(${clampNumber(data.image3Zoom, 100, 220, 100) / 100});`;
    return `<div class="roundup-grid" style="${filterCss}">
      <div class="roundup-strip"><img src="${mainSrc}" alt="" style="${focalStyle}" /></div>
      <div class="roundup-strip"><img src="${secSrc}" alt="" style="${f2}" /></div>
      <div class="roundup-strip"><img src="${thirdSrc}" alt="" style="${f3}" /></div>
    </div>`;
  }

  if (tpl.id === "versus") {
    const stackedClass = data.versusLayout === "stacked" ? "stacked" : "";
    const specs = Array.isArray(data.versusSpecs) ? data.versusSpecs.filter((r) => r && (r.left || r.label || r.right)).slice(0, 3) : [];
    const specsHtml = specs.length
      ? `<div class="versus-specs">${specs
        .map(
          (r) => `<div class="versus-spec-row">
              <span class="versus-spec-left">${escapeHtml(r.left || "")}</span>
              <span class="versus-spec-mid">${escapeHtml(r.label || "")}</span>
              <span class="versus-spec-right">${escapeHtml(r.right || "")}</span>
            </div>`
        )
        .join("")}</div>`
      : "";
    return `<div class="versus-grid ${stackedClass}" style="${filterCss}">
      <div class="versus-pane">
        <img src="${mainSrc}" alt="" style="${focalStyle}" />
        ${data.versusLabel1 ? `<div class="versus-label">${escapeHtml(data.versusLabel1)}</div>` : ""}
      </div>
      <div class="versus-pane">
        <img src="${secSrc}" alt="" />
        ${data.versusLabel2 ? `<div class="versus-label">${escapeHtml(data.versusLabel2)}</div>` : ""}
      </div>
    </div>
    <div class="versus-badge">VS</div>
    ${specsHtml}`;
  }

  if (tpl.id === "split") {
    return `<div class="split-grid" style="${filterCss}">
      <div class="split-pane"><img src="${mainSrc}" alt="" style="${focalStyle}" /></div>
      <div class="split-pane"><img src="${secSrc}" alt="" /></div>
    </div>`;
  }

  if (tpl.id === "stack") {
    return `<div class="stack-grid" style="${filterCss}">
      <div class="stack-pane"><img src="${mainSrc}" alt="" style="${focalStyle}" /></div>
      <div class="stack-pane"><img src="${secSrc}" alt="" /></div>
    </div>`;
  }

  if (tpl.id === "cutout") {
    const bg = escapeHtml(data.cutoutBgColor || "#1a1a22");
    return `<div class="cutout-stage" style="background: radial-gradient(circle at 50% 40%, ${bg} 0%, #09090c 100%); ${filterCss}">
      <div class="floor-shadow"></div>
      <img class="cutout-img" src="${mainSrc}" alt="" style="transform: scale(${clampNumber(data.imageZoom, 60, 220, 100) / 100});" />
    </div>`;
  }

  return `<div class="main-image-wrap" style="${filterCss}">
    <img class="main-image" src="${mainSrc}" alt="" style="${focalStyle}" />
  </div>`;
}

function normalizeCirclesArray(data) {
  if (Array.isArray(data.circles) && data.circles.length > 0) {
    return data.circles.slice(0, 3);
  }
  return [
    {
      show: data.showCircle !== false && Boolean(data.circleImage),
      image: data.circleImage,
      size: data.circleSize || 230,
      x: data.circleX ?? 70,
      y: data.circleY ?? 4,
      borderWidth: data.circleBorderWidth ?? 6,
      logoMode: Boolean(data.circle1LogoMode),
      style: data.circle1LogoMode ? "logo-black" : "photo",
    },
    {
      show: Boolean(data.showCircle2) && Boolean(data.circle2Image),
      image: data.circle2Image,
      size: data.circle2Size || 230,
      x: data.circle2X ?? 30,
      y: data.circle2Y ?? 4,
      logoMode: Boolean(data.circle2LogoMode),
      style: data.circle2LogoMode ? "logo-black" : "photo",
    },
  ];
}

function renderTemplateHtml(templateId, data) {
  const tpl = getTemplate(templateId);
  if (tpl.id === "portrait") {
    return renderCoverHtml(data);
  }
  const headlineSize = clampNumber(data.headlineSize, 44, 96, tpl.defaultHeadlineSize);
  const subheadlineSize = Math.round(headlineSize * 0.38);

  const imageX = clampNumber(data.imageX, 0, 100, 50);
  const imageY = clampNumber(data.imageY, 0, 100, 35);
  const imageZoom = clampNumber(data.imageZoom, 100, 220, 100);
  const focalStyle = `object-position: ${imageX}% ${imageY}%; transform: scale(${imageZoom / 100}); transform-origin: ${imageX}% ${imageY}%;`;
  const filterCss = data.autoEnhance ? "filter: contrast(1.06) saturate(1.08);" : "";
  const bottomGradient = resolveTintGradientCss(data.autoTint, data.tintColor, data.presetTint);
  const gradientOpacity = clampNumber(data.gradientOpacity, 0, 100, 100) / 100;

  const circles = normalizeCirclesArray(data);
  const circlesHtml = circles.map((c, idx) => buildCircleNode(c, idx)).join("");
  const vsBetweenHtml = data.showCircleVs
    ? `<div class="circle-vs-badge" style="left: ${clampNumber(data.circleVsX, 0, 95, 24)}%; top: ${clampNumber(data.circleVsY, 0, 95, 10)}%;">VS</div>`
    : "";

  const isRoundup = tpl.id === "roundup";
  const categoryText = !isRoundup && data.category ? String(data.category).trim().toUpperCase() : "";
  const hasCustomCategoryPos =
    Boolean(categoryText) &&
    data.categoryX !== null &&
    data.categoryX !== undefined &&
    data.categoryX !== "" &&
    Number.isFinite(Number(data.categoryX)) &&
    data.categoryY !== null &&
    data.categoryY !== undefined &&
    data.categoryY !== "" &&
    Number.isFinite(Number(data.categoryY));
  const categoryX = hasCustomCategoryPos ? Math.round(clampNumber(data.categoryX, 0, 98, 4.63) * 100) / 100 : null;
  const categoryY = hasCustomCategoryPos ? Math.round(clampNumber(data.categoryY, 0, 98, 11.19) * 100) / 100 : null;
  const categoryTag = categoryText && !hasCustomCategoryPos
    ? `<div class="category-pill">${escapeHtml(categoryText)}</div>`
    : "";
  const positionedCategoryTag = categoryText && hasCustomCategoryPos
    ? `<div class="category-pill category-pill-positioned" style="left: ${categoryX}%; top: ${categoryY}%;">${escapeHtml(categoryText)}</div>`
    : "";
  const subheadlineTag = !isRoundup && !data.isCover && data.subheadline && String(data.subheadline).trim()
    ? `<div class="subheadline" style="font-size: ${subheadlineSize}px;">${escapeHtml(String(data.subheadline).trim())}</div>`
    : "";

  const brandText = data.brandText ? String(data.brandText).trim() : "trillionairesmensclub";
  const brandHtml = isRoundup
    ? `<div class="roundup-brand">${escapeHtml(brandText)}</div>`
    : buildBrandHtml(
        brandText,
        data.brandLogo || "",
        data.brandPosition || "bottom-left",
        data.brandStyle || "classic-sans",
        {
          brandLogoSize: data.brandLogoSize,
          brandLogoX: data.brandLogoX,
          brandLogoY: data.brandLogoY,
          brandLogoOpacity: data.brandLogoOpacity,
        }
      );

  const swipeHtml = isRoundup
    ? (data.showSwipe !== false ? `<div class="roundup-arrow-btn">&rarr;</div>` : "")
    : (data.showSwipe ? `<div class="swipe-cta">SWIPE LEFT &rarr;</div>` : "");

  const autoFitEnabled = data.autoFitHeadline !== false;

  const editorialSection = isRoundup
    ? `<div class="roundup-top-tint"></div>
       <div class="roundup-scrim"></div>
       <div class="roundup-headline-wrap">
         <div id="headline" class="headline" style="font-size: ${headlineSize}px;">${escapeHtml(data.headline)}</div>
       </div>`
    : `<div class="top-vignette"></div>
       <div class="scrim"></div>
       <div class="editorial-block">
         ${categoryTag}
         <div id="headline" class="headline" style="font-size: ${headlineSize}px;">${escapeHtml(data.headline)}</div>
         ${subheadlineTag}
       </div>`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<style>
${tpl.buildCss()}
.main-image-wrap { position: absolute; inset: 0; overflow: hidden; }
.main-image { width: 100%; height: 100%; object-fit: cover; }
.top-vignette { position: absolute; inset: 0; background: linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 20%); pointer-events: none; z-index: 2; }
.scrim { position: absolute; inset: 0; background: ${bottomGradient}; opacity: ${gradientOpacity}; pointer-events: none; z-index: 3; }
.circle-image { position: absolute; border-radius: 50%; border-style: solid; border-color: #ffffff; overflow: hidden; background: #141418; }
.circle-image img { width: 100%; height: 100%; object-fit: cover; display: block; }
.circle-image.style-logo-black, .circle-image.logo-mode { background: #000000; padding: 15%; box-sizing: border-box; }
.circle-image.style-logo-black img, .circle-image.logo-mode img { object-fit: contain; }
.circle-image.style-logo-white { background: #ffffff; padding: 15%; box-sizing: border-box; }
.circle-image.style-logo-white img { object-fit: contain; }
.circle-image.style-logo-glass { background: rgba(255,255,255,0.14); backdrop-filter: blur(8px); padding: 15%; box-sizing: border-box; }
.circle-image.style-logo-glass img { object-fit: contain; }
.flag-wavy-overlay { position: absolute; inset: 0; background: linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(0,0,0,0.08) 45%, rgba(255,255,255,0.12) 65%, rgba(0,0,0,0.25) 100%); pointer-events: none; }
.circle-vs-badge { position: absolute; width: 44px; height: 44px; border-radius: 50%; background: #000000; border: 2px solid #ffffff; color: #ffffff; font-size: 15px; font-weight: 900; display: flex; align-items: center; justify-content: center; z-index: 15; box-shadow: 0 6px 18px rgba(0,0,0,0.6); }
.editorial-block { position: absolute; bottom: ${SAFE_BOTTOM + 26 + 40}px; left: ${SAFE_LEFT}px; right: ${SAFE_RIGHT}px; display: flex; flex-direction: column; align-items: flex-start; z-index: 6; }
.category-pill { display: inline-block; padding: 14px 26px; border: 3px solid #ffffff; background: transparent; color: #ffffff; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; font-size: 34px; font-weight: 700; letter-spacing: 0.08em; line-height: 1; text-transform: uppercase; border-radius: 0; margin-bottom: 24px; white-space: nowrap; }
.category-pill-positioned { position: absolute; margin-bottom: 0; z-index: 9; }
.headline { font-weight: 900; color: #ffffff; line-height: 1.05; letter-spacing: -0.02em; text-shadow: 0 2px 12px rgba(0,0,0,0.5); word-break: break-word; max-width: ${SAFE_WIDTH}px; }
.subheadline { margin-top: 12px; font-weight: 300; color: rgba(255,255,255,0.85); line-height: 1.25; width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.brand-badge { position: absolute; display: flex; align-items: baseline; gap: 10px; z-index: 10; line-height: 1; }
.brand-logo-img { height: 52px; max-width: 260px; width: auto; object-fit: contain; display: block; }
.brand-text { font-family: "Inter", "Helvetica Neue", Arial, sans-serif; font-size: 26px; font-weight: 800; letter-spacing: 0.3em; line-height: 1; color: #ffffff; text-transform: uppercase; text-shadow: 0 2px 10px rgba(0,0,0,0.65); white-space: nowrap; }
.brand-stacked { display: inline-flex; flex-direction: column; align-items: flex-end; line-height: 1; text-shadow: 0 2px 10px rgba(0,0,0,0.65); }
.brand-stacked-top { font-family: Georgia, "Times New Roman", serif; font-size: 17px; font-weight: 700; letter-spacing: 0.04em; color: #ffffff; text-transform: uppercase; }
.brand-stacked-sub { font-family: Georgia, "Times New Roman", serif; font-size: 11px; font-weight: 400; letter-spacing: 0.02em; color: rgba(255,255,255,0.88); margin-top: 2px; }
.swipe-cta { position: absolute; bottom: ${SAFE_BOTTOM}px; right: ${SAFE_RIGHT}px; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; font-size: 26px; font-weight: 600; letter-spacing: 0.12em; line-height: 1; text-transform: uppercase; color: rgba(255,255,255,0.92); z-index: 10; white-space: nowrap; }
.image-credit-label { position: absolute; font-size: 12px; font-weight: 500; color: rgba(255,255,255,0.7); text-shadow: 0 1px 6px rgba(0,0,0,0.85); z-index: 12; }
</style>
</head>
<body>
  ${buildMediaLayerHtml(tpl, data, filterCss, focalStyle)}
  ${editorialSection}
  ${positionedCategoryTag}
  ${circlesHtml}
  ${vsBetweenHtml}
  ${brandHtml}
  ${swipeHtml}
  ${buildImageCreditHtml(data)}
  <script>
    (function fitHeadline() {
      if (!${autoFitEnabled}) return;
      var el = document.getElementById("headline");
      var sub = document.querySelector(".subheadline");
      if (!el) return;
      var size = ${headlineSize};
      var minSize = 68;
      while (size > minSize) {
        el.style.fontSize = size + "px";
        var maxH = size * 1.05 * 3.18;
        if (el.scrollHeight <= maxH) break;
        size -= 2;
      }
      el.style.fontSize = size + "px";
      var maxH = size * 1.05 * 3.18;
      if (el.scrollHeight > maxH) {
        var words = (el.textContent || "").trim().split(/\s+/);
        while (words.length > 3 && el.scrollHeight > maxH) {
          words.pop();
          var candidate = words.join(" ");
          if (candidate.length > 65) continue;
          el.textContent = candidate;
        }
      }
      if (sub) { sub.style.fontSize = Math.round(size * 0.38) + "px"; }
    })();
  </script>
</body>
</html>`;
}

module.exports = {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  SAFE_LEFT,
  SAFE_RIGHT,
  SAFE_BOTTOM,
  SAFE_WIDTH,
  SAFE_RIGHT_X,
  listTemplates,
  getTemplate,
  renderTemplateHtml,
  escapeHtml,
  resolveTintGradientCss,
  buildBrandHtml,
  formatStackedBrandParts,
};
