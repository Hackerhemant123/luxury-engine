const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const puppeteer = require("puppeteer");
const storage = require("./storage");

const GRAPH_BASE = "https://graph.instagram.com/v22.0";
const OAUTH_AUTHORIZE_URL = "https://www.instagram.com/oauth/authorize";
const OAUTH_SHORT_TOKEN_URL = "https://api.instagram.com/oauth/access_token";
const OAUTH_LONG_TOKEN_URL = "https://graph.instagram.com/access_token";
const OAUTH_REFRESH_URL = "https://graph.instagram.com/refresh_access_token";
const STATE_TTL_MS = 10 * 60 * 1000;
const REFRESH_WITHIN_MS = 10 * 24 * 60 * 60 * 1000;
const POLL_TIMEOUT_MS = 60 * 1000;
const POLL_INTERVAL_MS = 2000;
const MAX_CAPTION_LENGTH = 2200;
const MAX_HASHTAGS = 30;

function createHttpError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function readPngDimensions(buffer) {
  if (Buffer.isBuffer(buffer) && buffer.length >= 24 && buffer.toString("ascii", 1, 4) === "PNG") {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  return { width: 1080, height: 1350 };
}

function resolveBrowserExecutable() {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
  ].filter(Boolean);
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

async function defaultConvertPngFilesToJpeg(pngPaths, destDir) {
  fs.mkdirSync(destDir, { recursive: true });
  const executablePath = resolveBrowserExecutable();
  const browser = await puppeteer.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage();
    const outFiles = [];
    for (let i = 0; i < pngPaths.length; i += 1) {
      const pngPath = pngPaths[i];
      const buf = fs.readFileSync(pngPath);
      const dims = readPngDimensions(buf);
      const width = Math.min(2160, Math.max(100, dims.width));
      const height = Math.min(2700, Math.max(100, dims.height));
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
      const dataUrl = `data:image/png;base64,${buf.toString("base64")}`;
      await page.setContent(
        `<!DOCTYPE html><html><body style="margin:0;padding:0;overflow:hidden;background:#000;"><img src="${dataUrl}" style="display:block;width:${width}px;height:${height}px;object-fit:cover;"/></body></html>`,
        { waitUntil: "load" }
      );
      const outName = `ig-slide-${String(i + 1).padStart(2, "0")}.jpg`;
      const outPath = path.join(destDir, outName);
      await page.screenshot({ path: outPath, type: "jpeg", quality: 92, fullPage: false });
      outFiles.push(outName);
    }
    return outFiles;
  } finally {
    await browser.close();
  }
}

function validateCaption(caption) {
  const text = String(caption || "");
  if (text.length > MAX_CAPTION_LENGTH) {
    throw createHttpError(`Caption exceeds Instagram limit of ${MAX_CAPTION_LENGTH} characters (${text.length})`, 400);
  }
  const hashtags = text.match(/#[^\s#]+/g) || [];
  if (hashtags.length > MAX_HASHTAGS) {
    throw createHttpError(`Caption exceeds Instagram limit of ${MAX_HASHTAGS} hashtags (${hashtags.length})`, 400);
  }
  return text;
}

function normalizePublicBaseUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw createHttpError("Public Base URL must be a valid HTTPS URL (e.g. https://your-tunnel.ngrok-free.app)", 400);
  }
  if (parsed.protocol !== "https:") {
    throw createHttpError("Public Base URL must use HTTPS so Meta can fetch your images", 400);
  }
  return trimmed;
}

function maskToken(token) {
  const s = String(token || "");
  if (!s) return "";
  return s.length > 4 ? "••••" + s.slice(-4) : "••••";
}

