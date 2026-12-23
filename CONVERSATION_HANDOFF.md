# Luxury Engine — AI Agent Handoff & Conversation Log

This document summarizes everything discussed, built, rejected, and verified in this session on **Luxury Engine** (`e:\Zane-44\luxury-engine`), written for another AI agent picking up the project.

---

## 1. User Rules, Guardrails & Preferences

Follow these strictly on all future work in this repo:

1. **Ask / discuss before editing:** Do not edit, create, or delete any files until the user explicitly gives consent (e.g., `"start"`, `"go ahead"`).
2. **"Opinion first" workflow:** When the user proposes a new idea or change, give an honest, practical opinion (and explain in simple, non-jargon wording if requested) before writing code.
3. **Strict scope — no "out-of-the-box" extras:** Build *only* what was agreed upon. Do not refactor unrelated code, redesign existing UI, or add unrequested features that could break working parts.
4. **Preserve existing behavior:** Never break existing features. Keep new functionality in separate modules/config files where possible and hook into existing code with minimal, surgical edits.
5. **Verify the whole system:** After changes, run syntax checks (`node --check`) and the full test suite (`npm test`) and confirm existing features still pass.
6. **Note on Git:** The workspace `e:\Zane-44\luxury-engine` is **not** a git repository (`git status -s` returns `fatal: not a git repository`).

---

## 2. Things the User Rejected / Corrected

1. **Cover layouts & visual redesign (Rejected for now):**
   - We analyzed competitor `@luxuriousbymm` (3-panel collages, brand logo badges, dual circular insets, `[Part 1]`/`[Part 2]` tags), but the user rejected changing cover visuals/image-sourcing right now because the competitor uses licensed images freely, whereas Luxury Engine does not have licensed stock access yet.
2. **Forcing cover subheadlines to 2–6 words (Rejected):**
   - The user rejected artificially capping the Slide 1 subheadline at 2–6 words. Instead, the prompt follows the competitor's actual flexible subheadline formula (0–10 words across 4 natural modes, or empty).
3. **Touching slides 2+, captions, templates, CSS, or UI during the headline update (Rejected):**
   - The user required changing *only* the Slide 1 cover headline and subheadline generation method.
4. **Removing news cards from the Homepage completely (Rejected):**
   - When discussing how to clean up the noisy default RSS feeds, the user clarified they **still want luxury news cards on the Homepage** (clickable to open in Studio / create a post), but **without** the 30+ built-in noisy feeds—pulling *only* from custom websites added in `Settings → RSS Feeder`.
5. **Modifying existing `POST /api/fetch-article` behavior for Image License Check (Avoided):**
   - Kept `POST /api/fetch-article` untouched and hooked license checking in via a separate `POST /api/license-check` endpoint called asynchronously by the UI.

---

## 3. What We Built & How Each Part Works

### A. Competitor-Style Cover Headline & Subheadline Prompts
- **File modified:** `src/ai-pipeline.js`
- **Functions updated:** `generateWithOpenAI`, `generateWithGemini`, `buildBreakdownPrompt`
- **How it works:**
  - Replaced the old magazine-colon prompt example (`"Jaeger-LeCoultre's Master Control Chronomètre Date: Why It's Winning Second Looks"`) with active newsroom-style curiosity hooks (max 14 words, no magazine-style colons, no invented facts) using 5 competitor patterns:
    1. **Breaking + Specific Detail:** `"[Brand/Person] just [unveiled/opened/launched] [specific or extreme detail]"`
    2. **Number / Time Jump / Superlative:** lead with real prices, carats, years, counts, or extremes
    3. **"This..." Open Loop:** `"This [price/status] [thing] [unexpected perk or action]"`
    4. **Contrast / Transformation:** `"[Brand] turns [unexpected/ordinary/ancient thing] into [luxury item]"`
    5. **Conflict / Tension:** `"[Brand] [major move] as [hidden struggle or rivalry]"`
  - Updated Slide 1 `subheadline` rules (0–10 words, never a generic summary sentence) to pick one of:
    - Context, venue, or credibility (e.g., `"At the 2026 Fashion Awards in London"`)
    - Scarcity or insider detail (e.g., `"Limited to just 24 examples worldwide"`)
    - Short why/how trigger only when the headline creates a direct mystery (e.g., `"Here's why 👉"`, `"Here's how"`)
    - Empty string `""` when the main headline stands strong on its own.
  - JSON output schema and local deterministic fallback were kept unchanged.

---

### B. Custom `Settings → RSS Feeder` & Homepage Filtering
- **Files modified / created:**
  - `src/storage.js`
  - `src/news-finder.js`
  - `src/server.js`
  - `public/index.html`
  - `public/app.js`
  - `tests/rss-feeder.test.js` (new)
