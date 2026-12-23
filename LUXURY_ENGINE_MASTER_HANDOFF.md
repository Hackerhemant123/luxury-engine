# Luxury Engine — Master AI Agent Handoff

> **Target Environment:** Linux Server (Node.js `>= 20.12`, CommonJS)  
> **Active Workspace (Origin):** `E:\Zane-44\luxury-engine` (Not a git repository)  
> **Merged From:** `AGENTS.md`, `docs/cover-rules.md`, `AGENT_HANDOFF.md`, `CONVERSATION_HANDOFF.md`, `docs/CAROUSEL_STUDIO_RENDER_HANDOFF.md`, `docs/luxury-engine-handoff.md`, `HANDOFF.md`, `LUXURY_ENGINE_CONVERSATION_HANDOFF.md`, and `SESSION_HANDOFF.md`.  
> **Note:** Original handoff files were preserved untouched. Where older and newer handoffs conflicted, the newest rule/implementation is kept and the conflict is noted.

---

## 1. What the App Does

**Luxury Engine** is a Node.js + Express 5 + vanilla HTML/CSS/JS SPA that turns luxury news articles and topics into `1080×1350` (4:5) editorial graphics and multi-slide Instagram carousels, then publishes or schedules them to Instagram.

- **HTML+CSS → Headless Chrome Screenshots:** Graphics and carousel slides are NOT drawn with a canvas library. They are HTML+CSS documents rendered in headless Chrome via Puppeteer (`2x` = `2160×2700` PNG by default, or `3x` = `3240×4050` PNG).
- **Brand Identity:** Configured around `@trillionairesmensclub` (dark luxury + warm orange `#f97316` / gold `#d4af37` palette, `#TrillionairesMensClub`, classic single-line or stacked editorial `TRILLIONAIRES` / `Mens Club` footer).
- **End-to-End Workflow:**
  1. **News Discovery & Custom RSS Feeder:** Fetches luxury news from user-configured RSS/Atom feeds in **Settings → RSS Feeder** (with per-article `Auto` bucket classification across 11 categories: `Watches`, `Cars`, `FORMULA 1`, `Hotels`, `Fashion`, `Industry`, `Celebs`, `Jewellery`, `Real Estate & Yachts`, `Founders`, `Trending`).
  2. **Article Extraction & Image Licensing:** Fetches article text (`@mozilla/readability` + `jsdom`), decodes HTML entities, extracts author + per-image photographer credits, downloads and deduplicates `>= 600px` images locally into `data/images/`, flags `< 1080px` images, and runs traffic-light (`GREEN`/`YELLOW`/`RED`) image license risk checks.
  3. **AI Story Breakdown & Captioning:** Generates structured carousel slides (Slide 1 `cover` + middle slides + final `cta` slide) and 7-paragraph copyright-safe Instagram captions with OpenRouter/OpenAI/Gemini or a deterministic local fallback.
  4. **Canva-Style Studio Editor:** Interactive `1080×1350` Studio preview with top contextual toolbar, selection bounding boxes, floating quick-action pill (`Lock`, `Reset`, `Align`, `Hide`), hover/focus image-nudge arrows, draggable category tags, up to 3 circular inset photos, gradient opacity/auto-tint controls, and custom brand logo placement.
  5. **Ready To Post & Scheduling:** Saves rendered slides into `output/ready/<postId>/`, supports ZIP export (`slides` + `caption.txt`), direct Instagram publishing/scheduling via Meta Graph API (30s background scheduler), or cloud scheduling via **Buffer + Cloudinary** in `Asia/Kolkata` (IST).
  6. **Startup Preflight Health Check:** Checks Chrome/Puppeteer, writable storage, AI key, Buffer, Cloudinary, and Instagram token/URL on boot and page load.

---

## 2. Architecture and File Map

