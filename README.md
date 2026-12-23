# Luxury Engine

Local Node.js, Express 5, and vanilla HTML/CSS/JS app that turns luxury news into `1080×1350` (4:5) editorial graphics and Instagram carousels, rendered as `2x` (`2160×2700`) or `3x` (`3240×4050`) PNGs via HTML+CSS in headless Chrome (Puppeteer).

---

## 1. What the App Does

Luxury Engine fetches luxury news from custom RSS feeds, extracts article text and images, checks image license risk, generates AI-structured carousel slides and captions, lets you refine layouts in a Canva-style Studio editor, and publishes or schedules finished carousels to Instagram via **Buffer + Cloudinary** or the **Meta Graph API**.

---

## 2. Features

- **Custom RSS Feeder:** User-configured RSS/Atom feeds in **Settings → RSS Feeder** with `Auto` per-article categorization across 11 buckets (`Watches`, `Cars`, `FORMULA 1`, `Hotels`, `Fashion`, `Industry`, `Celebs`, `Jewellery`, `Real Estate & Yachts`, `Founders`, `Trending`).
- **Article & Media Extraction:** Readability + jsdom extraction, HTML entity decoding, author and photographer credit detection, `>= 600px` image deduplication into `data/images/`, `< 1080px` resolution warnings, and traffic-light (`GREEN`/`YELLOW`/`RED`) license risk checks.
- **AI Breakdown & Captioning:** OpenRouter, OpenAI, or Gemini integration with deterministic local fallback; enforces Slide 1 `cover`, final `cta` slide, and 7-paragraph copyright-safe Instagram captions.
- **Canva-Style Studio Editor:** Shared `CoverTemplate` (`src/cover-template.js` + `src/cover-constants.js`) for 1:1 preview-to-export parity, top contextual toolbar, selection bounding boxes, floating quick-action pill (`Lock`, `Reset`, `Align`, `Hide`), hover-only image-nudge arrows, draggable category tag, up to 3 circular insets, and custom brand logo controls.
- **Ready To Post & Scheduling:** Saves rendered slides to `output/ready/<postId>/`, exports ZIP bundles (`slides` + `caption.txt`), schedules via **Buffer + Cloudinary** (`Asia/Kolkata`), or publishes directly via Meta Graph API + 30s background scheduler.
- **Startup Preflight Check:** Verifies Chrome/Puppeteer, writable storage, AI key, Buffer, Cloudinary, and Instagram status on boot and page load.

---

## 3. Setup (Windows & Linux)

**Prerequisites:** Node.js `>= 20.12` (required for `process.loadEnvFile`) and Chrome/Chromium.

### Windows
```powershell
npm install
Copy-Item .env.example .env
# Fill in your keys in .env (or configure them in Settings)
```
- Optional launcher: [Luxury-Engine.bat](Luxury-Engine.bat) starts `npm start`, optionally starts `ngrok` if `NGROK_URL` is set in `.env`, and opens `http://localhost:3000`.

### Linux
```bash
npm install
cp .env.example .env
# Fill in your keys in .env
```
- Ensure Chromium/Google Chrome and required shared libraries + fonts are installed (e.g., `libnss3`, `libatk-bridge2.0-0`, `libgbm1`, `libasound2`, `fonts-liberation`).
- If Puppeteer's bundled browser is not used, set `PUPPETEER_EXECUTABLE_PATH` (e.g., `/usr/bin/chromium` or `/usr/bin/google-chrome`).
- Ignore `Luxury-Engine.bat` on Linux.

---

## 4. Environment Variables

Variable names from `.env.example` (no secret values):

