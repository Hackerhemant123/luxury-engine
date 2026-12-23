/**
 * Fact-checks a generated hook against the fetched article text.
 * Verifies every number, price, percentage, and proper name in the hook
 * appears in the source article text.
 */

const NUMBER_PRICE_PCT_RE =
  /[$€£]\s?\d[\d,]*(?:\.\d+)?(?:\s?(?:k|m|b|million|billion|thousand))?|\b\d[\d,]*(?:\.\d+)?(?:\s?%|(?:\s?(?:k|m|b|million|billion|thousand))\b)?/gi;

const MULTI_WORD_NAME_RE = /\b[A-Z][a-zA-Z'’-]{1,}(?:\s+[A-Z][a-zA-Z'’-]{1,})+\b/g;
const MID_SENTENCE_NAME_RE = /(?<!^)(?<![.!?]\s)\b[A-Z][a-zA-Z'’-]{2,}\b/g;

const NON_ENTITY_WORDS = new Set([
  "i", "the", "this", "that", "these", "those", "there", "here",
  "what", "why", "how", "when", "where", "who", "which", "if",
  "stop", "quit", "never", "always", "nobody", "number", "fine",
  "watch", "steal", "before", "after", "until", "unless", "instead",
  "only", "first", "last", "new", "one", "two", "three", "four", "five",
  "six", "seven", "eight", "nine", "ten", "monday", "tuesday", "wednesday",
  "thursday", "friday", "saturday", "sunday", "january", "february",
  "march", "april", "may", "june", "july", "august", "september",
  "october", "november", "december",
]);

function normalizeText(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ");
}

function numberAppearsInSource(rawToken, articleNorm, articleNoCommas) {
  const token = normalizeText(rawToken).trim();
  if (!token) return true;
  if (articleNorm.includes(token)) return true;

  const noSpaces = token.replace(/\s+/g, "");
  const noCommas = noSpaces.replace(/,/g, "");
  if (articleNoCommas.includes(noCommas)) return true;

  // Handle "$8.8M" matching "$8.8 million" or "8.8 million", or "18k" matching "18,000"
  const numMatch = noCommas.match(/^([$€£])?(\d+(?:\.\d+)?)(%|k|m|b|million|billion|thousand)?$/i);
  if (numMatch) {
    const [, currency = "", digits, unit = ""] = numMatch;
    if (unit === "%") {
      return articleNoCommas.includes(`${digits}%`) || articleNoCommas.includes(`${digits} percent`);
    }
    if (unit) {
      const unitMap = { k: "thousand", m: "million", b: "billion" };
      const expanded = unitMap[unit.toLowerCase()] || unit.toLowerCase();
      if (
        articleNoCommas.includes(`${currency}${digits} ${expanded}`) ||
        articleNoCommas.includes(`${digits} ${expanded}`) ||
        articleNoCommas.includes(`${digits}${unit.toLowerCase()}`)
      ) {
        return true;
      }
      return false;
    }
    // Plain number or currency+number without unit: digits must appear as a standalone number in source
    const escapedDigits = digits.replace(".", "\\.");
    const digitRe = new RegExp(`(?<!\\d)${escapedDigits}(?!\\d)`);
    if (currency) {
      return (
        articleNoCommas.includes(`${currency}${digits}`) ||
        digitRe.test(articleNoCommas)
      );
    }
    return digitRe.test(articleNoCommas);
  }

  return false;
}

function classifyNumericToken(token) {
  if (/^[$€£]/.test(token.trim())) return "price";
  if (/%/.test(token)) return "percentage";
  return "number";
}

/**
 * Check that every number, price, percentage, and proper name in hookText appears in articleText.
 * @param {string} hookText
 * @param {string} articleText
 * @returns {{ pass: boolean, offending: Array<{ type: string, value: string }> }}
 */
function factCheckHook(hookText, articleText) {
  const hook = String(hookText || "").trim();
  const articleNorm = normalizeText(articleText);
  const articleNoCommas = articleNorm.replace(/(?<=\d),(?=\d)/g, "");

  if (!hook) {
    return { pass: false, offending: [{ type: "empty", value: "" }] };
  }
  if (!articleNorm.trim()) {
    return { pass: false, offending: [{ type: "source", value: "empty article text" }] };
  }

  const offending = [];
  const seen = new Set();

  // 1. Numbers, prices, percentages
  const numMatches = hook.match(NUMBER_PRICE_PCT_RE) || [];
  for (const raw of numMatches) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = `num:${clean.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (!numberAppearsInSource(clean, articleNorm, articleNoCommas)) {
      offending.push({ type: classifyNumericToken(clean), value: clean });
    }
  }

  // 2. Proper names (multi-word first, then mid-sentence single capitalized names)
  const coveredWords = new Set();
  const multiMatches = hook.match(MULTI_WORD_NAME_RE) || [];
  for (const rawName of multiMatches) {
    const wordsInName = rawName.split(/\s+/);
    // Strip leading non-entity starter word like "Why Christian Horner" -> "Christian Horner"
    const trimmedWords = wordsInName.filter((w, idx) => !(idx === 0 && NON_ENTITY_WORDS.has(w.toLowerCase())));
    if (trimmedWords.length === 0) continue;
    const candidate = trimmedWords.join(" ");
    const normCand = normalizeText(candidate);
    trimmedWords.forEach((w) => coveredWords.add(w.toLowerCase()));

    const key = `name:${normCand}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (!articleNorm.includes(normCand)) {
      offending.push({ type: "name", value: candidate });
    }
  }

  const singleMatches = hook.match(MID_SENTENCE_NAME_RE) || [];
  for (const rawWord of singleMatches) {
    const low = rawWord.toLowerCase();
    if (NON_ENTITY_WORDS.has(low) || coveredWords.has(low)) continue;
    const key = `name:${low}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const escaped = low.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const wordRe = new RegExp(`\\b${escaped}\\b`, "i");
    if (!wordRe.test(articleNorm)) {
      offending.push({ type: "name", value: rawWord });
    }
  }

  return {
    pass: offending.length === 0,
    offending,
  };
}

module.exports = {
  factCheckHook,
};
