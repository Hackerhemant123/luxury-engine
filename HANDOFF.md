# Luxury Engine — AI Agent Handoff Document

This document summarizes all work completed, architecture details, user rules/preferences, corrections, and errors encountered during this session on **Luxury Engine** (`e:\Zane-44\luxury-engine`), a local Node.js/Express 5 app with a vanilla HTML/CSS/JS frontend, JSON file storage in `data/`, Puppeteer for 2x PNG export, and Readability + jsdom for article fetching, running at `http://localhost:3000`.

---

## 1. Current State & Verification Status

- **Workspace status**: Not a git repository (`git status` returns `fatal: not a git repository`).
- **After Tasks 1–3**: `npm test` passed **71 / 71** tests across 11 suites; `node --check` passed on all modified JS files; live `node server.js` smoke check returned HTTP `200` for `/` and `/category-snap.js`.
- **After `.env` single-source-of-truth update (latest edits)**:
  - `node --test tests/*.test.js` ran **72 tests**: **71 passed**, **1 failed**.
  - Failing test: `tests/category-tag.test.js:90` (`forwards categoryX/categoryY in POST /api/render and places tag at exact relative position in 2160x2700 PNG export`) timed out with `TimeoutError: Navigation timeout of 30000 ms exceeded` at `CdpFrame.setContent` (`src/renderer.js:245`).
  - Live server restart + UI verification for the `.env` update has **not** been run yet since that test run.
- **Next immediate checks for the next agent**:
  1. Re-run `node --test tests/category-tag.test.js` and `npm test` to confirm whether the Puppeteer `setContent` timeout was transient or needs a timeout/wait adjustment.
  2. Start `node server.js` (`npm start`) and verify `GET /api/settings` returns `keySaved: true`, `keySource: "env"`, masked `apiKey`, and that Settings > AI displays `"Loaded from .env"` and `"✓ Ready (...)"` after reload without re-entering any key.

---

## 2. What Was Built & How Each Part Works

### A. Settings Persistence & `.env` as Single Source of Truth (Task 1 + Follow-up Fix)

#### Problem & Evolution
1. **Task 1** added persistence via `data/settings.json` so AI and Instagram credentials survive restarts without exposing raw secrets to the browser.
2. **Follow-up Fix** addressed a gap: the user keeps `OPENROUTER_API_KEY` in `.env`, while `data/settings.json` had `aiConfig.apiKey: ""`. On restart, `GET /api/settings` only inspected `settings.aiConfig.apiKey`, so the UI showed an empty API Key field and `"Not tested"`.

#### How It Works Now
- **Boot loading (`server.js`)**:
  - Lines 3–5 load `.env` via Node's built-in `process.loadEnvFile(path.join(__dirname, ".env"))` (requires Node ≥ 20.12; no `dotenv` package is used).
  - Calls `getSettings()` and `applyBootAiSettings(bootSettings)` from `src/storage.js`. Because `data/settings.json` has `apiKey: ""`, `applyBootAiSettings` does not overwrite `process.env.OPENROUTER_API_KEY`.
- **Storage helpers (`src/storage.js`)**:
  - `getDefaultSettings()`, `ensureSettingsFile(filePath)`, `getSettings(filePath)`, `saveSettings(next, filePath)` (nested merge for `appearance`, `aiConfig`, `instagram`, atomic write via temp file + rename), and `applyBootAiSettings(settings, env)`.
  - Never overwrites existing `data/settings.json` with defaults on boot.
- **Key resolution & masking (`src/server.js`)**:
  - `maskSecret(value)` returns `""` if empty, `"••••"` if ≤ 4 chars, or `"••••" + value.slice(-4)`.
  - `isMaskedSecret(value)` checks `value.trim().startsWith("••••")`.
  - `resolveEffectiveApiKey(aiCfg)` resolves the active key and its origin:
    - Checks `aiCfg.apiKey` first → `{ key: savedKey, source: "settings" }`.
    - Falls back to `process.env.OPENAI_API_KEY`, `process.env.GEMINI_API_KEY`, or `process.env.OPENROUTER_API_KEY` by provider → `{ key: envKey, source: "env" }`.
    - Otherwise `{ key: "", source: "" }`.
  - `sanitizeSettingsForClient(settings, instagramService)` returns `aiConfig` with `apiKey: maskSecret(effectiveKey)`, `keySaved: Boolean(effectiveKey)`, `keySource`, `hasApiKey: Boolean(effectiveKey)`, and `instagram: instagramService.getPublicSettings()`. Raw keys/secrets are never sent to the browser.