### Core Server & Entry Points
- `server.js` — **Production bootstrap only.** Loads `.env` via `process.loadEnvFile()`, applies boot AI settings, logs `[Preflight Check]`, starts the 30s scheduler, starts 12h Instagram token refresh, and binds `PORT` (default `3000`). **Never require `server.js` in tests.**
- `src/server.js` — Exports `createApp(deps)` (Express 5 app, does not listen — the **test seam**). Mounts static `public/`, `/outputs`, `/ready-files`, `/data/images`, `/assets/logos`, `/flags`, `/cover-constants.js`, `/cover-template.js`, `/category-snap.js`, and all `/api/*` + `/oauth/instagram/*` routes.
- `render.js` — CLI one-off PNG render (`node render.js <main_image> <circle_image> "<headline>" [template]`).

### Rendering & Templates
- `src/renderer.js` — Puppeteer screenshot engine (`renderGraphic`, `renderCarousel`, `normalizeImageSrc`, `resolveExecutablePath`, `resolveScaleFactor`, `waitForFontsAndImages`). Uses `waitUntil: "load"` + `document.fonts.ready` + `img.decode()` before `page.screenshot({ type: "png" })`.
- `src/cover-constants.js` — UMD module (`CoverConstants`) holding all numeric Cover Slide Rulebook constants (`CANVAS_WIDTH = 1080`, `CANVAS_HEIGHT = 1350`, `SAFE_LEFT = 96`, `SAFE_RIGHT = 96`, `SAFE_BOTTOM = 48`, `HEADLINE_FIT_MIN_SIZE = 44`, `HEADLINE_MIN_SIZE = 68`, etc.).
- `src/cover-template.js` — UMD module (`CoverTemplate`) shared between **Studio preview iframe** and **Puppeteer PNG export** for `portrait` (cover) slides (`renderCoverHtml`, `toCurlyQuotes`, `toSentenceCase`, `rebalanceHeadlineBreaks`, `fitSubtext`, `shortenBrandMark`, `resolveCoverGradientCss`, inline `fitHeadline()`).
- `src/cover-validator.js` — Pre-render 13-point cover audit & auto-fix (`validateAndFixCoverData`, `validateAndFixCoverPage`).
- `src/templates.js` — 9 built-in templates (`portrait` delegates to `renderCoverHtml`; `story`, `landscape`, `dark-editorial`, `split`, `cutout`, `stack`, `roundup`, `versus` remain separate). `tests/templates.test.js` and `tests/server.test.js` assert **exactly 9 templates and their IDs**.
- `src/carousel.js` — 11 slide types, `focalCss`, `buildBrandHtml` (`classic-sans` & `stacked-editorial`), and `createZipBuffer()`.

### AI, Content & Media Pipeline
- `src/ai-pipeline.js` — OpenRouter/OpenAI/Gemini adapter (`resolveAiTarget`, `AbortSignal.timeout(25000)`) + deterministic local fallback (`generateStoryBreakdown`, `regenerateSingleSlide`, `generateCaption`, `inferCategoryFromText`, `testAiConnection`).
- `src/article-fetcher.js` — Readability/jsdom + Puppeteer article extraction, `decodeHtmlEntities()`, `validatePublicUrl()` (auto-prepends `https://` to bare domains, blocks private/local URLs), `extractArticleAuthor()`, `extractImageCreditFromElement()`, `parseLargestSrcsetEntry()`, `normalizeImageDedupeKey()`, `downloadAndFilterImages()`.
- `src/image-utils.js` — Binary header dimension parser (PNG, JPEG, GIF, SVG) and `lowRes` (`width < 1080`) flag.
- `src/image-metadata.js` — Zero-dependency JPEG EXIF/XMP/IPTC and PNG `tEXt`/`iTXt` copyright metadata extractor.
- `src/license-checker.js` + `config/license-domains.json` — Traffic-light (`GREEN`/`YELLOW`/`RED`) license risk check using domain whitelist/red-flags, embedded metadata, Wikimedia API, optional Unsplash/Pexels APIs, and Google Vision / TinEye reverse search.
- `src/news-finder.js` — RSS/Atom parser (`parseRssXml`), feed auto-discovery (`discoverRssFeed`), `classifyFeedItemCategory`, `fetchFeedItems` (cache keyed by sorted `id:url`).
- `src/analytics.js` — Content mix analytics.

