(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("./cover-constants"));
  } else {
    root.CoverTemplate = factory(root.CoverConstants);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (C) {
  const PROPER_NOUNS = new Set([
    "perona", "siriusxm", "damac", "f1", "andrew", "garfield", "puneet", "mangla",
    "porsche", "ferrari", "bugatti", "lamborghini", "rolex", "patek", "philippe",
    "hermes", "hermès", "louis", "vuitton", "gucci", "prada", "chanel", "dior",
    "cartier", "tiffany", "monaco", "dubai", "geneva", "london", "paris", "milan",
    "tokyo", "new", "york", "india", "swiss", "italian", "french", "british",
    "max", "verstappen", "lewis", "hamilton", "gal", "gadot", "isha", "ambani",
    "elon", "musk", "jeff", "bezos", "bernard", "arnault", "lvmh", "bmw", "mercedes",
    "rolls-royce", "bentley", "aston", "martin", "mclaren", "pagani", "koenigsegg",
    "richard", "mille", "audemars", "piguet", "vacheron", "constantin", "omega",
    "netjets", "gulfstream", "bombardier", "maybach", "brabus", "mansory",
  ]);

  const SENTENCE_STARTERS = new Set([
    "The", "A", "An", "How", "Why", "What", "When", "Where", "Who", "Which",
    "Inside", "Meet", "New", "Top", "Best", "Watch", "See", "Look", "Here",
    "This", "That", "These", "Those", "After", "Before", "During", "Under",
    "Over", "From", "With", "Without", "Into", "About", "Every", "All",
    "Discover", "Redefining",
  ]);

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

  /**
   * Converts straight apostrophes and double quotes to curly typographic quotes.
   */
  function toCurlyQuotes(text) {
    let s = String(text ?? "");
    // Straight double quotes -> opening / closing curly
    s = s.replace(/(^|[\s(\[{])"/g, "$1\u201C");
    s = s.replace(/"/g, "\u201D");
    // Straight apostrophes inside words or trailing possessives -> right single quote
    s = s.replace(/([a-zA-Z0-9])'([a-zA-Z0-9])/g, "$1\u2019$2");
    s = s.replace(/([a-zA-Z0-9])'/g, "$1\u2019");
    // Leading single quotes
    s = s.replace(/(^|[\s(\[{])'/g, "$1\u2018");
    s = s.replace(/'/g, "\u2019");
    return s;
  }

  /**
   * Enforces sentence case on cover headlines while preserving proper nouns and acronyms.
   */
  function toSentenceCase(text) {
    const raw = String(text ?? "").replace(/\s+/g, " ").trim();
    if (!raw) return "";
    const tokens = raw.split(" ");
    const out = tokens.map((token, idx) => {
      const m = token.match(/^([^a-zA-Z0-9]*)(.*?)([^a-zA-Z0-9]*)$/);
      if (!m) return token;
      const [, lead, core, trail] = m;
      if (!core) return token;

      // Keep acronyms / numbers+caps (e.g. F1, LVMH, CEO, US, UK, UAE, SiriusXM)
      if (/^[A-Z0-9]{2,}$/.test(core) || /[a-z][A-Z]/.test(core)) {
        return token;
      }

      // Handle possessive e.g. Garfield's / Garfield’s
      const base = core.replace(/['’]s$/i, "");
      const suffix = core.slice(base.length);
      const lowerBase = base.toLowerCase();

      if (PROPER_NOUNS.has(lowerBase)) {
        const preserved = /^[A-Z]/.test(base)
          ? base
          : base.charAt(0).toUpperCase() + base.slice(1);
        return `${lead}${preserved}${suffix.toLowerCase()}${trail}`;
      }

      // First word of headline or word right after a colon
      const prevToken = idx > 0 ? tokens[idx - 1] : "";
      if (idx === 0 || /:$/.test(prevToken)) {
        return `${lead}${base.charAt(0).toUpperCase()}${base.slice(1).toLowerCase()}${suffix.toLowerCase()}${trail}`;
      }

      // Keep multi-word capitalized name pairs (e.g. "Bold" vs "Andrew Garfield")
      return `${lead}${base.toLowerCase()}${suffix.toLowerCase()}${trail}`;
    });
    return out.join(" ");
  }

  /**
   * Prevents split names, orphan 1-word first/last lines, and lone colon prefixes.
   */
  function rebalanceHeadlineBreaks(text) {
    let s = String(text ?? "").replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
    if (!s) return "";
    const words = s.split(" ");
    if (words.length <= 2) {
      return words.join("\u00A0");
    }

    // Bind colon prefix with following word so "Perona:" never sits alone on line 1
    if (/:$/.test(words[0]) && words.length >= 3) {
      words[0] = `${words[0]}\u00A0${words[1]}`;
      words.splice(1, 1);
    }

    // Bind multi-word capitalized proper-noun pairs
    const isCapWord = (w) => /^[A-Z][a-zA-Z'’\-]{1,}$/.test(w.replace(/[.,!?;:]+$/, ""));
    const paired = [];
    for (let i = 0; i < words.length; i += 1) {
      const curr = words[i];
      const next = words[i + 1];
      if (
        next &&
        !curr.includes("\u00A0") &&
        isCapWord(curr) &&
        isCapWord(next) &&
        !(i === 0 && SENTENCE_STARTERS.has(curr.replace(/[:.,!?]+$/, "")))
      ) {
        paired.push(`${curr}\u00A0${next}`);
        i += 1;
      } else {
        paired.push(curr);
      }
    }

    // Prevent single-word last line
    if (paired.length >= 3) {
      const last = paired[paired.length - 1];
      const prev = paired[paired.length - 2];
      if (!last.includes("\u00A0") && !prev.includes("\u00A0")) {
        paired[paired.length - 2] = `${prev}\u00A0${last}`;
        paired.pop();
      }
    }

    // Prevent single-word first line
    if (paired.length >= 3 && !paired[0].includes("\u00A0") && !paired[1].includes("\u00A0")) {
      paired[0] = `${paired[0]}\u00A0${paired[1]}`;
      paired.splice(1, 1);
    }

    return paired.join(" ");
  }

  function shortenHeadline(text, maxChars = C.HEADLINE_MAX_CHARS) {
    const clean = String(text ?? "").replace(/\u00A0/g, " ").replace(/\s+/g, " ").trim();
    if (clean.length <= maxChars) return clean;
    const words = clean.split(" ");
    let out = "";
    for (const w of words) {
      const next = out ? `${out} ${w}` : w;
      if (next.length > maxChars) break;
      out = next;
    }
    return out || clean.slice(0, maxChars).trim();
  }

  function fitSubtext(text, maxChars = C.SUBTEXT_MAX_CHARS) {
    const curly = toCurlyQuotes(String(text ?? "").replace(/\s+/g, " ").trim());
    if (!curly) return "";
    if (curly.length <= maxChars) return curly;
    const words = curly.split(" ");
    let out = "";
    for (const w of words) {
      const next = out ? `${out} ${w}` : w;
      if (next.length > maxChars - 1) break;
      out = next;
    }
    return out ? `${out.replace(/[.,;:\s]+$/, "")}…` : `${curly.slice(0, maxChars - 1).trim()}…`;
  }

  function shortenBrandMark(brandText) {
    const clean = String(brandText || "").trim();
    if (!clean || clean.length <= C.BRAND_MAX_CHARS) return clean;
    const compact = clean.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (compact === "trillionairesmensclub") return "TMC";
    const words = clean.replace(/^@/, "").split(/[\s_-]+/).filter(Boolean);
    if (words.length >= 2) {
      const initials = words.map((w) => w[0].toUpperCase()).join("");
      if (initials.length >= 2 && initials.length <= C.BRAND_MAX_CHARS) return initials;
    }
    return clean.slice(0, C.BRAND_MAX_CHARS).trim();
  }

  function parseRgb(str) {
    const m = String(str || "").match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    const hex = String(str || "").replace("#", "");
    if (hex.length === 6) {
      return [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
      ];
    }
    return null;
  }

  /**
   * Pure black (#000) by default; smooth eased multi-stop curve transparent at 55% height (y=740px),
   * ~85% black at top of tag, 100% black at bottom edge.
   */
  function resolveCoverGradientCss(autoTint, tintColor, presetTint) {
    let rgb = [0, 0, 0];
    if (autoTint === true) {
      const autoRgb = parseRgb(tintColor);
      const presetRgb = parseRgb(presetTint);
      rgb = autoRgb || presetRgb || [0, 0, 0];
    }
    const [r, g, b] = rgb;
    return `linear-gradient(to top, rgba(${r},${g},${b},1) 0%, rgba(${r},${g},${b},0.96) 10%, rgba(${r},${g},${b},0.85) 26%, rgba(${r},${g},${b},0.52) 34%, rgba(${r},${g},${b},0.18) 40%, rgba(${r},${g},${b},0) ${C.GRADIENT_TRANSPARENT_FROM_BOTTOM_PCT}%)`;
  }

  function formatCoverHeadline(rawHeadline) {
    const curly = toCurlyQuotes(rawHeadline);
    const sentence = toSentenceCase(curly);
    return rebalanceHeadlineBreaks(sentence);
  }

  /**
   * Renders the shared 1080x1350 cover slide HTML used by BOTH Studio preview and Puppeteer PNG export.
   */
  function renderCoverHtml(data = {}) {
    const headlineSize = clampNumber(data.headlineSize, C.HEADLINE_MIN_SIZE, 96, C.HEADLINE_DEFAULT_SIZE);
    const autoFitEnabled = data.autoFitHeadline !== false;
    const formattedHeadline = formatCoverHeadline(data.headline || "");
    const formattedSubtext = fitSubtext(data.subheadline || "");

    const imageX = clampNumber(data.imageX, 0, 100, 50);
    const imageY = clampNumber(data.imageY, 0, 100, 35);
    const imageZoom = clampNumber(data.imageZoom, 100, 220, 100);
    const focalStyle = `object-position: ${imageX}% ${imageY}%; transform: scale(${imageZoom / 100}); transform-origin: ${imageX}% ${imageY}%;`;
    const filterCss = data.autoEnhance ? "filter: contrast(1.06) saturate(1.08);" : "";

    const autoTint = data.autoTint === true;
    const bottomGradient = resolveCoverGradientCss(autoTint, data.tintColor, data.presetTint);
    const gradientOpacity = clampNumber(data.gradientOpacity, 0, 100, C.GRADIENT_DEFAULT_OPACITY) / 100;

    // Category tag (per-slide overrides allowed, defaults from CoverConstants)
    const categoryText = data.category ? toCurlyQuotes(String(data.category).trim().toUpperCase()) : "";
    const tagFontSize = clampNumber(data.tagFontSize, C.TAG_FONT_SIZE, 64, C.TAG_FONT_SIZE);
    const tagBorderWidth = clampNumber(data.tagBorderWidth, C.TAG_BORDER_WIDTH, 10, C.TAG_BORDER_WIDTH);
    const tagPaddingY = clampNumber(data.tagPaddingY, 8, 36, C.TAG_PADDING_Y);
    const tagPaddingX = clampNumber(data.tagPaddingX, 14, 64, C.TAG_PADDING_X);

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

    const categoryStyle = `font-size: ${tagFontSize}px; border-width: ${tagBorderWidth}px; padding: ${tagPaddingY}px ${tagPaddingX}px;${data.categoryHidden ? " display: none;" : ""}`;
    const categoryTag = categoryText && !hasCustomCategoryPos && !data.categoryHidden
      ? `<div class="category-pill" style="${categoryStyle}">${escapeHtml(categoryText)}</div>`
      : "";
    const positionedCategoryTag = categoryText && hasCustomCategoryPos && !data.categoryHidden
      ? `<div class="category-pill category-pill-positioned" style="left: ${Number(data.categoryX)}%; top: ${Number(data.categoryY)}%; ${categoryStyle}">${escapeHtml(categoryText)}</div>`
      : "";

    const headlineX = clampNumber(data.headlineX, -600, 600, 0);
    const headlineY = clampNumber(data.headlineY, -900, 600, 0);
    const headlineAlign = ["left", "center", "right"].includes(data.headlineAlign) ? data.headlineAlign : "left";
    const headlineStyle = `font-size: ${headlineSize}px; text-align: ${headlineAlign};${headlineX || headlineY ? ` transform: translate(${headlineX}px, ${headlineY}px);` : ""}${data.headlineHidden ? " display: none;" : ""}`;

    const subheadlineX = clampNumber(data.subheadlineX, -600, 600, 0);
    const subheadlineY = clampNumber(data.subheadlineY, -900, 600, 0);
    const subheadlineSize = clampNumber(data.subheadlineSize, 18, 64, C.SUBTEXT_FONT_SIZE);
    const subheadlineAlign = ["left", "center", "right"].includes(data.subheadlineAlign) ? data.subheadlineAlign : "left";
    const subheadlineOpacity = clampNumber(data.subheadlineOpacity, 10, 100, 85) / 100;
    const subheadlineStyle = `font-size: ${subheadlineSize}px; text-align: ${subheadlineAlign}; opacity: ${subheadlineOpacity};${subheadlineX || subheadlineY ? ` transform: translate(${subheadlineX}px, ${subheadlineY}px);` : ""}${data.subheadlineHidden ? " display: none;" : ""}`;

    const subtextHtml = formattedSubtext && !data.subheadlineHidden
      ? `<div id="subheadline" class="subheadline" style="${subheadlineStyle}">${escapeHtml(formattedSubtext)}</div>`
      : "";

    // Optional top-right circular inset photo (6px white border)
    const showCircle = data.showCircle !== false && Boolean(data.circleImage);
    const circleHtml = showCircle
      ? `<div class="circle-image ${data.circle1LogoMode ? "logo-mode" : ""}" style="width: ${clampNumber(data.circleSize, 80, 420, C.CIRCLE_DEFAULT_SIZE)}px; height: ${clampNumber(data.circleSize, 80, 420, C.CIRCLE_DEFAULT_SIZE)}px; left: ${clampNumber(data.circleX, 0, 92, C.CIRCLE_DEFAULT_X)}%; top: ${clampNumber(data.circleY, 0, 92, C.CIRCLE_DEFAULT_Y)}%; border-width: ${clampNumber(data.circleBorderWidth, C.CIRCLE_BORDER_WIDTH, 12, C.CIRCLE_BORDER_WIDTH)}px;"><img src="${escapeHtml(data.circleImage)}" alt="" /></div>`
      : "";

    const rawBrand = data.brandText ? String(data.brandText).trim() : "TMC";
    const brandText = data.brandLogo ? rawBrand : shortenBrandMark(rawBrand);
    const brandPosition = ["bottom-left", "bottom-right", "top-left", "top-right"].includes(data.brandPosition)
      ? data.brandPosition
      : "bottom-left";
    const brandPosMap = {
      "bottom-left": `bottom: ${C.SAFE_BOTTOM}px; left: ${C.SAFE_LEFT}px;`,
      "bottom-right": `bottom: ${C.SAFE_BOTTOM}px; right: ${C.SAFE_RIGHT}px;`,
      "top-left": `top: ${C.SAFE_BOTTOM}px; left: ${C.SAFE_LEFT}px;`,
      "top-right": `top: ${C.SAFE_BOTTOM}px; right: ${C.SAFE_RIGHT}px;`,
    };
    const brandPosCss = brandPosMap[brandPosition];
    const logoSize = clampNumber(data.brandLogoSize, 20, 200, 52);
    const logoX = clampNumber(data.brandLogoX, -300, 300, 0);
    const logoY = clampNumber(data.brandLogoY, -300, 300, 0);
    const logoOpacity = clampNumber(data.brandLogoOpacity, 10, 100, 100) / 100;

    let brandHtml = "";
    if (data.brandLogoHidden) {
      brandHtml = "";
    } else if (data.brandLogo) {
      const badgeStyle = `${brandPosCss} transform: translate(${logoX}px, ${logoY}px); opacity: ${logoOpacity};`;
      const imgStyle = `height: ${logoSize}px; max-width: ${Math.round(logoSize * 5)}px;`;
      brandHtml = `<div class="brand-badge" style="${badgeStyle}"><img class="brand-logo-img" src="${escapeHtml(data.brandLogo)}" alt="" style="${imgStyle}" /></div>`;
    } else if (data.brandStyle === "stacked-editorial") {
      const compact = rawBrand.toLowerCase().replace(/[^a-z0-9]/g, "");
      const top = compact === "trillionairesmensclub" ? "TRILLIONAIRES" : rawBrand.split(/\s+/)[0].toUpperCase();
      const bottom = compact === "trillionairesmensclub" ? "Mens Club" : rawBrand.split(/\s+/).slice(1).join(" ");
      brandHtml = `<div class="brand-badge" style="${brandPosCss}"><span class="brand-stacked"><span class="brand-stacked-top">${escapeHtml(top)}</span>${bottom ? `<span class="brand-stacked-sub">${escapeHtml(bottom)}</span>` : ""}</span></div>`;
    } else if (brandText) {
      brandHtml = `<div class="brand-badge" style="${brandPosCss}"><span class="brand-text">${escapeHtml(brandText)}</span></div>`;
    }

    const swipeHtml = data.showSwipe !== false
      ? `<div class="swipe-cta">${escapeHtml(C.SWIPE_TEXT)}</div>`
      : "";

    const editorialBottom = C.SAFE_BOTTOM + C.BRAND_FONT_SIZE + C.GAP_SUBTEXT_TO_FOOTER;

    return `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; width: ${C.CANVAS_WIDTH}px; height: ${C.CANVAS_HEIGHT}px; position: relative; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; overflow: hidden; background: #000000; }
  .main-image-wrap { position: absolute; inset: 0; overflow: hidden; }
  .main-image { width: 100%; height: 100%; object-fit: cover; display: block; }
  .scrim { position: absolute; inset: 0; background: ${bottomGradient}; opacity: ${gradientOpacity}; pointer-events: none; z-index: 3; }
  .circle-image { position: absolute; border-radius: 50%; border-style: solid; border-color: #ffffff; overflow: hidden; background: #141418; box-shadow: 0 12px 32px rgba(0,0,0,0.55); z-index: 5; }
  .circle-image img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .circle-image.logo-mode { background: #000000; padding: 15%; }
  .circle-image.logo-mode img { object-fit: contain; }
  .editorial-block { position: absolute; bottom: ${editorialBottom}px; left: ${C.SAFE_LEFT}px; right: ${C.SAFE_RIGHT}px; max-width: ${C.SAFE_WIDTH}px; display: flex; flex-direction: column; align-items: flex-start; z-index: 6; }
  .category-pill { display: inline-block; border: ${C.TAG_BORDER_WIDTH}px solid #ffffff; background: transparent; color: #ffffff; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; font-size: ${C.TAG_FONT_SIZE}px; font-weight: 700; letter-spacing: ${C.TAG_LETTER_SPACING}; line-height: 1; text-transform: uppercase; border-radius: 0; padding: ${C.TAG_PADDING_Y}px ${C.TAG_PADDING_X}px; margin-bottom: ${C.GAP_TAG_TO_HEADLINE}px; white-space: nowrap; }
  .category-pill-positioned { position: absolute; margin-bottom: 0; z-index: 9; }
  .headline { font-weight: 900; color: #ffffff; line-height: ${C.HEADLINE_LINE_HEIGHT}; letter-spacing: ${C.HEADLINE_LETTER_SPACING}; text-shadow: 0 2px 12px rgba(0,0,0,0.55); word-break: normal; overflow-wrap: break-word; max-width: ${C.SAFE_WIDTH}px; }
  .subheadline { margin-top: ${C.GAP_HEADLINE_TO_SUBTEXT}px; font-size: ${C.SUBTEXT_FONT_SIZE}px; font-weight: 400; color: ${C.SUBTEXT_COLOR}; line-height: ${C.SUBTEXT_LINE_HEIGHT}; width: 100%; max-width: ${C.SAFE_WIDTH}px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .brand-badge { position: absolute; display: flex; align-items: baseline; z-index: 10; line-height: 1; }
  .brand-logo-img { height: 52px; max-width: 260px; width: auto; object-fit: contain; display: block; }
  .brand-text { font-family: "Inter", "Helvetica Neue", Arial, sans-serif; font-size: ${C.BRAND_FONT_SIZE}px; font-weight: 800; letter-spacing: ${C.BRAND_LETTER_SPACING}; line-height: 1; color: #ffffff; text-transform: uppercase; text-shadow: 0 2px 10px rgba(0,0,0,0.65); white-space: nowrap; }
  .brand-stacked { display: inline-flex; flex-direction: column; align-items: flex-end; line-height: 1; text-shadow: 0 2px 10px rgba(0,0,0,0.65); }
  .brand-stacked-top { font-family: Georgia, "Times New Roman", serif; font-size: 17px; font-weight: 700; letter-spacing: 0.04em; color: #ffffff; text-transform: uppercase; }
  .brand-stacked-sub { font-family: Georgia, "Times New Roman", serif; font-size: 11px; font-weight: 400; letter-spacing: 0.02em; color: rgba(255,255,255,0.88); margin-top: 2px; }
  .swipe-cta { position: absolute; bottom: ${C.SAFE_BOTTOM}px; right: ${C.SAFE_RIGHT}px; font-family: "Inter", "Helvetica Neue", Arial, sans-serif; font-size: ${C.SWIPE_FONT_SIZE}px; font-weight: 600; letter-spacing: ${C.SWIPE_LETTER_SPACING}; line-height: 1; text-transform: uppercase; color: #ffffff; z-index: 10; white-space: nowrap; }
</style>
</head>
<body>
  <div class="main-image-wrap" style="${filterCss}">
    <img class="main-image" src="${escapeHtml(data.mainImage || "")}" alt="" style="${focalStyle}" />
  </div>
  <div class="scrim"></div>
  <div class="editorial-block">
    ${categoryTag}
    <div id="headline" class="headline" style="${headlineStyle}">${escapeHtml(formattedHeadline)}</div>
    ${subtextHtml}
  </div>
  ${positionedCategoryTag}
  ${circleHtml}
  ${brandHtml}
  ${swipeHtml}
  <script>
    (function fitHeadline() {
      if (!${autoFitEnabled}) return;
      var el = document.getElementById("headline");
      if (!el) return;
      var size = ${headlineSize};
      var minSize = ${C.HEADLINE_FIT_MIN_SIZE || 44};
      var step = ${C.HEADLINE_STEP_PX};
      var maxLines = ${C.HEADLINE_MAX_LINES};
      var lineHeight = ${C.HEADLINE_LINE_HEIGHT};
      while (size > minSize) {
        el.style.fontSize = size + "px";
        var maxH = size * lineHeight * (maxLines + 0.18);
        if (el.scrollHeight <= maxH) break;
        size -= step;
      }
      el.style.fontSize = size + "px";
    })();
  </script>
</body>
</html>`;
  }

  return {
    escapeHtml,
    toCurlyQuotes,
    toSentenceCase,
    rebalanceHeadlineBreaks,
    shortenHeadline,
    fitSubtext,
    shortenBrandMark,
    resolveCoverGradientCss,
    formatCoverHeadline,
    renderCoverHtml,
  };
});