- **Saving & `.env` writing (`src/server.js`)**:
  - `writeEnvKey(envPath, key, value)` updates an existing `KEY=...` line in `.env` (or appends if missing) while preserving all other lines and comments. `createApp(deps)` accepts `deps.envPath` (tests pass `envPath: null` to avoid mutating `.env`).
  - `POST /api/settings`:
    - If a new non-masked AI key is submitted (`incomingKey && !isMaskedSecret(incomingKey)`), it updates `process.env` (`OPENROUTER_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY`) and writes the key to `.env` via `writeEnvKey`.
    - If the field still holds the masked value (`••••...`), it preserves the existing key.
    - Same masking/preserve-on-resave behavior applies to Instagram `appSecret` and `accessToken`.
  - `POST /api/ai/test` and `getAiEnvOptions` (`src/server.js`) + `resolveAiTarget` (`src/ai-pipeline.js`) ensure `generatePostFromTopic`, `generateStoryBreakdown`, `regenerateSingleSlide`, `generateCaption`, and `testAiConnection` honor the saved/env `provider`, `baseUrl`, `apiKey`, and `model`.
- **Instagram masking (`src/instagram.js`)**:
  - `getPublicSettings()` omits raw `appSecret` and masks `accessToken`, exposing `hasSecret`, `secretMasked`, and `secretSaved`.
- **Frontend UI (`public/index.html`, `public/app.js`)**:
  - `public/index.html` adds `<span id="ai-key-source-note">` below `#set-ai-key`.
  - `initSettingsPage()` in `public/app.js` populates `#set-ai-key` with the masked value when `keySaved` is true, displays `"Loaded from .env"` when `keySource === "env"` (or `"Saved in settings"` when `keySource === "settings"`), and automatically calls `POST /api/ai/test` on page load when `keySaved` is true to update `#ai-test-badge` to `✓ Ready (<provider> · <model>)`.
  - `saveAndTestAi()` saves settings, updates the masked key and `#ai-key-source-note`, and runs `/api/ai/test` (omitting `apiKey` from the test payload if the input still starts with `••••`).
- **`.gitignore`**:
  - Created `.gitignore` containing `data/settings.json` and `.env`.
- **`D:\Zane 44\luxury-engine.env` investigation**:
  - Verified `Test-Path "D:\Zane 44\luxury-engine.env"` is `False` and zero `.js` files reference `luxury-engine.env`. Only `localStorage` keys in `public/app.js` contain `luxury_engine_*`.

---

### B. Extracted Images Panel in Studio (Task 2)

- **Extraction, filtering & deduplication (`src/article-fetcher.js`, `src/image-utils.js`)**:
  - `extractImagesFromDom` collects candidates from `og:image`, `twitter:image`, article body `<img>` elements, lazy-load attributes (`data-src`, `data-lazy-src`, etc.), and largest `srcset` entries (`parseLargestSrcsetEntry`, handling CDN URLs with commas).
  - Filters out logos, icons, avatars, tracking pixels, ads, SVGs, and images narrower than `600px`.
  - `normalizeImageDedupeKey` deduplicates size variants of the same image, keeping the largest version.
  - `downloadAndFilterImages` downloads images server-side into `data/images/<article-id>/` so hotlink-blocked images render reliably; failed downloads are skipped quietly.
  - `src/image-utils.js` parses image headers (PNG, JPEG, GIF, SVG) to measure `width`/`height` and compute `lowRes` (`width < 1080`).
- **Server routes & Puppeteer rendering (`src/server.js`, `src/renderer.js`)**:
  - `POST /api/fetch-article` and `POST /api/images` return local `/data/images/...` URLs with `width`, `height`, and `lowRes` metadata.
  - `normalizeImageSrc` and `renderCarousel` in `src/renderer.js` resolve `/data/images/...` (and `/assets/logos/...`, `/flags/...`, `/outputs/...`) locally so Puppeteer PNG export works cleanly.
- **Studio UI (`public/index.html`, `public/styles.css`, `public/app.js`)**:
  - Added collapsible `Extracted Images` card (`#extracted-images-card`) in the Studio left panel below the article text card (topic/text panel left untouched).
  - `renderExtractedImagesGrid` displays thumbnails with `W×H` badges and `⚠ Low res` warnings for `< 1080px` width.
  - Clicking a thumbnail calls `assignImageToSlide` to set the active slide's main image; dragging a thumbnail onto a slide in the bottom slide strip assigns it to that slide.
  - Includes an `"Upload your own"` tile (`handleExtractedFilesUpload`) that adds uploaded images to the grid.
  - Panel images persist when switching slides and can be reused across multiple slides.

