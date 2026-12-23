const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const puppeteer = require("puppeteer");
const { JSDOM } = require("jsdom");
const { Readability } = require("@mozilla/readability");
const { getImageDimensions } = require("./image-utils");
const { IMAGES_DIR } = require("./storage");

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9",
  Referer: "https://www.google.com/",
};

const SKIP_IMAGE_PATTERN =
  /(logo|icon|favicon|avatar|badge|sprite|pixel|tracker|1x1|ad[_-]?banner|doubleclick|googlesyndication|adservice|adsystem|scorecardresearch|taboola|outbrain|\/ads\/|sponsor|gravatar|spacer|blank\.gif|\.svg(\?|$)|\.ico(\?|$)|format=svg)/i;

const JUNK_ATTR_PATTERN = /\b(logo|icon|favicon|avatar|badge|sprite|pixel|tracker|ad|ads|advert|sponsor|emoji)\b/i;
const JUNK_CONTAINER_SELECTOR =
  'nav, footer, aside, [class*="sidebar"], [class*="avatar"], [class*="author"], [class*="related"], [class*="recommended"], [class*="promo"], [class*="newsletter"], [class*="sponsor"], [class*="ad-"], [class*="social"], [class*="share"], [class*="comment"]';

const MIN_ARTICLE_CHARS = 500;
const MIN_IMAGE_WIDTH = 600;
const LOW_RES_WIDTH = 1080;
const REQUEST_TIMEOUT_MS = 20000;
const IMAGE_DOWNLOAD_TIMEOUT_MS = 12000;
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const MAX_CANDIDATE_IMAGES = 24;
const MAX_REDIRECTS = 10;

const RESIZE_QUERY_PARAMS = new Set([
  "w",
  "width",
  "h",
  "height",
  "resize",
  "fit",
  "quality",
  "q",
  "dpr",
  "s",
  "size",
  "crop",
  "auto",
  "format",
  "fm",
  "imwidth",
  "mw",
  "output",
  "webp",
  "ssl",
]);

function createFetchError(message, reason, details = {}) {
  const err = new Error(message);
  err.reason = reason;
  err.details = details;
  return err;
}

function validatePublicUrl(rawUrl) {
  let candidate = String(rawUrl || "").trim();
  if (candidate && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate) && /^[a-z0-9.-]+\.[a-z]{2,}(\/|$|\?|#)/i.test(candidate)) {
    candidate = `https://${candidate}`;
  }
  let parsed;
  try {
    parsed = new URL(candidate);
  } catch {
    throw createFetchError("Invalid URL", "invalid url");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw createFetchError("Invalid URL: only http and https are supported", "invalid url");
  }
  const host = parsed.hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host === "::1") {
    throw createFetchError("Invalid URL: local addresses are not allowed", "invalid url");
  }
  return parsed.toString();
}

function resolveUrl(candidate, baseUrl) {
  if (!candidate || typeof candidate !== "string") return "";
  const trimmed = candidate.trim();
  if (!trimmed || trimmed.startsWith("data:") || trimmed.startsWith("blob:")) return "";
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== "http:" && resolved.protocol !== "https:") return "";
    return resolved.toString();
  } catch {
    return "";
  }
}

function estimateUrlWidthHint(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    for (const key of ["w", "width", "imwidth", "mw"]) {
      const val = parseInt(parsed.searchParams.get(key) || "", 10);
      if (val > 0) return val;
    }
    const resize = parsed.searchParams.get("resize") || "";
    const resizeMatch = resize.match(/^(\d+)[,x]/i);
    if (resizeMatch) return parseInt(resizeMatch[1], 10);
    const pathMatch = parsed.pathname.match(/(?:\/w_|\/width=|[-_])(\d{3,4})(?:x\d{3,4}|w)?(?=\/|\.[a-z0-9]+$)/i);
    if (pathMatch) return parseInt(pathMatch[1], 10);
  } catch {
    // Ignore invalid URL
  }
  return 0;
}