function createInstagramService(options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const getSettings = options.getSettings || (() => storage.getSettings());
  const saveSettings = options.saveSettings || ((next) => storage.saveSettings(next));
  const readyPostsService = options.readyPostsService;
  const convertPngFilesToJpeg = options.convertPngFilesToJpeg || defaultConvertPngFilesToJpeg;
  const now = options.now || (() => Date.now());
  const sleep = options.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const pollTimeoutMs = options.pollTimeoutMs || POLL_TIMEOUT_MS;
  const pollIntervalMs = options.pollIntervalMs || POLL_INTERVAL_MS;

  const pendingStates = new Map();

  function cleanupExpiredStates() {
    const t = now();
    for (const [key, entry] of pendingStates.entries()) {
      if (t - entry.createdAt > STATE_TTL_MS) pendingStates.delete(key);
    }
  }

  function getIgConfig() {
    const s = getSettings() || {};
    return s.instagram || {};
  }

  function saveIgConfig(patch) {
    const current = getIgConfig();
    const nextIg = { ...current, ...patch };
    saveSettings({ instagram: nextIg });
    return nextIg;
  }

  function getRedirectUri(reqBaseUrl = "http://localhost:3000") {
    const ig = getIgConfig();
    const cleanPublic = String(ig.publicBaseUrl || "").trim().replace(/\/+$/, "");
    const base = cleanPublic || String(reqBaseUrl || "http://localhost:3000").replace(/\/+$/, "");
    return `${base}/oauth/instagram/callback`;
  }

  function getPublicSettings() {
    const ig = getIgConfig();
    const expiresMs = ig.expiresAt ? Date.parse(ig.expiresAt) : NaN;
    const expiresInDays = Number.isNaN(expiresMs)
      ? null
      : Math.max(0, Math.ceil((expiresMs - now()) / (24 * 60 * 60 * 1000)));
    const connected = Boolean(ig.accessToken && ig.userId);
    return {
      appId: ig.appId || "",
      hasSecret: Boolean(ig.appSecret),
      secretSaved: Boolean(ig.appSecret),
      secretMasked: maskToken(ig.appSecret),
      publicBaseUrl: ig.publicBaseUrl || "",
      userId: ig.userId || "",
      username: ig.username || "",
      hasAccessToken: Boolean(ig.accessToken),
      accessTokenSaved: Boolean(ig.accessToken),
      accessToken: maskToken(ig.accessToken),
      expiresAt: ig.expiresAt || "",
      expiresInDays,
      connected,
      canOAuthConnect: Boolean(ig.appId && ig.appSecret),
    };
  }

  function startOAuth(reqBaseUrl = "http://localhost:3000") {
    cleanupExpiredStates();
    const ig = getIgConfig();
    if (!ig.appId || !ig.appSecret) {
      throw createHttpError("Save Instagram App ID and App Secret first", 400);
    }
    const state = crypto.randomBytes(24).toString("hex");
    const redirectUri = getRedirectUri(reqBaseUrl);
    pendingStates.set(state, { createdAt: now(), redirectUri });

    const params = new URLSearchParams({
      client_id: ig.appId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "instagram_business_basic,instagram_business_content_publish",
      state,
    });
    return {
      state,
      redirectUri,
      authUrl: `${OAUTH_AUTHORIZE_URL}?${params.toString()}`,
    };
  }

  async function handleOAuthCallback(query = {}, reqBaseUrl = "http://localhost:3000") {
    cleanupExpiredStates();
    const { code, state, error, error_reason, error_description } = query || {};

    if (!state || !pendingStates.has(state)) {
      throw createHttpError("Invalid or expired OAuth state parameter", 400);
    }
    const stored = pendingStates.get(state);
    pendingStates.delete(state);

    if (error || error_reason) {
      return {
        ok: false,
        cancelled: true,
        message: String(error_description || error_reason || error || "Authorization cancelled"),
      };
    }

    if (!code) {
      throw createHttpError("Missing authorization code", 400);
    }

    const ig = getIgConfig();
    if (!ig.appId || !ig.appSecret) {
      throw createHttpError("Instagram App ID and App Secret are not configured", 400);
    }

    const redirectUri = stored.redirectUri || getRedirectUri(reqBaseUrl);
    const form = new URLSearchParams({
      client_id: ig.appId,
      client_secret: ig.appSecret,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
      code: String(code),
    });

    const shortRes = await fetchImpl(OAUTH_SHORT_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    const shortData = await shortRes.json().catch(() => ({}));
    if (!shortRes.ok || !shortData.access_token) {
      throw createHttpError(shortData.error_message || shortData.error?.message || "Failed to exchange OAuth code", 400);
    }

    const longParams = new URLSearchParams({
      grant_type: "ig_exchange_token",
      client_secret: ig.appSecret,
      access_token: shortData.access_token,
    });
    const longRes = await fetchImpl(`${OAUTH_LONG_TOKEN_URL}?${longParams.toString()}`);
    const longData = await longRes.json().catch(() => ({}));
    if (!longRes.ok || !longData.access_token) {
      throw createHttpError(longData.error?.message || "Failed to exchange for long-lived token", 400);
    }

    const meParams = new URLSearchParams({
      fields: "user_id,username",
      access_token: longData.access_token,
    });
    const meRes = await fetchImpl(`https://graph.instagram.com/me?${meParams.toString()}`);
    const meData = await meRes.json().catch(() => ({}));
    if (!meRes.ok || (!meData.user_id && !meData.id)) {
      throw createHttpError(meData.error?.message || "Failed to load Instagram profile", 400);
    }

    const expiresSec = Number(longData.expires_in) || 60 * 24 * 60 * 60;
    const expiresAt = new Date(now() + expiresSec * 1000).toISOString();
    const userId = String(meData.user_id || meData.id || shortData.user_id || "");
    const username = String(meData.username || "");

    saveIgConfig({
      userId,
      username,
      accessToken: longData.access_token,
      expiresAt,
    });

    return { ok: true, userId, username, expiresAt };
  }

  async function refreshTokenIfNeeded(withinMs = REFRESH_WITHIN_MS) {
    const ig = getIgConfig();
    if (!ig.accessToken) return { refreshed: false, reason: "no-token" };
    const expiresMs = ig.expiresAt ? Date.parse(ig.expiresAt) : NaN;
    if (!Number.isNaN(expiresMs) && expiresMs - now() > withinMs) {
      return { refreshed: false, reason: "not-expiring-soon" };
    }

    const params = new URLSearchParams({
      grant_type: "ig_refresh_token",
      access_token: ig.accessToken,
    });
    const res = await fetchImpl(`${OAUTH_REFRESH_URL}?${params.toString()}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) {
      throw createHttpError(data.error?.message || "Token refresh failed", 400);
    }

    const expiresSec = Number(data.expires_in) || 60 * 24 * 60 * 60;
    const nextExpiresAt = new Date(now() + expiresSec * 1000).toISOString();
    saveIgConfig({
      accessToken: data.access_token,
      expiresAt: nextExpiresAt,
    });
    return { refreshed: true, expiresAt: nextExpiresAt };
  }

  function disconnect() {
    saveIgConfig({
      userId: "",
      username: "",
      accessToken: "",
      expiresAt: "",
    });
    return getPublicSettings();
  }

  async function testConnection() {
    const ig = getIgConfig();
    if (!ig.accessToken) {
      return { ok: false, message: "No Instagram Access Token configured" };
    }
    const params = new URLSearchParams({
      fields: "user_id,username",
      access_token: ig.accessToken,
    });
    const res = await fetchImpl(`https://graph.instagram.com/me?${params.toString()}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      return { ok: false, message: data.error?.message || `HTTP ${res.status}` };
    }
    const userId = String(data.user_id || data.id || ig.userId || "");
    const username = String(data.username || ig.username || "");
    if (userId || username) {
      saveIgConfig({ userId, username });
    }
    return { ok: true, userId, username };
  }

  async function graphPost(endpoint, payload, accessToken) {
    const body = new URLSearchParams({ ...payload, access_token: accessToken });
    const res = await fetchImpl(`${GRAPH_BASE}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) {
      throw createHttpError(data.error?.message || `Instagram API error (${res.status})`, 502);
    }
    return data;
  }

  async function pollContainer(containerId, accessToken) {
    const deadline = now() + pollTimeoutMs;
    while (now() <= deadline) {
      const params = new URLSearchParams({ fields: "status_code,status", access_token: accessToken });
      const res = await fetchImpl(`${GRAPH_BASE}/${encodeURIComponent(containerId)}?${params.toString()}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data.error) {
        throw createHttpError(data.error?.message || `Status poll error (${res.status})`, 502);
      }
      const code = String(data.status_code || "").toUpperCase();
      if (code === "FINISHED" || code === "PUBLISHED") return data;
      if (code === "ERROR" || code === "EXPIRED") {
        throw createHttpError(`Instagram media processing failed (${code}): ${data.status || "unknown"}`, 502);
      }
      await sleep(pollIntervalMs);
    }
    throw createHttpError("Timed out waiting for Instagram media container to finish", 504);
  }

  async function publishReadyPost(postId) {
    if (!readyPostsService) throw createHttpError("Ready posts service unavailable", 500);
    const post = readyPostsService.getById(postId);
    if (!post) throw createHttpError("Ready post not found", 404);
    if (post.status === "publishing") {
      throw createHttpError("Post is currently publishing", 409);
    }

    const slides = Array.isArray(post.slides) ? post.slides : [];
    if (slides.length === 0) throw createHttpError("Post has no rendered slides", 400);
    if (slides.length > 10) throw createHttpError("Instagram carousels support at most 10 slides", 400);

    const caption = validateCaption(post.caption || "");
    const ig = getIgConfig();
    if (!ig.accessToken || !ig.userId) {
      throw createHttpError("Instagram account is not connected. Connect in Settings > Connected apps.", 400);
    }
    const baseUrl = normalizePublicBaseUrl(ig.publicBaseUrl);
    if (!baseUrl) {
      throw createHttpError("Public Base URL (HTTPS) is required in Settings > Connected apps > Instagram", 400);
    }

    const postDir = path.join(readyPostsService.readyDir, path.basename(post.id));
    const pngPaths = slides.map((s) => path.join(postDir, path.basename(s.file)));
    for (const p of pngPaths) {
      if (!fs.existsSync(p)) throw createHttpError(`Slide file missing on disk: ${path.basename(p)}`, 400);
    }

    const previousStatus = post.status || "ready";
    readyPostsService.patchPost(post.id, {
      status: "publishing",
      previousStatus,
      lastError: "",
    });

    try {
      const jpegNames = await convertPngFilesToJpeg(pngPaths, postDir);
      const imageUrls = jpegNames.map(
        (name) => `${baseUrl}/ready-files/${encodeURIComponent(post.id)}/${encodeURIComponent(name)}`
      );

      let creationId;
      if (imageUrls.length === 1) {
        const created = await graphPost(
          `/${encodeURIComponent(ig.userId)}/media`,
          { image_url: imageUrls[0], caption },
          ig.accessToken
        );
        creationId = created.id;
        await pollContainer(creationId, ig.accessToken);
      } else {
        const childIds = [];
        for (const url of imageUrls) {
          const child = await graphPost(
            `/${encodeURIComponent(ig.userId)}/media`,
            { image_url: url, is_carousel_item: "true" },
            ig.accessToken
          );
          await pollContainer(child.id, ig.accessToken);
          childIds.push(child.id);
        }
        const parent = await graphPost(
          `/${encodeURIComponent(ig.userId)}/media`,
          { media_type: "CAROUSEL", children: childIds.join(","), caption },
          ig.accessToken
        );
        creationId = parent.id;
        await pollContainer(creationId, ig.accessToken);
      }

      const published = await graphPost(
        `/${encodeURIComponent(ig.userId)}/media_publish`,
        { creation_id: creationId },
        ig.accessToken
      );

      let permalink = "";
      try {
        const pParams = new URLSearchParams({ fields: "id,permalink", access_token: ig.accessToken });
        const pRes = await fetchImpl(`${GRAPH_BASE}/${encodeURIComponent(published.id)}?${pParams.toString()}`);
        const pData = await pRes.json().catch(() => ({}));
        if (pRes.ok && pData.permalink) permalink = pData.permalink;
      } catch {
        // Optional permalink lookup
      }

      return readyPostsService.patchPost(post.id, {
        status: "posted",
        igMediaId: String(published.id || ""),
        permalink,
        publishedAt: new Date(now()).toISOString(),
        lastError: "",
        previousStatus: "",
      });
    } catch (err) {
      readyPostsService.patchPost(post.id, {
        status: previousStatus,
        lastError: err.message || "Instagram publish failed",
        previousStatus: "",
      });
      throw err;
    }
  }

  return {
    getRedirectUri,
    getPublicSettings,
    startOAuth,
    handleOAuthCallback,
    refreshTokenIfNeeded,
    disconnect,
    testConnection,
    publishReadyPost,
    validateCaption,
    normalizePublicBaseUrl,
  };
}

module.exports = {
  createInstagramService,
  validateCaption,
  normalizePublicBaseUrl,
  MAX_CAPTION_LENGTH,
  MAX_HASHTAGS,
};
