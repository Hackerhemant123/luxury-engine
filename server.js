const fs = require("fs");
const path = require("path");
if (fs.existsSync(path.join(__dirname, ".env")) && typeof process.loadEnvFile === "function") {
  process.loadEnvFile(path.join(__dirname, ".env"));
}
const { createApp } = require("./src/server");
const { getSettings, applyBootAiSettings } = require("./src/storage");
const { createScheduler } = require("./src/scheduler");
const { runPreflight } = require("./src/preflight");

const bootSettings = getSettings();
applyBootAiSettings(bootSettings);

const PORT = Number(process.env.PORT) || 3000;
const app = createApp();

app.locals.instagramService.refreshTokenIfNeeded().catch(() => {});
const refreshTimer = setInterval(() => {
  app.locals.instagramService.refreshTokenIfNeeded().catch(() => {});
}, 12 * 60 * 60 * 1000);
if (typeof refreshTimer.unref === "function") refreshTimer.unref();

const scheduler = createScheduler({
  readyPostsService: app.locals.readyPostsService,
  instagramService: app.locals.instagramService,
});
scheduler.start();

app.listen(PORT, () => {
  console.log(`Luxury Engine running at http://localhost:${PORT}`);
  runPreflight({ bufferService: app.locals.bufferService })
    .then((report) => {
      console.log("\n[Preflight Check]");
      for (const c of report.checks) {
        const icon = c.status === "ok" ? "OK  " : c.status === "warn" ? "WARN" : "ERR ";
        console.log(`  [${icon}] ${c.label}: ${c.detail}`);
      }
      console.log("");
    })
    .catch((err) => {
      console.warn(`[Preflight Check] failed: ${err.message}`);
    });
});
