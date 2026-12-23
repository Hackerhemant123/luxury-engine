# Luxury Engine — AI Agent Handoff & Architecture Documentation

This document records everything built, decided, rejected, and debugged in Luxury Engine (`e:\Zane-44\luxury-engine`) across the cover-slide standardization and Studio preview fixes.

---

## 1. System Overview & Core Principle

Luxury Engine is a local Node + Express + vanilla-JS + Puppeteer app (`http://localhost:3000`) that turns luxury news into `1080×1350` Instagram carousels rendered at `2x` (`2160×2700` PNGs).

**Core architectural rule:** For cover slides (`template: "portrait"`), the **Studio preview** and the **Puppeteer PNG export** execute the **exact same UMD template** ([src/cover-template.js](file:///e:/Zane-44/luxury-engine/src/cover-template.js)) reading the **exact same UMD constants** ([src/cover-constants.js](file:///e:/Zane-44/luxury-engine/src/cover-constants.js)). Interactive Studio controls (4 image arrows, image/tag/circle dragging, safe-zone overlay) live in a **separate transparent overlay** in the Studio UI and never enter the exported PNG.

---

## 2. What Was Built & How Each Part Works

### A. Rulebook & Single Source of Truth Constants
- **[docs/cover-rules.md](file:///e:/Zane-44/luxury-engine/docs/cover-rules.md)**: Canonical markdown specification of the Cover Slide Rulebook (canvas, safe zone, image, category tag, headline, subtext, brand name, swipe cue, vertical stacking, bottom gradient, and 13-point pre-render checklist).
- **[src/cover-constants.js](file:///e:/Zane-44/luxury-engine/src/cover-constants.js)**: UMD module (`CoverConstants` in browser, `module.exports` in Node) holding every numeric rulebook constant:
  - Canvas: `CANVAS_WIDTH = 1080`, `CANVAS_HEIGHT = 1350`, `RENDER_SCALE = 2`.
  - Safe zone: `SAFE_LEFT = 96`, `SAFE_RIGHT = 96`, `SAFE_BOTTOM = 48`, `SAFE_WIDTH = 888`, `SAFE_RIGHT_X = 984`.
  - Vertical gaps (bottom to top): `GAP_SUBTEXT_TO_FOOTER = 40`, `GAP_HEADLINE_TO_SUBTEXT = 20`, `GAP_TAG_TO_HEADLINE = 24`.
  - Category tag defaults: `TAG_FONT_SIZE = 34`, `TAG_BORDER_WIDTH = 3`, `TAG_PADDING_Y = 14`, `TAG_PADDING_X = 26`, `TAG_LETTER_SPACING = "0.08em"`.
  - Headline: `HEADLINE_DEFAULT_SIZE = 80`, `HEADLINE_MIN_SIZE = 68`, `HEADLINE_STEP_PX = 2`, `HEADLINE_LINE_HEIGHT = 1.05`, `HEADLINE_LETTER_SPACING = "-0.02em"`, `HEADLINE_MAX_LINES = 3`, `HEADLINE_MAX_CHARS = 65`.
  - Subtext: `SUBTEXT_FONT_SIZE = 34`, `SUBTEXT_COLOR = "#D0D0D0"`, `SUBTEXT_LINE_HEIGHT = 1.2`, `SUBTEXT_MAX_CHARS = 62`.
  - Brand & Swipe: `BRAND_FONT_SIZE = 26`, `BRAND_LETTER_SPACING = "0.3em"`, `BRAND_MAX_CHARS = 14`, `SWIPE_FONT_SIZE = 26`, `SWIPE_LETTER_SPACING = "0.12em"`, `SWIPE_TEXT = "SWIPE LEFT →"`.
  - Optional circular inset: `CIRCLE_DEFAULT_SIZE = 230`, `CIRCLE_DEFAULT_X = 70` (top-right), `CIRCLE_DEFAULT_Y = 4`, `CIRCLE_BORDER_WIDTH = 6`.
  - Gradient & image: `AUTO_TINT_DEFAULT = false`, `GRADIENT_DEFAULT_OPACITY = 100`, `GRADIENT_TRANSPARENT_TOP_PCT = 55` (~`y = 740px`), `GRADIENT_TRANSPARENT_FROM_BOTTOM_PCT = 45`, `GRADIENT_BLACK_AT_TAG_PCT = 0.85`, `IMAGE_MIN_WIDTH_PX = 1080`.

### B. Shared Cover Template
- **[src/cover-template.js](file:///e:/Zane-44/luxury-engine/src/cover-template.js)**: UMD module (`CoverTemplate`) exporting `renderCoverHtml(data)` and formatting helpers:
  - `toCurlyQuotes(text)`: Converts straight `'` and `"` to curly typographic quotes (`’`, `‘`, `“`, `”`).
  - `toSentenceCase(text)`: Enforces sentence case while preserving acronyms (`F1`, `SiriusXM`, `LVMH`, etc.), `PROPER_NOUNS` (`Perona`, `Andrew`, `Garfield`, `Puneet`, `Mangla`, `DAMAC`, etc.), and the word immediately following a colon (e.g. `"Perona: Redefining luxury with minimalist mastery"`).
  - `rebalanceHeadlineBreaks(text)`: Binds colon prefixes with the following word (`Perona:\u00A0Redefining`), binds multi-word capitalized names with `\u00A0` (skipping `SENTENCE_STARTERS`), and binds the first two / last two words when needed to prevent 1-word first or last lines.
  - `fitSubtext(text)`: Converts to curly quotes and shortens at word boundaries to `<= 62` chars so the `#D0D0D0` `34px` subtext stays on one line (`white-space: nowrap; overflow: hidden; text-overflow: ellipsis;`).
  - `shortenBrandMark(brandText)`: Converts brand names `> 14` chars (e.g. `"trillionairesmensclub"` → `"TMC"`) when no `brandLogo` is set.
  - `resolveCoverGradientCss(autoTint, tintColor, presetTint)`: Pure black (`#000`) by default (`autoTint` OFF unless explicitly `true`), multi-stop eased curve transparent at `45%` from bottom (`55%` from top), `0.85` at `26%`, and `1.0` at `0%`.
  - Inline `fitHeadline()` script: Steps font size from `80px` down to `68px` in `2px` steps; if still over 3 lines, trims words to `<= 65` chars.
- **[src/templates.js](file:///e:/Zane-44/luxury-engine/src/templates.js)**: Imports `src/cover-constants.js` and `src/cover-template.js`. `renderTemplateHtml("portrait", data)` delegates directly to `renderCoverHtml(data)`. The other 8 templates (`story`, `landscape`, `dark-editorial`, `split`, `cutout`, `stack`, `roundup`, `versus`) remain separate.
- **[src/carousel.js](file:///e:/Zane-44/luxury-engine/src/carousel.js)**: Marks cover slides (`index === 0 || slide.type === "cover"`) with `isCover: true` and uses `SAFE_RIGHT` / `SAFE_BOTTOM` for footer styles. Leaves `photo-text`, `photo-caption`, `cta`, and other slide types untouched.

### C. Pre-Render Validation & Auto-Fix
- **[src/cover-validator.js](file:///e:/Zane-44/luxury-engine/src/cover-validator.js)**:
  - `validateAndFixCoverData(inputData)`: Normalizes `brandPosition` (`bottom-left`), shortens `brandText > 14` chars, enforces `headlineSize >= 68`, applies curly quotes + sentence case + break balancing, fits subtext (warns `subtext_missing` if empty), enforces tag minimums (`font >= 34px`, `border >= 3px`), sets `autoTint` default `false` and `gradientOpacity = 100`, enforces `6px` circle border, and clamps custom `categoryX`/`categoryY` inside the safe zone.
  - `validateAndFixCoverPage(page)`: Runs inside Puppeteer (`page.evaluate`) before `page.screenshot`. Audits all 13 checklist items (safe-zone bounds, shared `x = 96` left edge, straight quotes, headline `<= 3` lines & right edge `<= 984`, 1-word first/last line, subtext single-line, `24 / 20 / 40` gaps, tag minimums, brand wrapping, swipe `>= 26px`, gradient opacity, and `< 1080px` `image_low_res` warning). Auto-fixes DOM issues, logs via `console.log("[cover-validator] Auto-fixed:", ...)`, and re-audits before returning.
- **[src/renderer.js](file:///e:/Zane-44/luxury-engine/src/renderer.js)**: Calls `validateAndFixCoverData` and `validateAndFixCoverPage(page)` for `portrait` in `renderGraphic` and for cover slides (`i === 0 || slide.type === "cover"`) in `renderCarousel`. Forwards `tagFontSize`, `tagPaddingX`, `tagPaddingY`, `tagBorderWidth`.
- **[src/server.js](file:///e:/Zane-44/luxury-engine/src/server.js)**: Serves `/cover-constants.js` and `/cover-template.js` to the browser Studio and forwards `tagFontSize`, `tagPaddingX`, `tagPaddingY`, `tagBorderWidth`, and `gradientOpacity` in `POST /api/render`.

### D. Studio Preview, Editing Overlay, Cache & Controls
- **[public/category-snap.js](file:///e:/Zane-44/luxury-engine/public/category-snap.js)**: Reads `SAFE_LEFT`, `SAFE_RIGHT`, `SAFE_BOTTOM` from `CoverConstants`. `snapCategoryPosition` clamps via `clampCategoryPosition` so dragged tags stay inside the safe zone.
- **[public/index.html](file:///e:/Zane-44/luxury-engine/public/index.html)** & **[public/styles.css](file:///e:/Zane-44/luxury-engine/public/styles.css)**:
  - Loads `/cover-constants.js` and `/cover-template.js` before `/category-snap.js` and `/app.js`.
  - `#pv-cover-view` contains `#pv-cover-frames` (neutral `#18181c` background, holding per-slide `iframe.pv-cover-iframe` elements), `#pv-edit-overlay` (transparent editing layer above the iframe with `#pv-arrow-up`, `#pv-arrow-down`, `#pv-arrow-left`, `#pv-arrow-right`, and `#pv-tag-hitbox`), and `#pv-preview-error` + `#pv-retry-btn`.
  - `#pv-safe-zone` renders `.safe-zone-box` (`left: 96px; right: 96px; top: 48px; bottom: 48px;`).
  - Added per-slide tag sliders (`#tag-font-size` min `34`, `#tag-padding-x`, `#tag-padding-y`, `#tag-border-width` min `3`) and `#reset-tag-style-btn` ("Reset tag"). Set `#auto-tint-toggle` unchecked by default and `#headline-size` min `68`.
- **[public/app.js](file:///e:/Zane-44/luxury-engine/public/app.js)**:
  - `coverFrameCache` (`Map` keyed by `slide.id`) keeps each cover slide's `iframe` mounted and only updates `srcdoc` when its rendered HTML string changes; switching `1 -> 2 -> 3 -> 1` toggles `.hidden` with zero `srcdoc` reload and zero black flash.
  - `preloadSlideImages(slide)` caches slide images in memory.
  - `syncTagHitbox(iframe)` reads `.category-pill` `getBoundingClientRect()` from `iframe.contentDocument` (`sandbox="allow-same-origin allow-scripts"`) to align `#pv-tag-hitbox`.
  - `nudgeImage` moves `1%` per click (`5%` with `Shift`) for both the 4 on-canvas arrows, control panel buttons, and keyboard arrow keys when `#pv-edit-overlay` is focused.
  - Mouse drag on `#pv-edit-overlay` converts pointer delta from `previewCanvas.getBoundingClientRect()` to `1080×1350` `%` (`imageX`, `imageY`).
  - Circles use `.pv-circle.hitbox-only` over the shared cover so circle dragging stays functional without double-rendering.

---

## 3. User Rules, Preferences & Everything Rejected

### Process & Output Rules
- **Show a short plan before changing code** (explicitly required on every task).
- **When finished, list every changed file, what changed in each, and anything that could not be completed.**
- **Scope isolation:** Only change the **COVER** slide; never touch `photo-text`, `photo-caption`, or `cta` slides. When fixing Studio bugs, do not touch `docs/cover-rules.md`, `src/cover-constants.js`, or other slide types.
- **No feature regressions:** Never remove an existing editing feature (4 on-canvas arrows, image/tag/circle mouse dragging, control panel sync, per-slide tag sizing) when changing the preview.

### Design & Behavior Rejections (Old vs. Required)
1. **Rejected separate Studio preview markup (`#pv-media-layer` + `#pv-editorial-block`)** → Replaced with one shared `CoverTemplate.renderCoverHtml` rendered in a scaled `iframe`.
2. **Rejected `1:1 PROFILE GRID SAFE ZONE` (`50px` L/R, `40px` B)** → Replaced with `96px` L/R, `48px` B, `888px` max width (`x = 96` to `x = 984`).
3. **Rejected omitting subtext on cover** → Restored `34px` `#D0D0D0` single-line subtext (`20px` below headline, `40px` above footer).
4. **Rejected `autoTint` ON by default & linear/55%-from-bottom tint** → `AUTO_TINT_DEFAULT = false`, pure `#000` multi-stop eased curve transparent at `55%` from top (`y = 740px`).
5. **Rejected straight quotes (`'` `"`) and Title Case / All-Caps headlines** → Curly quotes (`’ “ ”`) and sentence case preserving proper nouns and acronyms.
6. **Rejected destroying/rebuilding `iframe.srcdoc` on slide switch** → Mounted `coverFrameCache` per `slide.id` + image preloading + neutral `#18181c` container + Retry UI on error.
7. **Rejected `2%` / `10%` nudge steps** → `1%` click / `5%` Shift+click.
8. **Unautomated limitation noted:** Semantic image checks (blur/out-of-focus, cut-off brand/sign, face under text block) cannot be verified from pixel dimensions alone without a vision/face/blur model; `< 1080px` width is flagged automatically via `image_low_res`.

---

## 4. Errors Encountered & How They Were Fixed

1. **`tests/category-tag.test.js:75` — `AssertionError: 8.89 !== 12`**
   - *Cause:* `snapCategoryPosition(12.0, 98.0, tpl, 180, 36, defaultPos, 36)` was within `36px` of the `bottom-left` snap point (`8.89%` = `96px` vs `12%` = `129.6px`), so it snapped to `bottom-left` instead of testing non-snapped bottom clamping.
   - *Fix:* Changed test input X to `30.0` (`snapCategoryPosition(30.0, 98.0, ...)`) in [tests/category-tag.test.js](file:///e:/Zane-44/luxury-engine/tests/category-tag.test.js).

2. **`tests/category-tag.test.js:87` — `defaultHtml.includes('<div class="category-pill">REAL ESTATE</div>')` failed**
   - *Cause:* `src/cover-template.js` adds inline `style="..."` on `.category-pill` to support per-slide tag font/padding/border overrides.
   - *Fix:* Updated assertion to `/<div class="category-pill"[^>]*>REAL ESTATE<\/div>/.test(defaultHtml)` in [tests/category-tag.test.js](file:///e:/Zane-44/luxury-engine/tests/category-tag.test.js).

3. **`tests/cover-validator.test.js:138` — `previewHtml.includes("Perona:\u00A0redefining")` failed**
   - *Cause:* `toSentenceCase` intentionally keeps the first word after a colon capitalized (`"Perona:\u00A0Redefining luxury with minimalist mastery"`).
   - *Fix:* Updated assertion to `"Perona:\u00A0Redefining"` in [tests/cover-validator.test.js](file:///e:/Zane-44/luxury-engine/tests/cover-validator.test.js).

4. **`tests/studio-preview-bugs.test.js:89` — `Error: Node is either not clickable or not an Element`**
   - *Cause:* The app lands on `#page-home` on initial load, so `#pv-arrow-right` inside `#page-studio` was hidden.
   - *Fix:* Added `await page.click('.nav-item[data-page="studio"]');` before interacting with the Studio preview in [tests/studio-preview-bugs.test.js](file:///e:/Zane-44/luxury-engine/tests/studio-preview-bugs.test.js).

5. **`tests/studio-preview-bugs.test.js` — `TypeError: storage.getHistory / getStorageStats / listLogos is not a function`**
   - *Cause:* The mock `storage` object passed to `createApp` in the new test was missing `getHistory`, `getQueue`, `getStorageStats`, and `listLogos`.
   - *Fix:* Added those stub methods to the mock `storage` in [tests/studio-preview-bugs.test.js](file:///e:/Zane-44/luxury-engine/tests/studio-preview-bugs.test.js).

6. **`tests/studio-preview-bugs.test.js:127` — `TimeoutError: Waiting failed: 30000ms exceeded`**
   - *Cause:* The test waited for `#slide-strip .slide-chip` with `.length === 3`, whereas `renderSlideStrip()` creates `<button>` elements and `appState.slides` starts with multiple slides.
   - *Fix:* Updated selector and predicate to `document.querySelectorAll("#slide-strip button").length >= 3` and `#slide-strip > *:nth-child(...)` in [tests/studio-preview-bugs.test.js](file:///e:/Zane-44/luxury-engine/tests/studio-preview-bugs.test.js).

---

## 5. Verification Baseline
- Full test suite (`npm test` → `node --test tests/*.test.js`): **94/94 tests passing across 15 suites** (including [tests/cover-validator.test.js](file:///e:/Zane-44/luxury-engine/tests/cover-validator.test.js), [tests/studio-preview-bugs.test.js](file:///e:/Zane-44/luxury-engine/tests/studio-preview-bugs.test.js), and [tests/category-tag.test.js](file:///e:/Zane-44/luxury-engine/tests/category-tag.test.js)).
