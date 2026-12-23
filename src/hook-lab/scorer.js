/**
 * JavaScript port of Jake Schincariol's hookscore.py (MIT License).
 * Evaluates a hook on 5 dimensions: LENGTH, SPECIFICITY, STAKES, FRONTLOAD, ADDRESS.
 * No Python dependency.
 */

const fs = require("fs");
const path = require("path");

const WORD_RE = /[A-Za-z0-9$%'’-]+/g;
const NUMBER_RE =
  /\$\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:%|k\b|x\b|hrs?\b|hours?\b|mins?\b|minutes?\b|days?\b|weeks?\b|months?\b|years?\b)?/gi;
const PROPER_RE = /(?<!^)\b[A-Z][a-z]{2,}\b/g;
const HASHTAG_RE = /(?:^|\s)#\w+/;
const EMOJI_RE = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u;

const SPOKEN_NUMBERS = new Set([
  "zero", "two", "three", "four", "five", "six", "seven", "eight", "nine",
  "ten", "eleven", "twelve", "fifteen", "twenty", "thirty", "forty", "fifty",
  "sixty", "seventy", "eighty", "ninety", "hundred", "thousand", "million",
  "billion", "dozen", "half", "twice", "triple",
]);

const MONEY_WORDS = new Set([
  "dollars", "dollar", "bucks", "grand", "percent", "cents",
  "millionaire", "billionaire", "revenue", "profit", "salary", "rent",
]);

const STAKES = new Set([
  "stop", "never", "wrong", "mistake", "mistakes", "lost", "lose", "losing",
  "cost", "costs", "broke", "broken", "failed", "failure", "fail", "nobody",
  "no", "not", "don't", "dont", "doesn't", "didn't", "can't", "won't",
  "quit", "quitting", "fired", "deleted", "delete", "killed", "kills", "kill",
  "replaced", "replaces", "cut", "beat", "free", "paid", "charged", "hired",
  "saved", "first",
  "banned", "illegal", "worst", "hate", "hated", "wasted", "waste", "scam",
  "lie", "lied", "lying", "truth", "secret", "hidden", "stole", "stolen",
  "before", "until", "instead", "but", "except", "unless", "problem",
  "risk", "danger", "warning", "regret", "wish", "should", "shouldn't",
  "still", "already", "only", "without", "versus", "vs", "actually",
]);

const WEAK_OPENERS = [
  "so", "ok", "okay", "hey", "hi", "hello", "guys", "yo", "alright",
  "welcome", "today", "basically", "honestly", "look", "listen", "um",
  "just", "let", "lets", "let's", "i wanted", "i want", "one of",
  "have you", "did you", "do you", "are you", "in this", "in today",
  "the thing", "a lot", "there is", "there are", "this is", "it is",
  "as a", "when it", "if you've", "you know",
];

const IMPERATIVES = new Set([
  "stop", "steal", "copy", "delete", "try", "watch", "read", "save",
  "use", "build", "make", "write", "send", "take", "start", "quit",
  "never", "always", "don't", "dont", "do", "put", "run", "check",
]);

