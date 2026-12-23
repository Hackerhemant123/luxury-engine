/**
 * Clean AI provider adapter for topic-to-post generation.
 * Uses OPENAI_API_KEY or GEMINI_API_KEY from environment when available,
 * and falls back cleanly to a local editorial generator + SVG art.
 */

function toTitleCase(text) {
  return text
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function escapeXml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function makeSvgDataUrl(svg) {
  return "data:image/svg+xml;base64," + Buffer.from(svg, "utf8").toString("base64");
}

function generateBackdropSvg(topic) {
  const label = escapeXml(toTitleCase(topic).slice(0, 40));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#1a1612"/>
        <stop offset="50%" stop-color="#2b2114"/>
        <stop offset="100%" stop-color="#0b0b0e"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="40%" r="55%">
        <stop offset="0%" stop-color="#d4af37" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#d4af37" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1080" height="1350" fill="url(#bg)"/>
    <rect width="1080" height="1350" fill="url(#glow)"/>
    <rect x="48" y="48" width="984" height="1254" fill="none" stroke="#d4af37" stroke-opacity="0.28" stroke-width="2"/>
    <text x="540" y="640" text-anchor="middle" fill="#d4af37" fill-opacity="0.22" font-family="Georgia, serif" font-size="42" letter-spacing="8">LUXURY EDITION</text>
    <text x="540" y="700" text-anchor="middle" fill="#ffffff" fill-opacity="0.16" font-family="Arial, sans-serif" font-size="24" letter-spacing="4">${label}</text>
  </svg>`;
  return makeSvgDataUrl(svg);
}

function generateAvatarSvg(topic) {
  const initials = escapeXml(
    topic
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w.charAt(0).toUpperCase())
      .join("") || "LE"
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
    <defs>
      <linearGradient id="av" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#d4af37"/>
        <stop offset="100%" stop-color="#8a6d1b"/>
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="#121216"/>
    <circle cx="200" cy="200" r="150" fill="none" stroke="url(#av)" stroke-width="6"/>
    <text x="200" y="224" text-anchor="middle" fill="#f5e6b3" font-family="Georgia, serif" font-size="112" font-weight="bold">${initials}</text>
  </svg>`;
  return makeSvgDataUrl(svg);
}

/**
 * Generates deterministic luxury-editorial content without external API calls.
 * @param {string} topic
 */
function buildFallbackContent(topic) {
  const clean = toTitleCase(topic);
  const headline =
    clean.length > 42
      ? clean
      : `Inside ${clean}: The New Standard of Modern Luxury`;

  return {
    headline,
    mainImage: generateBackdropSvg(topic),
    circleImage: generateAvatarSvg(topic),
    provider: "local-fallback",
  };
}

async function generateWithOpenAI(topic, apiKey, fetchImpl, options = {}) {
  const endpoint = options.endpoint || "https://api.openai.com/v1/chat/completions";
  const model = options.model || "gpt-4o-mini";
  const provider = options.provider || "openai";
  const res = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content:
            "Write one punchy luxury social-media cover headline (max 14 words, no quotes, no magazine-style colons like 'Brand: Why...'). Use active newsroom phrasing with real numbers, superlatives ('first-ever', 'largest'), contrast, or an open-loop hook ('This $X...', 'After X years...').",
        },
        { role: "user", content: topic },
      ],
      temperature: 0.7,
    }),
  });

  if (!res.ok) {
    throw new Error(`${provider} request failed with status ${res.status}`);
  }
  const data = await res.json();
  const headline = data?.choices?.[0]?.message?.content?.trim();
  if (!headline) {
    throw new Error(`${provider} returned empty headline`);
  }
  return { headline, provider };
}

