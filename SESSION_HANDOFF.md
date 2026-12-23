# Luxury Engine — Session Handoff & Technical Documentation

> Written for another AI agent continuing work on **Luxury Engine** (`e:\Zane-44\luxury-engine`).
> Covers everything built, fixed, discussed, and deferred in this session, with exact file paths, symbol names, rules, and verification results.

---

## 1. Repository & Runtime Overview

- **Stack**: Local Node.js + Express backend (`server.js`, `src/*.js`) and vanilla JS/HTML/CSS SPA (`public/index.html`, `public/app.js`, `public/styles.css`). No frontend bundler.
- **Rendering**: Editorial graphics and carousel slides are HTML+CSS screenshotted in headless Chrome via Puppeteer (`src/renderer.js`), not drawn with a canvas library.
- **Brand Context**: Currently hardcoded/tailored around **`@trillionairesmensclub`** (`TRILLIONAIRES Mens Club` footers, `#TrillionairesMensClub` hashtags, `Asia/Kolkata` / IST scheduling).
- **Test Command**: `npm test` (`node --test tests/*.test.js`). At the end of this session, **106/106 tests across 18 suites pass**.
- **Note**: This workspace is not initialized as a git repository (`git diff` reported `Not a git repository`).

---

## 2. What Was Built & How Each Part Works

### A. Ready-Posts Storage Isolation & Orphaned Test Cleanup
- **Files**:
  - `src/ready-posts.js`
  - `data/ready-posts.json`
- **How it works**:
  - `createReadyPostsService(options = {})` in `src/ready-posts.js` now honors `options.storage` via `const store = options.storage || storage;` and `const metadataPath = options.metadataPath || store.READY_POSTS_PATH;`.
  - Both `readAll()` and `writeAll(list)` call `store.getReadyPosts(metadataPath)` and `store.saveReadyPosts(list, metadataPath)`.
  - Cleaned 22 orphaned `"Patek Philippe Nautilus"` test records out of `data/ready-posts.json` (`42` → `20` posts).

### B. Instagram-Style Centered Popup & Confirmation System
- **Files**:
  - `public/index.html` (`#ig-popup-backdrop`, `#ig-popup-card`, `#ig-popup-title`, `#ig-popup-message`, `#ig-popup-actions`)
  - `public/styles.css` (`.ig-popup-backdrop`, `.ig-popup-card`, `.ig-popup-btn`, `.danger`, `.primary`, `.muted`)
  - `public/app.js` (`showPopup`, `showConfirm`, `closeActivePopup`, `renderPopup`, `showToast`)
- **How it works**:
  - Replaces bottom-right toast notifications and native `window.confirm` with a centered dark modal (`#262626`, `border-radius: 16px`, `z-index: 1200` above `.ready-modal-backdrop` at `z-index: 900`).
  - `showPopup(opts)` returns a Promise and manages `popupQueue` (FIFO) so back-to-back popups wait cleanly instead of overwriting each other.
  - Supports `Escape` key and backdrop click dismissal when `dismissible !== false`.
  - `showConfirm({ title, message, confirmText, cancelText, danger })` returns `Promise<boolean>` and is wired into Ready To Post deletion (`.r-delete` click handler in `public/app.js`, replacing `window.confirm`).
  - `showToast(message, options)` routes all existing ~30 notification call sites through `showPopup(...)`, preserving `options.error` styling and `options.linkText` / `options.onLinkClick` action buttons (e.g., `"View in Ready To Post"`).

### C. Redesigned "Schedule in Buffer" Modal + Past-Time Guard
- **Files**:
  - `public/index.html` (`#buffer-modal`, `.buffer-modal-shell`, `.buffer-modal-grid`, `#buffer-slides-strip`, `#buffer-char-count`, `#buffer-hashtag-count`, `#buffer-cal-days`, `#buffer-quick-slots`, `#buffer-time-slot-select`, `#buffer-time-input`, `#buffer-date-input`, `#buffer-schedule-summary`)
  - `public/styles.css` (`.buffer-modal-shell`, `.buffer-modal-grid`, `.buffer-slide-thumb`, `.buffer-calendar-card`, `.buffer-cal-day`, `.buffer-slot-pill`, `.buffer-schedule-summary.is-past`)
  - `public/app.js` (`openBufferModal`, `renderBufferCalendar`, `renderBufferSlidesStrip`, `updateBufferCaptionMeta`, `updateBufferScheduleSummary`, `populateBufferTimeSlots`, `format12HourTime`, `getKolkataNowParts`, `isKolkataDateTimeInPast`)