---

### C. Movable Category Tag (Task 3)

- **Snap & safe-zone math (`public/category-snap.js`)**:
  - Pure helper module shared with tests: `hasSavedCategoryPosition`, `getCategorySafeBounds`, `getCategorySnapPoints`, `clampCategoryPosition`, `snapCategoryPosition`.
  - Keeps tags inside the 4:5 / 1:1 feed safe zone (`50px` horizontal margin; `16px` inside the centered `1:1` crop vertically).
  - 5 snap points: `default` (above headline), `top-left`, `top-right`, `bottom-left`, `bottom-right`. Snaps when close; allows free drag otherwise.
- **Interactive drag & reset (`public/index.html`, `public/styles.css`, `public/app.js`)**:
  - `bindCategoryTagDrag` makes the category pill draggable on the Studio slide preview, persisting `categoryX` and `categoryY` per slide in slide data.
  - Slides without saved `categoryX`/`categoryY` keep the default above-headline layout.
  - Added `"Reset position"` button (`#reset-category-pos-btn`) in Copy & Category Presets.
- **2160×2700 PNG export parity (`src/templates.js`, `src/renderer.js`, `src/server.js`)**:
  - `handleRender` in `src/server.js` forwards `categoryX`/`categoryY` to `renderGraphic` (`src/renderer.js`) and `renderTemplateHtml` (`src/templates.js`).
  - When saved coordinates exist, `renderTemplateHtml` renders `<div class="category-pill category-pill-positioned" style="left: X%; top: Y%;">` so the 2160×2700 PNG matches the Studio preview.

---

## 3. Files Created & Modified

### Created
- `.gitignore` — ignores `data/settings.json` and `.env`
- `src/image-utils.js` — binary image dimension parsing (PNG, JPEG, GIF, SVG)
- `public/category-snap.js` — safe-zone bounds, clamping, and 5-point snap logic
- `tests/settings-persistence.test.js` — 5 tests covering defaults, `applyBootAiSettings`, masking/resave, `keySource="env"`, and `.gitignore`
- `tests/extracted-images.test.js` — 6 tests covering header parsing, `srcset`, dedupe, extraction/download, quiet failure handling, and Puppeteer PNG export with `/data/images/...`
- `tests/category-tag.test.js` — 4 tests covering safe zones, 5 snap points, default vs positioned HTML, and 2160×2700 PNG export parity

### Modified
- `server.js` — loads `.env` via `process.loadEnvFile` and applies boot settings via `applyBootAiSettings`
- `src/storage.js` — `getDefaultSettings`, `ensureSettingsFile`, `applyBootAiSettings`, nested-merge `saveSettings`
- `src/ai-pipeline.js` — `resolveAiTarget` so all AI helpers honor configured `provider`, `baseUrl`, `apiKey`, `model`
- `src/instagram.js` — `getPublicSettings` secret masking (`hasSecret`, `secretMasked`, `secretSaved`)
- `src/article-fetcher.js` — `extractImagesFromDom`, `parseLargestSrcsetEntry`, `normalizeImageDedupeKey`, `downloadAndFilterImages`
- `src/renderer.js` — local `/data/images/...` resolution in `normalizeImageSrc`/`renderCarousel`, `categoryX`/`categoryY` forwarding, exported `resolveExecutablePath`
- `src/templates.js` — `.category-pill-positioned` rendering when `categoryX`/`categoryY` are provided
- `src/server.js` — `maskSecret`, `isMaskedSecret`, `resolveEffectiveApiKey`, `writeEnvKey`, `sanitizeSettingsForClient`, `POST /api/settings` `.env` updates, `getAiEnvOptions`, `/api/fetch-article` & `/api/images` metadata, `categoryX`/`categoryY` in `/api/render`
- `public/index.html` — `#ai-key-source-note`, `#extracted-images-card`, `#reset-category-pos-btn`
- `public/styles.css` — Extracted Images grid/warning badges and draggable/snapping category pill styles
- `public/app.js` — Settings masking/auto-test/source-note, Extracted Images grid/upload/drag-drop, category tag drag/snap/reset

---