async function generateWithGemini(topic, apiKey, fetchImpl, model = "gemini-2.5-flash") {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetchImpl(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: `Write one punchy luxury social-media cover headline (max 14 words, no quotes, no magazine-style colons like 'Brand: Why...') using active newsroom phrasing with real numbers, superlatives ('first-ever', 'largest'), contrast, or an open-loop hook ('This $X...', 'After X years...') for: ${topic}`,
            },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini request failed with status ${res.status}`);
  }
  const data = await res.json();
  const headline = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!headline) {
    throw new Error("Gemini returned empty headline");
  }
  return { headline, provider: "gemini" };
}

function resolveAiTarget(env = {}, aiConfig = null) {
  if (aiConfig && aiConfig.provider) {
    const provider = String(aiConfig.provider).trim();
    if (provider === "local") return { provider: "local", apiKey: "" };
    if (provider === "gemini") {
      const model = (aiConfig.model && !String(aiConfig.model).includes("/") ? String(aiConfig.model) : "gemini-2.5-flash").trim();
      return {
        provider: "gemini",
        apiKey: String(aiConfig.apiKey || env.GEMINI_API_KEY || "").trim(),
        model,
      };
    }
    if (provider === "openai") {
      const model = (aiConfig.model && !String(aiConfig.model).includes("/") ? String(aiConfig.model) : "gpt-4o-mini").trim();
      return {
        provider: "openai",
        apiKey: String(aiConfig.apiKey || env.OPENAI_API_KEY || "").trim(),
        model,
        baseUrl: "https://api.openai.com/v1",
      };
    }
    if (provider === "custom") {
      return {
        provider: "custom",
        apiKey: String(aiConfig.apiKey || "").trim(),
        model: String(aiConfig.model || "openai/gpt-4o-mini").trim(),
        baseUrl: String(aiConfig.baseUrl || "https://openrouter.ai/api/v1").trim().replace(/\/+$/, ""),
      };
    }
    return {
      provider: "openrouter",
      apiKey: String(aiConfig.apiKey || env.OPENROUTER_API_KEY || "").trim(),
      model: String(aiConfig.model || env.OPENROUTER_MODEL || "openai/gpt-4o-mini").trim(),
      baseUrl: String(aiConfig.baseUrl || env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1").trim().replace(/\/+$/, ""),
    };
  }

  if (env.OPENROUTER_API_KEY) {
    return {
      provider: "openrouter",
      apiKey: String(env.OPENROUTER_API_KEY).trim(),
      model: String(env.OPENROUTER_MODEL || "openai/gpt-4o-mini").trim(),
      baseUrl: String(env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1").trim().replace(/\/+$/, ""),
    };
  }
  if (env.OPENAI_API_KEY) {
    return {
      provider: "openai",
      apiKey: String(env.OPENAI_API_KEY).trim(),
      model: "gpt-4o-mini",
      baseUrl: "https://api.openai.com/v1",
    };
  }
  if (env.GEMINI_API_KEY) {
    return {
      provider: "gemini",
      apiKey: String(env.GEMINI_API_KEY).trim(),
      model: "gemini-2.5-flash",
    };
  }
  return { provider: "local", apiKey: "" };
}

/**
 * Generates headline and starter images from a topic.
 * @param {string} topic
 * @param {{ env?: Record<string, string>, aiConfig?: object, fetchImpl?: typeof fetch }} [options]
 */
async function generatePostFromTopic(topic, options = {}) {
  if (!topic || typeof topic !== "string" || !topic.trim()) {
    throw new Error("Topic is required");
  }

  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const fallback = buildFallbackContent(topic);
  const target = resolveAiTarget(env, options.aiConfig || null);

  try {
    if (target.apiKey && fetchImpl) {
      if (target.provider === "gemini") {
        const ai = await generateWithGemini(topic.trim(), target.apiKey, fetchImpl, target.model);
        return { ...fallback, headline: ai.headline, provider: ai.provider };
      }
      const ai = await generateWithOpenAI(topic.trim(), target.apiKey, fetchImpl, {
        endpoint: `${target.baseUrl}/chat/completions`,
        model: target.model,
        provider: target.provider,
      });
      return { ...fallback, headline: ai.headline, provider: ai.provider };
    }
  } catch {
    // Gracefully fall back to local generator if external API is unreachable
  }

  return fallback;
}

const SLIDE_ROLES_5 = [
  { role: "Cover", type: "cover", suggestion: "Hero editorial shot of the main subject" },
  { role: "What Happened", type: "photo-text", suggestion: "Clear editorial photo of the main subject or event" },
  { role: "Standout Detail / Context", type: "photo-text", suggestion: "Wide atmospheric shot or close-up detail" },
  { role: "Key People / Product", type: "photo-caption", suggestion: "Portrait of key person, product, or venue" },
  { role: "CTA", type: "cta", suggestion: "Moody closing shot for the final CTA slide" },
];

function boldNumbersAndNames(text) {
  return String(text || "").replace(
    /(^|[\s(])([$€£]?\d+(?:[,.]\d+)*(?:[BMKbm%]+)?)(?=[\s.,;:!?)]|$)/g,
    "$1**$2**"
  );
}

function clampWords(text, maxWords = 40) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(" ");
  return words.slice(0, maxWords - 1).join(" ") + "...";
}

function extractFactCheckNumbers(sourceText, slides) {
  const sourceNorm = String(sourceText || "").toLowerCase();
  const seen = new Set();
  const results = [];
  const regex = /[$€£]?\d+(?:[,.]\d+)*(?:[BMKbm%]+)?/g;

  (slides || []).forEach((slide, idx) => {
    const combined = `${slide.headline || ""} ${slide.subheadline || ""} ${slide.bodyText || ""}`;
    const matches = combined.match(regex) || [];
    for (const raw of matches) {
      const key = `${idx}:${raw}`;
      if (seen.has(key)) continue;
      seen.add(key);
      results.push({
        slideIndex: idx,
        value: raw,
        inSource: sourceNorm.includes(raw.toLowerCase()),
      });
    }
  });

  return results;
}

const APPROVED_TAGS = [
  "WATCHES", "CARS", "FORMULA 1", "HOTELS", "RESORTS", "FASHION", "BRANDS",
  "INDUSTRY NEWS", "LUXURY SOCIETY", "LIFESTYLE", "WEALTH", "JEWELLERY",
  "ACCESSORIES", "REAL ESTATE", "YACHTS", "FOUNDER SPOTLIGHT", "BRAND BREAKDOWN",
  "EVENTS", "GIFTING", "NEWS", "TRAVEL", "FRAGRANCES", "BEAUTY", "STORES",
  "GADGETS", "ARCHITECTURE", "CAFES",
];

const TAG_KEYWORD_RULES = [
  { tag: "FORMULA 1", weight: 2, re: /\b(formula 1|f1|grand prix|verstappen|hamilton|leclerc|paddock|scuderia)\b/gi },
  { tag: "WATCHES", weight: 2, re: /\b(watch|watches|tourbillon|chronograph|chronom[eè]tre|rolex|patek|omega|richard mille|audemars|jaeger-lecoultre|jlc|hodinkee|monochrome|dial|caliber|bracelet)\b/gi },
  { tag: "FRAGRANCES", weight: 2, re: /\b(fragrance|fragrances|perfume|parfum|cologne|scent|eau de)\b/gi },
  { tag: "BEAUTY", weight: 2, re: /\b(beauty|skincare|lipstick|makeup|serum|cosmetics)\b/gi },
  { tag: "CAFES", weight: 2, re: /\b(cafe|café|coffee|patisserie|espresso|tea room|bakery)\b/gi },
  { tag: "STORES", weight: 2, re: /\b(flagship store|boutique opening|pop-up store|new flagship|retail store)\b/gi },
  { tag: "GADGETS", weight: 2, re: /\b(gadget|gadgets|smartphone|headphones|speaker|camera|leica|bang & olufsen)\b/gi },
  { tag: "ARCHITECTURE", weight: 2, re: /\b(architecture|architect|pavilion|skyscraper|facade|interior design)\b/gi },
  { tag: "YACHTS", weight: 2, re: /\b(yacht|superyacht|boat international|catamaran|marina)\b/gi },
  { tag: "REAL ESTATE", weight: 2, re: /\b(penthouse|mansion|villa|real estate|property|estate|sqft|sq ft|duplex)\b/gi },
  { tag: "JEWELLERY", weight: 2, re: /\b(jewellery|jewelry|diamond|sapphire|emerald|necklace|bracelet|ring|tiffany|high jewelry)\b/gi },
  { tag: "ACCESSORIES", weight: 2, re: /\b(handbag|birkin|kelly|luggage|eyewear|sunglasses|leather goods|accessories)\b/gi },
  { tag: "RESORTS", weight: 2, re: /\b(resort|resorts|island retreat|maldives|safari lodge|spa retreat)\b/gi },
  { tag: "CARS", weight: 1, re: /\b(ferrari|lamborghini|porsche|bugatti|rolls-royce|bentley|brabus|tesla|supercar|hypercar|car|cars|suv)\b/gi },
  { tag: "HOTELS", weight: 1, re: /\b(hotel|hotels|hospitality|restaurant|dining|michelin|taj|aman|four seasons|raffles)\b/gi },
  { tag: "FOUNDER SPOTLIGHT", weight: 1.5, re: /\b(founder|ceo|co-founder|entrepreneur|on building|interview)\b/gi },
  { tag: "BRAND BREAKDOWN", weight: 1.5, re: /\b(brand breakdown|history of|legacy of|how .* became)\b/gi },
  { tag: "INDUSTRY NEWS", weight: 1, re: /\b(valuation|revenue|earnings|acquisition|merger|price cut|sales|market share|ipo)\b/gi },
  { tag: "LUXURY SOCIETY", weight: 1, re: /\b(ambani|royal|shah rukh khan|srk|gala|wedding|society)\b/gi },
  { tag: "WEALTH", weight: 1, re: /\b(net worth|rich list|hurun|billionaire|billionaires|fortune)\b/gi },
  { tag: "FASHION", weight: 1, re: /\b(fashion|couture|runway|dior|prada|gucci|chanel|louis vuitton|herm[eè]s|sneaker)\b/gi },
  { tag: "LIFESTYLE", weight: 1, re: /\b(lifestyle|private jet|collector|members club)\b/gi },
  { tag: "TRAVEL", weight: 1, re: /\b(travel|airline|first class|destination)\b/gi },
  { tag: "GIFTING", weight: 1.5, re: /\b(gift|gifting|hamper|festive edition|diwali)\b/gi },
  { tag: "EVENTS", weight: 1, re: /\b(festival|awards|met gala|cannes|exhibition|showcase)\b/gi },
];

function inferCategoryFromText(text) {
  const raw = String(text || "");
  if (!raw.trim()) return "NEWS";

  const firstBreak = raw.indexOf("\n");
  const headEnd = firstBreak > 0 && firstBreak < 260 ? firstBreak : Math.min(220, raw.length);
  const head = raw.slice(0, headEnd);
  const body = raw.slice(headEnd);

  let bestTag = "NEWS";
  let bestScore = 0;

  for (const rule of TAG_KEYWORD_RULES) {
    const headMatches = (head.match(rule.re) || []).length;
    const bodyMatches = (body.match(rule.re) || []).length;
    const score = (headMatches * 3 + bodyMatches) * rule.weight;
    if (score > bestScore) {
      bestScore = score;
      bestTag = rule.tag;
    }
  }

  return bestTag;
}

function buildFallbackBreakdown(inputText, slideCount = 5) {
  const count = Math.min(10, Math.max(3, Number(slideCount) || 5));
  const clean = String(inputText || "")
    .replace(/Image:\s*[^\n]+/gi, "")
    .replace(/Published on\s+[A-Za-z]+\s+\d+,\s+\d{4}/gi, "")
    .trim()
    .slice(0, 3000);

  const sentences = clean
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && !/^by\s+/i.test(s));

  const firstSentence = sentences[0] || clean;
  const coverWords = firstSentence.replace(/[.!?]+$/, "").split(/\s+/).slice(0, 12).join(" ");
  const detectedCategory = inferCategoryFromText(clean);

  const pickSentence = (i) => sentences[i % Math.max(sentences.length, 1)] || firstSentence;

  const slides = Array.from({ length: count }, (_, idx) => {
    if (idx === 0) {
      return {
        type: "cover",
        role: "Cover",
        category: detectedCategory,
        headline: coverWords,
        subheadline: sentences[1] ? clampWords(sentences[1], 11) : "Swipe for the full breakdown",
        imageSuggestion: SLIDE_ROLES_5[0].suggestion,
      };
    }

    if (idx === count - 1) {
      return {
        type: "cta",
        role: "CTA",
        headline: "Follow for more legendary moments from the worlds of luxury, wealth and global events",
        subheadline: "",
        bodyText: "",
        imageSuggestion: "Moody closing shot for the final CTA slide",
      };
    }

    const meta = SLIDE_ROLES_5[idx] || {
      role: idx % 2 === 1 ? "Standout Detail" : "Key Highlight",
      type: idx % 2 === 1 ? "photo-text" : "photo-caption",
      suggestion: "Full-bleed editorial photo matching this slide",
    };

    const sA = pickSentence(idx);
    const sB = pickSentence(idx + 1);
    if (meta.type === "photo-text") {
      const body = clampWords(
        sA !== sB ? `${boldNumbersAndNames(sA)}\n\n${boldNumbersAndNames(sB)}` : boldNumbersAndNames(sA),
        40
      );
      return {
        type: "photo-text",
        role: meta.role,
        headline: clampWords(sA, 10),
        subheadline: "",
        bodyText: body,
        imageSuggestion: meta.suggestion,
      };
    }

    return {
      type: "photo-caption",
      role: meta.role,
      headline: clampWords(sA.replace(/[.!?]+$/, ""), 12),
      subheadline: "",
      bodyText: "",
      imageSuggestion: meta.suggestion,
    };
  });

  return {
    provider: "local-fallback",
    slides,
    factCheck: extractFactCheckNumbers(clean, slides),
  };
}

function buildBreakdownPrompt(inputText, slideCount = 5, chosenHook = "") {
  const count = Math.min(10, Math.max(3, Number(slideCount) || 5));
  const hookDirective = chosenHook
    ? `\n- REQUIRED COVER HEADLINE: Use this exact hook as Slide 1's headline: "${String(chosenHook).trim()}" and build Slide 1's subheadline, the middle slides, and the final CTA slide around it.`
    : "";
  return `You are the senior luxury editor for @trillionairesmensclub (style: @luxuriousbymm).
First extract ONLY the raw facts (who, what, when, where) from the source text, then REWRITE every headline, subheadline, and slide from scratch in your own crisp, punchy editorial voice.

COPYRIGHT-SAFE REWRITING RULES:
- Separate facts from the original writer's expression: build brand-new sentences from scratch and change the order of information (e.g., lead with your editorial angle). Do NOT copy-paste or merely swap synonyms (e.g., "named" -> "appointed" is still too close).
- Only use facts from the provided text. NEVER invent numbers, dates, names, or quotes.
- Handle quotes carefully: if you use a direct quote, keep it in exact quotation marks with clear attribution; otherwise paraphrase what was meant instead of lifting exclusive journalist quotes.
- Keep it brief:
  - Cover headline (Slide 1): max 14 words, active newsroom-style curiosity hook. NEVER use magazine-style colons (like "Brand X: Why It's Winning...") or vague praise. Pick the strongest angle supported by real facts in the text:
    1) Breaking + Specific Detail: "[Brand/Person] just [unveiled/opened/launched] [specific or extreme detail]" (e.g. "Range Rover just unveiled a one-of-one SUV featuring a 1.33-carat ruby")
    2) Number / Time Jump / Superlative: lead with real prices, carats, years, counts, or extremes (e.g. "After 43 years, Ralph Lauren just opened its first standalone Home store in Milan")
    3) "This..." Open Loop: "This [price/status] [thing] [unexpected perk or action]" (e.g. "This $26.1 million luxury penthouse comes with its own private 65-foot yacht")
    4) Contrast / Transformation: "[Brand] turns [unexpected/ordinary/ancient thing] into [luxury item]"
    5) Conflict / Tension: "[Brand] [major move] as [hidden struggle or rivalry]"${hookDirective}
  - Cover subheadline (Slide 1): REQUIRED, 4 to 10 words (never empty, never a generic summary sentence). Choose the single best fit:
    * Context, venue, or credibility (e.g. "At the 2026 Fashion Awards in London", "Recommended by a former luxury retail executive")
    * Scarcity or insider detail (e.g. "Limited to just 24 examples worldwide", "Set to open in Nepal in 2031")
    * Short why/how trigger when the headline creates a direct mystery (e.g. "Here's why 👉", "Here's how")
  - Content slides (2..${count - 1}): max 38 words each, 1-2 tight sentences, no filler.
  - Bold key names, numbers, prices, and years using **bold** markdown.${count > 4 ? `\n  - Caption slides (Slide 4..${count - 1}): short bold 1-line editorial takeaway (max 12 words).` : ""}
