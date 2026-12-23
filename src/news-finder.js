const { JSDOM } = require("jsdom");
const { normalizeMixBucket } = require("./analytics");
const { inferCategoryFromText } = require("./ai-pipeline");

const CONTENT_BUCKETS = [
  "Watches",
  "Cars",
  "FORMULA 1",
  "Hotels",
  "Fashion",
  "Industry",
  "Celebs",
  "Jewellery",
  "Real Estate & Yachts",
  "Founders",
  "Trending",
];

const DEFAULT_RSS_FEEDS = [
  // Watches
  { id: "hodinkee", name: "Hodinkee", category: "Watches", url: "https://www.hodinkee.com/articles.rss" },
  { id: "monochrome", name: "Monochrome Watches", category: "Watches", url: "https://monochrome-watches.com/feed/" },
  { id: "ablogtowatch", name: "aBlogtoWatch", category: "Watches", url: "https://www.ablogtowatch.com/feed/" },
  { id: "watchpro", name: "WatchPro", category: "Watches", url: "https://www.watchpro.com/feed/" },

  // Cars
  { id: "carscoops", name: "Carscoops", category: "Cars", url: "https://www.carscoops.com/feed/" },
  { id: "autocar-india", name: "Autocar India", category: "Cars", url: "https://www.autocarindia.com/rss/news" },
  { id: "motor1", name: "Motor1", category: "Cars", url: "https://www.motor1.com/rss/news/all/" },
  { id: "topgear", name: "Top Gear", category: "Cars", url: "https://www.topgear.com/rss/news" },
  { id: "motorsport-f1", name: "Motorsport.com F1", category: "FORMULA 1", url: "https://www.motorsport.com/rss/f1/news/" },
  { id: "autosport-f1", name: "Autosport F1", category: "FORMULA 1", url: "https://www.autosport.com/rss/f1/news/" },
  { id: "reddit-f1", name: "r/formula1", category: "FORMULA 1", url: "https://www.reddit.com/r/formula1/.rss" },

  // Hotels & Resorts
  { id: "hospitalitynet", name: "Hospitality Net", category: "Hotels", url: "https://www.hospitalitynet.org/rss/news.xml" },
  { id: "cntraveller", name: "Condé Nast Traveller", category: "Hotels", url: "https://www.cntraveller.com/feed/rss" },
  { id: "hotelier-india", name: "Hotelier India", category: "Hotels", url: "https://www.hotelierindia.com/feed" },
  { id: "robb-report", name: "Robb Report", category: "Hotels", url: "https://robbreport.com/feed/" },

  // Fashion & Industry
  { id: "wwd", name: "WWD", category: "Fashion", url: "https://wwd.com/feed/" },
  { id: "vogue", name: "Vogue", category: "Fashion", url: "https://www.vogue.com/feed/rss" },
  { id: "harpers-bazaar", name: "Harper's Bazaar", category: "Fashion", url: "https://www.harpersbazaar.com/rss/all.xml/" },
  { id: "bof", name: "Business of Fashion", category: "Industry", url: "https://www.businessoffashion.com/arc/outboundfeeds/rss/" },
  { id: "vogue-business", name: "Vogue Business", category: "Industry", url: "https://www.voguebusiness.com/feed/rss" },
  { id: "fashionunited", name: "FashionUnited", category: "Fashion", url: "https://fashionunited.com/rss/news" },
  { id: "jing-daily", name: "Jing Daily", category: "Industry", url: "https://jingdaily.com/feed/" },
  { id: "luxury-daily", name: "Luxury Daily", category: "Industry", url: "https://www.luxurydaily.com/feed/" },
  { id: "gnews-industry", name: "Luxury Industry Wire", category: "Industry", url: "https://news.google.com/rss/search?q=LVMH+OR+Kering+OR+Richemont+luxury+sales&hl=en-US&gl=US&ceid=US:en" },

  // India Luxury, Celebs & Wealth
  { id: "robb-india", name: "Robb Report India", category: "Celebs", url: "https://robbreport.in/feed/" },
  { id: "forbes-india", name: "Forbes India", category: "Founders", url: "https://www.forbesindia.com/common/rss/latest-news.xml" },
  { id: "tatler", name: "Tatler", category: "Celebs", url: "https://www.tatler.com/feed/rss" },
  { id: "vanity-fair", name: "Vanity Fair", category: "Celebs", url: "https://www.vanityfair.com/feed/rss" },
  { id: "vogue-india", name: "Vogue India", category: "Celebs", url: "https://www.vogue.in/feed/rss" },
  { id: "gnews-celebs", name: "Luxury Celebs Wire", category: "Celebs", url: "https://news.google.com/rss/search?q=Ambani+OR+billionaire+luxury&hl=en-IN&gl=IN&ceid=IN:en" },
  { id: "gq-india", name: "GQ India", category: "Fashion", url: "https://www.gqindia.com/feed/rss" },
  { id: "et-luxury", name: "ET Panache", category: "Celebs", url: "https://economictimes.indiatimes.com/magazines/panache/rssfeeds/49987091.cms" },
  { id: "fast-company", name: "Fast Company", category: "Founders", url: "https://www.fastcompany.com/latest/rss" },
  { id: "inc", name: "Inc.", category: "Founders", url: "https://www.inc.com/rss/" },
  { id: "forbes-lifestyle", name: "Forbes Lifestyle", category: "Founders", url: "https://www.forbes.com/lifestyle/feed/" },
  { id: "gnews-founders", name: "Luxury Founders Wire", category: "Founders", url: "https://news.google.com/rss/search?q=LVMH+OR+%22Bernard+Arnault%22+OR+%22luxury+founder%22&hl=en-US&gl=US&ceid=US:en" },

  // Real Estate, Yachts & Jewellery
  { id: "robb-real-estate", name: "Robb Report Real Estate", category: "Real Estate & Yachts", url: "https://robbreport.com/shelter/feed/" },
  { id: "robb-yachts", name: "Robb Report Yachts", category: "Real Estate & Yachts", url: "https://robbreport.com/motors/marine/feed/" },
  { id: "mansion-global", name: "Mansion Global", category: "Real Estate & Yachts", url: "https://www.mansionglobal.com/rss" },
  { id: "gulf-news", name: "Gulf News", category: "Real Estate & Yachts", url: "https://gulfnews.com/rss" },
  { id: "boat-intl", name: "Boat International", category: "Real Estate & Yachts", url: "https://www.boatinternational.com/rss" },
  { id: "robb-jewellery", name: "Robb Report Jewellery", category: "Jewellery", url: "https://robbreport.com/style/jewelry/feed/" },
  { id: "gnews-jewellery", name: "High Jewellery Wire", category: "Jewellery", url: "https://news.google.com/rss/search?q=Cartier+OR+Bvlgari+OR+%22high+jewellery%22&hl=en-US&gl=US&ceid=US:en" },
  { id: "jck", name: "JCK Online", category: "Jewellery", url: "https://www.jckonline.com/feed/" },
  { id: "national-jeweler", name: "National Jeweler", category: "Jewellery", url: "https://nationaljeweler.com/feed" },

  // Trending (Reddit & Google Trends)
  { id: "reddit-luxury", name: "r/luxury", category: "Trending", url: "https://www.reddit.com/r/luxury/.rss" },
  { id: "reddit-watches", name: "r/watches", category: "Trending", url: "https://www.reddit.com/r/Watches/.rss" },
  { id: "reddit-cars", name: "r/cars", category: "Trending", url: "https://www.reddit.com/r/cars/.rss" },
  { id: "google-trends-in", name: "Google Trends India", category: "Trending", url: "https://trends.google.com/trending/rss?geo=IN" },
  { id: "gnews-trending", name: "Luxury Trending Wire", category: "Trending", url: "https://news.google.com/rss/search?q=luxury+watches+OR+supercar+OR+superyacht&hl=en-US&gl=US&ceid=US:en" },
];

