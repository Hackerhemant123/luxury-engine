const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const storage = require("./storage");
const { createZipBuffer } = require("./carousel");

const ROOT_DIR = path.resolve(__dirname, "..");
const DEFAULT_READY_DIR = path.join(ROOT_DIR, "output", "ready");
const DEFAULT_OUTPUTS_DIR = path.join(ROOT_DIR, "outputs");
const VALID_STATUSES = new Set(["ready", "needs-review", "queued", "scheduled", "buffer-scheduled", "publishing", "posted", "missed"]);

/**
 * Creates a Ready To Post store + Express router with injectable directories for testing.
 */
function createReadyPostsService(options = {}) {
  const readyDir = options.readyDir || DEFAULT_READY_DIR;
  const outputsDir = options.outputsDir || DEFAULT_OUTPUTS_DIR;
  const store = options.storage || storage;
  const metadataPath = options.metadataPath || store.READY_POSTS_PATH;

  function ensureReadyDir() {
    fs.mkdirSync(readyDir, { recursive: true });
  }

  function readAll() {
    const list = store.getReadyPosts(metadataPath);
    return Array.isArray(list)
      ? [...list].sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
      : [];
  }

  function writeAll(list) {
    return store.saveReadyPosts(list, metadataPath);
  }

  function getById(id) {
    return readAll().find((p) => p.id === id) || null;
  }

  function upsertPost(payload = {}) {
    ensureReadyDir();
    const list = readAll();
    const requestedId = typeof payload.id === "string" && payload.id.trim() ? payload.id.trim() : "";
    const existingIdx = requestedId ? list.findIndex((p) => p.id === requestedId) : -1;
    const isUpdate = existingIdx >= 0;
    const existing = isUpdate ? list[existingIdx] : null;

    const id = isUpdate ? existing.id : requestedId || crypto.randomUUID();
    const now = new Date().toISOString();
    const postDir = path.join(readyDir, id);
    fs.mkdirSync(postDir, { recursive: true });

    const sourceFiles = Array.isArray(payload.renderedFiles) ? payload.renderedFiles : [];
    const savedSlides = [];

    if (sourceFiles.length > 0) {
      // Remove stale slide files when re-rendering with fewer slides
      for (const f of fs.readdirSync(postDir)) {
        if (/^slide-\d+\.png$/i.test(f)) {
          fs.rmSync(path.join(postDir, f), { force: true });
        }
      }
      sourceFiles.forEach((item, idx) => {
        const rawName = path.basename(String(item.filename || item.file || ""));
        const srcPath = item.srcPath ? path.resolve(item.srcPath) : path.join(outputsDir, rawName);
        if (!rawName || !fs.existsSync(srcPath)) {
          throw new Error(`Rendered slide file not found: ${rawName || "unknown"}`);
        }
        const destName = `slide-${String(idx + 1).padStart(2, "0")}.png`;
        fs.copyFileSync(srcPath, path.join(postDir, destName));
        savedSlides.push({
          index: typeof item.index === "number" ? item.index : idx,
          type: item.type || "slide",
          file: destName,
        });
      });
    } else if (existing?.slides?.length) {
      savedSlides.push(...existing.slides);
    }

    const nextStatus = VALID_STATUSES.has(payload.status)
      ? payload.status
      : existing?.status || "ready";

    const record = {
      id,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
      title: String(payload.title ?? existing?.title ?? "Untitled Post").trim() || "Untitled Post",
      category: String(payload.category ?? existing?.category ?? "").trim(),
      sourceUrl: String(payload.sourceUrl ?? existing?.sourceUrl ?? "").trim(),
      slides: savedSlides,
      caption: String(payload.caption ?? existing?.caption ?? ""),
      status: nextStatus,
      scheduledAt: payload.scheduledAt !== undefined ? payload.scheduledAt : existing?.scheduledAt || null,
      igMediaId: payload.igMediaId !== undefined ? payload.igMediaId : existing?.igMediaId || "",
      permalink: payload.permalink !== undefined ? payload.permalink : existing?.permalink || "",
      publishedAt: payload.publishedAt !== undefined ? payload.publishedAt : existing?.publishedAt || "",
      lastError: payload.lastError !== undefined ? payload.lastError : existing?.lastError || "",
      previousStatus: payload.previousStatus !== undefined ? payload.previousStatus : existing?.previousStatus || "",
      hookLab: payload.hookLab !== undefined ? payload.hookLab : existing?.hookLab || null,
      studioState: payload.studioState !== undefined ? payload.studioState : existing?.studioState || null,
    };

    const nextList = isUpdate
      ? list.map((p, idx) => (idx === existingIdx ? record : p))
      : [record, ...list];

    writeAll(nextList);
    return { post: record, created: !isUpdate };
  }

  function patchPost(id, patch = {}) {
    const list = readAll();
    const idx = list.findIndex((p) => p.id === id);
    if (idx < 0) return null;

    const current = list[idx];
    const next = { ...current, updatedAt: new Date().toISOString() };
    if (patch.caption !== undefined) next.caption = String(patch.caption);
    if (patch.title !== undefined) next.title = String(patch.title).trim() || current.title;
    if (patch.scheduledAt !== undefined) next.scheduledAt = patch.scheduledAt;
    if (patch.igMediaId !== undefined) next.igMediaId = String(patch.igMediaId || "");
    if (patch.permalink !== undefined) next.permalink = String(patch.permalink || "");
    if (patch.publishedAt !== undefined) next.publishedAt = String(patch.publishedAt || "");
    if (patch.lastError !== undefined) next.lastError = String(patch.lastError || "");
    if (patch.previousStatus !== undefined) next.previousStatus = String(patch.previousStatus || "");
    if (patch.bufferPostId !== undefined) next.bufferPostId = String(patch.bufferPostId || "");
    if (patch.bufferScheduledAt !== undefined) next.bufferScheduledAt = patch.bufferScheduledAt ? String(patch.bufferScheduledAt) : null;
    if (patch.status !== undefined) {
      if (!VALID_STATUSES.has(patch.status)) {
        const err = new Error(`Invalid status: ${patch.status}`);
        err.statusCode = 400;
        throw err;
      }
      next.status = patch.status;
    }

    const nextList = list.map((p, i) => (i === idx ? next : p));
    writeAll(nextList);
    return next;
  }

  function schedulePost(id, scheduledAt) {
    const ms = Date.parse(scheduledAt);
    if (!scheduledAt || Number.isNaN(ms)) {
      const err = new Error("Valid scheduledAt ISO timestamp is required");
      err.statusCode = 400;
      throw err;
    }
    return patchPost(id, {
      status: "scheduled",
      scheduledAt: new Date(ms).toISOString(),
      lastError: "",
      previousStatus: "",
    });
  }

  function unschedulePost(id) {
    return patchPost(id, {
      status: "ready",
      scheduledAt: null,
      lastError: "",
      previousStatus: "",
    });
  }

  function deletePost(id) {
    const list = readAll();
    const exists = list.some((p) => p.id === id);
    if (!exists) return false;

    const nextList = list.filter((p) => p.id !== id);
    writeAll(nextList);

    const postDir = path.join(readyDir, path.basename(id));
    if (fs.existsSync(postDir)) {
      fs.rmSync(postDir, { recursive: true, force: true });
    }
    return true;
  }

  function buildDownloadZip(id) {
    const post = getById(id);
    if (!post) return null;

    const postDir = path.join(readyDir, path.basename(id));
    const entries = [];
    for (const s of post.slides || []) {
      const filePath = path.join(postDir, path.basename(s.file));
      if (fs.existsSync(filePath)) {
        entries.push({ name: path.basename(s.file), data: fs.readFileSync(filePath) });
      }
    }
    entries.push({
      name: "caption.txt",
      data: Buffer.from(String(post.caption || ""), "utf8"),
    });

    const safeSlug = String(post.title || "post")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 40) || "post";

    return {
      filename: `${safeSlug}-${id.slice(0, 8)}.zip`,
      buffer: createZipBuffer(entries),
    };
  }

  return {
    readyDir,
    readAll,
    getById,
    upsertPost,
    patchPost,
    schedulePost,
    unschedulePost,
    deletePost,
    buildDownloadZip,
  };
}

