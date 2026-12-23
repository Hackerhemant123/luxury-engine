const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const BUFFER_GRAPHQL_ENDPOINT = "https://api.buffer.com";

/**
 * Convert a local YYYY-MM-DD and HH:mm pair in Asia/Kolkata (+05:30) to a UTC ISO-8601 string.
 */
function toUtcIsoFromKolkata(dateStr, timeStr) {
  const cleanDate = String(dateStr || "").trim();
  const cleanTime = String(timeStr || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
    const err = new Error("Valid date (YYYY-MM-DD) is required");
    err.statusCode = 400;
    throw err;
  }
  if (!/^\d{2}:\d{2}$/.test(cleanTime)) {
    const err = new Error("Valid time (HH:mm) is required");
    err.statusCode = 400;
    throw err;
  }
  const dt = new Date(`${cleanDate}T${cleanTime}:00+05:30`);
  if (Number.isNaN(dt.getTime())) {
    const err = new Error("Invalid date/time");
    err.statusCode = 400;
    throw err;
  }
  return dt.toISOString();
}

/**
 * Upload a local PNG/image file to Cloudinary and return its public https secure_url.
 */
async function uploadImageToCloudinary(filePath, cloudinaryConfig = {}, fetchImpl = globalThis.fetch) {
  const cloudName = String(cloudinaryConfig.cloudName || "").trim();
  const apiKey = String(cloudinaryConfig.apiKey || "").trim();
  const apiSecret = String(cloudinaryConfig.apiSecret || "").trim();
  const uploadPreset = String(cloudinaryConfig.uploadPreset || "").trim();

  if (!cloudName) {
    const err = new Error("Cloudinary Cloud Name is not configured in Settings -> Connected apps");
    err.statusCode = 400;
    throw err;
  }
  if (!uploadPreset && (!apiKey || !apiSecret)) {
    const err = new Error("Cloudinary credentials (API Key + API Secret, or Upload Preset) are required in Settings");
    err.statusCode = 400;
    throw err;
  }
  if (!fs.existsSync(filePath)) {
    const err = new Error(`Slide image file missing on disk: ${path.basename(filePath)}`);
    err.statusCode = 404;
    throw err;
  }

  const fileBuf = fs.readFileSync(filePath);
  const form = new FormData();
  form.append("file", new Blob([fileBuf], { type: "image/png" }), path.basename(filePath));

  if (apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = crypto
      .createHash("sha1")
      .update(`timestamp=${timestamp}${apiSecret}`)
      .digest("hex");
    form.append("api_key", apiKey);
    form.append("timestamp", String(timestamp));
    form.append("signature", signature);
  } else {
    form.append("upload_preset", uploadPreset);
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
  let res;
  try {
    res = await fetchImpl(endpoint, { method: "POST", body: form });
  } catch (err) {
    const netErr = new Error(`Cloudinary upload failed: ${err.message || "Network error"}`);
    netErr.statusCode = 502;
    throw netErr;
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok || !data?.secure_url) {
    const detail = data?.error?.message || `HTTP ${res.status}`;
    const upErr = new Error(`Cloudinary upload failed: ${detail}`);
    upErr.statusCode = res.status >= 400 ? res.status : 502;
    throw upErr;
  }

  return data.secure_url;
}

/**
 * Execute a GraphQL query or mutation against Buffer's official API.
 */
async function bufferGraphQL(apiKey, query, variables = {}, fetchImpl = globalThis.fetch) {
  const token = String(apiKey || "").trim();
  if (!token) {
    const err = new Error("Buffer API key is not configured in Settings -> Connected apps");
    err.statusCode = 400;
    throw err;
  }

  let res;
  try {
    res = await fetchImpl(BUFFER_GRAPHQL_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ query, variables }),
    });
  } catch (err) {
    const netErr = new Error(`Could not reach Buffer API: ${err.message || "Network error"}`);
    netErr.statusCode = 502;
    throw netErr;
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }

  if (res.status === 401 || res.status === 403) {
    const authErr = new Error("Buffer rejected the API key (unauthorized)");
    authErr.statusCode = 401;
    throw authErr;
  }

  if (!res.ok) {
    const msg = json?.errors?.[0]?.message || json?.message || `Buffer API HTTP ${res.status}`;
    const apiErr = new Error(`Buffer API error: ${msg}`);
    apiErr.statusCode = res.status;
    throw apiErr;
  }

  if (Array.isArray(json?.errors) && json.errors.length > 0) {
    const apiErr = new Error(`Buffer rejected the request: ${json.errors[0].message || "GraphQL error"}`);
    apiErr.statusCode = 400;
    throw apiErr;
  }

  return json?.data || {};
}