## 4. User Rules, Preferences & Constraints

### Project Rules (`AGENTS.md`)
- Express 5 + vanilla HTML/CSS/JS SPA (`public/` served as-is; **do not introduce a bundler**).
- `server.js` is production bootstrap only; **`src/server.js` `createApp(deps)` is the test seam** (never require `server.js` in tests).
- `outputs/` (served at `/outputs`) vs `output/ready/<postId>/` (served at `/ready-files`) must not be mixed.
- Studio preview (`public/app.js` + `public/styles.css`) and server templates (`src/templates.js`) are separate implementations — layout changes require updating both.
- `tests/templates.test.js` and `tests/server.test.js` assert **exactly 9 templates** and their IDs.
- Missing AI keys fall back to deterministic local SVG/headline generation (do not error on missing key).
- No auth middleware; app is exposed via ngrok — never add unauthenticated destructive/filesystem endpoints or log secrets.
- Tests use `node:test` + `node:assert/strict` (no Jest/Mocha); pass temp `storage` (and `envPath: null` when testing settings) to `createApp()`.
- Puppeteer browser resolution order: bundled browser → `PUPPETEER_EXECUTABLE_PATH` → common system Chrome/Edge paths.
- Ignore `.agents/` (generic third-party ECC rules, not this repo's conventions).

### Session Preferences & Corrections
- **Strict task scoping**: "Do not change anything outside these tasks." / "Don't change anything outside this task."
- **Investigate before editing**: For the `.env` task, explicitly required a read-only Step 1 report before making any edits.
- **No raw secrets in browser**: `GET /api/settings` must only return masked values (`••••<last4>`) plus `keySaved`/`hasSecret` flags; leaving the masked value unchanged on Save must preserve the existing key/secret.
- **`.env` as single source of truth (Correction)**: User rejected the Task 1 behavior where `data/settings.json` having `apiKey: ""` caused Settings > AI to show an empty field and `"Not tested"` even though `.env` had `OPENROUTER_API_KEY`. Required `.env` to drive UI display (`"Loaded from .env"` + auto-test `"Ready"` badge) and `Save and test` to update `.env` in-place while preserving comments and other lines.
- **Preserve existing Studio panels**: When adding Extracted Images, do not change the Studio topic/text panel.
- **Category tag defaults & safe zone**: Keep tags inside the 4:5 / 1:1 safe zone; slides with no saved position must keep the default above-headline behavior.

---

## 5. Errors Hit & How They Were Fixed

| Error / Issue | Root Cause | Fix |
|---|---|---|
| PowerShell `&&` parser error (`InvalidEndOfLine`) | Windows PowerShell 5.1 does not support `&&` command chaining | Replaced `&&` with `;` |
| `Select-String -Recurse` `NamedParameterNotFound` | `Select-String` has no `-Recurse` flag in PowerShell 5.1 | Used `Get-ChildItem -Recurse -File \| Select-String` |
| `git status` failed (`not a git repository`) | `e:\Zane-44\luxury-engine` has no `.git` folder | Proceeded without git; still maintained `.gitignore` |
| `edit_file` target mismatch in `src/server.js` (Task 3) | Target snippet did not match exact file whitespace/text | Re-read target lines and applied exact match |
| `tests/category-tag.test.js` assertion failure on `category-pill-positioned` | Test checked `!defaultHtml.includes("category-pill-positioned")` without full element prefix | Updated assertion to check `<div class="category-pill category-pill-positioned"` |
| `tests/category-tag.test.js` Puppeteer `Error: Could not find Chrome` | Direct `puppeteer.launch()` in test lacked system Chrome fallback path | Exported `resolveExecutablePath` from `src/renderer.js` and passed it to `puppeteer.launch()` in the test |
| Settings > AI showed empty key & `"Not tested"` after restart | `sanitizeSettingsForClient` only read `settings.aiConfig.apiKey`, ignoring `process.env`; UI did not auto-test on load | Added `resolveEffectiveApiKey` + `keySource` in `src/server.js`, `writeEnvKey` on save, and `#ai-key-source-note` + auto-test in `public/app.js` |
| `tests/category-tag.test.js:90` `TimeoutError: Navigation timeout of 30000 ms exceeded` (`CdpFrame.setContent` at `src/renderer.js:245`) | Hit during the full `node --test tests/*.test.js` run after `.env` edits | **Not yet resolved/retried** — next agent should re-run `node --test tests/category-tag.test.js` and `npm test` |