### Persistence, Publishing & Health
- `src/storage.js` — Atomic JSON persistence (`writeJsonAtomic` via `.tmp` + `renameSync`) in `data/` (`settings.json`, `ready-posts.json`, history, queue) and `data/images/`.
- `src/ready-posts.js` — Ready To Post store & `/api/ready-posts` routes; honors `options.storage` for test isolation; stores slides in `output/ready/<postId>/`.
- `src/instagram.js` — Meta Graph API (`v22.0`) OAuth, 60-day token exchange & 10-day refresh, PNG→JPEG conversion via Chrome, single/carousel publish with `status: "publishing"` lock, caption validation (`<= 2200` chars, `<= 30` hashtags).
- `src/scheduler.js` — Non-overlapping 30s tick; publishes due `scheduled` posts within 15 min, marks >15 min overdue as `missed`.
- `src/buffer.js` — Cloudinary signed/unsigned upload (`uploadImageToCloudinary`) + Buffer GraphQL scheduling (`createBufferService`, `toUtcIsoFromKolkata`).
- `src/preflight.js` — 6-point startup/UI health check (`runPreflight`).

### Frontend (`public/` — No Bundler, Served As-Is)
- `public/index.html` — Vanilla SPA with `#page-*` sections, `#contextual-toolbar`, `#pv-selection-box`, `#pv-quick-pill`, `#ig-popup-backdrop`, `#buffer-modal`, `#preflight-modal`.
- `public/app.js` — All frontend logic (~150+ KB): `coverFrameCache`, `selectElement`, `renderContextualToolbar`, `renderQuickActionPill`, `showPopup`/`showConfirm`, `openBufferModal` + IST past-time guard, Ready To Post & Scheduled pages.
- `public/styles.css` — Dark UI styling (`#111114`, `#18181b`, `#262626`, `color-scheme: dark`), hover/focus-only `.pv-img-arrow`, Canva toolbar & pill styles.
- `public/category-snap.js` — `clampCategoryToCanvas`, `clampCategoryPosition`, `snapCategoryPosition`.

### Output Directories (Do Not Mix)
- `outputs/` — Rendered PNGs/ZIPs from Studio, served at `/outputs`.
- `output/ready/<postId>/` — Copied slides for saved Ready To Post items, served at `/ready-files`.

### Ignored / Non-Convention Directories
- `.agents/` — Generated third-party ECC rules/subagents (TypeScript/React-oriented). Do not treat as this repo's conventions (except if explicitly asked to follow `gravitas` discipline).

---

## 3. Every Rule and Preference from the User

### Workflow & Engineering Rules
1. **Ask / explain plan before editing when requested:** When the user asks for an opinion, explanation, or plan first, do not modify files until explicit approval (`"start"`, `"go ahead"`, `"build it"`).
2. **Strict scope & no unrequested extras:** Build only what was asked. Do not refactor unrelated code, redesign existing UI, or add unrequested features.
3. **Preserve existing behavior & 9-template contract:** Never break existing features, API routes, element IDs, or the 9-template assertions (`tests/templates.test.js`, `tests/server.test.js`). No frontend bundler.
4. **Verify before claiming done:** Run `node --check` on modified JS files and `npm test` (`node --test tests/*.test.js`), reporting only directly observed results. Pass temp `storage` and `envPath: null` in tests so real `data/` and `.env` are never mutated.
5. **No raw secrets:** Never log secrets or return unmasked API keys/secrets in `GET /api/settings` (mask as `••••<last4>` and preserve on re-save). Treat every route as public (no auth middleware exists).