- The LAST slide (Slide ${count}) MUST always have type "cta" with headline "Follow for more legendary moments from the worlds of luxury, wealth and global events".
- Structure:
  Slide 1 (type: "cover"): category (PICK ONE exact tag from: ${APPROVED_TAGS.join(", ")}), headline, subheadline
  Slide 2 (type: "photo-text"): What happened (who/what, key facts, bold names/numbers/years)${count > 3 ? `\n  Slide 3 (type: "photo-text"): Standout detail, context, or rivals` : ""}${count > 4 ? `\n  Slide 4..${count - 1} (type: "photo-caption"): Short bold 1-line caption` : ""}
  Slide ${count} (type: "cta"): Final CTA slide
- Include "imageSuggestion" on every slide.

Return ONLY valid JSON: { "slides": [ { "type", "role", "category", "headline", "subheadline", "bodyText", "imageSuggestion" } ] }

SOURCE TEXT:
${inputText.slice(0, 3000)}`;
}

async function callAiJson(prompt, env, fetchImpl, aiConfig = null) {
  const target = resolveAiTarget(env, aiConfig);
  if (!target.apiKey || !fetchImpl || target.provider === "local") return null;

  if (target.provider === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(target.model)}:generateContent?key=${encodeURIComponent(target.apiKey)}`;
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    });
    if (res.ok) {
      const data = await res.json();
      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (raw) return { parsed: JSON.parse(raw), provider: "gemini" };
    }
    return null;
  }

  const res = await fetchImpl(`${target.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${target.apiKey}`,
    },
    body: JSON.stringify({
      model: target.model,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: prompt }],
      temperature: 0.4,
    }),
    signal: AbortSignal.timeout(25000),
  });
  if (res.ok) {
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content;
    if (raw) return { parsed: JSON.parse(raw), provider: target.provider };
  }

  return null;
}

