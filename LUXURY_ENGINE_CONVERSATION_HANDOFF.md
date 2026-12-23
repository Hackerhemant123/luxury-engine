# Luxury Engine — Agent Handoff & Conversation Log

**Workspace:** `E:\Zane-44\luxury-engine`  
**Stack:** Node.js (`v24.18.0`, CommonJS), Express (`^5.2.1`), Puppeteer (`^24.37.3`), `@mozilla/readability` (`^0.6.0`), `jsdom` (`^31.0.1`), `flag-icons` (`^7.6.0`), JSON persistence in `data/`, vanilla HTML/CSS/JS frontend (`public/`), Node built-in test runner (`node --test tests/*.test.js`).

> **Important Workspace Note:** Earlier in the conversation, a second copy existed at `D:\Zane 44\luxury-engine` and was kept in sync. That `D:` directory no longer exists (`Test-Path "D:\Zane 44\luxury-engine"` is `False`). `E:\Zane-44\luxury-engine` is the only active copy.

---

## 1. User Rules & Preferences

1. **Explain the plan first, then wait for approval:** Whenever the user gives a request or feedback, inspect the codebase, explain the exact plan (files and behavior), and wait for explicit approval (`yes` / `go` / `build it`) before editing files.
2. **Default 0 circles on posts:** Newly created slides/posts must default to `0` circles (`circleCount: 0`, `circles[0].show: false`), while keeping `1` / `2` / `3` selectable in Studio.
3. **Copyright-safe news rewriting (5 rules):**
   - Extract only raw facts (who, what, when, where).
   - Build brand-new sentences from scratch and reorder information (no synonym-swapping like `"named"` → `"appointed"`).
   - Never alter direct quotes (keep exact quotation marks + attribution, or paraphrase exclusive quotes).
   - Add an editorial take/opinion and end captions with an engaging question for followers.
   - Credit the source (`Source: <publication>`).
4. **Studio UI stays clean after render:** Do **not** show a `Post to Instagram` button in Studio after rendering; put `Post to Instagram` and `Schedule` on **Ready To Post** cards instead.
5. **Sidebar placement:** Put **Schedule content** directly in the left sidebar below **Ready To Post** (above **Queue**).
6. **Direct PNG downloads in Studio:** When downloading a carousel in Studio, download the individual PNG files directly rather than a `.zip`. Keep ZIP downloads (`slides` + `caption.txt`) in **Ready To Post**.
7. **Keep brand identity intact:** `@trillionairesmensclub`, dark luxury + warm orange (`#f97316`) / gold (`#d4af37`) palette, `1080×1350` (4:5) exported at 2× (`2160×2700`), and support both the classic single-line footer and the stacked editorial `TRILLIONAIRES` / `Mens Club` footer.

---

## 2. What We Built & How Each Part Works

### A. Formula 1 & All-11-Bucket RSS Feeds
- **`src/news-finder.js`**:
  - Added `"FORMULA 1"` to `CONTENT_BUCKETS` (11 buckets total) and added `Motorsport.com F1`, `Autosport F1`, and `r/formula1` to `DEFAULT_RSS_FEEDS`.
  - Updated `parseRssXml()` to escape bare `&` entities on fallback so strict `text/xml` parsing in `jsdom` does not crash on slightly malformed feeds.
  - Updated `fetchFeedItems()` to use a standard desktop browser `User-Agent` and a `10000` ms timeout.
  - Added verified HTTP 200 RSS feeds for previously empty buckets: `WWD`, `Vogue`, `Harper's Bazaar` (`Fashion`); `Tatler`, `Vanity Fair` (`Celebs`); `Fast Company`, `Inc.` (`Founders`); `Robb Report Real Estate`, `Robb Report Yachts` (`Real Estate & Yachts`); `Robb Report Jewellery` (`Jewellery`); plus Google News luxury wires (`Industry`, `Celebs`, `Founders`, `Jewellery`, `Trending`).
- **`src/server.js`**:
  - Added `getMergedFeeds()` so `/api/news` and `/api/recap` merge `DEFAULT_RSS_FEEDS` with any saved `settings.rssFeeds` instead of letting a stale `data/settings.json` array override new default feeds.
