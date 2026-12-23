# Luxury Engine

Local Node/Express + vanilla-JS app that turns luxury news into editorial graphics and carousels, then publishes/schedules them to Instagram. Images are HTML+CSS screenshotted in headless Chrome, not drawn with a canvas library.

## Commands

- `npm start` — boots at `http://localhost:3000` (`PORT` overrides). Also starts the 30 s publish scheduler and Instagram token refresh.
- `node render.js <main_image> <circle_image> "<headline>" [template]` — one-off PNG render; prints the output path.
- `npm test` — full suite (~35 s). Two tests launch headless Chrome.
- `node --test tests/templates.test.js` — single file. Add `--test-name-pattern "roundup"` to filter.
- No lint, typecheck, formatter, codegen, or frontend build. `public/` is served as-is; don't introduce a bundler step.

## Architecture

- `server.js` is production bootstrap only: loads `.env`, applies saved AI settings, starts the scheduler and token refresh. `src/server.js` exports `createApp()` and does not listen — that is the test seam. Requiring `server.js` in a test would start timers and bind a port.
- Server modules: `renderer.js` Puppeteer screenshots, `templates.js` 9 built-in templates (HTML/CSS string builders), `carousel.js` 11 slide types + ZIP writer, `article-fetcher.js` Readability/Puppeteer extraction, `ai-pipeline.js` provider adapter + deterministic fallback, `instagram.js` OAuth/publish, `ready-posts.js` draft store/routes, `scheduler.js` due-post publisher, `storage.js` JSON persistence, `news-finder.js` RSS/daily brief, `analytics.js` content mix.
- Two similarly named output dirs: `outputs/` is rendered PNGs/ZIPs served at `/outputs`; `output/ready/<postId>/` holds slides copied for a ready post, served at `/ready-files`. Don't mix them.
- Frontend is one vanilla SPA: page sections `#page-*` in `public/index.html`, all behavior in the ~150 KB `public/app.js`, preview markup/styles `pv-*` and `tpl-*` in `styles.css`. The Studio preview is a separate implementation from the server templates — a layout change usually needs edits in both `src/templates.js` and `public/app.js`/`styles.css`.
- `tests/templates.test.js` and `tests/server.test.js` assert exactly 9 templates and their IDs. Adding/removing a template requires updating those assertions.
- `normalizeImageSrc` accepts images as data URLs, `/data/images/...`, `/assets/logos/...`, `/flags/...`, `/outputs/...` URLs, http(s) URLs, filesystem paths, or raw base64.

## Config and gotchas

- AI precedence: `data/settings.json` `aiConfig` > env (`OPENROUTER_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`). Model and base URL for every provider are carried in `OPENROUTER_MODEL` / `OPENROUTER_BASE_URL`. A missing key is not an error: it falls back to deterministic local SVG/headline generation, which tests depend on.
- `.env` loads only through `process.loadEnvFile` (Node ≥20.12); older Node silently ignores it. `data/settings.json` and `.env` are gitignored and hold real secrets. API keys saved through the UI are also written back into `.env`.
- Instagram publishing needs `instagram.publicBaseUrl` to be a public HTTPS URL Meta can fetch; local dev uses ngrok. `Luxury-Engine.bat` hardcodes an absolute `E:\Zane-44\...` path and one ngrok domain — update both when reusing it.
- Scheduler: 30 s tick, publishes `scheduled` ready posts, and marks posts more than 15 min overdue as `missed` instead of posting.
- There is no auth middleware, and the app is routinely exposed through ngrok. Treat every route as public: don't add unauthenticated destructive/file-system endpoints or log secrets.
- Persistence is JSON files under `data/` with atomic writes; images live in `data/images/`, logos in `assets/logos/`. Tests using default storage touch the real `data/settings.json`; pass a temp `storage` to `createApp` for anything that writes.

## Tests

- `node:test` + `node:assert/strict`; no Jest/Mocha.
- Test HTTP behavior through `createApp({ renderer, aiPipeline, articleFetcher, storage, instagramService, readyPostsService })` with mocks (see `tests/server.test.js`, `tests/instagram.test.js`). Use temp dirs for filesystem fixtures.
- Only `tests/*.test.js` files run.
- Puppeteer resolution order: bundled browser, then `PUPPETEER_EXECUTABLE_PATH`, then common system Chrome/Edge paths. Keep that fallback working.

## Ignore

- `.agents/` is a generated third-party ECC install of generic rules/subagents (many TypeScript/React). It is not this repo's conventions.