### Design, Content & UX Preferences
6. **1:1 Preview-to-Export Parity:** Cover slides (`template: "portrait"`) must execute the exact same `src/cover-template.js` + `src/cover-constants.js` in both Studio preview and Puppeteer export. All coordinates use `1080×1350` design space.
7. **Export Quality:** Default `2x` (`2160×2700`) PNG, optional `3x` (`3240×4050`) PNG. Never export JPEG for Studio downloads, never downscale/recompress uploaded images, and always await `document.fonts.ready` + `<img>` decode.
8. **Cover Slide Rulebook (`docs/cover-rules.md` + Phase 1 updates):**
   - Safe zone: `96px` L/R, `48px` B (`maxWidth = 888px`, `x = 96..984`).
   - Vertical stack (bottom to top): Brand/Swipe row → `40px` gap → Subtext (`#D0D0D0`, `34px`, 1 line) → `20px` gap → Headline (`80px` down to `44px` clean shrink, max 3 lines, sentence case keeping proper nouns/acronyms, curly quotes `’ “ ”`, no 1-word first/last lines or split names) → `24px` gap → Category tag (white `3px` outline, no fill, `>= 34px` uppercase, per-slide overrides + "Reset tag").
   - Bottom gradient: Pure `#000`, `autoTint` OFF by default, `100%` opacity default, eased multi-stop curve transparent at `55%` from top (`y = 740px`).
9. **Carousel Structure:** Slide 1 is always `cover`; the **last slide** is always `type: "cta"` regardless of `slideCount`. Non-cover slides must never inherit the default cover placeholder headline.
10. **Default 0 Circles:** New slides default to `circleCount: 0`, `circles[0].show: false` (`1`–`3` selectable).
11. **Copyright-Safe Rewriting & 7-Part Caption:** Extract raw facts, write fresh sentences, preserve exact quotes, add editorial take + engaging closing question, credit `Image:`, `Author:`, and `Source:`. Auto-generate the 7-paragraph Instagram caption whenever a carousel is created.
12. **Canva-Style Studio UX:** Top contextual toolbar (`#contextual-toolbar`), selection bounding box + floating quick-action pill (`#pv-quick-pill`), hover/focus-only image-nudge arrows (`.pv-img-arrow`), direct individual PNG downloads in Studio (ZIP downloads belong in Ready To Post).
13. **Dark UI & Popups:** Keep dark surfaces (`#111114`, `#18181b`, `#262626`, `color-scheme: dark`), centered Instagram-style dark popups (`#ig-popup-backdrop`), `Asia/Kolkata` (IST) scheduling with past-time guard, and **Schedule content** in the left sidebar directly below **Ready To Post**.