const CACHE_TTL_MS = 15 * 60 * 1000;
let newsCache = { ts: 0, key: "", items: [] };

function stripHtmlSnippet(raw) {
  return String(raw || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

const TAG_TO_NEWS_BUCKET = {
  "FORMULA 1": "FORMULA 1",
  WATCHES: "Watches",
  CARS: "Cars",
  HOTELS: "Hotels",
  RESORTS: "Hotels",
  TRAVEL: "Hotels",
  CAFES: "Hotels",
  FASHION: "Fashion",
  ACCESSORIES: "Fashion",
  BEAUTY: "Fashion",
  FRAGRANCES: "Fashion",
  STORES: "Fashion",
  JEWELLERY: "Jewellery",
  YACHTS: "Real Estate & Yachts",
  "REAL ESTATE": "Real Estate & Yachts",
  ARCHITECTURE: "Real Estate & Yachts",
  "FOUNDER SPOTLIGHT": "Founders",
  "BRAND BREAKDOWN": "Founders",
  WEALTH: "Founders",
  "LUXURY SOCIETY": "Celebs",
  LIFESTYLE: "Celebs",
  EVENTS: "Celebs",
  "INDUSTRY NEWS": "Industry",
  GADGETS: "Industry",
  GIFTING: "Industry",
};

function classifyFeedItemCategory(title, snippet, rssCategories = [], fallbackCategory = "Industry") {
  const head = [title, ...(Array.isArray(rssCategories) ? rssCategories : [])].filter(Boolean).join(" ");
  const tag = inferCategoryFromText(`${head}\n${snippet || ""}`);
  if (tag && tag !== "NEWS" && TAG_TO_NEWS_BUCKET[tag]) {
    return TAG_TO_NEWS_BUCKET[tag];
  }
  const fb = String(fallbackCategory || "").trim();
  return fb && fb.toLowerCase() !== "auto" ? fb : "Industry";
}

function parseRssXml(xml, feed) {
  let doc;
  try {
    doc = new JSDOM(xml, { contentType: "text/xml" }).window.document;
  } catch {
    const safeXml = String(xml || "").replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, "&amp;");
    doc = new JSDOM(safeXml, { contentType: "text/xml" }).window.document;
  }
  const nodes = Array.from(doc.querySelectorAll("item, entry")).slice(0, 8);
  const feedCat = String(feed?.category || "").trim();
  const useAuto = !feedCat || feedCat.toLowerCase() === "auto";

  return nodes.map((node) => {
    const title = node.querySelector("title")?.textContent?.trim() || "";
    const linkEl = node.querySelector("link");
    const link = linkEl?.getAttribute("href") || linkEl?.textContent?.trim() || "";
    const desc =
      node.querySelector("description")?.textContent ||
      node.querySelector("summary")?.textContent ||
      node.querySelector("content")?.textContent ||
      "";
    const pubDate =
      node.querySelector("pubDate")?.textContent?.trim() ||
      node.querySelector("updated")?.textContent?.trim() ||
      node.querySelector("published")?.textContent?.trim() ||
      new Date().toISOString();
    const guid = node.querySelector("guid, id")?.textContent?.trim() || link || `${feed.id}-${title}`;
    const rssCategories = Array.from(node.querySelectorAll("category"))
      .map((el) => el.getAttribute("term") || el.textContent || "")
      .map((s) => s.trim())
      .filter(Boolean);
    const snippet = stripHtmlSnippet(desc);

    return {
      id: guid,
      title,
      link,
      snippet,
      pubDate,
      sourceId: feed.id,
      sourceName: feed.name,
      category: useAuto ? classifyFeedItemCategory(title, snippet, rssCategories, "Industry") : feedCat || "News",
    };
  });
}

async function fetchFeedItems(feeds = DEFAULT_RSS_FEEDS, options = {}) {
  const now = options.nowMs || Date.now();
  const list = Array.isArray(feeds) ? feeds.filter((f) => f && f.url) : [];
  if (list.length === 0) {
    newsCache = { ts: now, key: "", items: [] };
    return [];
  }
  const cacheKey = list.map((f) => `${f.id || ""}:${f.url}`).sort().join("|");
  if (!options.force && newsCache.key === cacheKey && newsCache.items.length > 0 && now - newsCache.ts < CACHE_TTL_MS) {
    return newsCache.items;
  }

  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const results = await Promise.allSettled(
    list.map(async (feed) => {
      const res = await fetchImpl(feed.url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml",
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!res || !res.ok) return [];
      const xml = await res.text();
      return parseRssXml(xml, feed);
    })
  );

  const merged = [];
  for (const r of results) {
    if (r.status === "fulfilled" && Array.isArray(r.value)) {
      merged.push(...r.value);
    }
  }

  merged.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
  newsCache = { ts: now, key: cacheKey, items: merged };
  return merged;
}

function rankDailyBrief(items = [], suggestedCategory = "Watches", nowMs = Date.now()) {
  const dayMs = 24 * 60 * 60 * 1000;
  const recent = items.filter((item) => {
    const t = new Date(item.pubDate).getTime();
    return Number.isFinite(t) && nowMs - t <= dayMs * 2;
  });
  const pool = recent.length >= 5 ? recent : items;

  const scored = pool.map((item) => {
    const ageHours = Math.max(0, (nowMs - new Date(item.pubDate).getTime()) / (60 * 60 * 1000));
    const recencyScore = Math.max(0, 48 - ageHours);
    const bucket = normalizeMixBucket(item.category);
    const mixBoost = bucket.toLowerCase() === String(suggestedCategory || "").toLowerCase() ? 20 : 0;
    return { ...item, score: recencyScore + mixBoost };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 10);
}

function resetNewsCache() {
  newsCache = { ts: 0, key: "", items: [] };
}

function normalizeWebsiteUrl(rawUrl) {
  const trimmed = String(rawUrl || "").trim();
  if (!trimmed) throw new Error("Website or RSS URL is required");
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed;
  try {
    parsed = new URL(withProto);
  } catch {
    throw new Error("Invalid URL format");
  }
  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only http and https URLs are supported");
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".local") ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  ) {
    throw new Error("Local or private network URLs are not allowed");
  }
  return parsed.toString();
}

