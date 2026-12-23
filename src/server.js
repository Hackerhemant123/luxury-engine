const fs = require("fs");
const path = require("path");
const { exec } = require("child_process");
const express = require("express");
const { listTemplates, getTemplate } = require("./templates");
const defaultRenderer = require("./renderer");
const defaultAiPipeline = require("./ai-pipeline");
const defaultArticleFetcher = require("./article-fetcher");
const defaultStorage = require("./storage");
const { getImageDimensions } = require("./image-utils");
const { COUNTRY_FLAGS } = require("./presets");
const { computeContentMix } = require("./analytics");
const newsFinder = require("./news-finder");
const { createReadyPostsService, registerReadyPostsRoutes } = require("./ready-posts");
const { createInstagramService } = require("./instagram");
const { createBufferService } = require("./buffer");
const { runPreflight } = require("./preflight");
const { generateBestHook, appendHookLog } = require("./hook-lab");
const defaultLicenseChecker = require("./license-checker");

function maskSecret(value) {
  const s = String(value || "");
  if (!s) return "";
  return s.length > 4 ? "••••" + s.slice(-4) : "••••";
}

function isMaskedSecret(value) {
  return typeof value === "string" && value.trim().startsWith("••••");
}

/**
 * Resolve the effective API key and its source for the given provider.
 * Priority: data/settings.json > process.env (loaded from .env at boot).
 */
function resolveEffectiveApiKey(aiCfg) {
  const savedKey = String(aiCfg?.apiKey || "");
  if (savedKey) return { key: savedKey, source: "settings" };
  const provider = aiCfg?.provider || "openrouter";
  const envKey =
    provider === "openai"
      ? process.env.OPENAI_API_KEY
      : provider === "gemini"
        ? process.env.GEMINI_API_KEY
        : process.env.OPENROUTER_API_KEY;
  if (envKey) return { key: envKey, source: "env" };
  return { key: "", source: "" };
}

function sanitizeSettingsForClient(settings, instagramService) {
  const aiCfg = settings?.aiConfig || {};
  const bufCfg = settings?.buffer || {};
  const cldCfg = settings?.cloudinary || {};
  const effectiveBufKey = bufCfg.apiKey || process.env.BUFFER_API_KEY || "";
  const effectiveCldCloud = cldCfg.cloudName || process.env.CLOUDINARY_CLOUD_NAME || "";
  const effectiveCldKey = cldCfg.apiKey || process.env.CLOUDINARY_API_KEY || "";
  const effectiveCldSecret = cldCfg.apiSecret || process.env.CLOUDINARY_API_SECRET || "";
  const effectiveCldPreset = cldCfg.uploadPreset || process.env.CLOUDINARY_UPLOAD_PRESET || "";
  const { key: effectiveKey, source: keySource } = resolveEffectiveApiKey(aiCfg);
  return {
    ...settings,
    aiConfig: {
      ...aiCfg,
      apiKey: maskSecret(effectiveKey),
      keySaved: Boolean(effectiveKey),
      keySource,
      hasApiKey: Boolean(effectiveKey),
    },
    instagram: instagramService.getPublicSettings(),
    buffer: {
      apiKey: maskSecret(effectiveBufKey),
      hasApiKey: Boolean(effectiveBufKey),
    },
    cloudinary: {
      cloudName: String(effectiveCldCloud),
      apiKey: maskSecret(effectiveCldKey),
      hasApiKey: Boolean(effectiveCldKey),
      apiSecret: maskSecret(effectiveCldSecret),
      hasApiSecret: Boolean(effectiveCldSecret),
      uploadPreset: String(effectiveCldPreset),
    },
    hookLab: {
      enabled: Boolean(settings?.hookLab?.enabled),
      minScore: Number(settings?.hookLab?.minScore) || 70,
      mode: settings?.hookLab?.mode === "auto-buffer" ? "auto-buffer" : "review",
    },
  };
}

/**
 * Write or update a KEY=value line in the .env file at envPath.
 * Preserves all other lines and comments. If the key isn't found, it appends.
 * Does nothing when envPath is falsy or not writable.
 */
function writeEnvKey(envPath, key, value) {
  if (!envPath) return;
  try {
    let content = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";
    const pattern = new RegExp(`^${key}=.*$`, "m");
    const line = `${key}=${value}`;
    if (pattern.test(content)) {
      content = content.replace(pattern, line);
    } else {
      content = content.endsWith("\n") || content === "" ? content + line + "\n" : content + "\n" + line + "\n";
    }
    fs.writeFileSync(envPath, content, "utf8");
  } catch {
    // Non-fatal: env file may not be writable; in-memory value already updated.
  }
}

/**
 * Creates the Express application with injectable dependencies for testing.
 */