### Conflict Resolutions (Newest Kept)
| Topic | Conflict | Resolution Kept (Newest) |
| :--- | :--- | :--- |
| **RSS Feeds on Homepage** | `LUXURY_ENGINE_CONVERSATION_HANDOFF.md` merged 30+ `DEFAULT_RSS_FEEDS` with `settings.rssFeeds`. | `CONVERSATION_HANDOFF.md` & `SESSION_HANDOFF.md`: `settings.rssFeeds` defaults to `[]` and `getMergedFeeds()` returns **only** user-added feeds, with `Auto` per-article categorization. (`DEFAULT_RSS_FEEDS` stays exported for `tests/workflow.test.js`.) |
| **Cover Subheadline** | `CONVERSATION_HANDOFF.md` allowed empty `""` subheadline (0–10 words). | `docs/cover-rules.md` & `docs/CAROUSEL_STUDIO_RENDER_HANDOFF.md`: Subheadline is **required** on Slide 1 (4–10 words, fallback sentence or `"Swipe for the full breakdown"`). |
| **Headline Auto-Fit** | `docs/cover-rules.md` & `docs/luxury-engine-handoff.md` stopped at `68px` and truncated words. | `docs/CAROUSEL_STUDIO_RENDER_HANDOFF.md`: Word-dropping rejected; `fitHeadline` shrinks cleanly down to `44px` (`HEADLINE_FIT_MIN_SIZE`). |
| **Category Tag Drag Bounds** | `docs/cover-rules.md` & `docs/luxury-engine-handoff.md` clamped dragged tags inside the safe zone. | `AGENT_HANDOFF.md`: `updatePreview()` and `snapCategoryPosition()` use `clampCategoryToCanvas` (full canvas) so the Safe Zone toggle is a visual guide only; `src/templates.js` allows `0..98%`. |
| **Brand Logo Position** | `docs/cover-rules.md` & `docs/luxury-engine-handoff.md` forced `bottom-left`. | `docs/CAROUSEL_STUDIO_RENDER_HANDOFF.md`: Uploaded `brandLogo` respects `brandPosition` (`bottom-left/right`, `top-left/right`), size (`52px` default), `X/Y`, and opacity; text-only brands stay `bottom-left`. |
| **Image Nudge Arrows** | `AGENT_HANDOFF.md` had always-visible `2%`/`10%` arrows; `docs/luxury-engine-handoff.md` used `1%`/`5%`. | `docs/CAROUSEL_STUDIO_RENDER_HANDOFF.md`: Arrows are hidden at rest (`opacity: 0`) and shown only on hover/focus. |
| **Scheduling Backend** | `LUXURY_ENGINE_CONVERSATION_HANDOFF.md` rejected Buffer in favor of direct Meta Graph API. | `AGENT_HANDOFF.md` & `SESSION_HANDOFF.md`: Added **Buffer + Cloudinary** (`src/buffer.js`) **alongside** direct Meta Graph API (`src/instagram.js`); both are supported. |
| **`.env` vs `settings.json`** | `AGENTS.md` listed `data/settings.json` > env. | `HANDOFF.md`: When `aiConfig.apiKey` is `""`, `process.env` is the source of truth (`keySource: "env"`); saving a key in UI writes back to `.env`. |
| **Export Scale** | `AGENTS.md` & `docs/cover-rules.md` fixed `2x`. | `docs/CAROUSEL_STUDIO_RENDER_HANDOFF.md`: `2x` default, `3x` selectable. |
| **Notifications** | Earlier handoffs used bottom-right toasts & `window.confirm`. | `SESSION_HANDOFF.md`: Centered Instagram-style dark modal queue (`showPopup`, `showConfirm`). |

---

## 4. Rejected Approaches

1. **Syncing `E:\` to `D:\`:** Rejected; `E:\Zane-44\luxury-engine` is the sole active workspace.
2. **Floating side popup inspector in Studio:** Rejected in favor of Canva-style top contextual toolbar + floating quick-action pill.
3. **Permanent on-canvas arrow buttons:** Rejected; arrows appear on hover/focus only.
4. **Word-dropping headline truncation at `68px`:** Rejected; shrink font size down to `44px` instead.
5. **Separate Studio preview vs export DOM for covers:** Rejected; replaced by shared `CoverTemplate` iframe + `coverFrameCache`.
6. **Destroying/rebuilding `iframe.srcdoc` on every slide switch:** Rejected; causes black flash.
7. **Auto-tint gradient ON by default & 1:1 `50px` safe zone:** Rejected; pure `#000` gradient (`autoTint: false`) and `96px`/`48px` safe zone are required.
8. **30+ built-in noisy RSS feeds & removing Homepage news cards:** Both rejected; keep Homepage news cards fed exclusively by user-configured RSS feeds.
9. **Studio `.zip` download & `Post to Instagram` button in Studio:** Rejected; Studio downloads individual PNGs, while ZIPs, `Post to Instagram`, and `Schedule` live in Ready To Post.
10. **Running `trypostit/trypost` Docker stack (PHP/Postgres/Redis):** Rejected.
11. **Paperclip (`paperclipai/paperclip`) on 8 GB laptop:** Evaluated and not installed (3 concurrent Puppeteer carousels hit 100% CPU and timed out on 8 GB RAM).
12. **`google/gemma-4-31b-it:free` default model:** Rejected after `HTTP 429` rate limits; use `openrouter/free` + `local` fallback.
13. **Pure Instagram URL scraping (`instagram.com/p/...`) for competitor reverse-engineering:** Advised against due to login walls/anti-bot blocks.

---

## 5. Errors and Their Fixes