- **`public/index.html` & `public/app.js`**:
  - Added `Formula 1` option to `#news-category-filter` and `"FORMULA 1"` to `renderHomeBuckets()`.
- **`tests/workflow.test.js`**:
  - Updated `CONTENT_BUCKETS.length` assertion from `10` to `11` and asserted `Motorsport.com F1` is present.

### B. Default 0 Circles on Posts
- **`public/app.js`**:
  - Updated `createDefaultSlide()` to set `circles[0].show: false` and `circleCount: 0`.
  - Updated `activeCircle()` fallback array initialization to `[makeCircle(), makeCircle(), makeCircle()]`.
- **`public/index.html`**:
  - Moved the default `active` class on `.circle-count-btn` from `data-count="1"` to `data-count="0"`.

### C. `.env`, OpenRouter, Copyright-Safe Prompts & Local Fallback
- **`.env`**:
  - Created `.env` with `OPENROUTER_API_KEY`, `OPENROUTER_BASE_URL=https://openrouter.ai/api/v1`, `OPENROUTER_MODEL=openrouter/free`, `OPENAI_API_KEY=`, `GEMINI_API_KEY=`, `PORT=3000`.
- **`src/ai-pipeline.js`**:
  - Updated `buildBreakdownPrompt()` and `generateCaption()` (including the local fallback closing line) to enforce the 5 copyright-safe rewriting rules.
  - Added `signal: AbortSignal.timeout(25000)` to OpenRouter requests in `callAiJson()` so slow/stalled free upstream models fall back within 25s.
  - Updated `testAiConnection()` to return `{ ok: true, provider: "local", model: "local-fallback", message: "Ready (instant local mode)" }` when `provider === "local"`.
- **`public/index.html` & `src/server.js`**:
  - Added `<option value="local">Local fallback</option>` as the 5th option in `#set-ai-provider` (**Settings → AI → AI service**).
  - Added `getAiEnvOptions()` in `src/server.js` so `/api/story-breakdown`, `/api/story-breakdown/regenerate-slide`, `/api/caption`, and `/api/generate` pass `{ env: {} }` when `settings.aiConfig.provider === "local"`, and `/api/stats` treats `local` as ready.

### D. Fetch vs. Generate Split, Loading State, HTML Entity Decoding & Direct PNG Download
- **`public/index.html` & `public/app.js`**:
  - Renamed **Fetch & Generate** (`#fetch-article-btn`) to **Fetch Article**. Clicking it only calls `/api/fetch-article`, populates `#story-breakdown-input`, sets `Source:` and the cover preview image, and lets the user choose `3` or `5` slides before clicking **Generate Carousel** once (avoiding double AI calls and headline overwrites).
  - Added disabled state, `"Generating slides..."` button text, status pill update, and `try/catch/finally` to `els.generateBreakdownBtn`.
  - Replaced Studio's carousel ZIP download button with **Render All Slides** + **Download All Slides (N PNG)** (`#zip-download-link` `<button>`), triggering staggered (`180` ms) direct PNG downloads from `json.data.slides`.
- **`src/article-fetcher.js`**:
  - Added top-level `decodeHtmlEntities()` and applied it to `extractReadabilityArticle()` and `extractJsonLdArticle()` so `&rsquo;`, `&ldquo;`, `&rdquo;`, `&ndash;`, `&mdash;`, `&amp;`, etc. are decoded cleanly.

### E. Inline "Create post →" Button on Home Story Cards
- **`public/app.js` & `public/styles.css`**:
  - Added `.home-card-create-btn` inside each `.home-news-card` below `<p>` in `renderHomeNewsCards()`, displayed only when `.home-news-card.selected` is active. Clicking it opens the selected story in Studio.

### F. Ready To Post System
- **`src/storage.js`**:
  - Added `READY_POSTS_PATH` (`data/ready-posts.json`), `writeJsonAtomic()` (writes a `.tmp` file in the same directory then `fs.renameSync()`), `getReadyPosts()`, and `saveReadyPosts()`.