- **How it works:**
  1. **No more built-in noisy feeds:**
     - `src/storage.js` (`getDefaultSettings`) now defaults `rssFeeds` to `[]` instead of `DEFAULT_RSS_FEEDS`.
     - `src/news-finder.js` keeps `DEFAULT_RSS_FEEDS` exported so `tests/workflow.test.js` (which asserts `DEFAULT_RSS_FEEDS.length >= 30`) continues to pass.
     - `src/server.js`: `getMergedFeeds()` returns **only** `settings.rssFeeds` (no longer merges `DEFAULT_RSS_FEEDS`), and `GET /api/daily-brief` uses `getMergedFeeds()`.
  2. **Auto-discovery & cache safety (`src/news-finder.js`):**
     - `fetchFeedItems(feeds, options)` returns `[]` immediately when `feeds` is empty and keys `newsCache` by sorted `id:url` signatures (`cacheKey`) so adding/removing feeds never serves stale cached articles.
     - `discoverRssFeed(inputUrl, options)` normalizes bare domains to `https://`, blocks local/private network URLs (`localhost`, `127.0.0.1`, `10.*`, `192.168.*`, `172.16-31.*`, `.local`), checks if the URL is already RSS/Atom XML, or parses HTML `<link rel="alternate" type="application/rss+xml|atom+xml">` and common feed paths (`/feed`, `/feed/`, `/rss`, `/rss.xml`, `/feed.xml`, `/atom.xml`, `/articles.rss`), then validates items via `parseRssXml`.
  3. **API routes (`src/server.js`):**
     - `GET /api/rss-feeds` — returns `{ feeds, buckets }`.
     - `POST /api/rss-feeds` — discovers feed from `{ url, name?, category? }`, deduplicates by URL, saves to `settings.rssFeeds`, and calls `newsFinder.resetNewsCache()`.
     - `DELETE /api/rss-feeds/:id` — removes feed by `id`, saves settings, resets cache.
     - `POST /api/rss-feeds/clear` — clears all `settings.rssFeeds` (`[]`), saves settings, resets cache. (Useful if an existing `data/settings.json` on disk still had the old default feeds saved.)
  4. **UI (`public/index.html`, `public/app.js`):**
     - Added **📡 RSS Feeder** button in `.settings-subnav` directly below **⚡ AI** (`data-stab="rss"`, `#stab-rss`).
     - Added `renderRssFeederList()`, `loadRssFeederSettings()`, `#add-rss-btn`, and `#clear-rss-btn` in `public/app.js`, and added `"rss"` to the settings tab arrays (`["ai", "rss", "apps", "storage", "appearance"]`).
     - Removed the `DUMMY_HOME_NEWS` fallback in `loadHomeNews()` in `public/app.js`; when 0 articles exist, `renderHomeEmptyState()` displays an empty state with an **Open RSS Feeder →** button (`openSettingsTab("rss")`).

---

### C. Image License Check Filter
- **Files created:**
  - `config/license-domains.json`
  - `src/image-metadata.js`
  - `src/license-checker.js`
  - `tests/license-checker.test.js`
- **Files minimally hooked:**
  - `src/server.js`
  - `public/index.html`
  - `public/app.js`
  - `public/styles.css`
