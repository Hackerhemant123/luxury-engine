# Luxury Engine — AI Agent Handoff & Session Documentation

**Project path:** `e:/Zane-44/luxury-engine`  
**Stack:** Node.js + Express (`src/server.js`, `server.js`), vanilla HTML/CSS/JS SPA (`public/index.html`, `public/styles.css`, `public/app.js`), Puppeteer PNG rendering (`src/renderer.js`), `node:test` test suite (`tests/*.test.js`).  
**Latest verified test status:** `npm test` — **103 passed, 0 failed** across 17 suites.

---

## 1. User Rules, Preferences & Workflow Constraints

1. **Opinion / Plan before editing when requested:** When the user asks for an opinion or plan first, do not edit files until they approve.
2. **Phased execution & test discipline:** Work in explicit phases when requested. In Phase 2, changes were split into 3 small steps with `npm test` run after each step.
3. **Canva-style editing UX (not a side popup):**
   - Controls live in a **top contextual toolbar** directly above the preview canvas (replacing the static `.preview-header`), switching dynamically based on the selected element.
   - Clicking an element on the canvas shows a **selection bounding box** with corner handles and a **compact floating quick-action pill** (`Lock`, `Reset`, `Align`, `Hide`) that follows the element and stays clamped inside the preview area.
4. **1:1 Preview-to-Export Parity:**
   - All drag offsets and sizes use the `1080 × 1350` design coordinate space so Studio preview and Puppeteer PNG export match 1:1.
5. **Export Quality Rules (do not regress):**
   - `deviceScaleFactor` defaults to `2` (`2160 × 2700` PNG), with `3` (`3240 × 4050` PNG) as an option.
   - Keep Puppeteer viewport at true design size (`1080 × 1350`).
   - Always wait for `document.fonts.ready` and all `<img>` elements (`complete` / `decode()`) before taking the screenshot.
   - Always export as **PNG** (never JPEG).
   - Never downscale or recompress uploaded images before export; use original full-resolution files.
6. **Security / Secrets:** Never print, log, or commit real API keys from `.env` or `data/settings.json`. Never let `npm test` overwrite the real `.env` file.

---

## 2. What Was Rejected by the User

1. **Floating side popup inspector:** Initially proposed by the agent; rejected in favor of Canva's **top contextual toolbar + floating quick-action pill** so the preview canvas is never covered.
2. **Permanent on-canvas arrow buttons (`↑ ↓ ← →`):** Rejected having the 4 image-nudge arrows permanently visible over the photo; changed to appear only on hover or focus.
3. **Headline word-dropping truncation at `68px`:** Rejected `fitHeadline` chopping words off mid-sentence; changed to shrink font size cleanly down to `44px`.
4. **Accidental partial Phase 2 paste:** User noted an earlier message accidentally included a cut-off snippet of Phase 2 and instructed to ignore it in favor of the complete Phase 2 prompt.

---

## 3. What Was Built & How Each Part Works

### Phase 1: Bug Fixes, Brand Logo Controls & Export Quality

1. **Always generate & display Slide 1 subheadline**
   - **`src/ai-pipeline.js`**: Updated `buildBreakdownPrompt()` to require a 4–10 word Slide 1 subheadline (never empty). In `generateStoryBreakdown()`, if the AI still omits `subheadline` on Slide 1 (`idx === 0`), it falls back to a concise sentence extracted from the source text (or `"Swipe for the full breakdown"`).
   - **`public/app.js`**: Removed the `s.template === "portrait"` suppression on `#pv-subheadline` in `updatePreview()`.

2. **Clean headline auto-fit (no word dropping)**
   - **`src/cover-constants.js`**: Added `HEADLINE_FIT_MIN_SIZE = 44` (keeping `HEADLINE_MIN_SIZE = 68` so `validateAndFixCoverData` tests remain intact).
   - **`src/cover-template.js` & `public/app.js`**: Updated `fitHeadline` to scale font size down to `44px` to fit within 3 lines (`HEADLINE_MAX_LINES = 3`) and removed the `words.pop()` truncation loop.