- **How it works**:
  - Two-column dark layout (`max-width: 880px`) preserving all original element IDs and `/api/buffer/channels` + `/api/buffer/schedule` contracts (`#buffer-date-input` is a hidden `<input>` synced by the calendar).
  - **Left column**: Dark channel selector, horizontal slide thumbnail strip (`/ready-files/<postId>/<slide.file>`) + slide count pill, caption textarea with live `2,200`-character and `30`-hashtag counters (`.is-over` warning when exceeded).
  - **Right column**: Dark interactive month calendar (dims/disables dates before today in `Asia/Kolkata`), 1-click **Quick Posting Slots (IST)** (`12:00 PM`, `6:30 PM`, `8:30 PM`, `10:00 PM`), 15-minute `<select>` (`#buffer-time-slot-select`), and `color-scheme: dark` `<input type="time">` (`#buffer-time-input`).
  - **Past-Time Guard**: `isKolkataDateTimeInPast(dateVal, timeVal)` parses `${dateVal}T${timeVal}:00+05:30` and compares against `Date.now()`. If in the past, `#buffer-schedule-summary` gets `.is-past` (`in the past`) and `#buffer-schedule-submit` is disabled before Buffer can reject the request.

### D. Startup Preflight Health Check
- **Files**:
  - `src/preflight.js` (`runPreflight`)
  - `src/server.js` (`GET /api/preflight`)
  - `server.js` (startup terminal `[Preflight Check]` log inside `app.listen` callback)
  - `public/index.html` (`#preflight-pill` in `.topbar-actions`, `#preflight-modal`)
  - `public/styles.css` (`.preflight-pill` with `.is-ok`/`.is-warn`/`.is-error`, `.preflight-check-row`, `.preflight-status-tag`)
  - `public/app.js` (`runPreflightCheck`, `renderPreflightModal`, `openPreflightModal`, `closePreflightModal`)
  - `tests/preflight.test.js`
- **How it works**:
  - `runPreflight({ storage, renderer, bufferService })` checks 6 items without exposing secrets:
    1. `chrome`: `renderer.resolveExecutablePath()` (error if missing).
    2. `storage`: `data/`, `outputs/`, `output/ready/` writable (error if not).
    3. `ai`: checks `settings.aiConfig.apiKey` or `OPENROUTER_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` (`warn` if missing, since local fallback still works).
    4. `buffer`: if `settings.buffer.apiKey` is set, calls `bufferService.testConnection()` and requires `instagramCount > 0` (`error` if connection fails or 0 IG channels; `warn` if key not set).
    5. `cloudinary`: checks `cloudName`, `apiKey`, `apiSecret` (`error` if Buffer is configured without Cloudinary; `warn` otherwise).
    6. `instagram`: checks `accessToken` expiry (`error` if expired) and `https://` `publicBaseUrl` (`warn` if missing).
  - On boot (`npm start`), `server.js` prints the `[Preflight Check]` checklist to stdout.
  - On page load in Chrome, `runPreflightCheck({ openIfIssues: true })` updates `#preflight-pill` and automatically opens `#preflight-modal` if `report.errorCount > 0`. Clicking **Go to Settings** calls `switchAppPage("settings")`.

### E. RSS Feeder Per-Article Auto-Categorization
- **Files**:
  - `src/news-finder.js` (`TAG_TO_NEWS_BUCKET`, `classifyFeedItemCategory`, `parseRssXml`, `discoverRssFeed`)
  - `src/server.js` (`PATCH /api/rss-feeds/:id`)
  - `public/index.html` (`#set-rss-category` with `<option value="Auto" selected>Auto-detect per article (Recommended)</option>`)
  - `public/app.js` (`renderRssFeederList` with `.rss-cat-select` per saved feed)
  - `tests/rss-feeder.test.js`
