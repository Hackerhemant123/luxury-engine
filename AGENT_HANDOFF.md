# Luxury Engine — Agent Handoff & Session Documentation

**Workspace (Active & Up to Date):** `E:\Zane-44\luxury-engine`  
**Outdated Snapshot (Do Not Use Unless Synced):** `D:\instagram-carousels\Zane 44\luxury-engine` (from 2026-11-26; user explicitly rejected syncing for now).  
**Stack:** Node.js (`v24.18.0`, CommonJS), Express 5 (`src/server.js`), JSON persistence in `data/` (`src/storage.js`), Puppeteer `1080×1350` @ `2x` (`2160×2700`) PNG rendering (`src/renderer.js`, `src/templates.js`, `src/carousel.js`), vanilla SPA frontend (`public/index.html`, `public/app.js`, `public/styles.css`, `public/category-snap.js`).

---

## 1. Rules, Preferences & Workflows You Must Follow

1. **Gravitas Engineering Discipline (Installed Skill):**
   - Installed at `E:\Zane-44\luxury-engine\.agents\skills\gravitas\SKILL.md` (verified via `python .agents/skills/gravitas/scripts/doctor.py`).
   - **Core rules:** Read target files, callers, and tests before editing; stay strictly within declared scope; never exact-retry a failed approach without changing strategy/context; never claim completion without fresh test/command output observed after the last edit (`VERDICT: PASS` / `FAIL`); explicitly state anything you could not verify.
2. **Preview = Export Parity:**
   - Whatever the user sees in the Studio preview (`public/app.js` + `public/styles.css`) must render identically in Puppeteer PNG exports (`src/templates.js`, `src/renderer.js`, `src/carousel.js`).
3. **No Unrequested UI Redesigns & No New Features Unless Asked:**
   - Keep existing UI styling and layout conventions.
4. **Carousel Structure Rule:**
   - Slide 1 is always `cover`.
   - The **last slide** of every generated carousel (regardless of `slideCount`, e.g., 3, 4, 5, ..., 10) **must always** be `type: "cta"`.
   - Non-cover slides must never inherit the default cover placeholder headline (`"Gal Gadot's Malibu Penthouse Hits Market at $8.8M"`).
5. **7-Part Instagram Caption Template (Mandatory):**
   - Every generated caption (AI and local fallback) must follow the user's 7-paragraph structure (no section headers or `[brackets]`), followed by `#TrillionairesMensClub` + category hashtags + attribution lines:
     1. **Hook Line (The Reveal)**
     2. **Visual Description (What People Are Seeing)**
     3. **Deeper Meaning (The Story Behind It)**
     4. **Who + When (The Announcement)**
     5. **Confidence Statement (Subtle Flex)**
     6. **Collab or Partnership / Industry Impact**
     7. **Closing (Cultural + Competitive Statement)**
   - **Auto-captioning:** Captions must be generated automatically whenever a carousel is created (Story Breakdown, Split Story, or Build Listicle) — not only via manual button click.
6. **Attribution & Credits:**
   - Extract and display **"Who took this photo?"** (photographer / image source) per image, plus the **article author** and **publication/source**.
   - Credit both the article author/publication and distinct image photographer in captions.
7. **Secrets & Safety:**
   - Never log API keys or secrets (OpenRouter/OpenAI/Gemini, Instagram, Buffer, Cloudinary) to the console, and never expose unmasked secrets in `GET /api/settings`.
   - Do not install large downloads or run admin-level actions without asking first.

---

## 2. What Was Audited, Built & How Each Part Works

### A. Initial Audit & Control Fixes
- **`#regenerate-slide-btn`** (`public/app.js`): Was defined in `els` with no click handler. Now calls `POST /api/story-breakdown/regenerate-slide` with `{ input, slideIndex, slide }`, merges the regenerated slide into `appState.slides[appState.activeSlideIndex]`, and refreshes controls/preview.
- **`#collage-upload-btn` & `#collage-files-input`** (`public/app.js`): Had no handlers. Now opens the file picker, reads up to 4 images, persists them via `persistUploadedImage()`, stores them in `currentSlide().collageImages`, and updates preview.
- **`#source-credit-toggle`** (`public/app.js`): Had no `change` listener. Now updates `appState.showSourceCredit` and `slide.showSourceCredit` across all slides.
- **Bare-domain URLs in Paste Article Link** (`src/article-fetcher.js`): `validatePublicUrl()` now prepends `https://` to bare domains without a scheme (e.g., `robbreport.com/...`) while still rejecting invalid and local/private URLs.
- **Unfixed minor note:** `favicon.ico` returns `404` in browser console because no `public/favicon.ico` exists.

