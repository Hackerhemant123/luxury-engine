const fs = require("node:fs");
const path = require("node:path");
const { extractImageMetadata } = require("./image-metadata");

const DEFAULT_CONFIG_PATH = path.resolve(__dirname, "..", "config", "license-domains.json");

function loadLicenseConfig(configPath = DEFAULT_CONFIG_PATH) {
  try {
    const raw = fs.readFileSync(configPath, "utf8");
    const parsed = JSON.parse(raw);
    return {
      whitelist: {
        stockFree: Array.isArray(parsed?.whitelist?.stockFree) ? parsed.whitelist.stockFree : [],
        pressRooms: Array.isArray(parsed?.whitelist?.pressRooms) ? parsed.whitelist.pressRooms : [],
      },
      redFlags: {
        stockAgencies: Array.isArray(parsed?.redFlags?.stockAgencies) ? parsed.redFlags.stockAgencies : [],
        majorPublications: Array.isArray(parsed?.redFlags?.majorPublications) ? parsed.redFlags.majorPublications : [],
      },
    };
  } catch {
    return {
      whitelist: { stockFree: [], pressRooms: [] },
      redFlags: { stockAgencies: [], majorPublications: [] },
    };
  }
}

function getHostname(rawUrl) {
  try {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    return new URL(rawUrl).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

function matchesDomain(hostname, domainList = []) {
  if (!hostname) return "";
  const cleanHost = hostname.toLowerCase().replace(/^www\./, "");
  for (const entry of domainList) {
    const d = String(entry || "").toLowerCase().replace(/^www\./, "").trim();
    if (!d) continue;
    if (cleanHost === d || cleanHost.endsWith(`.${d}`)) {
      return d;
    }
  }
  return "";
}

async function confirmWikimediaLicense(imageUrl, fetchImpl) {
  const parsed = new URL(imageUrl);
  const parts = parsed.pathname.split("/").filter(Boolean);
  const rawFile = decodeURIComponent(parts[parts.length - 1] || "").replace(/^\d+px-/, "");
  if (!rawFile) {
    return { verdict: "YELLOW", reason: "Wikimedia file name unclear — verify manually" };
  }
  const apiUrl = `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(`File:${rawFile}`)}&prop=imageinfo&iiprop=extmetadata&format=json`;
  const res = await fetchImpl(apiUrl, { signal: AbortSignal.timeout(8000) });
  if (!res || !res.ok) {
    return { verdict: "YELLOW", reason: "Wikimedia license check failed — verify manually" };
  }
  const json = await res.json();
  const pages = Object.values(json?.query?.pages || {});
  const ext = pages[0]?.imageinfo?.[0]?.extmetadata || {};
  const licenseShort = String(ext?.LicenseShortName?.value || "").trim();
  const copyrighted = String(ext?.Copyrighted?.value || "").toLowerCase();

  if (copyrighted === "true" && /all rights reserved/i.test(licenseShort)) {
    return { verdict: "RED", reason: `Wikimedia reports restricted license (${licenseShort})` };
  }
  if (licenseShort) {
    return { verdict: "GREEN", reason: `Wikimedia Commons (${licenseShort})` };
  }
  return { verdict: "YELLOW", reason: "Wikimedia license metadata missing — verify manually" };
}

async function confirmWhitelistApi(imageUrl, matchedDomain, env, fetchImpl) {
  if (matchedDomain.includes("wikimedia.org")) {
    try {
      return await confirmWikimediaLicense(imageUrl, fetchImpl);
    } catch {
      return { verdict: "YELLOW", reason: "Wikimedia license check failed — verify manually" };
    }
  }

  if (matchedDomain.includes("pexels.com") && env.PEXELS_API_KEY) {
    const m = imageUrl.match(/\/photos\/(\d+)\//);
    if (m) {
      try {
        const res = await fetchImpl(`https://api.pexels.com/v1/photos/${m[1]}`, {
          headers: { Authorization: env.PEXELS_API_KEY },
          signal: AbortSignal.timeout(8000),
        });
        if (!res || !res.ok) {
          return { verdict: "YELLOW", reason: "Pexels API check failed — verify manually" };
        }
        return { verdict: "GREEN", reason: "Whitelisted source (Pexels API confirmed)" };
      } catch {
        return { verdict: "YELLOW", reason: "Pexels API check failed — verify manually" };
      }
    }
  }

  if (matchedDomain.includes("unsplash.com") && env.UNSPLASH_ACCESS_KEY) {
    const m = imageUrl.match(/unsplash\.com\/photos\/([a-zA-Z0-9_-]+)/);
    if (m) {
      try {
        const res = await fetchImpl(`https://api.unsplash.com/photos/${m[1]}`, {
          headers: { Authorization: `Client-ID ${env.UNSPLASH_ACCESS_KEY}` },
          signal: AbortSignal.timeout(8000),
        });
        if (!res || !res.ok) {
          return { verdict: "YELLOW", reason: "Unsplash API check failed — verify manually" };
        }
        return { verdict: "GREEN", reason: "Whitelisted source (Unsplash API confirmed)" };
      } catch {
        return { verdict: "YELLOW", reason: "Unsplash API check failed — verify manually" };
      }
    }
  }

  return null;
}

async function loadImageBuffer({ localFilePath, imageUrl, fetchImpl }) {
  if (localFilePath && fs.existsSync(localFilePath)) {
    return fs.readFileSync(localFilePath);
  }
  if (imageUrl && /^https?:\/\//i.test(imageUrl) && fetchImpl) {
    try {
      const res = await fetchImpl(imageUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept: "image/*,*/*;q=0.8",
        },
        signal: AbortSignal.timeout(8000),
      });
      if (!res || !res.ok) return null;
      const ab = await res.arrayBuffer();
      if (ab.byteLength > 10 * 1024 * 1024) return null;
      return Buffer.from(ab);
    } catch {
      return null;
    }
  }
  return null;
}

async function runGoogleVisionWebDetection({ buffer, imageUrl, apiKey, fetchImpl }) {
  const imagePayload = buffer
    ? { content: buffer.toString("base64") }
    : { source: { imageUri: imageUrl } };

  const res = await fetchImpl(
    `https://vision.googleapis.com/v1/images:annotate?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requests: [
          {
            image: imagePayload,
            features: [{ type: "WEB_DETECTION", maxResults: 15 }],
          },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    }
  );
  if (!res || !res.ok) {
    throw new Error(`Google Vision failed (${res?.status || "network"})`);
  }
  const data = await res.json();
  const web = data?.responses?.[0]?.webDetection || {};
  const urls = [];
  for (const p of web.pagesWithMatchingImages || []) {
    if (p?.url) urls.push(p.url);
  }
  for (const img of [...(web.fullMatchingImages || []), ...(web.partialMatchingImages || [])]) {
    if (img?.url) urls.push(img.url);
  }
  return Array.from(new Set(urls));
}

async function runTinEyeSearch({ imageUrl, apiKey, fetchImpl }) {
  if (!imageUrl || !/^https?:\/\//i.test(imageUrl)) {
    throw new Error("TinEye requires a public image URL");
  }
  const endpoint = `https://api.tineye.com/rest/search/?image_url=${encodeURIComponent(imageUrl)}&limit=15`;
  const res = await fetchImpl(endpoint, {
    headers: { "X-API-Key": apiKey },
    signal: AbortSignal.timeout(12000),
  });
  if (!res || !res.ok) {
    throw new Error(`TinEye failed (${res?.status || "network"})`);
  }
  const data = await res.json();
  const urls = [];
  for (const m of data?.results?.matches || []) {
    for (const b of m?.backlinks || []) {
      if (b?.url) urls.push(b.url);
    }
  }
  return Array.from(new Set(urls));
}

async function checkImageLicense({
  imageUrl = "",
  sourceUrl = "",
  articleUrl = "",
  localFilePath = "",
  env = process.env,
  fetchImpl = globalThis.fetch,
  configPath = DEFAULT_CONFIG_PATH,
} = {}) {
  const effectiveUrl = String(sourceUrl || imageUrl || "").trim();
  const config = loadLicenseConfig(configPath);
  const imageHost = getHostname(effectiveUrl);

  // 1. Whitelist check
  const stockWhite = matchesDomain(imageHost, config.whitelist.stockFree);
  const pressWhite = matchesDomain(imageHost, config.whitelist.pressRooms);
  const whiteMatch = stockWhite || pressWhite;

  if (whiteMatch) {
    const apiCheck = await confirmWhitelistApi(effectiveUrl, whiteMatch, env, fetchImpl);
    if (apiCheck) {
      return {
        ...apiCheck,
        sourceType: "whitelist",
        metadata: { copyright: "", creator: "", credit: "" },
        matchedPages: [],
        redFlagMatches: [],
      };
    }
    return {
      verdict: "GREEN",
      reason: pressWhite ? `Whitelisted press room (${pressWhite})` : `Whitelisted source (${stockWhite})`,
      sourceType: "whitelist",
      metadata: { copyright: "", creator: "", credit: "" },
      matchedPages: [],
      redFlagMatches: [],
    };
  }

  // 2. Direct red-flag image host check
  const directAgency = matchesDomain(imageHost, config.redFlags.stockAgencies);
  const directPub = matchesDomain(imageHost, config.redFlags.majorPublications);
  if (directAgency || directPub) {
    return {
      verdict: "RED",
      reason: `Hosted on ${directAgency || directPub}`,
      sourceType: "domain",
      metadata: { copyright: "", creator: "", credit: "" },
      matchedPages: effectiveUrl ? [effectiveUrl] : [],
      redFlagMatches: [directAgency || directPub],
    };
  }

  // 3. Metadata scan (EXIF / IPTC / XMP)
  const buffer = await loadImageBuffer({ localFilePath, imageUrl: effectiveUrl, fetchImpl });
  const metadata = buffer
    ? extractImageMetadata(buffer)
    : { copyright: "", creator: "", credit: "", hasCopyrightNotice: false };

  if (metadata.hasCopyrightNotice) {
    const detail = metadata.copyright || metadata.credit || metadata.creator || "Copyright tag";
    return {
      verdict: "RED",
      reason: `Copyright in metadata (${detail.slice(0, 42)})`,
      sourceType: "metadata",
      metadata,
      matchedPages: [],
      redFlagMatches: [],
    };
  }

  // 4. Reverse image search (Google Vision Web Detection, TinEye fallback)
  let matchedPages = [];
  let searchRan = false;
  let searchFailed = false;

  if (env.GOOGLE_VISION_API_KEY && (buffer || /^https?:\/\//i.test(effectiveUrl))) {
    try {
      matchedPages = await runGoogleVisionWebDetection({
        buffer,
        imageUrl: effectiveUrl,
        apiKey: env.GOOGLE_VISION_API_KEY,
        fetchImpl,
      });
      searchRan = true;
    } catch {
      searchFailed = true;
    }
  }

  if (!searchRan && env.TINEYE_API_KEY && /^https?:\/\//i.test(effectiveUrl)) {
    try {
      matchedPages = await runTinEyeSearch({
        imageUrl: effectiveUrl,
        apiKey: env.TINEYE_API_KEY,
        fetchImpl,
      });
      searchRan = true;
      searchFailed = false;
    } catch {
      searchFailed = true;
    }
  }

  if (searchRan) {
    const redMatches = [];
    for (const pageUrl of matchedPages) {
      const host = getHostname(pageUrl);
      const hit = matchesDomain(host, config.redFlags.stockAgencies) || matchesDomain(host, config.redFlags.majorPublications);
      if (hit && !redMatches.includes(hit)) redMatches.push(hit);
    }
    if (redMatches.length > 0) {
      return {
        verdict: "RED",
        reason: `Found on ${redMatches[0]}`,
        sourceType: "reverse-search",
        metadata,
        matchedPages: matchedPages.slice(0, 10),
        redFlagMatches: redMatches,
      };
    }
    return {
      verdict: "YELLOW",
      reason: "Source unclear — not on trusted whitelist",
      sourceType: "reverse-search",
      metadata,
      matchedPages: matchedPages.slice(0, 10),
      redFlagMatches: [],
    };
  }

  // 5. Fallback: API key missing or reverse search failed -> always YELLOW, never GREEN
  return {
    verdict: "YELLOW",
    reason: searchFailed
      ? "Reverse search failed — verify source"
      : "Unknown source — add Vision/TinEye key for reverse search",
    sourceType: "fallback",
    metadata,
    matchedPages: [],
    redFlagMatches: [],
  };
}

module.exports = {
  DEFAULT_CONFIG_PATH,
  loadLicenseConfig,
  matchesDomain,
  checkImageLicense,
};