| Variable | Purpose |
| :--- | :--- |
| `PORT` | HTTP server port (defaults to `3000`) |
| `OPENROUTER_API_KEY` | OpenRouter API key |
| `OPENROUTER_BASE_URL` | OpenRouter-compatible API base URL |
| `OPENROUTER_MODEL` | Model ID (e.g., `openrouter/free`) |
| `OPENAI_API_KEY` | OpenAI API key |
| `GEMINI_API_KEY` | Google Gemini API key |
| `BUFFER_API_KEY` | Buffer GraphQL API bearer token |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for Buffer slide uploads |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `PUPPETEER_EXECUTABLE_PATH` | Optional path to Chrome/Chromium binary |
| `EXPORT_SCALE_FACTOR` | Optional default PNG scale (`2` or `3`) |
| `GOOGLE_VISION_API_KEY` | Optional reverse image search for license checks |
| `TINEYE_API_KEY` | Optional fallback reverse image search |
| `UNSPLASH_ACCESS_KEY` | Optional Unsplash license confirmation |
| `PEXELS_API_KEY` | Optional Pexels license confirmation |
| `NGROK_URL` | Optional tunnel URL used only by `Luxury-Engine.bat` |

---

## 5. How to Run and Test

Scripts from `package.json`:

- **Start the server:**
  ```bash
  npm start
  ```
  Runs `node server.js` at `http://localhost:3000` (or `PORT`), logs `[Preflight Check]`, and starts the 30s scheduler and 12h Instagram token refresh.
- **Run all tests:**
  ```bash
  npm test
  ```
  Runs `node --test tests/*.test.js` (some tests launch headless Chrome).
- **Run a single test file:**
  ```bash
  node --test tests/templates.test.js
  ```
- **One-off CLI render:**
  ```bash
  node render.js <main_image> <circle_image> "<headline>" [template]
  ```

---

## 6. Buffer and Cloudinary Posting Flow

Buffer scheduling works **without `ngrok`** or a public server URL:

1. Render a graphic or carousel in **Studio** — slides are saved to `output/ready/<postId>/` and registered in **Ready To Post**.
2. Click **Schedule in Buffer** on a Ready To Post card and pick a channel, date, and time in `Asia/Kolkata` (IST; past times are blocked).
3. `src/buffer.js` uploads each local PNG slide to **Cloudinary** (`https://api.cloudinary.com/v1_1/<cloudName>/image/upload`) to obtain public `https://` `secure_url`s.
4. `src/buffer.js` sends those URLs and the caption to **Buffer's GraphQL API** (`https://api.buffer.com`) via `createPost` (`mode: "customScheduled"`, `schedulingType: "automatic"`) and marks the post `buffer-scheduled`.

---

## 7. Deploying on a Linux Server

- **Runtime & Hardware:** Use Node.js `>= 20.12`, `>= 2 vCPUs`, and `>= 2–4 GB RAM` (a single 5-slide `2x` carousel uses ~400 MB peak RAM across Chrome + Node).
- **Process & Storage:** Run `npm start` under `systemd` or `pm2` and ensure `data/`, `outputs/`, and `output/` are writable.
- **HTTPS Reverse Proxy (for Direct Meta Graph API):** Buffer + Cloudinary only need outbound HTTPS. If you also use Direct Meta Graph API OAuth/publishing, put **Nginx** or **Caddy** with TLS in front of `127.0.0.1:3000` and set `instagram.publicBaseUrl` to your `https://` domain.
- **Security Warning — No Login / Auth Middleware:** Luxury Engine has **no built-in authentication**. Do **not** expose port `3000` directly to the public internet. Place it behind a VPN, firewall IP allowlist, or reverse-proxy Basic Auth (allowing only `/oauth/instagram/callback` and `/ready-files/` if needed by Meta).

---

## 8. Folder Structure

```text
luxury-engine/
├── server.js                 # Production entrypoint (loads .env, starts scheduler & HTTP server)
├── render.js                 # One-off CLI PNG renderer
├── package.json              # Scripts (npm start, npm test) & dependencies
├── .env.example              # Environment variable names (no values)
├── src/                      # Backend modules (server.js test seam, renderer, templates, AI, Buffer, IG)
├── public/                   # Vanilla SPA frontend (index.html, app.js, styles.css, category-snap.js)
├── config/                   # Editable config (license-domains.json)
├── docs/                     # Cover rulebook & session handoff docs
├── tests/                    # node:test suites (tests/*.test.js)
├── assets/                   # Brand logos and static assets
├── data/                     # Gitignored runtime JSON state & extracted images
├── outputs/                  # Gitignored Studio PNG/ZIP renders (/outputs)
└── output/                   # Gitignored Ready To Post slide folders (/ready-files)
```