- **How it works**:
  - Multi-topic sites (e.g., `https://luxebook.in/feed/`, `https://luxuriousbymm.com/rss`) previously stamped every article with the feed's single `feed.category`.
  - Now, when `feed.category` is `"Auto"` (default for new feeds) or empty, `parseRssXml` reads each item's `<category>` tags, title, and snippet, passes `${title} ${rssCategories.join(" ")}\n${snippet}` to `inferCategoryFromText` (`src/ai-pipeline.js`), and maps the tag via `TAG_TO_NEWS_BUCKET` to the 11 News & Daily Brief buckets (`Watches`, `Cars`, `FORMULA 1`, `Hotels`, `Fashion`, `Industry`, `Celebs`, `Jewellery`, `Real Estate & Yachts`, `Founders`, `Trending`).
  - Fixed-category feeds (e.g. `Hodinkee` → `Watches`) keep their fixed category.
  - `PATCH /api/rss-feeds/:id` updates an existing feed's category and calls `newsFinder.resetNewsCache()`.

---

## 3. User Rules & Preferences Observed

1. **Investigate & discuss before editing when asked**: When the user asks "tell me first", "what do you think?", or "don't make any changes", do not edit files until they explicitly say to build it.
2. **Never break existing functionality ("don't break anything")**: Preserve all existing API routes, element IDs, test suites, and user data (`data/ready-posts.json`, `data/settings.json`). Run `node --check` and `npm test` after every change.
3. **Visual consistency (dark UI)**: Avoid bright white native browser inputs (like default `<input type="date">` / `<input type="time">`); use dark surfaces (`#111114`, `#18181b`, `#262626`), `color-scheme: dark`, and Instagram-style centered dark popups.
4. **Early error detection**: Surface broken integrations (Buffer, Cloudinary, Instagram, Chrome) immediately on startup/opening rather than letting the user fail at publish/schedule time.
5. **Timezone**: Buffer scheduling operates in `Asia/Kolkata` (IST).

---

## 4. Errors Hit & How They Were Fixed

| Error / Issue | Root Cause | Fix & Files |
|---|---|---|
| 22 orphaned `"Patek Philippe Nautilus"` posts with broken thumbnails in Ready To Post | `tests/buffer.test.js` passed `{ storage, outputsDir, readyDir }` to `createReadyPostsService`, which ignored `options.storage` and wrote metadata to real `data/ready-posts.json` while writing PNGs to a deleted temp `readyDir`. | Cleaned 22 entries from `data/ready-posts.json`; updated `src/ready-posts.js` to honor `options.storage`. Verified with `tests/buffer.test.js` & `tests/ready-posts.test.js`. |
| `Buffer rejected the post: Scheduled time must be in the future` | User could submit a past IST time (e.g. `09:00` at `21:01`) in the old Buffer modal. | Added `isKolkataDateTimeInPast` guard in `public/app.js` + disabled past calendar days and submit button when time is in the past. |
| `edit_file` target mismatch in `public/app.js` during Preflight UI edit | Assumed `setActivePage("settings")` and `loadReadyPosts()` at the end of `init()`. | Read `public/app.js` lines 4935–4966; used actual `switchAppPage("settings")` and `refreshHomeStats()`. |
| Multi-topic RSS feeds forcing all articles into one category | `parseRssXml` in `src/news-finder.js` ignored item `<category>` tags and content, assigning `feed.category` to all items. | Added `Auto` mode + `classifyFeedItemCategory` in `src/news-finder.js`, `PATCH /api/rss-feeds/:id` in `src/server.js`, and UI switcher in `public/index.html` / `public/app.js`. |

---

## 5. Rejected, Deferred, or Not-Yet-Built Ideas

- **Pure Instagram URL scraping (`instagram.com/p/...`) as primary reverse-engineer input**: Advised against as a standalone mechanism because Instagram enforces login walls, rate limits, and anti-bot blocks, and Meta Graph API does not allow downloading other accounts' posts by URL.
- **Full Canva-style freeform drag-and-drop canvas editor**: Discussed; not built (too heavy for the current HTML+CSS template architecture).
- **AI Editorial Chat + Competitor Post Screenshot Reverse-Engineer (Custom HTML+CSS Generator)**: Discussed as the preferred way to break out of the single `@trillionairesmensclub` preset format—using vision AI on uploaded competitor screenshots to generate custom HTML+CSS templates injected with `@trillionairesmensclub` brand assets (and saving to `/api/custom-templates` / `storage.saveCustomTemplate`). **Not yet implemented.**