### B. Circle Image Drag & Drop (`public/index.html`, `public/app.js`)
- `bindDropzone()` in `public/app.js` now accepts:
  - Dropped local image files (`e.dataTransfer.files[0]`)
  - Dragged images from the Extracted Images panel (`application/x-luxury-image` or `text/uri-list`)
  - Click-to-choose file input fallback (`#active-circle-file-input`)
- `syncCircleEditor()` updates `#active-circle-thumb` preview and toggles `#active-circle-remove-btn` (`✕ Remove Circle Image`), which clears `image` and `show = false` on the active circle.

### C. Image & Dotted Curved Arrow Positioning (`public/index.html`, `public/styles.css`, `public/app.js`, `src/carousel.js`)
- Added `focalStyleForSlide(s)` in `public/app.js` and matching `focalCss` (`object-position`, `transform: scale(...)`, `transform-origin`) in `src/carousel.js` for `text-framed`, `text-fullbleed`, `photo-text`, `photo-caption`, `split-caption`, `listicle-item`, `fact-box`, `quote`, and `cta`.
- `bindDragPosition()` now supports:
  - Cover slides (`els.pvMediaLayer`)
  - Non-cover carousel slides (`els.pvCarouselView`)
  - Hand-drawn dotted curved arrow (`els.pvArrowSvg`, with `e.stopPropagation()` and `#pv-arrow-svg { cursor: move; pointer-events: auto; z-index: 15; }` in `public/styles.css`)
- Added 4-way nudge buttons (`#img-nudge-up/down/left/right` — `2%` step, `10%` with `Shift`), `#img-pos-readout`, and `#img-pos-reset` (`imageX: 50, imageY: 50, imageZoom: 100`) in `public/index.html`.
- Raised `#arrow-x` and `#arrow-y` range `max` from `88` to `100` in `public/index.html`.

### D. Free-Moving Category Tag (`public/category-snap.js`, `public/app.js`, `src/templates.js`)
- Exported `clampCategoryToCanvas(xPct, yPct, tpl, tagW, tagH)` in `public/category-snap.js` (bounds = full slide `0..W-tagW`, `0..H-tagH`).
- Updated `snapCategoryPosition()` in `public/category-snap.js` and `updatePreview()` in `public/app.js` to use `clampCategoryToCanvas` instead of `clampCategoryPosition` (so the Safe Zone toggle is a dotted visual guide only and never blocks/clamps dragging).
- Raised `categoryX` / `categoryY` clamp max in `src/templates.js` from `95` to `98`.

### E. Gradient Opacity Slider (`public/index.html`, `public/app.js`, `src/templates.js`, `src/renderer.js`, `src/carousel.js`)
- Added `gradientOpacity: 100` default to `createDefaultSlide()` and `#gradient-opacity` (`0–100`) slider in `public/index.html`.
- Applied `opacity` in `updateScrim()` (`#pv-scrim`), non-cover slide scrims in `renderCarouselInnerPreview()` (`public/app.js`), `src/templates.js` (`.scrim`), `src/renderer.js` (forwarded `gradientOpacity` in both destructuring blocks), and `src/carousel.js`.