const DEALBREAKERS = [
  {
    re: /^\s*(?:stop scrolling|don'?t scroll)/i,
    message: 'Opens with "stop scrolling". Asking for attention proves you have not earned it.',
  },
  {
    re: /\b(?:in (?:this|today'?s) (?:video|reel)|i'?m going to show you|i'?ll show you how)\b/i,
    message: "Video preamble. Delete it and open on the payoff.",
  },
  {
    re: /^\s*(?:hey |hi |what'?s up |welcome )/i,
    message: "Greeting. Nobody came to the feed to be greeted.",
  },
  {
    re: HASHTAG_RE,
    message: "Hashtag in the hook. Hashtags belong at the bottom of the caption, if anywhere.",
  },
  {
    re: EMOJI_RE,
    message: "Emoji in the hook. On-screen text at hook size has room for words or for an emoji, not both.",
  },
];

function clamp(n) {
  return Math.max(0, Math.min(100, n));
}

function words(text) {
  const cleaned = String(text || "").replace(/(?<=\d),(?=\d)/g, "");
  return cleaned.match(WORD_RE) || [];
}

function stripQuotesLower(word) {
  return String(word || "").toLowerCase().replace(/^['’]+|['’]+$/g, "");
}

function checkLength(text) {
  const w = words(text);
  const n = w.length;
  const secs = n / 2.75;
  const chars = String(text || "").trim().length;
  let score;
  if (n >= 5 && n <= 12) {
    score = 100;
  } else if (n < 5) {
    score = clamp(100 - (5 - n) * 20);
  } else {
    score = clamp(100 - (n - 12) * 11);
  }
  if (chars > 60) {
    score -= 12;
  }
  return {
    score: clamp(score),
    detail: `${n} words, ${chars} chars, ~${secs.toFixed(1)}s spoken (want 5-12 words)`,
  };
}

function checkSpecificity(text) {
  const raw = String(text || "");
  const nums = (raw.match(NUMBER_RE) || []).map((n) => n.trim()).filter(Boolean);
  const propers = new Set(raw.match(PROPER_RE) || []);
  const low = words(raw).map(stripQuotesLower);
  const spoken = low.filter((w) => SPOKEN_NUMBERS.has(w) || MONEY_WORDS.has(w));
  const hits = nums.length + propers.size + spoken.length;
  const score = hits === 0 ? 15 : clamp(45 + hits * 30);
  const found = [...nums.slice(0, 2), ...[...propers].sort().slice(0, 2), ...spoken.slice(0, 2)].join(", ");
  return {
    score,
    detail:
      `${hits} concrete marker(s)` +
      (found ? `: ${found}` : " - no number, no name, nothing checkable"),
  };
}

function checkStakes(text) {
  const raw = String(text || "");
  const w = words(raw).map(stripQuotesLower);
  const hits = w.filter((x) => STAKES.has(x));
  const markers = [...new Set(hits)].sort();
  if (/\$\s?\d/.test(raw)) {
    markers.push("a price");
  }
  const n = markers.length;
  const score = n === 0 ? 20 : n === 1 ? 70 : 100;
  const detail =
    `${n} tension marker(s)` +
    (markers.length ? `: ${markers.slice(0, 4).join(", ")}` : " - nothing is at stake in this line");
  return { score: clamp(score), detail };
}

function checkFrontload(text) {
  const raw = String(text || "");
  const w = words(raw);
  if (w.length === 0) {
    return { score: 0, detail: "empty" };
  }
  const low = w.map(stripQuotesLower);
  const opener = low.slice(0, 2).join(" ");
  let penalty = 0;
  let hitOpener = null;
  for (const weak of WEAK_OPENERS) {
    if (opener.startsWith(weak) || low[0] === weak) {
      penalty = 30;
      hitOpener = weak;
      break;
    }
  }

  let payload = null;
  const numStartRe = /^(?:\$\s?\d|\d)/;
  const properSingleRe = /^[A-Z][a-z]{2,}$/;
  for (let i = 0; i < low.length; i++) {
    const token = low[i];
    if (
      STAKES.has(token) ||
      SPOKEN_NUMBERS.has(token) ||
      MONEY_WORDS.has(token) ||
      numStartRe.test(w[i]) ||
      (i > 0 && properSingleRe.test(w[i]))
    ) {
      payload = i;
      break;
    }
  }

  let base;
  let where;
  if (payload === null) {
    base = 30;
    where = "no payload word anywhere in the line";
  } else if (payload <= 3) {
    base = 100;
    where = `payload at word ${payload + 1}`;
  } else if (payload <= 6) {
    base = 70;
    where = `payload at word ${payload + 1}, could move forward`;
  } else {
    base = 40;
    where = `payload at word ${payload + 1}, too late`;
  }

  const detail = where + (hitOpener ? `; weak opener "${hitOpener}"` : "");
  return { score: clamp(base - penalty), detail };
}

function checkAddress(text) {
  const raw = String(text || "");
  const low = raw.toLowerCase();
  const w = words(raw).map(stripQuotesLower);
  if (/\b(you|your|you're|youre|yourself)\b/.test(low)) {
    return { score: 100, detail: "speaks to the viewer" };
  }
  if (w.length > 0 && IMPERATIVES.has(w[0])) {
    return { score: 90, detail: `imperative opener ("${w[0]}")` };
  }
  if (/\b(i|my|me|we|our)\b/.test(low)) {
    return { score: 70, detail: "first person, no viewer named" };
  }
  return { score: 35, detail: "third person, nobody in the room" };
}

const CHECKS = ["LENGTH", "SPECIFICITY", "STAKES", "FRONTLOAD", "ADDRESS"];

/**
 * Score a hook on 5 dimensions + dealbreakers.
 * @param {string} text
 * @returns {{ score: number, weakest: string, dealbreaker: string | null, verdict: string, flags: string[], checks: Record<string, { score: number, detail: string }> }}
 */
function scoreHook(text) {
  const raw = String(text || "");
  const checks = {
    LENGTH: checkLength(raw),
    SPECIFICITY: checkSpecificity(raw),
    STAKES: checkStakes(raw),
    FRONTLOAD: checkFrontload(raw),
    ADDRESS: checkAddress(raw),
  };

  const flags = DEALBREAKERS.filter((d) => d.re.test(raw)).map((d) => d.message);
  const scores = CHECKS.map((c) => checks[c].score);
  const mean = scores.reduce((acc, s) => acc + s, 0) / scores.length;
  const minScore = Math.min(...scores);
  const overall = clamp(mean * 0.6 + minScore * 0.4 - flags.length * 15);
  const roundedScore = Math.round(overall * 10) / 10;

  let weakest = CHECKS[0];
  for (const c of CHECKS) {
    if (checks[c].score < checks[weakest].score) {
      weakest = c;
    }
  }

  const verdict =
    roundedScore >= 70 && minScore >= 55 && flags.length === 0
      ? "STRONG"
      : roundedScore >= 50
        ? "OK"
        : "WEAK";

  return {
    score: roundedScore,
    weakest,
    dealbreaker: flags.length > 0 ? flags[0] : null,
    verdict,
    flags,
    checks,
  };
}

let cachedFormulas = null;
function loadFormulas() {
  if (cachedFormulas) return cachedFormulas;
  const raw = fs.readFileSync(path.join(__dirname, "formulas.json"), "utf8");
  cachedFormulas = JSON.parse(raw);
  return cachedFormulas;
}

function classifyHookFormula(text) {
  const data = loadFormulas();
  const byId = new Map((data.hooks || []).map((h) => [h.id, h]));
  const order = Array.isArray(data.classify_order) ? data.classify_order : (data.hooks || []).map((h) => h.id);
  for (const id of order) {
    const formula = byId.get(id);
    if (!formula?.match) continue;
    try {
      const re = new RegExp(formula.match, "i");
      if (re.test(String(text || ""))) {
        return formula.name;
      }
    } catch {
      // ignore invalid regex
    }
  }
  return null;
}

module.exports = {
  scoreHook,
  classifyHookFormula,
  loadFormulas,
  CHECKS,
};