| Error / Symptom | Root Cause | Fix & Location |
| :--- | :--- | :--- |
| `TimeoutError: Navigation timeout of 30000 ms exceeded` in `CdpFrame.setContent` | `waitUntil: "networkidle0"` stalled under parallel Puppeteer runs | Changed to `waitUntil: "load"` + `waitForFontsAndImages(page)` in `src/renderer.js`. |
| `.env` overwritten on every `npm test` | Tests called `createApp({ storage })` without `envPath: null` | Added `envPath: null` to `createApp(...)` in `tests/settings-persistence.test.js`, `tests/buffer.test.js`, `tests/hook-lab.test.js`. |
| 22 orphaned `"Patek Philippe Nautilus"` posts in Ready To Post | `createReadyPostsService` ignored `options.storage` and wrote to real `data/ready-posts.json` | Updated `src/ready-posts.js` to honor `options.storage` and cleaned `data/ready-posts.json`. |
| Settings > AI showed empty key & `"Not tested"` on restart | `sanitizeSettingsForClient` ignored `process.env` when `aiConfig.apiKey` was `""` | Added `resolveEffectiveApiKey`, `keySource`, `writeEnvKey` (`src/server.js`), and auto-test (`public/app.js`). |
| OpenRouter silently fell back to `local-fallback` on `200 OK` | `generateStoryBreakdown` called undefined `splitSentences(clean)` | Replaced with inline sentence splitting in `src/ai-pipeline.js`. |
| Last slide was `photo-caption` instead of `cta` for `slideCount = 4` | `buildBreakdownPrompt` had `Slide 4..3` and `createDefaultSlide` defaulted non-cover `headline` | Fixed prompt range, enforced last slide `type: "cta"` in `src/ai-pipeline.js`, cleared non-cover defaults in `public/app.js`. |
| Overlapping `HOTELS` tag on cover preview | `#pv-category` wasn't hidden when `useSharedCoverIframe` was `true` | Hide `#pv-category` whenever `useSharedCoverIframe` is `true` in `public/app.js`. |
| Category tag snapped back into safe zone on drag | `updatePreview()` called `clampCategoryPosition` instead of `clampCategoryToCanvas` | Exported and used `clampCategoryToCanvas` (`public/category-snap.js`, `public/app.js`). |
| Arrow SVG didn't drag in Studio | `.pv-arrow-svg` had `z-index: 8` below overlays | Set `#pv-arrow-svg { cursor: move; pointer-events: auto; z-index: 15; }` in `public/styles.css`. |
| Low-contrast text in `#contextual-toolbar` | Inherited dark-theme `--text`/`--muted` on light `#ffffff` `.preview-panel` | Set explicit high-contrast light-surface colors in `public/styles.css`. |
| `readyPostsService.getPost is not a function` | Exported API is `getById` and `readyDir` | Updated `src/buffer.js` to use `getById(postId)` and `path.join(readyDir, postId)`. |
| `renderReadyPostsGrid is not defined` on Buffer schedule | Function is named `renderReadyGrid()` | Fixed call in `public/app.js`. |
| `Buffer rejected the post: Scheduled time must be in the future` | User could submit past IST times | Added `isKolkataDateTimeInPast` guard + disabled past calendar days in `public/app.js`. |
| Multi-topic RSS feeds forced all items into one category | `parseRssXml` ignored item `<category>` tags | Added `Auto` mode + `classifyFeedItemCategory` (`src/news-finder.js`) & `PATCH /api/rss-feeds/:id`. |
| `F1&rsquo;s` entities in fetched articles; `Fetch & Generate` burned 2 AI calls | No entity decoding; Fetch auto-ran Breakdown | Added `decodeHtmlEntities()` (`src/article-fetcher.js`) and split **Fetch Article** from **Generate Carousel**. |
| `input[type="password"]` had white background | Missing selector in dark input CSS | Added `password`, `url`, `search`, `datetime-local` to `public/styles.css`. |

---

## 6. Config and Environment Variables (Names Only — No Secret Values)