- **How it works:**
  1. **Editable domain config (`config/license-domains.json`):**
     - `whitelist.stockFree`: Unsplash, Pexels, Pixabay, Wikimedia Commons.
     - `whitelist.pressRooms`: Ferrari, Porsche, Rolex, Lamborghini, Aston Martin, Bentley, Rolls-Royce, McLaren, Bugatti, LVMH, Hermès, Chanel, Cartier.
     - `redFlags.stockAgencies`: Getty Images, Shutterstock, Alamy, Reuters, AP, Adobe Stock, iStock, 123RF, Dreamstime, Depositphotos, Corbis, Magnum, EPA, AFP, Zuma Press, Imago, Backgrid, Rex Features.
     - `redFlags.majorPublications`: NYTimes, WSJ, FT, Bloomberg, BBC, The Guardian, CNN, Forbes, Vogue, GQ, Vanity Fair, Harper's Bazaar, WWD, Hodinkee, Robb Report, Motor1, Top Gear, Autosport, Motorsport, Tatler, Condé Nast, CN Traveller, Architectural Digest.
  2. **Zero-dependency metadata parser (`src/image-metadata.js`):**
     - `extractImageMetadata(buffer)` parses JPEG `APP1` EXIF (`0x013B` Artist, `0x8298` Copyright), `APP1` XMP (`dc:rights`, `dc:creator`, `photoshop:Credit`, `xmpRights:Marked`), `APP13` IPTC-IIM (`2:80`, `2:110`, `2:116`), and PNG `tEXt`/`iTXt` chunks. Flags `hasCopyrightNotice: true` unless explicitly non-restrictive (`public domain`, `cc0`, `no known copyright`).
  3. **Traffic-light verdict (`src/license-checker.js`):**
     - `checkImageLicense({ imageUrl, sourceUrl, articleUrl, localFilePath, env, fetchImpl, configPath })` evaluates `sourceUrl || imageUrl`:
       - **GREEN**: Whitelisted `stockFree` or `pressRooms` domain. Confirms Wikimedia Commons license via public MediaWiki API (returns **RED** if restricted/all-rights-reserved, **YELLOW** if API fails). Optionally confirms Pexels (`PEXELS_API_KEY`) or Unsplash (`UNSPLASH_ACCESS_KEY`) via API when keys are present (defaults to **YELLOW** if API fails).
       - **RED**: Image host matches `redFlags`, OR `extractImageMetadata()` finds a copyright notice, OR reverse image search finds any URL on `redFlags.stockAgencies` / `redFlags.majorPublications`.
       - **YELLOW**: Source is unknown/unclear, API key is missing, or any API/reverse-search call fails (**never** defaults to GREEN).
     - Reverse search uses **Google Vision Web Detection** (`GOOGLE_VISION_API_KEY`) first and **TinEye** (`TINEYE_API_KEY`) as optional fallback.
  4. **Backend endpoint (`src/server.js`):**
     - `POST /api/license-check` accepts `{ articleUrl, images: [{ url, sourceUrl }] }` (or `{ imageUrl, articleUrl }`), safely resolves `/data/images/...` paths under `storage.IMAGES_DIR` (with path-traversal guard) to read metadata from disk, and returns `{ success: true, data: { results } }`.
  5. **UI (`public/index.html`, `public/app.js`, `public/styles.css`):**
     - `#extracted-images-card` includes `.license-disclaimer-note`: `"This is a risk flag, not legal proof. Green means a trusted source, not a guarantee."`
     - `runLicenseChecksForExtractedImages(articleUrl)` runs right after `POST /api/fetch-article` succeeds, rendering `.extracted-license-badge--green|yellow|red|pending` on each tile in `renderExtractedImagesGrid()`.
- **API keys (add to `.env` in project root):**
  - `GOOGLE_VISION_API_KEY` (Google Cloud Vision Web Detection)
  - `TINEYE_API_KEY` (optional TinEye fallback)
  - `UNSPLASH_ACCESS_KEY`, `PEXELS_API_KEY` (optional extra API confirmation on whitelisted stock domains)

---

## 4. Errors & Issues Encountered and How We Fixed Them

1. **`rg` command not found in Windows PowerShell:**
   - *Error:* `rg : The term 'rg' is not recognized...`
   - *Fix:* Used PowerShell's `Select-String` instead.
2. **Missing `src/hook-lab.js` path assumption:**
   - *Error:* `read_file` on `src/hook-lab.js` returned `file does not exist` (even though `src/server.js` requires `./hook-lab`).
   - *Fix:* Left `./hook-lab` untouched and scoped headline prompt updates strictly to `src/ai-pipeline.js`.
3. **Overlapping `edit_file` targets in `public/app.js`:**
   - *Error:* `edit_file` rejected a batch where edits 3 and 4 overlapped edits 1 and 2.
   - *Fix:* Read lines 3055–3090 of `public/app.js` to get exact non-overlapping targets at the end of `initSettingsPage` and re-applied cleanly.
4. **Target mismatch in `public/styles.css`:**
   - *Error:* `target content not found` due to missing `border-radius` / `line-height` lines in `.extracted-warn-badge`.
   - *Fix:* Read lines 1950–1968 of `public/styles.css` and matched the exact text.
5. **Puppeteer 30s navigation timeout in `tests/category-tag.test.js`:**
   - *Error:* During the first `npm test` run after the prompt edit, `tests/category-tag.test.js` timed out (`Navigation timeout of 30000 ms exceeded`) under parallel suite load (93/94 passed).
   - *Fix:* Re-ran `node --test tests/category-tag.test.js tests/ai-pipeline.test.js` (17/17 passed), confirming it was transient Puppeteer contention. Subsequent full `npm test` runs passed **96/96** (after RSS Feeder) and **103/103** across all 17 suites (after Image License Check).
6. **`git status -s` failed (not a git repo):**
   - *Error:* `fatal: not a git repository (or any of the parent directories): .git`
   - *Verification used instead:* Ran `node --check` on `server.js`, `src/server.js`, `src/license-checker.js`, `src/image-metadata.js`, `src/news-finder.js`, `src/ai-pipeline.js`, and `public/app.js` (`ALL_SYNTAX_OK`) plus full `npm test` (**103/103 passed**).