function slugifyFeedId(urlStr) {
  const parsed = new URL(urlStr);
  const raw = `${parsed.hostname}-${parsed.pathname}`
    .toLowerCase()
    .replace(/^www\./, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return raw || `feed-${Date.now()}`;
}

function extractFeedTitleFromXml(xml, fallbackHost) {
  try {
    const doc = new JSDOM(xml, { contentType: "text/xml" }).window.document;
    const title = doc.querySelector("channel > title, feed > title")?.textContent?.trim();
    if (title) return title.slice(0, 60);
  } catch {
    // ignore
  }
  return fallbackHost.replace(/^www\./i, "");
}

function looksLikeFeedXml(text, contentType = "") {
  const ct = String(contentType || "").toLowerCase();
  if (ct.includes("rss") || ct.includes("atom") || ct.includes("xml")) {
    return /<(rss|feed|rdf:RDF)\b/i.test(text);
  }
  return /^\s*(<\?xml[\s\S]{0,200})?<(rss|feed|rdf:RDF)\b/i.test(text);
}

/**
 * Accepts either a direct RSS/Atom URL or a website URL, discovers the RSS feed,
 * verifies it returns parseable items, and returns a normalized feed object.
 */
async function discoverRssFeed(inputUrl, options = {}) {
  const normalizedUrl = normalizeWebsiteUrl(inputUrl);
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const parsedBase = new URL(normalizedUrl);
  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html",
  };

  async function tryFeedCandidate(candidateUrl) {
    const res = await fetchImpl(candidateUrl, { headers, signal: AbortSignal.timeout(10000) });
    if (!res || !res.ok) return null;
    const text = await res.text();
    const ct = res.headers?.get?.("content-type") || "";
    if (!looksLikeFeedXml(text, ct)) return { html: text, finalUrl: res.url || candidateUrl };
    const feedTitle = options.name?.trim() || extractFeedTitleFromXml(text, parsedBase.hostname);
    const feed = {
      id: slugifyFeedId(res.url || candidateUrl),
      name: feedTitle,
      category: String(options.category || "Auto").trim() || "Auto",
      url: res.url || candidateUrl,
    };
    const items = parseRssXml(text, feed);
    return { feed, itemCount: items.length };
  }

  const first = await tryFeedCandidate(normalizedUrl);
  if (first?.feed) return first;

  const candidates = [];
  if (first?.html) {
    try {
      const dom = new JSDOM(first.html, { url: first.finalUrl || normalizedUrl });
      const links = Array.from(
        dom.window.document.querySelectorAll('link[rel~="alternate"][type*="rss"], link[rel~="alternate"][type*="atom"], link[rel~="alternate"][type*="xml"]')
      );
      for (const el of links) {
        const href = el.getAttribute("href");
        if (href) {
          try {
            candidates.push(new URL(href, first.finalUrl || normalizedUrl).toString());
          } catch {
            // ignore invalid href
          }
        }
      }
    } catch {
      // ignore HTML parse errors
    }
  }

  const origin = parsedBase.origin;
  for (const suffix of ["/feed", "/feed/", "/rss", "/rss.xml", "/feed.xml", "/atom.xml", "/articles.rss"]) {
    candidates.push(`${origin}${suffix}`);
  }

  const seen = new Set([normalizedUrl]);
  for (const candidate of candidates) {
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    try {
      const found = await tryFeedCandidate(candidate);
      if (found?.feed) return found;
    } catch {
      // try next candidate
    }
  }

  throw new Error("Could not find an RSS or Atom feed on that website. Try pasting the site's direct /feed or .rss URL.");
}

module.exports = {
  CONTENT_BUCKETS,
  DEFAULT_RSS_FEEDS,
  parseRssXml,
  classifyFeedItemCategory,
  fetchFeedItems,
  rankDailyBrief,
  resetNewsCache,
  discoverRssFeed,
};
