const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { DEFAULT_CATEGORY_PRESETS } = require("./presets");
const { DEFAULT_TARGET_MIX } = require("./analytics");

const ROOT_DIR = path.resolve(__dirname, "..");
const DATA_DIR = path.join(ROOT_DIR, "data");
const IMAGES_DIR = path.join(DATA_DIR, "images");
const LOGOS_DIR = path.join(ROOT_DIR, "assets", "logos");

const SETTINGS_PATH = path.join(DATA_DIR, "settings.json");
const HISTORY_PATH = path.join(DATA_DIR, "history.json");
const QUEUE_PATH = path.join(DATA_DIR, "queue.json");
const CUSTOM_TEMPLATES_PATH = path.join(DATA_DIR, "templates.json");
const DAILY_BRIEF_PATH = path.join(DATA_DIR, "daily-brief.json");
const READY_POSTS_PATH = path.join(DATA_DIR, "ready-posts.json");

function ensureDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
  fs.mkdirSync(LOGOS_DIR, { recursive: true });
}

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  ensureDirs();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

function writeJsonAtomic(filePath, data) {
  ensureDirs();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpPath, filePath);
}

function getDefaultSettings() {
  return {
    brandText: "trillionairesmensclub",
    brandHandle: "@trillionairesmensclub",
    categoryPresets: DEFAULT_CATEGORY_PRESETS,
    targetMix: DEFAULT_TARGET_MIX,
    rssFeeds: [],
    recentLibrary: [],
    favoriteLibrary: [],
    appearance: { theme: "light", accent: "orange" },
    aiConfig: {
      provider: "openrouter",
      apiKey: "",
      model: "openai/gpt-4o-mini",
      baseUrl: "https://openrouter.ai/api/v1",
      callsToday: 0,
    },
    instagram: {
      appId: "",
      appSecret: "",
      publicBaseUrl: "",
      userId: "",
      username: "",
      accessToken: "",
      expiresAt: "",
    },
    buffer: {
      apiKey: "",
    },
    cloudinary: {
      cloudName: "",
      apiKey: "",
      apiSecret: "",
      uploadPreset: "",
    },
    hookLab: {
      enabled: false,
      minScore: 70,
      mode: "review",
    },
  };
}

function ensureSettingsFile(filePath = SETTINGS_PATH) {
  if (!fs.existsSync(filePath)) {
    writeJsonAtomic(filePath, getDefaultSettings());
  }
}

function getSettings(filePath = SETTINGS_PATH) {
  ensureSettingsFile(filePath);
  const defaults = getDefaultSettings();
  const saved = readJson(filePath, {});
  return {
    ...defaults,
    ...saved,
    appearance: { ...defaults.appearance, ...(saved.appearance || {}) },
    aiConfig: { ...defaults.aiConfig, ...(saved.aiConfig || {}) },
    instagram: { ...defaults.instagram, ...(saved.instagram || {}) },
    buffer: { ...defaults.buffer, ...(saved.buffer || {}) },
    cloudinary: { ...defaults.cloudinary, ...(saved.cloudinary || {}) },
    hookLab: { ...defaults.hookLab, ...(saved.hookLab || {}) },
  };
}

function applyBootAiSettings(settings, env = process.env) {
  const cfg = settings?.aiConfig;
  if (!cfg) return;
  if (cfg.apiKey) {
    if (cfg.provider === "openrouter") env.OPENROUTER_API_KEY = cfg.apiKey;
    else if (cfg.provider === "openai") env.OPENAI_API_KEY = cfg.apiKey;
    else if (cfg.provider === "gemini") env.GEMINI_API_KEY = cfg.apiKey;
  }
  if (cfg.model) env.OPENROUTER_MODEL = cfg.model;
  if (cfg.baseUrl) env.OPENROUTER_BASE_URL = cfg.baseUrl;
}

function getDirSizeBytes(dir) {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += getDirSizeBytes(full);
    else total += fs.statSync(full).size;
  }
  return total;
}

function getStorageStats() {
  const outputsDir = path.join(ROOT_DIR, "outputs");
  const totalBytes = getDirSizeBytes(DATA_DIR) + getDirSizeBytes(outputsDir);
  return {
    path: ROOT_DIR,
    usedMb: Math.round((totalBytes / (1024 * 1024)) * 10) / 10,
  };
}