function normalizeImageDedupeKey(rawUrl) {
  try {
    let parsed = new URL(rawUrl);
    if (parsed.pathname.includes("/_next/image") && parsed.searchParams.get("url")) {
      const inner = resolveUrl(parsed.searchParams.get("url"), parsed.origin);
      if (inner) parsed = new URL(inner);
    }

    let cleanPath = parsed.pathname
      .replace(/\/cdn-cgi\/image\/[^/]+/i, "")
      .replace(/\/fit-in\/\d+x\d+/gi, "")
      .replace(/\/resize\/\d+x\d+/gi, "")
      .replace(/\/(?:w|h|q|c|f|dpr|ar|g)_[^/]+/gi, "")
      .replace(/(?:-\d+x\d+|_\d+x\d+|-\d+w|-scaled|@[23]x)(?=\.[a-z0-9]{2,5}$)/i, "");

    const keptParams = [];
    for (const [k, v] of parsed.searchParams.entries()) {
      if (!RESIZE_QUERY_PARAMS.has(k.toLowerCase())) {
        keptParams.push([k, v]);
      }
    }
    keptParams.sort((a, b) => a[0].localeCompare(b[0]) || a[1].localeCompare(b[1]));
    const qs = keptParams.map(([k, v]) => `${k}=${v}`).join("&");
    return `${parsed.origin}${cleanPath}${qs ? "?" + qs : ""}`.toLowerCase();
  } catch {
    return String(rawUrl || "").toLowerCase();
  }
}

function parseLargestSrcsetEntry(srcsetStr, baseUrl) {
  if (!srcsetStr || typeof srcsetStr !== "string") return null;
  const entries = [];
  const re = /(\S+)(?:\s+(\d+(?:\.\d+)?)(w|x))?/gi;
  let match;
  while ((match = re.exec(srcsetStr)) !== null) {
    const rawUrl = match[1].replace(/,+$/, "");
    const val = match[2] ? Number(match[2]) : 0;
    const unit = (match[3] || "").toLowerCase();
    const url = resolveUrl(rawUrl, baseUrl);
    if (!url || SKIP_IMAGE_PATTERN.test(url)) continue;
    const score = unit === "w" ? val : unit === "x" ? val * 1000 : 1;
    const widthHint = unit === "w" ? Math.round(val) : estimateUrlWidthHint(url);
    entries.push({ url, score, widthHint });
  }
  if (!entries.length) return null;
  entries.sort((a, b) => b.score - a.score);
  return entries[0];
}

function isJunkImageElement(el, url) {
  if (!url || SKIP_IMAGE_PATTERN.test(url)) return true;
  if (!el) return false;
  const attrText = [
    el.getAttribute?.("alt") || "",
    el.getAttribute?.("class") || "",
    el.getAttribute?.("id") || "",
  ].join(" ");
  if (JUNK_ATTR_PATTERN.test(attrText)) return true;
  if (el.getAttribute?.("aria-hidden") === "true") return true;
  if (typeof el.closest === "function" && el.closest(JUNK_CONTAINER_SELECTOR)) return true;
  return false;
}