- **`src/ready-posts.js`**:
  - Implemented `createReadyPostsService()` and `registerReadyPostsRoutes()`.
  - Copies rendered PNGs from `outputs/` into `output/ready/<postId>/slide-01.png`, `slide-02.png`, ...
  - Supports statuses `ready`, `queued`, `scheduled`, `publishing`, `posted`, `missed`.
  - Routes:
    - `GET /api/ready-posts` (filterable by `status` and `q`, sorted newest first)
    - `GET /api/ready-posts/:id`
    - `POST /api/ready-posts` (upsert by `id`, generates `crypto.randomUUID()` for new posts)
    - `PATCH /api/ready-posts/:id` (`caption`, `title`, `status`, `scheduledAt`, `igMediaId`, `permalink`, `publishedAt`, `lastError`, `previousStatus`)
    - `POST /api/ready-posts/:id/schedule` & `POST /api/ready-posts/:id/unschedule`
    - `DELETE /api/ready-posts/:id` (removes metadata and recursively deletes `output/ready/<postId>`)
    - `GET /api/ready-posts/:id/download` (reuses `createZipBuffer()` from `src/carousel.js` to bundle all slides + `caption.txt`)
- **`src/server.js`**:
  - Mounted `/ready-files` statically to `readyPostsService.readyDir` (`output/ready/`) and registered Ready To Post routes.
- **`public/index.html`, `public/styles.css`, `public/app.js`**:
  - Added **Ready To Post** sidebar nav item (`data-page="ready"`) below **Studio** with `#ready-count-badge`.
  - Tracked `appState.currentPostId` (reset on new carousel generation; updated on re-render so re-rendering updates the existing post instead of creating duplicates).
  - Hooked `saveToReadyPosts()` into both **Render HQ PNG (2x)** and **Render All Slides**, showing a `"Saved to Ready To Post"` toast with an `Open →` link (or an error toast without losing the rendered download).
  - Built `#page-ready` grid: 4:5 lazy-loaded thumbnails, status pills, filter chips, search, loading skeleton, empty state (`"No posts yet. Render a carousel in Studio and it will appear here."`), swipeable slide modal with editable caption + Save + Copy, and card actions (**Post to Instagram**, **Schedule**, **Download ZIP**, **Copy caption**, **Open in Studio** restoring `studioState`, **Move to Queue**, **Mark as Posted**, **Delete**).
- **`tests/ready-posts.test.js`**:
  - Added 5 tests covering create + `/ready-files` serving, upsert-not-duplicate, patch, ZIP download (`slide-*.png` + `caption.txt`), and delete removing the post folder.

### G. Stacked Editorial Brand Footer (Option 2)
- **`public/index.html`**:
  - Added `#brand-style` (**Footer Style**) dropdown in **Brand Footer & Presets** with `classic-sans` (Option 1) and `stacked-editorial` (Option 2: `TRILLIONAIRES` / `Mens Club`).
- **`src/templates.js`, `src/carousel.js`, `src/renderer.js`, `src/server.js`**:
  - Added `formatStackedBrandParts()` and updated `buildBrandHtml()` in `src/templates.js` (reused in `src/carousel.js`) to render `.brand-stacked` (`TRILLIONAIRES` over right-aligned `Mens Club`). Threaded `brandStyle` and `brandPosition` through `renderer.js`, `carousel.js`, and `server.js`.
- **`public/styles.css`, `public/app.js`, `tests/templates.test.js`**:
  - Added `.pv-brand-stacked*` preview CSS, wired `appState.brandStyle` in live preview, Brand Presets, Render calls, and Ready To Post `studioState` restore, and added a `templates.test.js` assertion.

### H. Instagram OAuth, Direct Publishing & Background Scheduler
- **`src/storage.js`**:
  - Extended `settings.instagram` defaults with `publicBaseUrl`, `userId`, `username`, `accessToken`, `expiresAt`.
- **`src/instagram.js`**:
  - OAuth flow (`startOAuth`, `handleOAuthCallback`) with 10-minute CSRF `state` TTL, user-cancellation handling, short-lived → 60-day long-lived token exchange (`ig_exchange_token`), `/me` lookup, and `refreshTokenIfNeeded()` (`ig_refresh_token` when expiring within 10 days).
  - `validateCaption()` (max 2,200 chars, max 30 hashtags) and `normalizePublicBaseUrl()` (requires valid `https://` URL).
  - `publishReadyPost()`: sets `status: "publishing"` BEFORE calling Meta (409 lock against double-posts), converts PNGs to JPEG (`ig-slide-01.jpg`, ...) via installed Chrome/Puppeteer (`defaultConvertPngFilesToJpeg`, injectable for tests), creates single or `CAROUSEL` child/parent containers via `https://graph.instagram.com/v22.0`, polls `status_code` until `FINISHED` (60s timeout), publishes via `media_publish`, fetches `permalink`, and sets status to `posted` (or restores `previousStatus` with `lastError` on failure).
  - Redacts `appSecret` and masks `accessToken` in `getPublicSettings()`.