function createApp(deps = {}) {
  const licenseChecker = deps.licenseChecker || defaultLicenseChecker;
  const renderer = deps.renderer || defaultRenderer;
  const aiPipeline = deps.aiPipeline || defaultAiPipeline;
  const articleFetcher = deps.articleFetcher || defaultArticleFetcher;
  const storage = deps.storage || defaultStorage;
  const readyPostsService = deps.readyPostsService || createReadyPostsService();
  const instagramService =
    deps.instagramService ||
    createInstagramService({
      readyPostsService,
      getSettings: () => storage.getSettings(),
      saveSettings: (next) => storage.saveSettings(next),
    });
  const bufferService =
    deps.bufferService ||
    createBufferService({
      storage,
      readyPostsService,
    });

  const app = express();
  app.locals.readyPostsService = readyPostsService;
  app.locals.instagramService = instagramService;
  app.locals.bufferService = bufferService;
  app.use(express.json({ limit: "50mb" }));
  app.use(express.static(path.resolve(__dirname, "..", "public")));
  app.use("/outputs", express.static(defaultRenderer.OUTPUT_DIR));
  app.use("/ready-files", express.static(readyPostsService.readyDir));
  app.use("/data/images", express.static(storage.IMAGES_DIR || defaultStorage.IMAGES_DIR));
  app.use("/assets/logos", express.static(storage.LOGOS_DIR || defaultStorage.LOGOS_DIR));
  app.use("/flags", express.static(path.resolve(__dirname, "..", "node_modules", "flag-icons", "flags", "4x3")));
  app.get("/cover-constants.js", (_req, res) => res.sendFile(path.resolve(__dirname, "cover-constants.js")));
  app.get("/cover-template.js", (_req, res) => res.sendFile(path.resolve(__dirname, "cover-template.js")));
  registerReadyPostsRoutes(app, readyPostsService);

  app.get("/api/preflight", async (_req, res) => {
    try {
      const report = await runPreflight({ storage, renderer, bufferService });
      res.json({ success: true, data: report });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message || "Preflight check failed" });
    }
  });

  app.get("/api/templates", (_req, res) => {
    res.json({ success: true, data: listTemplates() });
  });

  const handleRender = async (req, res) => {
    try {
      const {
        main_image,
        secondary_image,
        third_image,
        circle_image,
        circle2_image,
        circles,
        headline,
        template,
        subheadline,
        category,
        categoryX,
        categoryY,
        tagFontSize,
        tagPaddingX,
        tagPaddingY,
        tagBorderWidth,
        gradientOpacity,
        headlineSize,
        headlineX,
        headlineY,
        headlineAlign,
        headlineHidden,
        subheadlineX,
        subheadlineY,
        subheadlineSize,
        subheadlineAlign,
        subheadlineOpacity,
        subheadlineHidden,
        categoryHidden,
        brandLogoHidden,
        autoFitHeadline,
        circleSize,
        circleX,
        circleY,
        showCircle,
        circle1LogoMode,
        showCircle2,
        circle2Size,
        circle2X,
        circle2Y,
        circle2LogoMode,
        showCircleVs,
        circleVsX,
        circleVsY,
        autoTint,
        tintColor,
        presetTint,
        autoEnhance,
        imageX,
        imageY,
        imageZoom,
        image2X,
        image2Y,
        image2Zoom,
        image3X,
        image3Y,
        image3Zoom,
        cutoutBgColor,
        versusLayout,
        versusLabel1,
        versusLabel2,
        versusSpecs,
        imageCredit,
        imageCreditPosition,
        showImageCredit,
        brandText,
        brandLogo,
        brandPosition,
        brandStyle,
        brandLogoSize,
        brandLogoX,
        brandLogoY,
        brandLogoOpacity,
        deviceScaleFactor,
        showSwipe,
      } = req.body || {};

      if (!headline || typeof headline !== "string" || !headline.trim()) {
        return res.status(400).json({
          success: false,
          error: "headline is required",
        });
      }
      if (!main_image || typeof main_image !== "string") {
        return res.status(400).json({
          success: false,
          error: "main_image is required",
        });
      }
      const hasCirclesArray = Array.isArray(circles);
      if (!hasCirclesArray && showCircle !== false && (!circle_image || typeof circle_image !== "string")) {
        return res.status(400).json({
          success: false,
          error: "circle_image is required when showCircle is enabled",
        });
      }

      const tpl = getTemplate(template || "portrait");
      const result = await renderer.renderGraphic({
        templateId: tpl.id,
        mainImage: main_image,
        secondaryImage: secondary_image || "",
        thirdImage: third_image || "",
        circleImage: circle_image || "",
        circle2Image: circle2_image || "",
        circles,
        headline: headline.trim(),
        subheadline,
        category,
        categoryX,
        categoryY,
        tagFontSize,
        tagPaddingX,
        tagPaddingY,
        tagBorderWidth,
        gradientOpacity,
        headlineSize,
        headlineX,
        headlineY,
        headlineAlign,
        headlineHidden,
        subheadlineX,
        subheadlineY,
        subheadlineSize,
        subheadlineAlign,
        subheadlineOpacity,
        subheadlineHidden,
        categoryHidden,
        brandLogoHidden,
        autoFitHeadline,
        circleSize,
        circleX,
        circleY,
        showCircle,
        circle1LogoMode,
        showCircle2,
        circle2Size,
        circle2X,
        circle2Y,
        circle2LogoMode,
        showCircleVs,
        circleVsX,
        circleVsY,
        autoTint,
        tintColor,
        presetTint,
        autoEnhance,
        imageX,
        imageY,
        imageZoom,
        image2X,
        image2Y,
        image2Zoom,
        image3X,
        image3Y,
        image3Zoom,
        cutoutBgColor,
        versusLayout,
        versusLabel1,
        versusLabel2,
        versusSpecs,
        imageCredit,
        imageCreditPosition,
        showImageCredit,
        brandText,
        brandLogo,
        brandPosition,
        brandStyle,
        brandLogoSize,
        brandLogoX,
        brandLogoY,
        brandLogoOpacity,
        deviceScaleFactor,
        showSwipe,
      });

      return res.json({
        success: true,
        data: {
          filename: result.filename,
          url: `/outputs/${result.filename}`,
          width: result.width || tpl.width * 2,
          height: result.height || tpl.height * 2,
          template: tpl.id,
        },
      });
    } catch (err) {
      const status = err.message.startsWith("Unknown template") ? 400 : 500;
      return res.status(status).json({
        success: false,
        error: err.message || "Render failed",
      });
    }
  };

  app.post("/api/render", handleRender);
  app.post("/render", handleRender);

  app.post("/api/render-carousel", async (req, res) => {
    try {
      const {
        slides,
        brandText,
        brandLogo,
        brandPosition,
        brandStyle,
        brandLogoSize,
        brandLogoX,
        brandLogoY,
        brandLogoOpacity,
        deviceScaleFactor,
      } = req.body || {};
      if (!Array.isArray(slides) || slides.length === 0) {
        return res.status(400).json({
          success: false,
          error: "slides array is required",
        });
      }

      const result = await renderer.renderCarousel(slides, {
        brandText,
        brandLogo,
        brandPosition,
        brandStyle,
        brandLogoSize,
        brandLogoX,
        brandLogoY,
        brandLogoOpacity,
        deviceScaleFactor,
      });
      return res.json({
        success: true,
        data: {
          slides: result.slides.map((s) => ({
            filename: s.filename,
            url: `/outputs/${s.filename}`,
          })),
          zipFilename: result.zipFilename,
          zipUrl: `/outputs/${result.zipFilename}`,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || "Carousel render failed",
      });
    }
  });

  function getAiEnvOptions() {
    const aiCfg = storage.getSettings().aiConfig || {};
    if (aiCfg.provider === "local") {
      return { env: {}, aiConfig: { provider: "local" } };
    }
    const env = { ...process.env };
    if (aiCfg.apiKey) {
      if (aiCfg.provider === "openrouter") env.OPENROUTER_API_KEY = aiCfg.apiKey;
      else if (aiCfg.provider === "openai") env.OPENAI_API_KEY = aiCfg.apiKey;
      else if (aiCfg.provider === "gemini") env.GEMINI_API_KEY = aiCfg.apiKey;
    }
    if (aiCfg.model) env.OPENROUTER_MODEL = aiCfg.model;
    if (aiCfg.baseUrl) env.OPENROUTER_BASE_URL = aiCfg.baseUrl;
    return { env, aiConfig: aiCfg };
  }

  app.post("/api/story-breakdown", async (req, res) => {
    try {
      const { input, slideCount, articleUrl } = req.body || {};
      if (!input || typeof input !== "string" || !input.trim()) {
        return res.status(400).json({
          success: false,
          error: "input topic or article is required",
        });
      }
      const settings = storage.getSettings();
      const hookLabCfg = settings.hookLab || { enabled: false, minScore: 70, mode: "review" };
      const isHookLabOn =
        typeof req.body?.hookLabEnabled === "boolean" ? req.body.hookLabEnabled : Boolean(hookLabCfg.enabled);

      if (!isHookLabOn) {
        const data = await aiPipeline.generateStoryBreakdown(input.slice(0, 3000), { slideCount, ...getAiEnvOptions() });
        return res.json({ success: true, data });
      }

      let hookMeta = null;
      let chosenHook = "";
      try {
        const hookRes = await generateBestHook(
          { text: input, url: articleUrl || "" },
          { minScore: Number(hookLabCfg.minScore) || 70, ...getAiEnvOptions() }
        );
        if (hookRes && hookRes.ok) {
          chosenHook = hookRes.hook;
          hookMeta = {
            ok: true,
            hook: hookRes.hook,
            formula: hookRes.formula,
            formulaId: hookRes.formulaId,
            score: hookRes.score,
            weakest: hookRes.weakest,
            alternatives: hookRes.alternatives || [],
            mode: hookLabCfg.mode === "auto-buffer" ? "auto-buffer" : "review",
          };
          try {
            appendHookLog({
              articleUrl: articleUrl || "",
              chosenHook: hookRes.hook,
              formula: hookRes.formula,
              score: hookRes.score,
              rejectedHooks: hookRes.rejectedHooks || [],
            });
          } catch (logErr) {
            console.warn("[hook-lab] Failed to write hook log:", logErr.message);
          }
        } else {
          const reason = hookRes?.reason || "Hook Lab did not meet minimum score";
          console.warn("[hook-lab] Falling back to standard flow:", reason);
          hookMeta = {
            ok: false,
            reason,
            needsReview: true,
            mode: hookLabCfg.mode === "auto-buffer" ? "auto-buffer" : "review",
          };
          try {
            appendHookLog({
              articleUrl: articleUrl || "",
              chosenHook: "",
              formula: "",
              score: hookRes?.bestAttempt?.score || 0,
              rejectedHooks: hookRes?.rejectedHooks || [],
              needsReview: true,
              reason,
            });
          } catch {
            // ignore log errors
          }
        }
      } catch (hookErr) {
        console.warn("[hook-lab] Error in Hook Lab, falling back to standard flow:", hookErr.message || hookErr);
        hookMeta = {
          ok: false,
          reason: hookErr.message || "Hook Lab error",
          needsReview: true,
          mode: hookLabCfg.mode === "auto-buffer" ? "auto-buffer" : "review",
        };
      }

      const data = await aiPipeline.generateStoryBreakdown(input.slice(0, 3000), {
        slideCount,
        ...(chosenHook ? { chosenHook } : {}),
        ...getAiEnvOptions(),
      });
      return res.json({ success: true, data: { ...data, hookLab: hookMeta } });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || "Story breakdown failed",
      });
    }
  });

  app.post("/api/story-breakdown/regenerate-slide", async (req, res) => {
    try {
      const { input, slideIndex, slide } = req.body || {};
      if (!input || typeof input !== "string" || !input.trim()) {
        return res.status(400).json({
          success: false,
          error: "input topic or article is required",
        });
      }
      const updated = await aiPipeline.regenerateSingleSlide(input.slice(0, 3000), slideIndex, slide || {}, getAiEnvOptions());
      return res.json({ success: true, data: { slide: updated } });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || "Slide regeneration failed",
      });
    }
  });

  app.post("/api/fetch-article", async (req, res) => {
    try {
      const { url } = req.body || {};
      if (!url || typeof url !== "string" || !url.trim()) {
        return res.status(400).json({
          success: false,
          error: "url is required",
          reason: "missing url",
        });
      }
      const data = await articleFetcher.fetchArticle(url.trim(), {
        downloadImages: true,
        imagesDir: storage.IMAGES_DIR || defaultStorage.IMAGES_DIR,
      });
      return res.json({ success: true, data });
    } catch (err) {
      const status = err.reason === "invalid url" ? 400 : 422;
      console.error("[POST /api/fetch-article]", {
        url: req.body?.url,
        reason: err.reason || "unknown",
        message: err.message,
      });
      return res.status(status).json({
        success: false,
        error: err.message || "This site blocks reading. Paste the article text instead",
        reason: err.reason || "fetch failed",
      });
    }
  });

  app.post("/api/license-check", async (req, res) => {
    try {
      const body = req.body || {};
      const articleUrl = typeof body.articleUrl === "string" ? body.articleUrl.trim() : "";
      const list = Array.isArray(body.images)
        ? body.images
        : body.imageUrl
          ? [{ url: body.imageUrl, sourceUrl: body.sourceUrl || body.imageUrl }]
          : [];
      const imagesDir = path.resolve(storage.IMAGES_DIR || defaultStorage.IMAGES_DIR);

      const results = await Promise.all(
        list.slice(0, 24).map(async (img) => {
          const imageUrl = typeof img?.url === "string" ? img.url.trim() : "";
          const sourceUrl = typeof img?.sourceUrl === "string" ? img.sourceUrl.trim() : "";
          let localFilePath = "";
          if (imageUrl.startsWith("/data/images/")) {
            const rel = imageUrl.replace(/^\/data\/images\//, "");
            const candidate = path.resolve(imagesDir, rel);
            if (candidate.startsWith(imagesDir + path.sep)) {
              localFilePath = candidate;
            }
          }
          try {
            const check = await licenseChecker.checkImageLicense({
              imageUrl,
              sourceUrl,
              articleUrl,
              localFilePath,
            });
            return { url: imageUrl, sourceUrl, ...check };
          } catch {
            return {
              url: imageUrl,
              sourceUrl,
              verdict: "YELLOW",
              reason: "License check failed — verify manually",
              sourceType: "fallback",
              metadata: { copyright: "", creator: "", credit: "" },
              matchedPages: [],
              redFlagMatches: [],
            };
          }
        })
      );
      return res.json({ success: true, data: { results } });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || "License check failed",
      });
    }
  });

  // Persistence, Logos, Flags & Caption routes
  app.get("/api/settings", (_req, res) => {
    const s = storage.getSettings();
    res.json({ success: true, data: sanitizeSettingsForClient(s, instagramService) });
  });

  app.post("/api/settings", (req, res) => {
    const current = storage.getSettings();
    const body = { ...(req.body || {}) };
    const envPath = deps.envPath !== undefined ? deps.envPath : path.resolve(__dirname, "..", ".env");
    if (body.aiConfig) {
      const incomingKey = typeof body.aiConfig.apiKey === "string" ? body.aiConfig.apiKey.trim() : "";
      const isNewKey = Boolean(incomingKey && !isMaskedSecret(incomingKey));
      // Fall back to env var if settings file has no saved key
      const { key: envFallbackKey } = resolveEffectiveApiKey({ ...current.aiConfig, apiKey: "" });
      const nextKey = isNewKey
        ? incomingKey
        : (current.aiConfig?.apiKey || "");
      body.aiConfig = {
        ...current.aiConfig,
        ...body.aiConfig,
        provider: typeof body.aiConfig.provider === "string" ? body.aiConfig.provider.trim() : (current.aiConfig?.provider || "openrouter"),
        baseUrl: typeof body.aiConfig.baseUrl === "string" ? body.aiConfig.baseUrl.trim() : (current.aiConfig?.baseUrl || "https://openrouter.ai/api/v1"),
        model: typeof body.aiConfig.model === "string" ? body.aiConfig.model.trim() : (current.aiConfig?.model || "openai/gpt-4o-mini"),
        apiKey: nextKey,
      };
      const activeKey = nextKey || envFallbackKey;
      if (activeKey) {
        if (body.aiConfig.provider === "openrouter") {
          process.env.OPENROUTER_API_KEY = activeKey;
          if (isNewKey) writeEnvKey(envPath, "OPENROUTER_API_KEY", activeKey);
        } else if (body.aiConfig.provider === "openai") {
          process.env.OPENAI_API_KEY = activeKey;
          if (isNewKey) writeEnvKey(envPath, "OPENAI_API_KEY", activeKey);
        } else if (body.aiConfig.provider === "gemini") {
          process.env.GEMINI_API_KEY = activeKey;
          if (isNewKey) writeEnvKey(envPath, "GEMINI_API_KEY", activeKey);
        }
      }
      if (body.aiConfig.model) process.env.OPENROUTER_MODEL = body.aiConfig.model;
      if (body.aiConfig.baseUrl) process.env.OPENROUTER_BASE_URL = body.aiConfig.baseUrl;
    }
    if (body.instagram) {
      const incomingSecret = typeof body.instagram.appSecret === "string" ? body.instagram.appSecret.trim() : "";
      const nextSecret = incomingSecret && !isMaskedSecret(incomingSecret)
        ? incomingSecret
        : (current.instagram?.appSecret || "");
      const incomingToken = typeof body.instagram.accessToken === "string" ? body.instagram.accessToken.trim() : "";
      const nextToken = incomingToken && !isMaskedSecret(incomingToken)
        ? incomingToken
        : (current.instagram?.accessToken || "");
      let publicBaseUrl = body.instagram.publicBaseUrl !== undefined
        ? String(body.instagram.publicBaseUrl || "").trim()
        : (current.instagram?.publicBaseUrl || "");
      if (publicBaseUrl) {
        try {
          publicBaseUrl = instagramService.normalizePublicBaseUrl(publicBaseUrl);
        } catch (err) {
          return res.status(err.statusCode || 400).json({ success: false, error: err.message });
        }
      }
      body.instagram = {
        ...current.instagram,
        ...body.instagram,
        appId: typeof body.instagram.appId === "string" ? body.instagram.appId.trim() : (current.instagram?.appId || ""),
        appSecret: nextSecret,
        accessToken: nextToken,
        publicBaseUrl,
      };
    }
    if (body.buffer) {
      const incomingBufKey = typeof body.buffer.apiKey === "string" ? body.buffer.apiKey.trim() : "";
      const nextBufKey = incomingBufKey && !isMaskedSecret(incomingBufKey)
        ? incomingBufKey
        : (current.buffer?.apiKey || "");
      body.buffer = {
        ...current.buffer,
        ...body.buffer,
        apiKey: nextBufKey,
      };
    }
    if (body.cloudinary) {
      const incomingCldKey = typeof body.cloudinary.apiKey === "string" ? body.cloudinary.apiKey.trim() : "";
      const nextCldKey = incomingCldKey && !isMaskedSecret(incomingCldKey)
        ? incomingCldKey
        : (current.cloudinary?.apiKey || "");
      const incomingCldSecret = typeof body.cloudinary.apiSecret === "string" ? body.cloudinary.apiSecret.trim() : "";
      const nextCldSecret = incomingCldSecret && !isMaskedSecret(incomingCldSecret)
        ? incomingCldSecret
        : (current.cloudinary?.apiSecret || "");
      body.cloudinary = {
        ...current.cloudinary,
        ...body.cloudinary,
        cloudName: typeof body.cloudinary.cloudName === "string" ? body.cloudinary.cloudName.trim() : (current.cloudinary?.cloudName || ""),
        apiKey: nextCldKey,
        apiSecret: nextCldSecret,
        uploadPreset: typeof body.cloudinary.uploadPreset === "string" ? body.cloudinary.uploadPreset.trim() : (current.cloudinary?.uploadPreset || ""),
      };
    }
    if (body.hookLab) {
      const minScoreNum = Number(body.hookLab.minScore);
      body.hookLab = {
        ...current.hookLab,
        enabled: Boolean(body.hookLab.enabled),
        minScore: Number.isFinite(minScoreNum) ? Math.max(0, Math.min(100, minScoreNum)) : (current.hookLab?.minScore || 70),
        mode: body.hookLab.mode === "auto-buffer" ? "auto-buffer" : "review",
      };
    }
    const saved = storage.saveSettings(body);
    res.json({
      success: true,
      data: sanitizeSettingsForClient(saved, instagramService),
    });
  });

  app.get("/oauth/instagram/start", (req, res) => {
    const reqBaseUrl = `${req.protocol}://${req.get("host") || "localhost:3000"}`;
    try {
      const { authUrl } = instagramService.startOAuth(reqBaseUrl);
      return res.redirect(authUrl);
    } catch (err) {
      return res.redirect(`/?page=settings&stab=apps&ig_error=${encodeURIComponent(err.message || "Unable to start OAuth")}`);
    }
  });

  app.get("/oauth/instagram/callback", async (req, res) => {
    const reqBaseUrl = `${req.protocol}://${req.get("host") || "localhost:3000"}`;
    try {
      const result = await instagramService.handleOAuthCallback(req.query || {}, reqBaseUrl);
      if (!result.ok) {
        return res.redirect(`/?page=settings&stab=apps&ig_error=${encodeURIComponent(result.message || "Instagram login cancelled")}`);
      }
      return res.redirect(`/?page=settings&stab=apps&ig_status=connected&ig_user=${encodeURIComponent(result.username || "")}`);
    } catch (err) {
      return res.redirect(`/?page=settings&stab=apps&ig_error=${encodeURIComponent(err.message || "Instagram OAuth failed")}`);
    }
  });

  app.post("/api/instagram/test", async (_req, res) => {
    const result = await instagramService.testConnection();
    res.json({ success: true, data: result });
  });

  app.post("/api/instagram/disconnect", (_req, res) => {
    const data = instagramService.disconnect();
    res.json({ success: true, data });
  });

  app.post("/api/instagram/publish", async (req, res) => {
    try {
      const { readyPostId, id } = req.body || {};
      const targetId = readyPostId || id;
      if (!targetId) {
        return res.status(400).json({ success: false, error: "readyPostId is required" });
      }
      const updated = await instagramService.publishReadyPost(targetId);
      return res.json({ success: true, data: updated });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        success: false,
        error: err.message || "Instagram publish failed",
      });
    }
  });

  app.post("/api/buffer/test", async (_req, res) => {
    const result = await bufferService.testConnection();
    return res.json({ success: true, data: result });
  });

  app.get("/api/buffer/channels", async (_req, res) => {
    try {
      const result = await bufferService.listChannels();
      return res.json({ success: true, data: result });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        success: false,
        error: err.message || "Failed to fetch Buffer channels",
      });
    }
  });

  app.post("/api/buffer/schedule", async (req, res) => {
    const { postId, channelId, date, time, caption } = req.body || {};
    if (!postId) {
      return res.status(400).json({ success: false, error: "postId is required" });
    }
    try {
      const result = await bufferService.scheduleReadyPost({ postId, channelId, date, time, caption });
      return res.json({ success: true, data: result });
    } catch (err) {
      return res.status(err.statusCode || 500).json({
        success: false,
        error: err.message || "Buffer scheduling failed",
      });
    }
  });

  app.post("/api/ai/test", async (req, res) => {
    const current = storage.getSettings();
    const cfg = req.body || {};
    const incomingKey = typeof cfg.apiKey === "string" ? cfg.apiKey.trim() : "";
    const provider = cfg.provider || current.aiConfig?.provider || "openrouter";
    const envFallback =
      provider === "openai"
        ? process.env.OPENAI_API_KEY
        : provider === "gemini"
          ? process.env.GEMINI_API_KEY
          : provider === "openrouter"
            ? process.env.OPENROUTER_API_KEY
            : "";
    const apiKey =
      incomingKey && !isMaskedSecret(incomingKey)
        ? incomingKey
        : current.aiConfig?.apiKey || envFallback || "";
    const result = await aiPipeline.testAiConnection({ ...current.aiConfig, ...cfg, provider, apiKey });
    res.json({ success: true, data: result });
  });

  app.get("/api/stats", (_req, res) => {
    const history = storage.getHistory();
    const queue = storage.getQueue();
    const settings = storage.getSettings();
    const today = new Date().toISOString().slice(0, 10);
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

    const renderedToday = history.filter((h) => (h.createdAt || "").slice(0, 10) === today).length;
    const postsThisWeek = history.filter((h) => new Date(h.createdAt || 0).getTime() >= weekAgo).length;
    const draftsInProgress = queue.filter((q) => q.status === "Draft").length;
    const queuedIdeas = queue.filter((q) => q.status === "Idea" || q.status === "Ready").length;
    const hasKey = Boolean(
      settings.aiConfig?.provider === "local" ||
        settings.aiConfig?.apiKey ||
        process.env.OPENROUTER_API_KEY ||
        process.env.OPENAI_API_KEY ||
        process.env.GEMINI_API_KEY
    );

    res.json({
      success: true,
      data: {
        draftsInProgress,
        renderedToday,
        queuedIdeas,
        postsThisWeek,
        aiReady: hasKey,
        aiProvider: settings.aiConfig?.provider || "openrouter",
        aiModel: settings.aiConfig?.model || "openai/gpt-4o-mini",
      },
    });
  });

  app.get("/api/storage-info", (_req, res) => {
    res.json({ success: true, data: storage.getStorageStats() });
  });

  app.post("/api/storage/open", (_req, res) => {
    const target = storage.getStorageStats().path;
    if (process.platform === "win32") {
      exec(`explorer "${target}"`);
    }
    res.json({ success: true, data: { path: target } });
  });

  app.get("/api/history", (_req, res) => {
    res.json({ success: true, data: storage.getHistory() });
  });

  app.post("/api/history", (req, res) => {
    const next = storage.appendHistory(req.body || {});
    res.json({ success: true, data: next });
  });

  app.post("/api/images", (req, res) => {
    const { dataUrl } = req.body || {};
    if (!dataUrl || typeof dataUrl !== "string") {
      return res.status(400).json({ success: false, error: "dataUrl is required" });
    }
    const saved = storage.saveImageFile(dataUrl);
    let width = 0;
    let height = 0;
    try {
      const dims = getImageDimensions(fs.readFileSync(saved.fullPath));
      if (dims) {
        width = dims.width || 0;
        height = dims.height || 0;
      }
    } catch { }
    return res.json({
      success: true,
      data: {
        filename: saved.filename,
        url: `/data/images/${saved.filename}`,
        width,
        height,
        lowRes: width > 0 && width < 1080,
      },
    });
  });

  app.get("/api/logos", (_req, res) => {
    res.json({ success: true, data: storage.listLogos() });
  });

  app.post("/api/logos", (req, res) => {
    const { dataUrl, filename } = req.body || {};
    if (!dataUrl || typeof dataUrl !== "string") {
      return res.status(400).json({ success: false, error: "dataUrl is required" });
    }
    const saved = storage.saveImageFile(dataUrl, storage.LOGOS_DIR, filename || "");
    res.json({ success: true, data: { filename: saved.filename, url: `/assets/logos/${encodeURIComponent(saved.filename)}` } });
  });

  app.get("/api/flags", (_req, res) => {
    const flags = COUNTRY_FLAGS.map((f) => ({
      id: `flag:${f.code}`,
      code: f.code,
      name: f.name,
      url: `/flags/${f.code}.svg`,
    }));
    res.json({ success: true, data: flags });
  });

  app.post("/api/caption", async (req, res) => {
    try {
      const data = await aiPipeline.generateCaption({ ...(req.body || {}), ...getAiEnvOptions() });
      return res.json({ success: true, data });
    } catch (err) {
      return res.status(400).json({ success: false, error: err.message || "Caption failed" });
    }
  });

  // Queue, History Delete, Custom Templates, Content Mix, News Finder & Daily Brief
  app.delete("/api/history/:id", (req, res) => {
    res.json({ success: true, data: storage.deleteHistoryItem(req.params.id) });
  });

  app.get("/api/queue", (_req, res) => {
    res.json({ success: true, data: storage.getQueue() });
  });

  app.post("/api/queue", (req, res) => {
    res.json({ success: true, data: storage.addQueueItem(req.body || {}) });
  });

  app.patch("/api/queue/:id", (req, res) => {
    res.json({ success: true, data: storage.updateQueueItem(req.params.id, req.body || {}) });
  });

  app.delete("/api/queue/:id", (req, res) => {
    res.json({ success: true, data: storage.deleteQueueItem(req.params.id) });
  });

  app.get("/api/custom-templates", (_req, res) => {
    res.json({ success: true, data: storage.getSavedTemplates() });
  });

  app.post("/api/custom-templates", (req, res) => {
    res.json({ success: true, data: storage.saveCustomTemplate(req.body || {}) });
  });

  app.get("/api/content-mix", (req, res) => {
    const days = Math.min(90, Math.max(1, Number(req.query.days) || 14));
    const settings = storage.getSettings();
    const history = storage.getHistory();
    res.json({ success: true, data: computeContentMix(history, settings.targetMix, days) });
  });

  function getMergedFeeds() {
    const settings = storage.getSettings();
    return Array.isArray(settings.rssFeeds) ? settings.rssFeeds.filter((f) => f && f.url) : [];
  }

  app.get("/api/rss-feeds", (_req, res) => {
    res.json({
      success: true,
      data: {
        feeds: getMergedFeeds(),
        buckets: newsFinder.CONTENT_BUCKETS,
      },
    });
  });

  app.post("/api/rss-feeds", async (req, res) => {
    try {
      const { url, name, category } = req.body || {};
      const discovered = await newsFinder.discoverRssFeed(url, { name, category });
      const current = storage.getSettings();
      const existing = Array.isArray(current.rssFeeds) ? current.rssFeeds.filter((f) => f && f.url) : [];
      const normUrl = discovered.feed.url.toLowerCase();
      if (existing.some((f) => String(f.url || "").toLowerCase() === normUrl)) {
        return res.status(409).json({
          success: false,
          error: "This website feed is already in your RSS Feeder list.",
        });
      }
      let nextId = discovered.feed.id;
      if (existing.some((f) => f.id === nextId)) {
        nextId = `${nextId}-${Date.now().toString(36)}`;
      }
      const nextFeed = { ...discovered.feed, id: nextId };
      const nextFeeds = [...existing, nextFeed];
      storage.saveSettings({ ...current, rssFeeds: nextFeeds });
      newsFinder.resetNewsCache();
      res.json({
        success: true,
        data: {
          feed: nextFeed,
          feeds: nextFeeds,
          itemCount: discovered.itemCount,
        },
      });
    } catch (err) {
      res.status(400).json({
        success: false,
        error: err.message || "Could not add RSS feed",
      });
    }
  });

  app.post("/api/rss-feeds/clear", (_req, res) => {
    const current = storage.getSettings();
    storage.saveSettings({ ...current, rssFeeds: [] });
    newsFinder.resetNewsCache();
    res.json({ success: true, data: { feeds: [] } });
  });

  app.patch("/api/rss-feeds/:id", (req, res) => {
    const { category } = req.body || {};
    const nextCat = String(category || "").trim();
    if (!nextCat) {
      return res.status(400).json({ success: false, error: "category is required" });
    }
    const current = storage.getSettings();
    const existing = Array.isArray(current.rssFeeds) ? current.rssFeeds : [];
    const idx = existing.findIndex((f) => f.id === req.params.id);
    if (idx < 0) {
      return res.status(404).json({ success: false, error: "Feed not found" });
    }
    const nextFeeds = existing.map((f, i) => (i === idx ? { ...f, category: nextCat } : f));
    storage.saveSettings({ ...current, rssFeeds: nextFeeds });
    newsFinder.resetNewsCache();
    res.json({ success: true, data: { feed: nextFeeds[idx], feeds: nextFeeds } });
  });

  app.delete("/api/rss-feeds/:id", (req, res) => {
    const targetId = String(req.params.id || "").trim();
    const current = storage.getSettings();
    const existing = Array.isArray(current.rssFeeds) ? current.rssFeeds : [];
    const nextFeeds = existing.filter((f) => f && f.id !== targetId);
    storage.saveSettings({ ...current, rssFeeds: nextFeeds });
    newsFinder.resetNewsCache();
    res.json({ success: true, data: { feeds: nextFeeds } });
  });

  app.get("/api/news", async (req, res) => {
    try {
      const feeds = getMergedFeeds();
      let items = await newsFinder.fetchFeedItems(feeds, { force: req.query.refresh === "1" });
      if (req.query.source) {
        items = items.filter((i) => i.sourceId === req.query.source);
      }
      if (req.query.category) {
        items = items.filter((i) => i.category.toLowerCase() === String(req.query.category).toLowerCase());
      }
      if (req.query.q) {
        const q = String(req.query.q).toLowerCase();
        items = items.filter((i) => i.title.toLowerCase().includes(q) || i.snippet.toLowerCase().includes(q));
      }
      res.json({ success: true, data: { items: items.slice(0, 60), feeds, buckets: newsFinder.CONTENT_BUCKETS } });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message || "News fetch failed" });
    }
  });

  app.post("/api/recap", async (req, res) => {
    try {
      const items = await newsFinder.fetchFeedItems(getMergedFeeds());
      const top3 = items.slice(0, 3);
      const periodLabel = req.body?.period === "week" ? "Top luxury news of this week!" : "What just happened in the world of luxury in the last 24 hours?";

      const slides = [
        { type: "cover", template: "roundup", headline: periodLabel, category: "RECAP" },
        ...top3.map((item) => ({
          type: "photo-text",
          bodyText: `**${item.sourceName}**: ${item.title}\n\n${item.snippet || ""}`.trim(),
          imageSuggestion: `${item.category} photo for: ${item.title}`,
        })),
        {
          type: "cta",
          headline: "Follow for more legendary moments from the worlds of luxury, wealth and global events",
        },
      ];
      res.json({ success: true, data: { slides, items: top3 } });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message || "Recap failed" });
    }
  });

  app.get("/api/daily-brief", async (req, res) => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const cached = storage.getCachedDailyBrief();
      if (cached && cached.date === today && req.query.refresh !== "1") {
        return res.json({ success: true, data: cached });
      }
      const settings = storage.getSettings();
      const mix = computeContentMix(storage.getHistory(), settings.targetMix, 14);
      const items = await newsFinder.fetchFeedItems(getMergedFeeds());
      const top10 = newsFinder.rankDailyBrief(items, mix.suggestedCategory);
      const brief = storage.saveCachedDailyBrief({
        date: today,
        suggestedCategory: mix.suggestedCategory,
        items: top10,
      });
      res.json({ success: true, data: brief });
    } catch (err) {
      res.status(500).json({ success: false, error: err.message || "Daily brief failed" });
    }
  });

  app.post("/api/generate", async (req, res) => {
    try {
      const { topic, template, autoRender } = req.body || {};
      if (!topic || typeof topic !== "string" || !topic.trim()) {
        return res.status(400).json({
          success: false,
          error: "topic is required",
        });
      }

      const generated = await aiPipeline.generatePostFromTopic(topic.trim(), getAiEnvOptions());
      let renderResult = null;

      if (autoRender) {
        const tpl = getTemplate(template || "portrait");
        const rendered = await renderer.renderGraphic({
          templateId: tpl.id,
          mainImage: generated.mainImage,
          circleImage: generated.circleImage,
          headline: generated.headline,
        });
        renderResult = {
          filename: rendered.filename,
          url: `/outputs/${rendered.filename}`,
        };
      }

      return res.json({
        success: true,
        data: {
          ...generated,
          render: renderResult,
        },
      });
    } catch (err) {
      return res.status(500).json({
        success: false,
        error: err.message || "Generation failed",
      });
    }
  });

  return app;
}

module.exports = { createApp };