async function resolveRedirects(startUrl, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const maxRedirects = options.maxRedirects || MAX_REDIRECTS;
  const visited = new Set();
  const redirectChain = [];
  let current = startUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    if (visited.has(current)) {
      throw createFetchError("This site blocks reading. Paste the article text instead", "redirect loop", {
        redirectChain,
      });
    }
    visited.add(current);
    redirectChain.push(current);

    let res;
    try {
      res = await fetchImpl(current, {
        method: "GET",
        headers: BROWSER_HEADERS,
        redirect: "manual",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      const reason = err?.name === "TimeoutError" || err?.name === "AbortError" ? "timeout" : "network error";
      throw createFetchError("This site blocks reading. Paste the article text instead", reason, {
        redirectChain,
        cause: err.message,
      });
    }

    const status = res?.status || 0;
    const isRedirect = status >= 300 && status < 400;
    const location = res?.headers?.get ? res.headers.get("location") : null;

    if (isRedirect && location) {
      current = resolveUrl(location, current) || current;
      continue;
    }

    return {
      finalUrl: res?.url || current,
      redirectChain,
      initialResponse: res,
    };
  }

  throw createFetchError("This site blocks reading. Paste the article text instead", "redirect loop", {
    redirectChain,
  });
}

async function fetchHtmlWithRetry(url, fetchImpl) {
  let lastErr = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetchImpl(url, {
        headers: BROWSER_HEADERS,
        redirect: "follow",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      if (res && res.ok) {
        const html = await res.text();
        return { ok: true, status: res.status, html, finalUrl: res.url || url };
      }
      const status = res?.status || 0;
      lastErr = {
        status,
        reason: status === 403 ? "403 blocked" : status === 401 ? "401 unauthorized" : status === 429 ? "429 rate limited" : `HTTP ${status}`,
      };
      if (status < 500 && status !== 429) break;
    } catch (err) {
      lastErr = {
        status: 0,
        reason: err?.name === "TimeoutError" || err?.name === "AbortError" ? "timeout" : "network error",
        message: err.message,
      };
    }
  }
  return { ok: false, ...lastErr };
}

function cleanCreditText(raw) {
  let text = String(raw || "")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return "";
  text = text.replace(/^(?:photo|image|credit|photograph|courtesy(?:\s+of)?)\s*(?:by)?\s*[:\-]\s*/i, "").trim();
  if (text.length > 80) text = text.slice(0, 77).trim() + "...";
  return text;
}

function extractImageCreditFromElement(img) {
  const direct =
    img.getAttribute("data-credit") ||
    img.getAttribute("data-attribution") ||
    img.getAttribute("data-photographer") ||
    "";
  if (direct.trim()) return cleanCreditText(direct);

  const fig = img.closest("figure, [class*='image'], [class*='media'], [class*='photo']");
  if (fig) {
    const creditEl = fig.querySelector(
      "figcaption [class*='credit'], figcaption [class*='attribution'], [class*='credit'], [class*='attribution'], [class*='copyright'], figcaption"
    );
    if (creditEl && creditEl.textContent) {
      const txt = creditEl.textContent.replace(/\s+/g, " ").trim();
      const explicitMatch = txt.match(
        /(?:Photo|Image|Credit|Photograph|Courtesy(?:\s+of)?)(?:\s+by)?\s*[:\-]\s*([^.|;\n]{2,70})/i
      );
      if (explicitMatch) return cleanCreditText(explicitMatch[1]);

      const agencyMatch = txt.match(
        /(?:^|\/|\||©)\s*((?:Getty Images|AP(?:\s+Photo)?|AFP|Reuters|Shutterstock|Alamy|Splash News|Backgrid|WireImage|FilmMagic|Courtesy(?:\s+of)?\s+[^.|;\n]+))/i
      );
      if (agencyMatch) return cleanCreditText(agencyMatch[1]);

      if (creditEl.matches("[class*='credit'], [class*='attribution'], [class*='copyright']") && txt.length <= 80) {
        return cleanCreditText(txt);
      }
    }
  }
  return "";
}

function collectDomContainerImages(rootDoc, baseUrl, pushCandidate) {
  const container = rootDoc.querySelector("article, main, [role='main'], .article-body, .post-content, .entry-content") || rootDoc.body;
  if (!container) return;

  for (const img of container.querySelectorAll("img")) {
    if (isJunkImageElement(img, "ok")) continue;

    const attrW = parseInt(img.getAttribute("data-width") || img.getAttribute("width") || "0", 10);
    const attrH = parseInt(img.getAttribute("data-height") || img.getAttribute("height") || "0", 10);

    const srcsetCandidates = [];
    const parentPicture = typeof img.closest === "function" ? img.closest("picture") : null;
    if (parentPicture) {
      for (const source of parentPicture.querySelectorAll("source")) {
        const type = (source.getAttribute("type") || "").toLowerCase();
        if (type.includes("svg")) continue;
        for (const attr of ["srcset", "data-srcset", "data-lazy-srcset"]) {
          const picked = parseLargestSrcsetEntry(source.getAttribute(attr), baseUrl);
          if (picked) srcsetCandidates.push(picked);
        }
      }
    }
    for (const attr of ["srcset", "data-srcset", "data-lazy-srcset", "data-src-set"]) {
      const picked = parseLargestSrcsetEntry(img.getAttribute(attr), baseUrl);
      if (picked) srcsetCandidates.push(picked);
    }
    srcsetCandidates.sort((a, b) => (b.widthHint || b.score) - (a.widthHint || a.score));

    const lazyUrls = [
      img.getAttribute("data-hi-res-src"),
      img.getAttribute("data-original"),
      img.getAttribute("data-lazy-src"),
      img.getAttribute("data-src"),
      img.getAttribute("data-url"),
      img.getAttribute("src"),
    ]
      .map((raw) => resolveUrl(raw, baseUrl))
      .filter((u) => u && !isJunkImageElement(img, u));

    const bestSrcset = srcsetCandidates[0] || null;
    const primaryUrl = bestSrcset?.url || lazyUrls[0] || "";
    if (!primaryUrl) continue;

    const urlHintW = estimateUrlWidthHint(primaryUrl);
    const knownW = bestSrcset?.widthHint || urlHintW || attrW || 0;
    const knownH = attrH || 0;

    if (attrW > 0 && attrW < MIN_IMAGE_WIDTH && !bestSrcset?.widthHint && urlHintW < MIN_IMAGE_WIDTH) {
      continue;
    }

    const fallbackVariants = [
      ...srcsetCandidates.map((c) => ({ url: c.url, widthHint: c.widthHint })),
      ...lazyUrls.map((u) => ({ url: u, widthHint: estimateUrlWidthHint(u) || attrW || 0 })),
    ];

    const credit = extractImageCreditFromElement(img);
    pushCandidate(primaryUrl, knownW, knownH, fallbackVariants, credit);
  }
}

function extractImagesFromDom(doc, baseUrl, extraHtml = "") {
  const byDedupeKey = new Map();
  const order = [];

  const pushCandidate = (rawUrl, width = 0, height = 0, extraVariants = [], credit = "") => {
    const url = resolveUrl(rawUrl, baseUrl);
    if (!url || SKIP_IMAGE_PATTERN.test(url)) return;

    const cleanCredit = cleanCreditText(credit);
    const wHint = Number(width) || estimateUrlWidthHint(url) || 0;
    const hHint = Number(height) || 0;
    const dedupeKey = normalizeImageDedupeKey(url);
    const allVariants = [{ url, widthHint: wHint }, ...extraVariants]
      .filter((v) => v.url && !SKIP_IMAGE_PATTERN.test(v.url))
      .sort((a, b) => (b.widthHint || 0) - (a.widthHint || 0));

    const existing = byDedupeKey.get(dedupeKey);
    if (existing) {
      for (const v of allVariants) {
        if (!existing._variants.some((x) => x.url === v.url)) {
          existing._variants.push(v);
        }
      }
      existing._variants.sort((a, b) => (b.widthHint || 0) - (a.widthHint || 0));
      if (!existing.credit && cleanCredit) existing.credit = cleanCredit;
      if (wHint > existing.width) {
        existing.url = url;
        existing.width = wHint;
        existing.height = hHint || existing.height;
      }
      return;
    }

    const item = {
      url,
      width: wHint,
      height: hHint,
      credit: cleanCredit,
      _dedupeKey: dedupeKey,
      _variants: allVariants,
    };
    byDedupeKey.set(dedupeKey, item);
    order.push(item);
  };

  const ogW = parseInt(doc.querySelector('meta[property="og:image:width"]')?.getAttribute("content") || "0", 10);
  const ogH = parseInt(doc.querySelector('meta[property="og:image:height"]')?.getAttribute("content") || "0", 10);
  const metaSelectors = [
    'meta[property="og:image"]',
    'meta[property="og:image:secure_url"]',
    'meta[property="og:image:url"]',
    'meta[name="twitter:image"]',
    'meta[name="twitter:image:src"]',
    'meta[property="twitter:image"]',
  ];
  for (const sel of metaSelectors) {
    for (const el of doc.querySelectorAll(sel)) {
      const content = el.getAttribute("content");
      if (content) {
        pushCandidate(content, ogW || 1200, ogH || 630);
      }
    }
  }

  collectDomContainerImages(doc, baseUrl, pushCandidate);

  if (extraHtml) {
    try {
      const extraDom = new JSDOM(`<body>${extraHtml}</body>`, { url: baseUrl });
      collectDomContainerImages(extraDom.window.document, baseUrl, pushCandidate);
    } catch {
      // Ignore malformed fragment HTML
    }
  }

  return order.map((item) => {
    const out = { url: item.url, width: item.width, height: item.height, credit: item.credit || "" };
    Object.defineProperty(out, "_dedupeKey", { value: item._dedupeKey, enumerable: false });
    Object.defineProperty(out, "_variants", { value: item._variants, enumerable: false });
    return out;
  });
}

function makeArticleId(articleUrl) {
  const hash = crypto.createHash("sha1").update(String(articleUrl || "")).digest("hex").slice(0, 8);
  return `art-${hash}-${Date.now().toString(36)}`;
}

async function downloadSingleImageCandidate(candidate, articleUrl, fetchImpl) {
  const variants = Array.isArray(candidate._variants) && candidate._variants.length
    ? candidate._variants
    : [{ url: candidate.url, widthHint: candidate.width || 0 }];

  const tried = new Set();
  for (const variant of variants) {
    const imgUrl = variant.url;
    if (!imgUrl || tried.has(imgUrl) || SKIP_IMAGE_PATTERN.test(imgUrl)) continue;
    tried.add(imgUrl);

    try {
      const res = await fetchImpl(imgUrl, {
        headers: {
          "User-Agent": BROWSER_HEADERS["User-Agent"],
          Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
          Referer: articleUrl || imgUrl,
        },
        redirect: "follow",
        signal: AbortSignal.timeout(IMAGE_DOWNLOAD_TIMEOUT_MS),
      });
      if (!res || !res.ok || typeof res.arrayBuffer !== "function") continue;
      const contentType = (res.headers?.get ? res.headers.get("content-type") || "" : "").toLowerCase();
      if (contentType && (contentType.includes("text/html") || contentType.includes("svg"))) continue;

      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1024 || buf.length > MAX_IMAGE_BYTES) continue;

      const dims = getImageDimensions(buf);
      if (!dims || dims.format === "svg" || dims.width < MIN_IMAGE_WIDTH) continue;

      return {
        buf,
        dims,
        sourceUrl: imgUrl,
        credit: candidate.credit || "",
        dedupeKey: candidate._dedupeKey || normalizeImageDedupeKey(imgUrl),
        sha256: crypto.createHash("sha256").update(buf).digest("hex"),
      };
    } catch {
      // Quietly skip failed image downloads
    }
  }
  return null;
}

