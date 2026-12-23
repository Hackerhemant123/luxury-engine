const fs = require("fs");
const path = require("path");
const { callAiJson } = require("../ai-pipeline");
const { scoreHook, loadFormulas } = require("./scorer");
const { factCheckHook } = require("./fact-check");

const DEFAULT_HOOK_LOG_PATH = path.resolve(__dirname, "..", "..", "data", "hook-log.json");

function ensureHookLogFile(logPath = DEFAULT_HOOK_LOG_PATH) {
  const dir = path.dirname(logPath);
  fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(logPath)) {
    fs.writeFileSync(logPath, "[]\n", "utf8");
  }
}

function readHookLog(logPath = DEFAULT_HOOK_LOG_PATH) {
  try {
    ensureHookLogFile(logPath);
    const raw = fs.readFileSync(logPath, "utf8").trim();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendHookLog(entry, logPath = DEFAULT_HOOK_LOG_PATH) {
  const existing = readHookLog(logPath);
  const record = {
    date: new Date().toISOString(),
    articleUrl: entry.articleUrl || "",
    chosenHook: entry.chosenHook || "",
    formula: entry.formula || "",
    score: Number.isFinite(entry.score) ? entry.score : 0,
    rejectedHooks: Array.isArray(entry.rejectedHooks) ? entry.rejectedHooks : [],
    ...(entry.needsReview ? { needsReview: true } : {}),
    ...(entry.reason ? { reason: entry.reason } : {}),
  };
  const next = [record, ...existing].slice(0, 200);
  ensureHookLogFile(logPath);
  fs.writeFileSync(logPath, JSON.stringify(next, null, 2), "utf8");
  return record;
}

function getRecentFormulas(count = 4, logPath = DEFAULT_HOOK_LOG_PATH) {
  const entries = readHookLog(logPath);
  const recent = [];
  for (const entry of entries) {
    if (entry && entry.formula) {
      recent.push(String(entry.formula).trim().toLowerCase());
      if (recent.length >= count) break;
    }
  }
  return new Set(recent);
}

function selectCandidateFormulas(allHooks, excludedNames, attempt = 0, batchSize = 6) {
  const eligible = (allHooks || []).filter(
    (h) => !excludedNames.has(String(h.name || "").trim().toLowerCase())
  );
  const pool = eligible.length >= batchSize ? eligible : allHooks || [];
  if (pool.length <= batchSize) return pool;
  const offset = (attempt * batchSize) % pool.length;
  const selected = [];
  for (let i = 0; i < batchSize; i++) {
    selected.push(pool[(offset + i) % pool.length]);
  }
  return selected;
}

function buildFactExtractionPrompt(articleText, articleTitle) {
  return `Extract ONLY the verified key facts from the article below.
Do NOT invent or extrapolate any number, price, percentage, date, or name.
Return ONLY valid JSON:
{
  "names": ["exact people, brands, or places mentioned"],
  "numbers": ["exact numbers, prices, percentages, years, or durations from the text"],
  "surprises": ["1-2 short factual tensions, reversals, or stakes directly stated in the text"]
}

TITLE: ${articleTitle || "N/A"}
ARTICLE TEXT:
${String(articleText || "").slice(0, 3000)}`;
}

function buildHookGenerationPrompt(articleText, facts, formulas, minScore) {
  const formulaLines = formulas
    .map((f) => `- id ${f.id} (${f.name}): template="${f.template}" | example="${f.example}"`)
    .join("\n");

  return `You are writing Instagram cover hooks for @trillionairesmensclub (luxury, business, wealth, F1, watches, cars, culture).
Using ONLY the facts from the article below, write ${formulas.length} distinct hooks—one for EACH listed formula.

STRICT RULES:
- Use ONLY numbers, prices, percentages, and names that literally appear in the ARTICLE TEXT. NEVER invent figures.
- Length: 5 to 12 words (under 60 characters preferred). Punchy, frontloaded, high stakes.
- Include at least one concrete marker (exact number, price, percentage, or proper name from the article) AND a tension/stakes word.
- Address the viewer ("you"/"your") or use a strong imperative when natural for the formula.
- NO greetings ("hey", "hi"), NO "stop scrolling", NO "in this video", NO hashtags, NO emojis.
- Target hook score >= ${minScore}.

EXTRACTED FACTS:
${JSON.stringify(facts || {})}

FORMULAS TO USE (one hook per formula):
${formulaLines}

ARTICLE TEXT:
${String(articleText || "").slice(0, 2600)}

Return ONLY valid JSON:
{
  "hooks": [
    { "formulaId": 1, "formula": "Formula Name", "hook": "Your 5-12 word hook here" }
  ]
}`;
}

/**
 * Automatically extract key facts, generate 6 formula-based hooks,
 * score + fact-check them, skip formulas used in the last 4 posts,
 * and regenerate up to 2 times if the best score is below minScore.
 *
 * @param {string | { text?: string, title?: string, url?: string }} article
 * @param {object} [options]
 */
async function generateBestHook(article, options = {}) {
  const articleObj = typeof article === "string" ? { text: article } : (article || {});
  const articleText = String(articleObj.text || "").trim();
  const articleTitle = String(articleObj.title || "").trim();
  const fullSource = [articleTitle, articleText].filter(Boolean).join("\n");

  if (!fullSource.trim()) {
    return { ok: false, reason: "Article text is empty", rejectedHooks: [] };
  }

  const minScore = Number.isFinite(Number(options.minScore)) ? Number(options.minScore) : 70;
  const maxAttempts = Number.isFinite(Number(options.maxAttempts)) ? Math.max(1, Number(options.maxAttempts)) : 3;
  const logPath = options.logPath || DEFAULT_HOOK_LOG_PATH;
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const aiConfig = options.aiConfig || null;
  const aiCaller = typeof options.callAi === "function" ? options.callAi : callAiJson;

  const recentFormulas = getRecentFormulas(4, logPath);
  const formulaData = loadFormulas();
  const allHooks = Array.isArray(formulaData.hooks) ? formulaData.hooks : [];

  let facts = { names: [], numbers: [], surprises: [] };
  try {
    const factResp = await aiCaller(buildFactExtractionPrompt(fullSource, articleTitle), env, fetchImpl, aiConfig);
    if (factResp?.parsed && typeof factResp.parsed === "object") {
      facts = {
        names: Array.isArray(factResp.parsed.names) ? factResp.parsed.names : [],
        numbers: Array.isArray(factResp.parsed.numbers) ? factResp.parsed.numbers : [],
        surprises: Array.isArray(factResp.parsed.surprises) ? factResp.parsed.surprises : [],
      };
    }
  } catch (err) {
    return {
      ok: false,
      reason: `Fact extraction failed: ${err.message || "AI error"}`,
      rejectedHooks: [],
    };
  }

  const allRejected = [];
  let bestCandidate = null;
  let allValidCandidates = [];

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const chosenFormulas = selectCandidateFormulas(allHooks, recentFormulas, attempt, 6);
    let genResp;
    try {
      genResp = await aiCaller(
        buildHookGenerationPrompt(fullSource, facts, chosenFormulas, minScore),
        env,
        fetchImpl,
        aiConfig
      );
    } catch (err) {
      return {
        ok: false,
        reason: `Hook generation failed: ${err.message || "AI error"}`,
        rejectedHooks: allRejected,
      };
    }

    const rawHooks = Array.isArray(genResp?.parsed?.hooks) ? genResp.parsed.hooks : [];
    if (rawHooks.length === 0) {
      continue;
    }

    for (const item of rawHooks) {
      const hookText = String(item?.hook || "").trim();
      if (!hookText) continue;

      const matchedFormula =
        chosenFormulas.find((f) => Number(f.id) === Number(item?.formulaId)) ||
        allHooks.find((f) => String(f.name).toLowerCase() === String(item?.formula || "").toLowerCase()) ||
        { id: item?.formulaId || null, name: String(item?.formula || "Custom") };

      if (recentFormulas.has(String(matchedFormula.name || "").toLowerCase())) {
        allRejected.push({
          hook: hookText,
          formula: matchedFormula.name,
          score: 0,
          reason: "Formula used in last 4 posts",
        });
        continue;
      }

      const scored = scoreHook(hookText);
      const fc = factCheckHook(hookText, fullSource);

      if (scored.dealbreaker) {
        allRejected.push({
          hook: hookText,
          formula: matchedFormula.name,
          score: scored.score,
          reason: `Dealbreaker: ${scored.dealbreaker}`,
        });
        continue;
      }

      if (!fc.pass) {
        const badList = fc.offending.map((o) => `${o.type}: ${o.value}`).join(", ");
        allRejected.push({
          hook: hookText,
          formula: matchedFormula.name,
          score: scored.score,
          reason: `Fact-check failed (${badList})`,
        });
        continue;
      }

      const candidate = {
        hook: hookText,
        formula: matchedFormula.name,
        formulaId: matchedFormula.id,
        score: scored.score,
        weakest: scored.weakest,
        verdict: scored.verdict,
      };
      allValidCandidates.push(candidate);
    }

    allValidCandidates.sort((a, b) => b.score - a.score);
    bestCandidate = allValidCandidates[0] || null;
    if (bestCandidate && bestCandidate.score >= minScore) {
      break;
    }
  }

  if (!bestCandidate || bestCandidate.score < minScore) {
    const reason = bestCandidate
      ? `Best hook scored ${bestCandidate.score} (below minimum ${minScore})`
      : "No hooks passed scoring and fact-checking";
    return {
      ok: false,
      reason,
      rejectedHooks: allRejected,
      bestAttempt: bestCandidate || null,
    };
  }

  const alternatives = allValidCandidates
    .filter((c) => c.hook !== bestCandidate.hook)
    .slice(0, 5);

  return {
    ok: true,
    hook: bestCandidate.hook,
    formula: bestCandidate.formula,
    formulaId: bestCandidate.formulaId,
    score: bestCandidate.score,
    weakest: bestCandidate.weakest,
    alternatives,
    rejectedHooks: allRejected,
    facts,
  };
}

module.exports = {
  generateBestHook,
  readHookLog,
  appendHookLog,
  getRecentFormulas,
  DEFAULT_HOOK_LOG_PATH,
};