3. **Fix overlapping `HOTELS` category tag**
   - **`public/app.js`**: In `updatePreview()`, `#pv-category` is now hidden whenever `useSharedCoverIframe` is `true`, even if `hasSavedCategoryPosition(s)` previously moved `#pv-category` out of `#pv-editorial-block` into `#pv-cover-view`.

4. **Hover/focus-only image-nudge arrows**
   - **`public/styles.css`**: Set `.pv-img-arrow` to `opacity: 0` by default and `opacity: 1` on `.pv-edit-overlay:hover .pv-img-arrow, .pv-edit-overlay:focus-within .pv-img-arrow` (preserving clickability without blocking the photo at rest).

5. **Brand logo placement, default size, and state**
   - **`src/cover-template.js`, `src/templates.js`, `src/carousel.js`**:
     - Uploaded logos now respect `brandPosition` (`bottom-left`, `bottom-right`, `top-left`, `top-right`).
     - Increased default `.brand-logo-img` / `.pv-brand-logo` height from `28px` to `52px`.
     - Added support for `brandLogoSize` (`20`–`200px`, default `52`), `brandLogoX` (`-300`–`300px`), `brandLogoY` (`-300`–`300px`), and `brandLogoOpacity` (`10`–`100%`, default `100`).
   - **`src/cover-validator.js`**: Updated `validateAndFixCoverData()` to preserve valid `brandPosition` when `data.brandLogo` is present (while still enforcing `"bottom-left"` for text-only brands), and updated `validateAndFixCoverPage()` to skip `left_edge_mismatch` when a custom `.brand-logo-img` or custom headline transform is used.
   - **`public/index.html` & `public/app.js`**: Added `#brand-logo-controls` (`#brand-logo-size`, `#brand-logo-x`, `#brand-logo-y`, `#brand-logo-opacity`), wired them to `appState` and `currentSlide()`, and persisted them in brand presets, `/api/render`, `/api/render-carousel`, and `ready-posts` `studioState`.

6. **Export resolution & image/font readiness**
   - **`src/renderer.js`**:
     - Added `resolveScaleFactor(input)` supporting `2` (default) or `3` (from request payload or `EXPORT_SCALE_FACTOR`), keeping `page.setViewport({ width, height, deviceScaleFactor: scaleFactor })` at true design dimensions (`1080 × 1350`).
     - Added `waitForFontsAndImages(page)` to await `document.fonts.ready` and all `<img>` elements (`complete` / `decode()`) before `page.screenshot({ type: "png" })`.
     - `renderGraphic()` and `renderCarousel()` forward all brand logo & Phase 2 element offset/style fields and return `width` / `height` scaled by `scaleFactor`.
   - **`src/server.js`**: Forwarded `brandLogoSize`, `brandLogoX`, `brandLogoY`, `brandLogoOpacity`, `deviceScaleFactor`, and Phase 2 element fields in `/api/render`, `/render`, and `/api/render-carousel`. Confirmed `/api/images` (`storage.saveImageFile`) stores original uploaded files without downscaling/recompression.
   - **`public/index.html` & `public/app.js`**: Added `#export-scale` (`2x` / `3x`) selector and updated `#dimensions-badge` and render button label dynamically.

---

### Phase 2: Canva-Style Editing

1. **Step 1 — Top contextual toolbar (`public/index.html`, `public/styles.css`, `public/app.js`)**
   - Replaced `.preview-header` with `#contextual-toolbar` containing `#ctx-default-bar` (quick-pick buttons for `Headline`, `Subheadline`, `Tag`, `Logo`, `Image`, plus `#dimensions-badge`) and `#ctx-element-bar` (`#ctx-el-badge`, `#ctx-controls-slot`, `#ctx-deselect-btn`).
   - Added `selectElement(elId)` and `renderContextualToolbar()` in `public/app.js` to swap controls per selected element (size steppers/sliders, alignment, opacity, auto-fit, corner placement, zoom, scrim, enhance) and close on `Esc` or `✕`.