async function downloadAndFilterImages(candidates, options = {}) {
  const list = Array.isArray(candidates) ? candidates.slice(0, MAX_CANDIDATE_IMAGES) : [];
  if (!list.length) return [];

  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const imagesDir = options.imagesDir || IMAGES_DIR;
  const articleId = options.articleId || makeArticleId(options.articleUrl || "");
  const destDir = path.join(imagesDir, articleId);
  fs.mkdirSync(destDir, { recursive: true });

  const downloaded = new Array(list.length).fill(null);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(4, list.length) }, async () => {
    while (cursor < list.length) {
      const idx = cursor++;
      downloaded[idx] = await downloadSingleImageCandidate(list[idx], options.articleUrl, fetchImpl);
    }
  });
  await Promise.all(workers);

  const byKey = new Map();
  const byHash = new Map();
  const kept = [];

  for (const item of downloaded) {
    if (!item) continue;
    const area = item.dims.width * item.dims.height;
    const existing = byKey.get(item.dedupeKey) || byHash.get(item.sha256);

    if (existing) {
      if (area > existing.width * existing.height) {
        try { fs.unlinkSync(existing.filePath); } catch { }
        const oldIdx = kept.indexOf(existing);
        if (oldIdx !== -1) kept.splice(oldIdx, 1);
      } else {
        continue;
      }
    }

    const filename = `img-${String(kept.length + 1).padStart(2, "0")}-${item.sha256.slice(0, 8)}.${item.dims.ext}`;
    const filePath = path.join(destDir, filename);
    fs.writeFileSync(filePath, item.buf);

    const record = {
      url: `/data/images/${articleId}/${filename}`,
      sourceUrl: item.sourceUrl,
      width: item.dims.width,
      height: item.dims.height,
      lowRes: item.dims.width < LOW_RES_WIDTH,
      credit: item.credit || "",
      filePath,
      dedupeKey: item.dedupeKey,
      sha256: item.sha256,
    };
    byKey.set(item.dedupeKey, record);
    byHash.set(item.sha256, record);
    kept.push(record);
  }

  if (!kept.length) {
    try { fs.rmSync(destDir, { recursive: true, force: true }); } catch { }
    return [];
  }

  return kept.map(({ url, sourceUrl, width, height, lowRes, credit }) => ({
    url,
    sourceUrl,
    width,
    height,
    lowRes,
    credit: credit || "",
  }));
}