### F. "Post to Buffer" Cloud Scheduling + Cloudinary (`src/buffer.js`, `src/storage.js`, `src/ready-posts.js`, `src/server.js`, `public/index.html`, `public/app.js`)
- **Cloudinary (`src/buffer.js` → `uploadImageToCloudinary`):** Uploads local PNG slides from `output/ready/<postId>/` to `https://api.cloudinary.com/v1_1/<cloudName>/image/upload` using SHA-1 signed upload (`apiKey` + `apiSecret`) or unsigned `uploadPreset`, returning public `https://` `secure_url`s.
- **Buffer GraphQL API (`src/buffer.js` → `bufferGraphQL`, `createBufferService`):**
  - Endpoint: `https://api.buffer.com` with `Authorization: Bearer <apiKey>`.
  - `listChannels()` queries `account { organizations { id name } }` and `channels(input: { organizationId })`, sorting Instagram channels first.
  - `toUtcIsoFromKolkata(dateStr, timeStr)` converts `YYYY-MM-DD` + `HH:mm` in `Asia/Kolkata` (`+05:30`) to UTC ISO-8601.
  - `scheduleReadyPost()` uploads slides to Cloudinary, executes `createPost` mutation (`mode: "customScheduled"`, `schedulingType: "automatic"`, `dueAt`, `assets: { images: [{ url }] }`, `metadata: { instagram: { type: "post", shouldShareToFeed: true } }`), handles `MutationError` with clear error messages, and updates the post via `readyPostsService.patchPost()`.
- **Settings Persistence (`src/storage.js`, `src/server.js`):**
  - Added `buffer: { apiKey }` and `cloudinary: { cloudName, apiKey, apiSecret, uploadPreset }` to `getDefaultSettings()`, `getSettings()`, `saveSettings()`.
  - Masked in `sanitizeSettingsForClient()` and preserved on re-save if masked (`isMaskedSecret`).
- **Routes (`src/server.js`):** `POST /api/buffer/test`, `GET /api/buffer/channels`, `POST /api/buffer/schedule`.
- **Ready To Post (`src/ready-posts.js`, `public/index.html`, `public/app.js`):**
  - Added `"buffer-scheduled"` to `VALID_STATUSES` in `src/ready-posts.js` (with `bufferPostId` and `bufferScheduledAt`), displayed as `"Scheduled in Buffer · <date/time>"`.
  - Added `#buffer-modal` (channel dropdown, `Asia/Kolkata` date/time pickers, editable caption, retryable `#buffer-modal-error`).

### G. Carousel Last-Slide CTA, Dual Credits & Auto-Caption (`src/article-fetcher.js`, `src/ai-pipeline.js`, `public/index.html`, `public/styles.css`, `public/app.js`)
- **`src/article-fetcher.js`:**
  - `extractImageCreditFromElement` + `cleanCreditText` extract per-image photographer/source `credit` from `data-credit` / `data-attribution` / `data-photographer`, `<figure>` / `<figcaption>`, and agency patterns; preserved through `downloadSingleImageCandidate` and `downloadAndFilterImages`.
  - `extractArticleAuthor` extracts `author` from Readability `byline`, JSON-LD `author`, and meta/author tags.
- **`src/ai-pipeline.js`:**
  - `buildBreakdownPrompt`: fixed `Slide 4..${count - 1}` so it only appears when `count > 4`.
  - `generateStoryBreakdown`: enforces Slide 1 = `cover` and last slide = `cta` regardless of `slideCount`.
  - `generateCaption`: accepts `author` / `articleAuthor`, deduplicates `credits`, appends `Image:`, `Author:` (when distinct from `sourceName`), and `Source:`, and formats the 7-part Instagram Caption Template.
- **`public/app.js` & `public/index.html`:**
  - `createDefaultSlide()` only uses the Gal Gadot placeholder on `cover` slides.
  - Extracted Images tiles show `"Who took this photo?: <credit>"` (`.extracted-credit-bar`); `#image-credit-input` labeled `"Who took this photo? (Photographer / Image Source)"`.
  - `assignImageToSlide()` and `fetchArticleBtn` auto-populate `imageCredit`, `showImageCredit`, and `appState.articleAuthor`.
  - `generateAndSetCaption()` runs automatically at the end of `runBreakdown()`, `splitStoryBtn`, and `buildListicleBtn`.

---

## 3. Errors Encountered & How We Fixed Them