- **`src/scheduler.js`**:
  - `createScheduler()` runs a non-overlapping 30s `tick()`: publishes due `scheduled` posts within a 15-minute grace window, skips `publishing` posts, and marks posts >15 minutes overdue as `missed`.
- **`src/server.js` & `server.js`**:
  - Added `GET /oauth/instagram/start`, `GET /oauth/instagram/callback`, `POST /api/instagram/test`, `POST /api/instagram/disconnect`, `POST /api/instagram/publish`.
  - Redacted secrets in `GET /api/settings` and `POST /api/settings`.
  - Wired startup + 12-hour token refresh and 30s scheduler into `server.js`.
- **`public/index.html`, `public/styles.css`, `public/app.js`**:
  - Fixed `input[type="password"]`, `url`, `search`, and `datetime-local` dark theme styling in `public/styles.css`.
  - Upgraded **Settings → Connected apps · Instagram** with status card (`Connected as @username - expires in N days`), Connect/Reconnect/Disconnect buttons, Public Base URL, dynamic OAuth Redirect URI + Copy, manual User ID + Token fallback, and Test Connection.
  - Added **Schedule content** sidebar item (`data-page="scheduled"`) below **Ready To Post** with `#scheduled-count-badge`, plus `#page-scheduled` page (`Post Now`, `Reschedule` + quick slots, `Cancel Schedule`, error/missed banners) and `?page=settings&stab=apps&ig_status=...` query handling.
- **`tests/instagram.test.js`**:
  - Added 7 tests (mocked `fetch`) covering OAuth state, token exchange, secret redaction, 10-day token refresh, caption limits, single & carousel publish + polling + double-post lock, and scheduler due/missed/locked behavior.

### I. Desktop Launcher & ngrok Tunnel
- **`Luxury-Engine.bat`** (repo root + `C:\Users\Zane 44\Desktop\Luxury-Engine.bat`):
  - Checks if port `3000` is listening (starts `npm start` in `Luxury Engine Server` if not).
  - Checks if `ngrok.exe` is running (starts `ngrok http 3000 --url https://crafty-rendition-fidelity.ngrok-free.dev` in `Luxury Engine Tunnel` if not).
  - Opens `http://localhost:3000` in the default browser.

---

## 3. Ideas & Options Rejected by the User

1. **Carousel `.zip` download in Studio:** Rejected; user wanted individual PNG files downloaded directly in Studio.
2. **`Post to Instagram` button in Studio after render:** Rejected; user wanted Studio unchanged and publishing/scheduling placed on **Ready To Post** cards.
3. **`Schedule content` button inside Ready To Post toolbar:** Rejected; user wanted **Schedule content** in the **left sidebar** directly below **Ready To Post**.
4. **`trypostit/trypost` & Buffer for scheduling:** User rejected running a separate PHP/Postgres/Redis Docker stack (`trypostit/trypost`) or relying on Buffer, choosing **Option 3 (Direct Meta Graph API + Scheduler inside Luxury Engine)** instead.
5. **`google/gemma-4-31b-it:free` in `.env`:** Rejected/replaced after hitting upstream `HTTP 429` rate limits; switched to `openrouter/free` and added **Local fallback** in Settings.

---

## 4. Errors Hit & How We Fixed Them