2. **Step 2 — Selection hitboxes, dragging & 1:1 export parity (`public/index.html`, `public/styles.css`, `public/app.js`, `src/cover-template.js`, `src/renderer.js`, `src/server.js`, `src/cover-validator.js`)**
   - Added `#pv-headline-hitbox`, `#pv-subheadline-hitbox`, and `#pv-brand-hitbox` alongside `#pv-tag-hitbox` inside `#pv-edit-overlay` (above the `pointer-events: none` cover iframe).
   - Added `syncHitboxFromIframe()` inside `syncTagHitbox(iframe)` to mirror `.category-pill`, `#headline`, `#subheadline`, and `.brand-badge` rects from `iframe.contentDocument`.
   - Added `data-el` attributes on inner carousel slide elements in `renderCarouselInnerPreview()` (`public/app.js`) so inner slides also support click-to-select and drag.
   - Dragging computes deltas via `canvasRect.width / tpl.width` (`1080 × 1350` design space) and saves `headlineX`, `headlineY`, `headlineAlign`, `headlineHidden`, `subheadlineX`, `subheadlineY`, `subheadlineSize`, `subheadlineAlign`, `subheadlineOpacity`, `subheadlineHidden`, `categoryHidden`, `brandLogoX`, `brandLogoY`, `brandLogoHidden`, `circles[i].x/y`, and `imageX/Y`.
   - `src/cover-template.js`, `src/renderer.js`, and `src/server.js` apply and forward all of those fields so 2x PNG exports match the Studio preview 1:1.

3. **Step 3 — Floating quick-action pill (`public/index.html`, `public/styles.css`, `public/app.js`)**
   - Added `#pv-selection-box` (purple selection outline with corner handles) and `#pv-quick-pill` (`#pill-lock-btn`, `#pill-reset-btn`, `#pill-align-btn`, `#pill-hide-btn`, and `#pill-align-menu`).
   - Implemented `renderSelectionOverlay()` and `renderQuickActionPill(box)` in `public/app.js` to position the pill above the selected element (or below if near the top edge) and clamp it inside `[16, tpl.width - pillW - 16]` × `[16, tpl.height - pillH - 16]`.

---

## 4. Errors Hit & How They Were Fixed

| Error / Issue | Root Cause | Fix & File(s) |
|---|---|---|
| `rg` command not found | Windows PowerShell environment does not have ripgrep installed | Used PowerShell `Select-String` instead |
| `TimeoutError: Navigation timeout of 30000 ms exceeded` in `CdpFrame.setContent` | `page.setContent(html, { waitUntil: "networkidle0" })` stalled under parallel Puppeteer runs | Changed `waitUntil: "networkidle0"` to `waitUntil: "load"` in `src/renderer.js`, paired with `waitForFontsAndImages(page)` |
| Low-contrast text in `#contextual-toolbar` | Toolbar inherited dark-theme CSS variables (`--text`, `--muted`) inside the light `#ffffff` `.preview-panel` | Set explicit high-contrast light-surface colors in `public/styles.css` |
| OpenRouter silently falling back to `local-fallback` despite `200 OK` | `generateStoryBreakdown()` in `src/ai-pipeline.js` called non-existent `splitSentences(clean)` inside `try/catch`, throwing `ReferenceError` | Replaced with inline sentence splitting in `src/ai-pipeline.js` |
| `.env` overwritten with `sk-or-v1-newkey9z8y` & `openrouter/free` on every `npm test` | `tests/settings-persistence.test.js`, `tests/buffer.test.js`, and `tests/hook-lab.test.js` called `createApp({ storage })` without `envPath: null`, so `POST /api/settings` wrote to the real repo `.env` | Added `envPath: null` to `createApp(...)` in all 3 test files and restored `OPENROUTER_API_KEY`, `OPENROUTER_BASE_URL`, `OPENROUTER_MODEL` in `.env` from `data/settings.json` |
| `renderReadyPostsGrid is not defined` toast when scheduling to Buffer | `public/app.js` called `renderReadyPostsGrid()` in the `#buffer-schedule-submit` handler, but the function is named `renderReadyGrid()` | Updated call to `renderReadyGrid()` in `public/app.js` |