/**
 * Generates an 8-slide Story Breakdown carousel + fact-check checklist.
 */
async function generateStoryBreakdown(inputText, options = {}) {
  if (!inputText || typeof inputText !== "string" || !inputText.trim()) {
    throw new Error("Topic or article text is required");
  }
  const clean = inputText.trim().slice(0, 3000);
  const slideCount = Math.min(10, Math.max(3, Number(options.slideCount) || 5));
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const chosenHook = typeof options.chosenHook === "string" ? options.chosenHook.trim() : "";

  try {
    const ai = await callAiJson(buildBreakdownPrompt(clean, slideCount, chosenHook), env, fetchImpl, options.aiConfig || null);
    if (ai?.parsed?.slides && Array.isArray(ai.parsed.slides) && ai.parsed.slides.length >= 3) {
      const sliced = ai.parsed.slides.slice(0, slideCount);
      const lastIdx = sliced.length - 1;
      const slides = sliced.map((s, idx) => {
        if (idx === 0) {
          let subheadline = String(s.subheadline || "").trim();
          if (!subheadline) {
            const sentences = clean
              .split(/(?<=[.!?])\s+|\n+/)
              .map((part) => part.trim())
              .filter((part) => part.length >= 25 && !/^by\s+/i.test(part));
            subheadline = sentences[1]
              ? clampWords(sentences[1], 10)
              : sentences[0]
                ? clampWords(sentences[0], 10)
                : "Swipe for the full breakdown";
          }
          return {
            ...s,
            type: "cover",
            role: s.role || "Cover",
            headline: chosenHook || s.headline,
            subheadline,
            imageSuggestion: s.imageSuggestion || SLIDE_ROLES_5[0].suggestion,
          };
        }
        if (idx === lastIdx) {
          const isAlreadyCta = s.type === "cta" && typeof s.headline === "string" && s.headline.trim();
          return {
            ...s,
            type: "cta",
            role: "CTA",
            headline: isAlreadyCta
              ? s.headline.trim()
              : "Follow for more legendary moments from the worlds of luxury, wealth and global events",
            subheadline: "",
            bodyText: "",
            imageSuggestion: s.imageSuggestion || "Moody closing shot for the final CTA slide",
          };
        }
        const fallbackMeta = SLIDE_ROLES_5[idx] || { role: "Slide", type: "photo-text" };
        return {
          ...s,
          type: s.type && s.type !== "cta" && s.type !== "cover" ? s.type : fallbackMeta.type,
          role: s.role || fallbackMeta.role,
          imageSuggestion: s.imageSuggestion || "Editorial photo matching this slide",
        };
      });
      return {
        provider: ai.provider,
        slides,
        factCheck: extractFactCheckNumbers(clean, slides),
      };
    }
  } catch {
    // Fall back to deterministic local breakdown
  }

  const fallbackRes = buildFallbackBreakdown(clean, slideCount);
  if (chosenHook && fallbackRes.slides?.[0]) {
    fallbackRes.slides[0].headline = chosenHook;
  }
  return fallbackRes;
}