function decodeHtmlEntities(str) {
  return String(str || "")
    .replace(/&rsquo;|&lsquo;|&#8217;|&#8216;|&#x2019;|&#x2018;/gi, "'")
    .replace(/&rdquo;|&ldquo;|&#8221;|&#8220;|&#x201D;|&#x201C;/gi, '"')
    .replace(/&ndash;|&#8211;/gi, "–")
    .replace(/&mdash;|&#8212;/gi, "—")
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}

function extractArticleAuthor(doc, parsed, jsonLdNode = null) {
  let raw = "";
  if (parsed?.byline) {
    raw = parsed.byline;
  } else if (jsonLdNode?.author) {
    const a = Array.isArray(jsonLdNode.author) ? jsonLdNode.author[0] : jsonLdNode.author;
    raw = typeof a === "string" ? a : a?.name || "";
  }
  if (!raw) {
    raw =
      doc.querySelector('meta[name="author"]')?.getAttribute("content") ||
      doc.querySelector('meta[property="article:author"]')?.getAttribute("content") ||
      doc.querySelector('[rel="author"], [class*="author-name"], [itemprop="author"]')?.textContent ||
      "";
  }
  const clean = decodeHtmlEntities(String(raw || ""))
    .replace(/\s+/g, " ")
    .replace(/^by\s+/i, "")
    .trim();
  if (!clean || /^https?:\/\//i.test(clean)) return "";
  return clean.slice(0, 80);
}

function extractReadabilityArticle(html, url) {
  const dom = new JSDOM(html, { url });
  const doc = dom.window.document;
  const siteName =
    doc.querySelector('meta[property="og:site_name"]')?.getAttribute("content")?.trim() ||
    new URL(url).hostname.replace(/^www\./, "");
  const publishDate =
    doc.querySelector('meta[property="article:published_time"]')?.getAttribute("content")?.trim() ||
    doc.querySelector("time")?.getAttribute("datetime")?.trim() ||
    "";

  const reader = new Readability(doc.cloneNode(true));
  const parsed = reader.parse();
  const images = extractImagesFromDom(doc, url, parsed?.content || "");

  const rawText = (parsed?.textContent || "")
    .replace(/\s+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const cleanText = rawText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line && !/^Image:\s*/i.test(line) && !/^Published on\s+/i.test(line))
    .join("\n\n");

  return {
    title: decodeHtmlEntities(parsed?.title?.trim() || doc.title?.trim() || ""),
    text: decodeHtmlEntities(cleanText),
    source: siteName,
    author: extractArticleAuthor(doc, parsed),
    date: publishDate,
    images,
  };
}

function findJsonLdNode(node) {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findJsonLdNode(item);
      if (found) return found;
    }
    return null;
  }
  if (node.articleBody && typeof node.articleBody === "string") return node;
  if (node["@graph"]) return findJsonLdNode(node["@graph"]);
  return null;
}

function extractJsonLdArticle(html, url = "https://example.com") {
  const dom = new JSDOM(html, { url });
  const doc = dom.window.document;
  const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute("content")?.trim() || doc.title?.trim() || "";
  const ogDesc = doc.querySelector('meta[property="og:description"]')?.getAttribute("content")?.trim() || "";
  const siteName =
    doc.querySelector('meta[property="og:site_name"]')?.getAttribute("content")?.trim() ||
    new URL(url).hostname.replace(/^www\./, "");

  let articleBody = "";
  let headline = ogTitle;
  let date = "";
  let author = "";

  for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
    try {
      const json = JSON.parse(script.textContent || "{}");
      const found = findJsonLdNode(json);
      if (found) {
        articleBody = found.articleBody.trim();
        headline = found.headline || headline;
        date = found.datePublished || date;
        author = extractArticleAuthor(doc, null, found);
        break;
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  if (!author) author = extractArticleAuthor(doc, null);

  const text = articleBody || ogDesc;
  return {
    title: decodeHtmlEntities(headline),
    text: decodeHtmlEntities(text),
    source: siteName,
    author,
    date,
    images: extractImagesFromDom(doc, url),
  };
}

function extractMarkdownImages(markdownText, baseUrl) {
  const candidates = [];
  const seen = new Set();
  const re = /!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/gi;
  let match;
  while ((match = re.exec(String(markdownText || ""))) !== null) {
    const url = resolveUrl(match[1], baseUrl);
    if (!url || seen.has(url) || SKIP_IMAGE_PATTERN.test(url)) continue;
    seen.add(url);
    candidates.push({ url, width: estimateUrlWidthHint(url), height: 0 });
  }
  return candidates;
}

async function fetchViaJinaProxy(finalUrl, fetchImpl) {
  try {
    const proxyUrl = `https://r.jina.ai/${finalUrl}`;
    const res = await fetchImpl(proxyUrl, {
      headers: { Accept: "text/plain" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res || !res.ok) return null;
    const raw = (await res.text() || "").trim();
    if (raw.length < MIN_ARTICLE_CHARS) return null;

    const titleMatch = raw.match(/^Title:\s*(.+)$/m);
    const title = titleMatch ? titleMatch[1].trim() : "";
    const cleaned = raw
      .replace(/^Title:.*\n?/m, "")
      .replace(/^URL Source:.*\n?/m, "")
      .replace(/^Published Time:.*\n?/m, "")
      .replace(/^Markdown Content:\s*/m, "")
      .trim();

    return {
      title,
      text: cleaned,
      source: new URL(finalUrl).hostname.replace(/^www\./, ""),
      date: "",
      images: extractMarkdownImages(cleaned, finalUrl),
      method: "jina-proxy",
    };
  } catch {
    return null;
  }
}

function resolveBrowserPath() {
  const candidates = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];
  return candidates.find((p) => p && fs.existsSync(p));
}

async function fetchViaHeadlessBrowser(finalUrl) {
  const executablePath = resolveBrowserPath();
  if (!executablePath) return null;

  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      executablePath,
      args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const page = await browser.newPage();
    await page.setUserAgent(BROWSER_HEADERS["User-Agent"]);
    await page.goto(finalUrl, { waitUntil: "domcontentloaded", timeout: REQUEST_TIMEOUT_MS });
    const html = await page.content();
    const readRes = extractReadabilityArticle(html, finalUrl);
    if (readRes.text.length >= MIN_ARTICLE_CHARS) {
      return { ...readRes, method: "headless-browser" };
    }
    const ldRes = extractJsonLdArticle(html, finalUrl);
    if (ldRes.text.length >= MIN_ARTICLE_CHARS) {
      return { ...ldRes, method: "headless-jsonld" };
    }
    return null;
  } catch {
    return null;
  } finally {
    if (browser) await browser.close();
  }
}

async function finalizeArticleResult(article, finalUrl, redirectChain, options) {
  const shouldDownload =
    options.downloadImages === true ||
    (options.downloadImages !== false && !options.fetchImpl);

  const images = shouldDownload
    ? await downloadAndFilterImages(article.images, {
        articleUrl: finalUrl,
        fetchImpl: options.fetchImpl || globalThis.fetch,
        imagesDir: options.imagesDir,
        articleId: options.articleId,
      })
    : article.images;

  return {
    ...article,
    images,
    finalUrl,
    redirectChain,
  };
}

/**
 * Fetches and extracts an article using the 4-step fallback chain:
 * a) Direct fetch + Readability, b) JSON-LD articleBody, c) r.jina.ai proxy, d) Headless browser.
 */
async function fetchArticle(rawUrl, options = {}) {
  const startUrl = validatePublicUrl(rawUrl);
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  let finalUrl = startUrl;
  let redirectChain = [startUrl];

  try {
    const resolved = await resolveRedirects(startUrl, { fetchImpl });
    finalUrl = resolved.finalUrl;
    redirectChain = resolved.redirectChain;
  } catch (err) {
    console.error("[fetch-article] Redirect resolution failed:", {
      url: startUrl,
      reason: err.reason,
      details: err.details,
    });
    if (err.reason === "redirect loop") throw err;
  }

  // Step A & B: Direct browser-like fetch + Readability, then JSON-LD
  const direct = await fetchHtmlWithRetry(finalUrl, fetchImpl);
  if (direct.ok && direct.html) {
    finalUrl = direct.finalUrl || finalUrl;
    const readRes = extractReadabilityArticle(direct.html, finalUrl);
    if (readRes.text.length >= MIN_ARTICLE_CHARS) {
      return finalizeArticleResult({ ...readRes, method: "readability" }, finalUrl, redirectChain, options);
    }
    const ldRes = extractJsonLdArticle(direct.html, finalUrl);
    if (ldRes.text.length >= MIN_ARTICLE_CHARS) {
      return finalizeArticleResult({ ...ldRes, method: "json-ld" }, finalUrl, redirectChain, options);
    }
  }

  // Step C: r.jina.ai reader proxy
  const jinaRes = await fetchViaJinaProxy(finalUrl, fetchImpl);
  if (jinaRes && jinaRes.text.length >= MIN_ARTICLE_CHARS) {
    return finalizeArticleResult(jinaRes, finalUrl, redirectChain, options);
  }

  // Step D: Headless browser (Puppeteer)
  if (!options.disableHeadless) {
    const headlessRes = await fetchViaHeadlessBrowser(finalUrl);
    if (headlessRes && headlessRes.text.length >= MIN_ARTICLE_CHARS) {
      return finalizeArticleResult(headlessRes, finalUrl, redirectChain, options);
    }
  }

  const reason = !direct.ok ? direct.reason || "fetch failed" : "no article found";
  console.error("[fetch-article] All fallbacks failed:", {
    url: startUrl,
    finalUrl,
    redirectChain,
    status: direct.status || 0,
    reason,
    error: direct.message || "Extracted text under 500 chars",
  });

  throw createFetchError("This site blocks reading. Paste the article text instead", reason, {
    status: direct.status || 0,
    finalUrl,
    redirectChain,
  });
}

module.exports = {
  fetchArticle,
  resolveRedirects,
  extractImagesFromDom,
  extractJsonLdArticle,
  validatePublicUrl,
  parseLargestSrcsetEntry,
  normalizeImageDedupeKey,
  downloadAndFilterImages,
};