| Error / Issue | Root Cause | Fix |
| :--- | :--- | :--- |
| `e:\Zane-44\luxury-engine: no such directory` | Project lives on detachable USB/external drive `E:`; drive was disconnected. | Reconnected `E:` drive. |
| Arrow drag did not move `#pv-arrow-svg` in Puppeteer | `.pv-arrow-svg` had `z-index: 8` under overlays / viewport scroll offset. | Set `#pv-arrow-svg { cursor: move; pointer-events: auto; z-index: 15; }` in `public/styles.css`. |
| Category tag snapped back into 1:1 safe zone when dragged to top/bottom | `updatePreview()` in `public/app.js` still called `CategorySnap.clampCategoryPosition()` on every redraw. | Exported `clampCategoryToCanvas` in `public/category-snap.js` and switched `updatePreview()` to use it. |
| `readyPostsService.getPost is not a function` in `src/buffer.js` | `src/ready-posts.js` exports `getById` and `readyDir`, not `getPost` / `getPostDir`. | Updated `src/buffer.js` to use `readyPostsService.getById(postId)` and `path.join(readyPostsService.readyDir, postId)`. |
| Last slide was `photo-caption` instead of `cta` for `slideCount = 4`, showing `"Gal Gadot's..."` | `buildBreakdownPrompt` had `Slide 4..3`, `generateStoryBreakdown` didn't force last slide `cta`, and `createDefaultSlide` defaulted non-cover `headline`. | Fixed prompt range (`count > 4`), enforced last slide `type: "cta"` in `src/ai-pipeline.js`, and cleared default `headline`/`bodyText` for non-cover slides in `public/app.js`. |
| `SyntaxError: Unexpected token '}'` in `public/app.js` | Extra `}` left in `assignImageToSlide()` during edit. | Caught with `node --check public/app.js` and removed the extra brace. |

---

## 4. What the User Rejected or Left Uninstalled

1. **Syncing `E:\` to `D:\`:** Rejected ("Not now.").
2. **Paperclip (`github.com/paperclipai/paperclip`):** Evaluated and **not installed**. Hardware benchmark on this laptop (`Intel Core i5-5300U` 2 cores/4 threads, `8 GB RAM` with `~885 MB` free, `11.9 GB` free on `C:`, Windows 10 Pro, Node `v24.18.0`, WSL2 kernel missing) showed:
   - Existing `localhost:3000` idle: `102.6 MB` RAM.
   - 1× 5-slide `1080×1350 @2x` carousel: `40.2 s` (`~8.0 s/slide`), `400.6 MB` peak RAM (`306.8 MB` Chrome + `93.8 MB` Node), `48%` CPU.
   - 3× carousels back-to-back: `188.8 s` total, `412.3 MB` peak RAM, **100% CPU**, and **all 3 failed/timed out** under CPU/RAM pressure.
   - Verdict: Paperclip + Puppeteer + 3 channels is **Not recommended** on 8 GB RAM; requires 16 GB DDR3L upgrade (currently 1× 8 GB DDR3-1600 in `ChannelA-DIMM0`) or a cloud VPS (e.g., Oracle Free Tier).
3. **Installed Instagram Skills (`C:\Users\Zane 44\.claude\skills\`):** Two skill packs exist (`ig-*` suite and `Ootto` suite), **not yet** copied to `.agents\skills\` or wired into `src/ai-pipeline.js`.
4. **Full Auto-Pilot Loop & Google Gen AI SDK (`@google/genai`):** Discussed (including `~ $0.003`/carousel Flash pricing), **not yet** implemented.

---

## 5. Tests Added & Verification State

- **`tests/buffer.test.js` (new):** `Asia/Kolkata` → UTC conversion, Cloudinary + Buffer GraphQL scheduling flow (mocked `fetchImpl`), `/api/settings` secret masking & persistence.
- **`tests/article-fetcher.test.js`:** Added tests for bare-domain `validatePublicUrl` normalization and distinct `author` + per-image `credit` extraction.
- **`tests/ai-pipeline.test.js`:** Added tests for `slideCount = 4` last-slide `cta` enforcement, dual `Author:` + `Image:` + `Source:` credits, and 7-paragraph caption structure.
- **`tests/category-tag.test.js`:** Added test confirming out-of-safe-zone positions are not clamped.
- **`tests/templates.test.js`:** Added test for `gradientOpacity`.
- **Last full `npm test` run (80 / 80 passing across 12 suites)** ran before the final `public/app.js` / `public/category-snap.js` safe-zone clamp fix; after that final edit, `node --test tests/category-tag.test.js` (4 / 4 passing) and `node --test tests/ai-pipeline.test.js` (13 / 13 passing) plus Puppeteer drag/auto-caption checks passed.
- **User action still required for live Buffer scheduling:** Enter Cloudinary credentials and Buffer API key in **Settings → Connected apps**.