function createBufferService({ storage, readyPostsService, fetchImpl = globalThis.fetch }) {
  function getBufferConfig() {
    const cfg = storage.getSettings().buffer || {};
    return {
      ...cfg,
      apiKey: String(cfg.apiKey || process.env.BUFFER_API_KEY || "").trim(),
    };
  }

  function getCloudinaryConfig() {
    const cfg = storage.getSettings().cloudinary || {};
    return {
      ...cfg,
      cloudName: String(cfg.cloudName || process.env.CLOUDINARY_CLOUD_NAME || "").trim(),
      apiKey: String(cfg.apiKey || process.env.CLOUDINARY_API_KEY || "").trim(),
      apiSecret: String(cfg.apiSecret || process.env.CLOUDINARY_API_SECRET || "").trim(),
      uploadPreset: String(cfg.uploadPreset || process.env.CLOUDINARY_UPLOAD_PRESET || "").trim(),
    };
  }

  async function listChannels() {
    const { apiKey } = getBufferConfig();
    const orgData = await bufferGraphQL(
      apiKey,
      `query GetOrganizations {
        account {
          organizations {
            id
            name
          }
        }
      }`,
      {},
      fetchImpl
    );

    const orgs = orgData?.account?.organizations || [];
    const channels = [];

    for (const org of orgs) {
      const chData = await bufferGraphQL(
        apiKey,
        `query GetChannels($orgId: OrganizationId!) {
          channels(input: { organizationId: $orgId }) {
            id
            name
            displayName
            service
            avatar
            isQueuePaused
          }
        }`,
        { orgId: org.id },
        fetchImpl
      );
      for (const ch of chData?.channels || []) {
        channels.push({
          ...ch,
          organizationId: org.id,
          organizationName: org.name || "",
        });
      }
    }

    // Put Instagram channels first
    channels.sort((a, b) => {
      const aIg = String(a.service || "").toLowerCase() === "instagram" ? 0 : 1;
      const bIg = String(b.service || "").toLowerCase() === "instagram" ? 0 : 1;
      return aIg - bIg;
    });

    return { organizations: orgs, channels };
  }

  async function testConnection() {
    const { apiKey } = getBufferConfig();
    if (!String(apiKey || "").trim()) {
      return { ok: false, message: "Buffer API key is not saved yet" };
    }
    try {
      const { channels } = await listChannels();
      const igCount = channels.filter((c) => String(c.service || "").toLowerCase() === "instagram").length;
      return {
        ok: true,
        channelCount: channels.length,
        instagramCount: igCount,
        message: igCount
          ? `Connected (${igCount} Instagram channel${igCount === 1 ? "" : "s"}, ${channels.length} total)`
          : `Connected (${channels.length} channel${channels.length === 1 ? "" : "s"})`,
      };
    } catch (err) {
      return { ok: false, message: err.message || "Buffer connection failed" };
    }
  }

  async function scheduleReadyPost({ postId, channelId, date, time, caption }) {
    const post = readyPostsService.getById(postId);
    if (!post) {
      const err = new Error("Ready post not found");
      err.statusCode = 404;
      throw err;
    }
    if (!channelId) {
      const err = new Error("Please select a Buffer channel");
      err.statusCode = 400;
      throw err;
    }

    const dueAt = toUtcIsoFromKolkata(date, time);
    const slides = Array.isArray(post.slides) ? post.slides : [];
    if (slides.length === 0) {
      const err = new Error("This post has no rendered slides to schedule");
      err.statusCode = 400;
      throw err;
    }

    const postDir = path.join(readyPostsService.readyDir, postId);
    const cloudinaryCfg = getCloudinaryConfig();
    const imageUrls = [];
    for (const slide of slides.slice(0, 10)) {
      const filePath = path.join(postDir, slide.file);
      const secureUrl = await uploadImageToCloudinary(filePath, cloudinaryCfg, fetchImpl);
      imageUrls.push(secureUrl);
    }

    const { apiKey } = getBufferConfig();
    const finalText = String(caption !== undefined ? caption : post.caption || "").trim();

    const mutation = `mutation CreateInstagramCarousel($input: CreatePostInput!) {
      createPost(input: $input) {
        __typename
        ... on PostActionSuccess {
          post {
            id
            text
            dueAt
            status
          }
        }
        ... on MutationError {
          message
        }
      }
    }`;

    const variables = {
      input: {
        text: finalText,
        channelId: String(channelId).trim(),
        schedulingType: "automatic",
        mode: "customScheduled",
        dueAt,
        assets: imageUrls.map((url) => ({ image: { url } })),
        metadata: {
          instagram: {
            type: "post",
            shouldShareToFeed: true,
          },
        },
      },
    };

    const data = await bufferGraphQL(apiKey, mutation, variables, fetchImpl);
    const result = data?.createPost;
    if (!result) {
      const err = new Error("Buffer returned an empty response");
      err.statusCode = 502;
      throw err;
    }
    if (result.__typename === "MutationError" || result.message) {
      const err = new Error(`Buffer rejected the post: ${result.message || "Unknown error"}`);
      err.statusCode = 400;
      throw err;
    }

    const bufferPost = result.post || {};
    const updated = readyPostsService.patchPost(postId, {
      caption: finalText,
      status: "buffer-scheduled",
      scheduledAt: dueAt,
      bufferPostId: bufferPost.id || "",
      bufferScheduledAt: dueAt,
      lastError: "",
      previousStatus: "",
    });

    return {
      post: updated,
      bufferPost,
      imageUrls,
      dueAt,
    };
  }

  return {
    testConnection,
    listChannels,
    scheduleReadyPost,
  };
}

module.exports = {
  BUFFER_GRAPHQL_ENDPOINT,
  toUtcIsoFromKolkata,
  uploadImageToCloudinary,
  bufferGraphQL,
  createBufferService,
};