| Error / Issue | Root Cause | Fix Applied |
|---|---|---|
| `tests/workflow.test.js` failed (`11 !== 10`) | Adding `"FORMULA 1"` increased `CONTENT_BUCKETS` from 10 to 11. | Updated `tests/workflow.test.js` to assert `11` and check `Motorsport.com F1`. |
| `google/gemma-4-31b-it:free` returned `HTTP 429` | Upstream Google AI Studio shared free pool rate limit on OpenRouter. | Tested live free models (`openrouter/free` succeeded in `7.32s`) and set `OPENROUTER_MODEL=openrouter/free` in `.env`. |
| Empty RSS categories (`FORMULA 1`, `Industry`, `Celebs`, `Jewellery`, `Real Estate & Yachts`, `Founders`, `Trending`) | (1) `data/settings.json` had 12 old `rssFeeds` overriding `DEFAULT_RSS_FEEDS`; (2) strict `text/xml` JSDOM failed on bare `&` entities; (3) `LuxuryEngine/1.0` UA blocked; (4) dead/404 feed URLs. | Added `getMergedFeeds()` in `src/server.js`; added `&` entity escaping fallback, browser `User-Agent`, `10s` timeout, and working HTTP 200 feeds in `src/news-finder.js`. Verified all 11 categories returned live items. |
| `Fetch & Generate` burned 2 AI calls, changed headlines on 3→5 switch, hung ~3 min, and showed `F1&rsquo;s` | `fetchArticleBtn` auto-ran `runBreakdown()`, `generateBreakdownBtn` had no loading state or `try/catch`, `callAiJson` had no timeout, and `article-fetcher.js` didn't decode HTML entities. | Split into **Fetch Article** + **Generate Carousel** (`public/index.html`, `public/app.js`), added loading/error handling to `generateBreakdownBtn`, added `AbortSignal.timeout(25000)` to `src/ai-pipeline.js`, and added `decodeHtmlEntities()` in `src/article-fetcher.js`. |
| `decodeHtmlEntities` briefly placed inside `extractReadabilityArticle()` | Block/function scoping would hide it from `extractJsonLdArticle()`. | Moved `decodeHtmlEntities()` to top-level in `src/article-fetcher.js`. |
| Duplicate `Ready To Post` block inserted in `public/app.js` | `edit_file` matched `refreshHomeStats();` twice (inside `saveAndTestAi` and at end of `init()`). | Removed the duplicate lines (`2194–2521`) in `public/app.js` and verified with `node -c public/app.js`. |
| `Copy-Item` / `cd "D:\Zane 44\luxury-engine"` `DirectoryNotFoundException` | `D:\Zane 44\luxury-engine` was removed on disk. | Verified `Test-Path` is `False`; stopped syncing to `D:` and used `E:\Zane-44\luxury-engine` only. |
| `Instagram app secret` (`type="password"`) rendered with white background | `public/styles.css` only styled `input[type="text"]`, not `password`, `url`, `search`, or `datetime-local`. | Added `input[type="password"]`, `input[type="url"]`, `input[type="search"]`, `input[type="datetime-local"]` to `public/styles.css`. |
| `tests/instagram.test.js` `permalink` assertion failed (`'' !== 'https://instagram.com/p/xyz/'`) | `URLSearchParams` encoded `fields=id,permalink` as `fields=id%2Cpermalink`, so `url.includes("fields=id,permalink")` missed it. | Updated mock matcher to `url.includes("permalink")` in `tests/instagram.test.js`; all 57/57 tests across 8 suites passed. |
| `ngrok` winget `3.3.1` failed (`--url` unrecognized, `ERR_NGROK_121` requiring `3.30.0+`) | Winget installed outdated `ngrok 3.3.1`. | Installed latest `ngrok` (`3.39.11-msix-stable`) via Microsoft Store and launched `ngrok http 3000 --url https://crafty-rendition-fidelity.ngrok-free.dev`. |

---

## 5. Pending / Follow-Up Context for Next Agent

- **Note on `.env` persistence request:** An earlier prompt in this conversation asked to investigate and make `.env` the single source of truth for Settings > AI (and Connected apps) across restarts, which was superseded by this handoff request. Note that files such as `tests/settings-persistence.test.js`, `src/buffer.js`, `src/preflight.js`, and `src/hook-lab/` now exist in the repository from work outside this conversation — inspect the current `server.js`, `src/server.js`, and `public/app.js` before modifying Settings persistence.
- **Test baseline from this conversation's final edit:** `npm test` passed **57/57 tests across 8 suites** (`ai-pipeline`, `article-fetcher`, `carousel`, `instagram OAuth, publish, and scheduler`, `ready-posts API & storage`, `server API`, `templates`, `workflow helpers`). Re-run `npm test` to check the current repo state before making new edits.