### `.env` Variables (Loaded via `process.loadEnvFile`)
- `PORT` (default `3000`)
- `OPENROUTER_API_KEY`
- `OPENROUTER_BASE_URL` (e.g., `https://openrouter.ai/api/v1`)
- `OPENROUTER_MODEL` (e.g., `openrouter/free`)
- `OPENAI_API_KEY`
- `GEMINI_API_KEY`
- `PUPPETEER_EXECUTABLE_PATH` (optional override for Chrome/Chromium binary path)
- `EXPORT_SCALE_FACTOR` (optional `2` or `3`)
- `GOOGLE_VISION_API_KEY` (optional reverse image search for license check)
- `TINEYE_API_KEY` (optional fallback reverse image search)
- `UNSPLASH_ACCESS_KEY` (optional license confirmation)
- `PEXELS_API_KEY` (optional license confirmation)
- `NGROK_URL` (optional; used only by Windows `Luxury-Engine.bat` — if unset, the launcher continues without ngrok)

### `data/settings.json` Keys (Gitignored)
- `aiConfig`: `provider`, `baseUrl`, `model`, `apiKey`
- `instagram`: `appId`, `appSecret`, `publicBaseUrl`, `userId`, `username`, `accessToken`, `expiresAt`
- `buffer`: `apiKey`
- `cloudinary`: `cloudName`, `apiKey`, `apiSecret`, `uploadPreset`
- `rssFeeds`: array of `{ id, name, url, category }` (defaults to `[]`)
- `appearance`: UI appearance settings

### Editable Config Files
- `config/license-domains.json` — `whitelist.stockFree`, `whitelist.pressRooms`, `redFlags.stockAgencies`, `redFlags.majorPublications`.

---

## 7. How to Run and Deploy (Linux Server)

### 1. Prerequisites on Linux
- **Node.js `>= 20.12`** (required for `process.loadEnvFile` and `node --test`).
- **Chromium / Google Chrome & System Libraries:** Puppeteer needs a working Chrome/Chromium binary and font/shared libraries (`libnss3`, `libatk-bridge2.0-0`, `libgbm1`, `libasound2`, `fonts-liberation`, etc.). Set `PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium` (or `/usr/bin/google-chrome`) in `.env` if Puppeteer's bundled browser is not used.
- **Hardware Sizing:** A single 5-slide `2x` carousel uses ~400 MB peak RAM (Chrome + Node). For reliable production rendering on Linux, use **>= 2 vCPUs and >= 2–4 GB RAM** (16 GB if running heavy/concurrent renders).
- **Windows-Only Files to Ignore:** `Luxury-Engine.bat` is a Windows batch launcher with hardcoded `E:\` paths that reads `NGROK_URL` from `.env` (continuing without ngrok if unset)—do not use it on Linux.

### 2. Install & Verify
```bash
npm install --omit=dev   # or npm install if running tests
cp .env.example .env     # or create .env with required variable names above
npm test                 # runs node --test tests/*.test.js (note: 2+ tests launch headless Chrome)
```

### 3. Run in Production (e.g., `systemd` or `pm2`)
- Start command: `npm start` (runs `node server.js`, binds `0.0.0.0`/`localhost:${PORT:-3000}`, logs `[Preflight Check]`, starts 30s scheduler and 12h token refresh).
- Ensure `data/`, `data/images/`, `outputs/`, and `output/ready/` are writable by the service user.

### 4. Public HTTPS & Security on Linux
- **Public HTTPS Required for Instagram:** Meta Graph API requires `instagram.publicBaseUrl` to be a valid `https://` URL so Meta can fetch `/oauth/instagram/callback` and `/ready-files/<postId>/ig-slide-*.jpg`. Put **Caddy** or **Nginx + Certbot** (or Cloudflare Tunnel / ngrok) in front of `http://127.0.0.1:3000`.
- **CRITICAL Security Warning:** Luxury Engine has **no built-in authentication middleware**. If you expose it on a public Linux server, restrict access at the reverse proxy/firewall (e.g., Basic Auth, VPN, or IP allowlist) while leaving only `/oauth/instagram/callback` and `/ready-files/` reachable if needed by Meta/Buffer.