function saveSettings(next = {}, filePath = SETTINGS_PATH) {
  const current = getSettings(filePath);
  const merged = {
    ...current,
    ...next,
    appearance: { ...current.appearance, ...(next.appearance || {}) },
    aiConfig: { ...current.aiConfig, ...(next.aiConfig || {}) },
    instagram: { ...current.instagram, ...(next.instagram || {}) },
    buffer: { ...current.buffer, ...(next.buffer || {}) },
    cloudinary: { ...current.cloudinary, ...(next.cloudinary || {}) },
    hookLab: { ...current.hookLab, ...(next.hookLab || {}) },
  };
  writeJsonAtomic(filePath, merged);
  return merged;
}

function getHistory() {
  return readJson(HISTORY_PATH, []);
}

function appendHistory(entry) {
  const list = getHistory();
  const next = [{ id: crypto.randomBytes(4).toString("hex"), createdAt: new Date().toISOString(), ...entry }, ...list].slice(0, 100);
  writeJson(HISTORY_PATH, next);
  return next;
}

function deleteHistoryItem(id) {
  const next = getHistory().filter((item) => item.id !== id);
  writeJson(HISTORY_PATH, next);
  return next;
}

function getQueue() {
  return readJson(QUEUE_PATH, []);
}

function addQueueItem(item) {
  const list = getQueue();
  const entry = {
    id: crypto.randomBytes(4).toString("hex"),
    createdAt: new Date().toISOString(),
    status: "Idea",
    title: "",
    category: "News",
    sourceLink: "",
    notes: "",
    targetDate: "",
    ...item,
  };
  const next = [entry, ...list];
  writeJson(QUEUE_PATH, next);
  return next;
}

function updateQueueItem(id, patch) {
  const next = getQueue().map((item) => (item.id === id ? { ...item, ...patch } : item));
  writeJson(QUEUE_PATH, next);
  return next;
}

function deleteQueueItem(id) {
  const next = getQueue().filter((item) => item.id !== id);
  writeJson(QUEUE_PATH, next);
  return next;
}

function getSavedTemplates() {
  return readJson(CUSTOM_TEMPLATES_PATH, []);
}

function saveCustomTemplate(tpl) {
  const list = getSavedTemplates();
  const entry = { id: crypto.randomBytes(4).toString("hex"), createdAt: new Date().toISOString(), ...tpl };
  const next = [entry, ...list];
  writeJson(CUSTOM_TEMPLATES_PATH, next);
  return next;
}

function getCachedDailyBrief() {
  return readJson(DAILY_BRIEF_PATH, null);
}

function saveCachedDailyBrief(data) {
  writeJson(DAILY_BRIEF_PATH, data);
  return data;
}

function saveImageFile(dataUrlOrBase64, subdir = IMAGES_DIR, customName = "") {
  ensureDirs();
  const match = String(dataUrlOrBase64 || "").match(/^data:image\/([a-zA-Z0-9+]+);base64,(.+)$/);
  const ext = match ? (match[1].includes("svg") ? "svg" : match[1].replace("jpeg", "jpg")) : "png";
  const base64 = match ? match[2] : String(dataUrlOrBase64 || "");
  const safeName = customName
    ? customName.replace(/[^a-zA-Z0-9._-]/g, "_")
    : `img-${Date.now()}-${crypto.randomBytes(3).toString("hex")}.${ext}`;
  const fullPath = path.join(subdir, safeName);
  fs.writeFileSync(fullPath, Buffer.from(base64, "base64"));
  return { filename: safeName, fullPath };
}

function listLogos() {
  ensureDirs();
  const files = fs.readdirSync(LOGOS_DIR).filter((f) => /\.(png|jpe?g|svg|webp)$/i.test(f));
  return files.map((filename) => ({
    id: `logo:${filename}`,
    name: filename.replace(/\.[^.]+$/, ""),
    filename,
    url: `/assets/logos/${encodeURIComponent(filename)}`,
  }));
}

function getReadyPosts(filePath = READY_POSTS_PATH) {
  return readJson(filePath, []);
}

function saveReadyPosts(posts, filePath = READY_POSTS_PATH) {
  writeJsonAtomic(filePath, posts);
  return posts;
}

module.exports = {
  DATA_DIR,
  IMAGES_DIR,
  LOGOS_DIR,
  READY_POSTS_PATH,
  readJson,
  writeJsonAtomic,
  getDefaultSettings,
  ensureSettingsFile,
  applyBootAiSettings,
  getSettings,
  saveSettings,
  getHistory,
  appendHistory,
  deleteHistoryItem,
  getQueue,
  addQueueItem,
  updateQueueItem,
  deleteQueueItem,
  getSavedTemplates,
  saveCustomTemplate,
  getCachedDailyBrief,
  saveCachedDailyBrief,
  getReadyPosts,
  saveReadyPosts,
  getStorageStats,
  saveImageFile,
  listLogos,
};