/**
 * Regenerates a single slide in the Story Breakdown without altering others.
 */
async function regenerateSingleSlide(inputText, slideIndex, currentSlide = {}, options = {}) {
  if (!inputText || typeof inputText !== "string" || !inputText.trim()) {
    throw new Error("Topic or article text is required");
  }
  const clean = inputText.trim().slice(0, 3000);
  const breakdown = await generateStoryBreakdown(clean, options);
  const idx = Math.max(0, Math.min(breakdown.slides.length - 1, Number(slideIndex) || 0));
  const candidate = breakdown.slides[idx];
  return {
    ...candidate,
    type: currentSlide.type || candidate.type,
  };
}

async function generateCaption(options = {}) {
  const {
    slides = [],
    category = "Luxury",
    sourceText = "",
    credits = [],
    sourceName = "",
    author = "",
    articleAuthor = "",
    includeEmojis = false,
    hook = "",
    env = process.env,
    aiConfig = null,
    fetchImpl = globalThis.fetch,
  } = options;

  const combinedSlideText = slides
    .map((s) => [s.headline, s.subheadline, s.bodyText].filter(Boolean).join(" "))
    .join("\n")
    .replace(/\*\*/g, "")
    .trim();
  const contextText = (combinedSlideText || sourceText || "").slice(0, 3000);
  if (!contextText) {
    throw new Error("Post text is required to generate a caption");
  }

  const catTag = "#" + String(category || "Luxury").replace(/[^a-zA-Z0-9]/g, "");
  const hashtags = `#TrillionairesMensClub ${catTag} #Luxury #LuxuryNews #Wealth`;
  const seenCredits = new Set();
  const creditList = (Array.isArray(credits) ? credits : [])
    .map((c) => String(c || "").trim())
    .filter((c) => {
      if (!c) return false;
      const key = c.toLowerCase();
      if (seenCredits.has(key)) return false;
      seenCredits.add(key);
      return true;
    });
  const writer = String(author || articleAuthor || "").trim();
  const creditLines = [
    creditList.length ? `Image: ${creditList.join(", ")}` : "",
    writer && writer.toLowerCase() !== String(sourceName || "").trim().toLowerCase() ? `Author: ${writer}` : "",
    sourceName ? `Source: ${sourceName}` : "",
  ].filter(Boolean);

  const prompt = `Write an original Instagram caption for @trillionairesmensclub using ONLY the raw facts below (do NOT copy sentence structure or invent numbers, dates, names, quotes, or collaborations not in the source):
${contextText}

FOLLOW THIS EXACT 7-PARAGRAPH TEMPLATE (output ONLY the 7 filled-in paragraphs separated by blank lines, with NO section headers or [brackets]):
1. Hook Line (The Reveal): "[Brand/Person] unveiled a [striking/bold/exclusive], [one-off/limited] [product/design/look] for [Event/Occasion], embracing a [adjective] [theme]-inspired identity that adds [emotional quality] to their already [status: dominant/rising/iconic] [season/journey/brand]."
2. Visual Description (What People Are Seeing): "Shared through [format: digital renders/photos/videos] ahead of [event/date], the [updated/new] look features [specific design element] — most prominently [where it stands out]..." (include tagline only if present in source).
3. Deeper Meaning (The Story Behind It): "The design blends [aesthetic quality] with deeper symbolic meaning. Inspired by [story/heritage/craft], it represents [what it stands for] — combining [quality 1], [quality 2], and [quality 3] — qualities that mirror [brand/person]'s current [form/energy/momentum]."
4. Who + When (The Announcement): "This [special/exclusive] [product/design/look] will be [used/worn/launched] by [person/team] from [starting point/date], as [brand/person] looks to [goal or intention]."
5. Confidence Statement (Subtle Flex): "Having already [grounded achievement/milestone from facts], [brand/person] is using this [design/launch/moment] not just as a visual statement, but as a reflection of [confidence/growth/identity]."
6. Collab or Partnership: If a partner/collaborator is in the source, write: "The [theme] update also forms part of a broader collaboration with [partner], translating [their world] into [this industry]." Otherwise connect the release to its broader luxury/industry impact.
7. Closing (Cultural + Competitive Statement): "Overall, this stands out as both a [cultural tribute/personal statement] and a [competitive/bold] move — ensuring [brand/person] will capture attention not only for [primary strength], but also for [secondary strength: story/style/meaning]."

RULES:
- Crisp, authoritative luxury editorial voice. Keep under 260 words total.
- ${includeEmojis ? "Minimal tasteful emojis allowed." : "NO emojis at all."}${hook ? `\n- Base paragraph 1's opening line on this hook, keeping that first line strong and within roughly 125 characters: "${String(hook).trim()}".` : ""}
Return ONLY the 7 paragraphs of text.`;

  let body = "";
  const target = resolveAiTarget(env, aiConfig);
  try {
    if (target.apiKey && fetchImpl && target.provider !== "local") {
      if (target.provider === "gemini") {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(target.model)}:generateContent?key=${encodeURIComponent(target.apiKey)}`;
        const res = await fetchImpl(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
        });
        if (res.ok) {
          const d = await res.json();
          body = d?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
        }
      } else {
        const res = await fetchImpl(`${target.baseUrl}/chat/completions`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${target.apiKey}` },
          body: JSON.stringify({
            model: target.model,
            messages: [{ role: "user", content: prompt }],
            temperature: 0.4,
          }),
        });
        if (res.ok) {
          const d = await res.json();
          body = d?.choices?.[0]?.message?.content?.trim() || "";
        }
      }
    }
  } catch {
    // Fallback below
  }

  if (!body) {
    const sentences = contextText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const catLower = String(category || "luxury").toLowerCase();
    const p1 = (hook && String(hook).trim()) || sentences[0] || contextText.slice(0, 140);
    const p2 = sentences[1] || `Shared ahead of its debut, the release stands out through distinctive craftsmanship and deliberate design details.`;
    const p3 = sentences[2] || `The design blends refined aesthetics with deeper meaning — combining heritage, precision, and presence in a way that mirrors its current momentum.`;
    const p4 = sentences[3] || `This exclusive ${catLower} release marks the next chapter as it steps into the spotlight.`;
    const p5 = `Building on established momentum, this moment serves not just as a visual statement, but as a reflection of confidence and identity.`;
    const p6 = `The update also bridges wider creative and cultural circles, translating signature craft into the modern ${catLower} landscape.`;
    const p7 = `Overall, this stands out as both a defining statement and a bold move — capturing attention not only for its craftsmanship, but also for the story behind it.`;
    body = [p1, p2, p3, p4, p5, p6, p7].join("\n\n");
  }

  const fullCaption = [body, hashtags, ...creditLines].filter(Boolean).join("\n\n");
  return { caption: fullCaption, length: fullCaption.length };
}

async function testAiConnection(config = {}, fetchImpl = globalThis.fetch) {
  const provider = config.provider || "openrouter";
  if (provider === "local") {
    return { ok: true, provider: "local", model: "local-fallback", message: "Ready (instant local mode)" };
  }
  const apiKey = (config.apiKey || "").trim();
  const model = (config.model || "").trim() || "openai/gpt-4o-mini";

  if (!apiKey) {
    return { ok: false, provider, model, message: "No API key configured" };
  }

  try {
    if (provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contents: [{ parts: [{ text: "Reply with OK" }] }] }),
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) return { ok: false, provider, model, message: `HTTP ${res.status}` };
      return { ok: true, provider, model, message: "Ready" };
    }

    const base =
      provider === "openai"
        ? "https://api.openai.com/v1"
        : (config.baseUrl || "https://openrouter.ai/api/v1").replace(/\/+$/, "");

    const res = await fetchImpl(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: "Reply with OK" }],
        max_tokens: 5,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return { ok: false, provider, model, message: `HTTP ${res.status}` };
    return { ok: true, provider, model, message: "Ready" };
  } catch (err) {
    return { ok: false, provider, model, message: err.message || "Connection failed" };
  }
}

module.exports = {
  generatePostFromTopic,
  buildFallbackContent,
  generateStoryBreakdown,
  regenerateSingleSlide,
  extractFactCheckNumbers,
  generateCaption,
  testAiConnection,
  inferCategoryFromText,
  callAiJson,
  APPROVED_TAGS,
};