function registerReadyPostsRoutes(app, service) {
  app.get("/api/ready-posts", (req, res) => {
    let posts = service.readAll();
    if (req.query.status && req.query.status !== "all") {
      posts = posts.filter((p) => p.status === req.query.status);
    }
    if (req.query.q) {
      const q = String(req.query.q).toLowerCase();
      posts = posts.filter(
        (p) =>
          String(p.title || "").toLowerCase().includes(q) ||
          String(p.category || "").toLowerCase().includes(q)
      );
    }
    res.json({ success: true, data: posts });
  });

  app.get("/api/ready-posts/:id", (req, res) => {
    const post = service.getById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, error: "Ready post not found" });
    }
    return res.json({ success: true, data: post });
  });

  app.post("/api/ready-posts", (req, res) => {
    try {
      const body = req.body || {};
      const renderedFiles = Array.isArray(body.renderedFiles) ? body.renderedFiles : [];
      if (!body.id && renderedFiles.length === 0) {
        return res.status(400).json({ success: false, error: "renderedFiles is required for a new post" });
      }
      const { post, created } = service.upsertPost(body);
      return res.status(created ? 201 : 200).json({ success: true, data: post, created });
    } catch (err) {
      return res.status(err.statusCode || 400).json({ success: false, error: err.message || "Failed to save post" });
    }
  });

  app.patch("/api/ready-posts/:id", (req, res) => {
    try {
      const updated = service.patchPost(req.params.id, req.body || {});
      if (!updated) {
        return res.status(404).json({ success: false, error: "Ready post not found" });
      }
      return res.json({ success: true, data: updated });
    } catch (err) {
      return res.status(err.statusCode || 400).json({ success: false, error: err.message || "Failed to update post" });
    }
  });

  app.post("/api/ready-posts/:id/schedule", (req, res) => {
    try {
      const { scheduledAt } = req.body || {};
      const updated = service.schedulePost(req.params.id, scheduledAt);
      if (!updated) {
        return res.status(404).json({ success: false, error: "Ready post not found" });
      }
      return res.json({ success: true, data: updated });
    } catch (err) {
      return res.status(err.statusCode || 400).json({ success: false, error: err.message || "Failed to schedule post" });
    }
  });

  app.post("/api/ready-posts/:id/unschedule", (req, res) => {
    const updated = service.unschedulePost(req.params.id);
    if (!updated) {
      return res.status(404).json({ success: false, error: "Ready post not found" });
    }
    return res.json({ success: true, data: updated });
  });

  app.delete("/api/ready-posts/:id", (req, res) => {
    const removed = service.deletePost(req.params.id);
    if (!removed) {
      return res.status(404).json({ success: false, error: "Ready post not found" });
    }
    return res.json({ success: true, data: { deleted: true, id: req.params.id } });
  });

  app.get("/api/ready-posts/:id/download", (req, res) => {
    const zip = service.buildDownloadZip(req.params.id);
    if (!zip) {
      return res.status(404).json({ success: false, error: "Ready post not found" });
    }
    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="${zip.filename}"`);
    return res.send(zip.buffer);
  });
}

module.exports = {
  createReadyPostsService,
  registerReadyPostsRoutes,
  DEFAULT_READY_DIR,
};
