const fs = require("fs");
const path = require("path");
const defaultStorage = require("./storage");
const defaultRenderer = require("./renderer");

const ROOT_DIR = path.resolve(__dirname, "..");

/**
 * Runs a fast, non-destructive preflight diagnostic across all Luxury Engine dependencies.
 * Never returns raw API keys or secrets.
 */
async function runPreflight(deps = {}) {
  const store = deps.storage || defaultStorage;
  const renderer = deps.renderer || defaultRenderer;
  const bufferService = deps.bufferService;
  const settings = store.getSettings ? store.getSettings() : {};
  const checks = [];

  // 1. Chrome / Puppeteer executable check
  let chromePath = "";
  try {
    chromePath = typeof renderer.resolveExecutablePath === "function" ? renderer.resolveExecutablePath() || "" : "";
  } catch {
    chromePath = "";
  }
  checks.push({
    id: "chrome",
    label: "Chrome Renderer",
    status: chromePath ? "ok" : "error",
    detail: chromePath ? "Headless browser ready for PNG export" : "Chrome/Edge not found (set PUPPETEER_EXECUTABLE_PATH)",
  });

  // 2. Storage & output directories check
  const requiredDirs = [
    path.join(ROOT_DIR, "data"),
    path.join(ROOT_DIR, "outputs"),
    path.join(ROOT_DIR, "output", "ready"),
  ];
  let storageOk = true;
  let storageErr = "";
  for (const dir of requiredDirs) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.accessSync(dir, fs.constants.W_OK);
    } catch (err) {
      storageOk = false;
      storageErr = err.message || `Cannot write to ${dir}`;
      break;
    }
  }
  checks.push({
    id: "storage",
    label: "Local Storage & Outputs",
    status: storageOk ? "ok" : "error",
    detail: storageOk ? "data/, outputs/, and output/ready/ are writable" : storageErr,
  });

  // 3. AI provider check
  const aiCfg = settings.aiConfig || {};
  const hasAiKey = Boolean(
    aiCfg.apiKey ||
    process.env.OPENROUTER_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.GEMINI_API_KEY
  );
  const aiProvider = aiCfg.provider || (process.env.OPENROUTER_API_KEY ? "openrouter" : process.env.OPENAI_API_KEY ? "openai" : process.env.GEMINI_API_KEY ? "gemini" : "none");
  checks.push({
    id: "ai",
    label: "AI Copy & Story Generator",
    status: hasAiKey ? "ok" : "warn",
    detail: hasAiKey
      ? `Configured (${aiProvider})`
      : "No AI key configured — running in deterministic fallback mode",
  });

  // 4. Buffer check (live connection test when key is present)
  const bufferKey = settings.buffer?.apiKey || "";
  if (!bufferKey) {
    checks.push({
      id: "buffer",
      label: "Buffer Scheduling",
      status: "warn",
      detail: "Buffer API key not configured in Settings",
    });
  } else if (bufferService && typeof bufferService.testConnection === "function") {
    try {
      const res = await bufferService.testConnection();
      if (res.instagramCount > 0) {
        checks.push({
          id: "buffer",
          label: "Buffer Scheduling",
          status: "ok",
          detail: `Connected (${res.instagramCount} Instagram channel${res.instagramCount === 1 ? "" : "s"})`,
        });
      } else {
        checks.push({
          id: "buffer",
          label: "Buffer Scheduling",
          status: "error",
          detail: "Buffer connected, but no Instagram channel found",
        });
      }
    } catch (err) {
      checks.push({
        id: "buffer",
        label: "Buffer Scheduling",
        status: "error",
        detail: err.message || "Buffer connection failed",
      });
    }
  } else {
    checks.push({
      id: "buffer",
      label: "Buffer Scheduling",
      status: "ok",
      detail: "Buffer API key configured",
    });
  }

  // 5. Cloudinary check (required if Buffer is configured)
  const cld = settings.cloudinary || {};
  const hasCld = Boolean(cld.cloudName && cld.apiKey && cld.apiSecret);
  checks.push({
    id: "cloudinary",
    label: "Cloudinary Image Host",
    status: hasCld ? "ok" : bufferKey ? "error" : "warn",
    detail: hasCld
      ? `Configured (${cld.cloudName})`
      : bufferKey
        ? "Missing Cloudinary credentials (required for Buffer uploads)"
        : "Not configured (needed if you use Buffer)",
  });

  // 6. Instagram Direct check
  const ig = settings.instagram || {};
  if (!ig.accessToken) {
    checks.push({
      id: "instagram",
      label: "Instagram Direct API",
      status: "warn",
      detail: "Not connected (optional if scheduling via Buffer)",
    });
  } else {
    const expired = ig.tokenExpiresAt && new Date(ig.tokenExpiresAt).getTime() <= Date.now();
    const hasPublicUrl = Boolean(ig.publicBaseUrl && /^https:\/\//i.test(ig.publicBaseUrl));
    if (expired) {
      checks.push({
        id: "instagram",
        label: "Instagram Direct API",
        status: "error",
        detail: "Instagram access token has expired — reconnect in Settings",
      });
    } else if (!hasPublicUrl) {
      checks.push({
        id: "instagram",
        label: "Instagram Direct API",
        status: "warn",
        detail: `Connected as @${ig.username || ig.userId || "Instagram"}, but HTTPS Public Base URL is missing`,
      });
    } else {
      checks.push({
        id: "instagram",
        label: "Instagram Direct API",
        status: "ok",
        detail: `Connected as @${ig.username || ig.userId || "Instagram"}`,
      });
    }
  }

  const errorCount = checks.filter((c) => c.status === "error").length;
  const warnCount = checks.filter((c) => c.status === "warn").length;
  const overall = errorCount > 0 ? "error" : warnCount > 0 ? "warn" : "ok";

  return {
    checkedAt: new Date().toISOString(),
    overall,
    errorCount,
    warnCount,
    checks,
  };
}

module.exports = { runPreflight };
