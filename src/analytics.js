const DEFAULT_TARGET_MIX = {
  Watches: 12,
  Cars: 15,
  Hotels: 10,
  Fashion: 10,
  Industry: 10,
  Celebs: 12,
  Jewellery: 8,
  "Real Estate & Yachts": 10,
  Founders: 8,
  Recaps: 5,
};

function normalizeMixBucket(category) {
  const c = String(category || "").trim().toLowerCase();
  if (!c) return "Industry";
  if (c.includes("watch")) return "Watches";
  if (c.includes("car") || c.includes("racing") || c.includes("auto")) return "Cars";
  if (c.includes("hotel") || c.includes("resort") || c.includes("travel")) return "Hotels";
  if (c.includes("fashion") || c.includes("accessor")) return "Fashion";
  if (c.includes("jewel")) return "Jewellery";
  if (c.includes("estate") || c.includes("yacht") || c.includes("arch")) return "Real Estate & Yachts";
  if (c.includes("founder") || c.includes("brand breakdown") || c.includes("wealth")) return "Founders";
  if (c.includes("celeb") || c.includes("lifestyle")) return "Celebs";
  if (c.includes("recap") || c.includes("roundup") || c.includes("event") || c.includes("festive")) return "Recaps";
  return "Industry";
}

function computeContentMix(history = [], targetMix = DEFAULT_TARGET_MIX, days = 14, nowMs = Date.now()) {
  const windowMs = days * 24 * 60 * 60 * 1000;
  const buckets = Object.keys(targetMix);
  const counts = Object.fromEntries(buckets.map((b) => [b, 0]));
  const lastPostedAt = Object.fromEntries(buckets.map((b) => [b, 0]));

  for (const item of history) {
    const ts = new Date(item.createdAt || item.date || 0).getTime();
    if (!Number.isFinite(ts) || ts <= 0) continue;
    const bucket = normalizeMixBucket(item.category);
    if (ts > (lastPostedAt[bucket] || 0)) {
      lastPostedAt[bucket] = ts;
    }
    if (nowMs - ts <= windowMs) {
      counts[bucket] = (counts[bucket] || 0) + 1;
    }
  }

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const breakdown = buckets.map((bucket) => {
    const count = counts[bucket] || 0;
    const actualPct = total > 0 ? Math.round((count / total) * 100) : 0;
    const targetPct = Number(targetMix[bucket]) || 0;
    const lastTs = lastPostedAt[bucket] || 0;
    const daysSince = lastTs > 0 ? Math.floor((nowMs - lastTs) / (24 * 60 * 60 * 1000)) : null;
    return {
      category: bucket,
      count,
      actualPct,
      targetPct,
      gapPct: targetPct - actualPct,
      daysSince,
    };
  });

  const warnings = [];
  for (const row of breakdown) {
    if (row.daysSince === null || row.daysSince >= 7) {
      warnings.push(
        row.daysSince === null
          ? `No ${row.category} posts yet`
          : `No ${row.category} posts in ${row.daysSince} days`
      );
    } else if (total >= 3 && row.actualPct >= row.targetPct + 15) {
      warnings.push(`${row.category} is ${row.actualPct}% of your last ${days} days`);
    }
  }

  const sortedByNeed = [...breakdown].sort((a, b) => b.gapPct - a.gapPct);
  const suggestedCategory = sortedByNeed[0]?.category || "Watches";

  return {
    days,
    total,
    breakdown,
    warnings,
    suggestedCategory,
  };
}

module.exports = {
  DEFAULT_TARGET_MIX,
  normalizeMixBucket,
  computeContentMix,
};
