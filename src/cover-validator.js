const C = require("./cover-constants");
const {
  toCurlyQuotes,
  toSentenceCase,
  rebalanceHeadlineBreaks,
  shortenHeadline,
  fitSubtext,
  shortenBrandMark,
} = require("./cover-template");

/**
 * Binds multi-word capitalized names with non-breaking spaces so they do not split across lines.
 */
function protectHeadlineNames(text) {
  return rebalanceHeadlineBreaks(text);
}

/**
 * Pre-render data-level validation and auto-fix for cover slides.
 * Checks and fixes: brand position/length, headline size/sentence-case/curly-quotes/breaks,
 * subtext presence/length/curly-quotes, tag minimums, gradient defaults, circle border, safe-zone tag pos.
 */
function validateAndFixCoverData(inputData = {}) {
  const data = { ...inputData };
  const fixed = [];
  const warnings = [];

  // 1. Brand position & short mark (allow custom brandPosition when brandLogo is uploaded)
  if (!data.brandLogo) {
    if (data.brandPosition && data.brandPosition !== "bottom-left") {
      data.brandPosition = "bottom-left";
      fixed.push("brandPosition->bottom-left");
    } else if (!data.brandPosition) {
      data.brandPosition = "bottom-left";
    }
  } else if (!["bottom-left", "bottom-right", "top-left", "top-right"].includes(data.brandPosition)) {
    data.brandPosition = "bottom-left";
  }

  if (!data.brandLogo && data.brandText && String(data.brandText).trim().length > C.BRAND_MAX_CHARS) {
    data.brandText = shortenBrandMark(data.brandText);
    fixed.push("brandText->shortMark");
  }

  // 2. Headline size, curly quotes, sentence case, and break balancing
  if (data.headlineSize === undefined || data.headlineSize === null) {
    data.headlineSize = C.HEADLINE_DEFAULT_SIZE;
  } else if (Number(data.headlineSize) < C.HEADLINE_MIN_SIZE) {
    data.headlineSize = C.HEADLINE_MIN_SIZE;
    fixed.push("headlineSize->min68");
  }

  if (data.headline) {
    const curly = toCurlyQuotes(data.headline);
    if (curly !== data.headline) {
      data.headline = curly;
      fixed.push("headline->curlyQuotes");
    }
    const sentence = toSentenceCase(data.headline);
    if (sentence !== data.headline) {
      data.headline = sentence;
      fixed.push("headline->sentenceCase");
    }
    const balanced = rebalanceHeadlineBreaks(data.headline);
    if (balanced !== data.headline) {
      data.headline = balanced;
      fixed.push("headline->rebalanceBreaks");
    }
  }

  // 3. Subtext: curly quotes, single-line fit, warn if missing
  if (!data.subheadline || !String(data.subheadline).trim()) {
    warnings.push({ code: "subtext_missing" });
  } else {
    const fittedSub = fitSubtext(data.subheadline);
    if (fittedSub !== data.subheadline) {
      data.subheadline = fittedSub;
      fixed.push("subtext->fitSingleLine");
    }
  }

  // 4. Category tag minimums (unless manually overridden on this slide)
  if (data.category) {
    const catCurly = toCurlyQuotes(String(data.category).trim().toUpperCase());
    if (catCurly !== data.category) {
      data.category = catCurly;
    }
  }
  if (data.tagFontSize !== undefined && Number(data.tagFontSize) < C.TAG_FONT_SIZE) {
    data.tagFontSize = C.TAG_FONT_SIZE;
    fixed.push("tagFontSize->min34");
  }
  if (data.tagBorderWidth !== undefined && Number(data.tagBorderWidth) < C.TAG_BORDER_WIDTH) {
    data.tagBorderWidth = C.TAG_BORDER_WIDTH;
    fixed.push("tagBorderWidth->min3");
  }

  // 5. Bottom gradient: pure black (#000) by default, opacity 100%
  if (data.autoTint === undefined) {
    data.autoTint = C.AUTO_TINT_DEFAULT;
  }
  if (data.gradientOpacity === undefined || Number(data.gradientOpacity) < C.GRADIENT_DEFAULT_OPACITY) {
    data.gradientOpacity = C.GRADIENT_DEFAULT_OPACITY;
    fixed.push("gradientOpacity->100");
  }

  // 6. Optional circular inset: top-right with 6px white border
  if (data.showCircle !== false && data.circleImage) {
    if (data.circleBorderWidth === undefined || Number(data.circleBorderWidth) < C.CIRCLE_BORDER_WIDTH) {
      data.circleBorderWidth = C.CIRCLE_BORDER_WIDTH;
      fixed.push("circleBorderWidth->6");
    }
  }

  // 7. Clamp custom category tag inside safe zone if positioned
  if (
    data.categoryX !== null &&
    data.categoryX !== undefined &&
    data.categoryX !== "" &&
    Number.isFinite(Number(data.categoryX)) &&
    data.categoryY !== null &&
    data.categoryY !== undefined &&
    data.categoryY !== "" &&
    Number.isFinite(Number(data.categoryY))
  ) {
    const minXPct = Math.round((C.SAFE_LEFT / C.CANVAS_WIDTH) * 10000) / 100;
    const maxXPct = Math.round(((C.SAFE_RIGHT_X - 160) / C.CANVAS_WIDTH) * 10000) / 100;
    const minYPct = Math.round((C.SAFE_BOTTOM / C.CANVAS_HEIGHT) * 10000) / 100;
    const maxYPct = Math.round(((C.CANVAS_HEIGHT - C.SAFE_BOTTOM - 64) / C.CANVAS_HEIGHT) * 10000) / 100;
    const nx = Number(data.categoryX);
    const ny = Number(data.categoryY);
    const cx = Math.min(maxXPct, Math.max(minXPct, nx));
    const cy = Math.min(maxYPct, Math.max(minYPct, ny));
    if (cx !== nx || cy !== ny) {
      data.categoryX = cx;
      data.categoryY = cy;
      fixed.push("categoryPos->clampedToSafeZone");
    }
  }

  return { data, fixed, warnings };
}

/**
 * Runs the 13-point DOM pre-render checklist inside Puppeteer, auto-fixes any layout/style
 * failures, logs changes, and re-checks before screenshot.
 */
async function validateAndFixCoverPage(page) {
  const result = await page.evaluate((cfg) => {
    function runAudit() {
      const issues = [];
      const warnings = [];
      const headline = document.getElementById("headline");
      const sub = document.getElementById("subheadline") || document.querySelector(".subheadline");
      const tag = document.querySelector(".category-pill");
      const brand = document.querySelector(".brand-badge");
      const brandTextEl = document.querySelector(".brand-text");
      const swipe = document.querySelector(".swipe-cta");
      const scrim = document.querySelector(".scrim");
      const mainImg = document.querySelector(".main-image");

      const checkInSafeZone = (el, name) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        if (
          r.left < cfg.SAFE_LEFT - 1 ||
          r.right > cfg.SAFE_RIGHT_X + 1 ||
          r.bottom > cfg.CANVAS_HEIGHT - cfg.SAFE_BOTTOM + 1
        ) {
          issues.push({
            code: "outside_safe_zone",
            element: name,
            rect: { left: r.left, right: r.right, bottom: r.bottom },
          });
        }
      };

      checkInSafeZone(tag, "tag");
      checkInSafeZone(headline, "headline");
      checkInSafeZone(sub, "subtext");
      checkInSafeZone(brand, "brand");
      checkInSafeZone(swipe, "swipe");

      // Shared left edge check (x = 96)
      const isCustomBrandLogo = Boolean(brand && brand.querySelector(".brand-logo-img"));
      const hasCustomHeadlineTransform = Boolean(headline && headline.style && headline.style.transform);
      if (headline && brand && !hasCustomHeadlineTransform) {
        const hLeft = Math.round(headline.getBoundingClientRect().left);
        const bLeft = isCustomBrandLogo ? cfg.SAFE_LEFT : Math.round(brand.getBoundingClientRect().left);
        const sLeft = sub ? Math.round(sub.getBoundingClientRect().left) : hLeft;
        const tLeft =
          tag && !tag.classList.contains("category-pill-positioned")
            ? Math.round(tag.getBoundingClientRect().left)
            : hLeft;
        if (
          Math.abs(hLeft - cfg.SAFE_LEFT) > 2 ||
          Math.abs(bLeft - cfg.SAFE_LEFT) > 2 ||
          Math.abs(sLeft - cfg.SAFE_LEFT) > 2 ||
          Math.abs(tLeft - cfg.SAFE_LEFT) > 2
        ) {
          issues.push({ code: "left_edge_mismatch", hLeft, bLeft, sLeft, tLeft });
        }
      }

      // Straight quotes check
      const hasStraightQuotes = (txt) => /['"]/.test(String(txt || ""));
      if (
        (headline && hasStraightQuotes(headline.textContent)) ||
        (sub && hasStraightQuotes(sub.textContent))
      ) {
        issues.push({ code: "straight_quotes_present" });
      }

      // Headline lines, right edge, & 1-word first/last line
      if (headline) {
        const cs = getComputedStyle(headline);
        const fontSize = parseFloat(cs.fontSize) || cfg.HEADLINE_DEFAULT_SIZE;
        const lineHeight = parseFloat(cs.lineHeight) || fontSize * cfg.HEADLINE_LINE_HEIGHT;
        const lines = Math.round(headline.getBoundingClientRect().height / lineHeight);
        if (lines > cfg.HEADLINE_MAX_LINES) {
          issues.push({ code: "headline_too_many_lines", lines, fontSize });
        }
        if (headline.getBoundingClientRect().right > cfg.SAFE_RIGHT_X + 1) {
          issues.push({ code: "headline_overflow_right" });
        }

        const textNode = headline.firstChild;
        if (textNode && textNode.nodeType === Node.TEXT_NODE && lines > 1) {
          const raw = textNode.textContent || "";
          const parts = raw.trim().split(/ +/);
          if (parts.length >= 3) {
            const range = document.createRange();
            // Check 1-word last line
            const lastWord = parts[parts.length - 1];
            const lastIdx = raw.lastIndexOf(lastWord);
            const prevWord = parts[parts.length - 2];
            const prevIdx = raw.lastIndexOf(prevWord, lastIdx - 1);
            if (lastIdx >= 0 && prevIdx >= 0) {
              range.setStart(textNode, prevIdx);
              range.setEnd(textNode, prevIdx + prevWord.length);
              const prevTop = range.getBoundingClientRect().top;
              range.setStart(textNode, lastIdx);
              range.setEnd(textNode, lastIdx + lastWord.length);
              const lastTop = range.getBoundingClientRect().top;
              if (lastTop - prevTop > lineHeight * 0.45 && !lastWord.includes("\u00A0")) {
                issues.push({ code: "headline_orphan_last_word", lastWord });
              }
            }
            // Check 1-word first line
            const firstWord = parts[0];
            const secondWord = parts[1];
            const firstIdx = raw.indexOf(firstWord);
            const secondIdx = raw.indexOf(secondWord, firstIdx + firstWord.length);
            if (firstIdx >= 0 && secondIdx >= 0) {
              range.setStart(textNode, firstIdx);
              range.setEnd(textNode, firstIdx + firstWord.length);
              const firstTop = range.getBoundingClientRect().top;
              range.setStart(textNode, secondIdx);
              range.setEnd(textNode, secondIdx + secondWord.length);
              const secondTop = range.getBoundingClientRect().top;
              if (secondTop - firstTop > lineHeight * 0.45 && !firstWord.includes("\u00A0")) {
                issues.push({ code: "headline_orphan_first_word", firstWord });
              }
            }
          }
        }
      }

      // Subtext missing or wrapped to 2 lines
      if (!sub || !sub.textContent.trim()) {
        warnings.push({ code: "subtext_missing" });
      } else {
        const scs = getComputedStyle(sub);
        const sLineH = parseFloat(scs.lineHeight) || cfg.SUBTEXT_FONT_SIZE * cfg.SUBTEXT_LINE_HEIGHT;
        if (sub.getBoundingClientRect().height > sLineH * 1.4) {
          issues.push({ code: "subtext_wrapped" });
        }
      }

      // Vertical gaps check (24 / 20 / 40)
      if (tag && headline && !tag.classList.contains("category-pill-positioned")) {
        const gapTag = Math.round(headline.getBoundingClientRect().top - tag.getBoundingClientRect().bottom);
        if (Math.abs(gapTag - cfg.GAP_TAG_TO_HEADLINE) > 2) {
          issues.push({ code: "gap_tag_mismatch", gapTag });
        }
      }
      if (headline && sub) {
        const gapSub = Math.round(sub.getBoundingClientRect().top - headline.getBoundingClientRect().bottom);
        if (Math.abs(gapSub - cfg.GAP_HEADLINE_TO_SUBTEXT) > 2) {
          issues.push({ code: "gap_subtext_mismatch", gapSub });
        }
      }
      if (brand) {
        const block = document.querySelector(".editorial-block");
        if (block) {
          const gapFooter = Math.round(brand.getBoundingClientRect().top - block.getBoundingClientRect().bottom);
          if (Math.abs(gapFooter - cfg.GAP_SUBTEXT_TO_FOOTER) > 6) {
            issues.push({ code: "gap_footer_mismatch", gapFooter });
          }
        }
      }

      // Tag size & border minimums
      if (tag) {
        const tcs = getComputedStyle(tag);
        const tFont = parseFloat(tcs.fontSize) || 0;
        const tBorder = parseFloat(tcs.borderTopWidth) || 0;
        if (tFont < cfg.TAG_FONT_SIZE || tBorder < cfg.TAG_BORDER_WIDTH) {
          issues.push({ code: "tag_style_too_small", tFont, tBorder });
        }
      }

      // Brand wrapping
      if (brandTextEl) {
        const bcs = getComputedStyle(brandTextEl);
        const bLineH = parseFloat(bcs.lineHeight) || cfg.BRAND_FONT_SIZE;
        if (brandTextEl.getBoundingClientRect().height > bLineH * 1.5) {
          issues.push({ code: "brand_wrapped" });
        }
      }

      // Swipe cue size
      if (swipe) {
        const swFont = parseFloat(getComputedStyle(swipe).fontSize) || 0;
        if (swFont < cfg.SWIPE_FONT_SIZE) {
          issues.push({ code: "swipe_too_small", swFont });
        }
      }

      // Bottom gradient presence & opacity
      if (!scrim || parseFloat(getComputedStyle(scrim).opacity) < 0.85) {
        issues.push({ code: "gradient_missing_or_low" });
      }

      // Image resolution warning
      if (mainImg && mainImg.naturalWidth > 0 && mainImg.naturalWidth < cfg.IMAGE_MIN_WIDTH_PX) {
        warnings.push({ code: "image_low_res", width: mainImg.naturalWidth, height: mainImg.naturalHeight });
      }

      return { issues, warnings };
    }

    function applyFixes(issues) {
      const fixLog = [];
      const headline = document.getElementById("headline");
      const sub = document.getElementById("subheadline") || document.querySelector(".subheadline");
      const tag = document.querySelector(".category-pill");
      const brand = document.querySelector(".brand-badge");
      const swipe = document.querySelector(".swipe-cta");
      const scrim = document.querySelector(".scrim");

      for (const issue of issues) {
        if (issue.code === "tag_style_too_small" && tag) {
          tag.style.fontSize = `${cfg.TAG_FONT_SIZE}px`;
          tag.style.borderWidth = `${cfg.TAG_BORDER_WIDTH}px`;
          fixLog.push("DOM:tag->min34px/3px");
        }
        if (issue.code === "swipe_too_small" && swipe) {
          swipe.style.fontSize = `${cfg.SWIPE_FONT_SIZE}px`;
          fixLog.push("DOM:swipe->min26px");
        }
        if (issue.code === "gradient_missing_or_low" && scrim) {
          scrim.style.opacity = "1";
          fixLog.push("DOM:scrim->opacity1");
        }
        if (issue.code === "left_edge_mismatch") {
          const block = document.querySelector(".editorial-block");
          if (block) {
            block.style.left = `${cfg.SAFE_LEFT}px`;
            block.style.right = `${cfg.SAFE_RIGHT}px`;
          }
          if (brand) {
            brand.style.left = `${cfg.SAFE_LEFT}px`;
            brand.style.bottom = `${cfg.SAFE_BOTTOM}px`;
          }
          fixLog.push("DOM:leftEdge->96px");
        }
        if (issue.code === "gap_tag_mismatch" && tag) {
          tag.style.marginBottom = `${cfg.GAP_TAG_TO_HEADLINE}px`;
          fixLog.push("DOM:gapTag->24px");
        }
        if (issue.code === "gap_subtext_mismatch" && sub) {
          sub.style.marginTop = `${cfg.GAP_HEADLINE_TO_SUBTEXT}px`;
          fixLog.push("DOM:gapSub->20px");
        }
        if (issue.code === "gap_footer_mismatch") {
          const block = document.querySelector(".editorial-block");
          if (block) {
            block.style.bottom = `${cfg.SAFE_BOTTOM + cfg.BRAND_FONT_SIZE + cfg.GAP_SUBTEXT_TO_FOOTER}px`;
          }
          fixLog.push("DOM:gapFooter->40px");
        }
        if (issue.code === "straight_quotes_present") {
          const fixQ = (s) =>
            String(s || "")
              .replace(/(^|[\s(\[{])"/g, "$1\u201C")
              .replace(/"/g, "\u201D")
              .replace(/([a-zA-Z0-9])'([a-zA-Z0-9])/g, "$1\u2019$2")
              .replace(/([a-zA-Z0-9])'/g, "$1\u2019");
          if (headline) headline.textContent = fixQ(headline.textContent);
          if (sub) sub.textContent = fixQ(sub.textContent);
          fixLog.push("DOM:quotes->curly");
        }
        if (issue.code === "headline_orphan_last_word" && headline) {
          headline.textContent = (headline.textContent || "").replace(/\s+([^\s]+)$/, "\u00A0$1");
          fixLog.push("DOM:headline->fixOrphanLast");
        }
        if (issue.code === "headline_orphan_first_word" && headline) {
          headline.textContent = (headline.textContent || "").replace(/^([^\s]+)\s+/, "$1\u00A0");
          fixLog.push("DOM:headline->fixOrphanFirst");
        }
        if ((issue.code === "headline_too_many_lines" || issue.code === "headline_overflow_right") && headline) {
          let size = parseFloat(getComputedStyle(headline).fontSize) || cfg.HEADLINE_DEFAULT_SIZE;
          while (size > cfg.HEADLINE_MIN_SIZE) {
            size -= cfg.HEADLINE_STEP_PX;
            headline.style.fontSize = `${size}px`;
            if (headline.getBoundingClientRect().height <= size * cfg.HEADLINE_LINE_HEIGHT * (cfg.HEADLINE_MAX_LINES + 0.18)) {
              break;
            }
          }
          const maxH = size * cfg.HEADLINE_LINE_HEIGHT * (cfg.HEADLINE_MAX_LINES + 0.18);
          if (headline.getBoundingClientRect().height > maxH) {
            const words = (headline.textContent || "").replace(/\u00A0/g, " ").trim().split(/\s+/);
            while (words.length > 3 && headline.getBoundingClientRect().height > maxH) {
              words.pop();
              const cand = words.join(" ");
              if (cand.length <= cfg.HEADLINE_MAX_CHARS) {
                headline.textContent = cand;
              }
            }
          }
          fixLog.push("DOM:headline->fit3Lines");
        }
      }
      return fixLog;
    }

    const first = runAudit();
    const fixLog = first.issues.length > 0 ? applyFixes(first.issues) : [];
    const second = runAudit();
    return {
      passed: second.issues.length === 0,
      initialIssues: first.issues,
      remainingIssues: second.issues,
      warnings: second.warnings,
      fixLog,
    };
  }, C);

  if (result.fixLog && result.fixLog.length > 0) {
    console.log("[cover-validator] Auto-fixed:", result.fixLog.join(", "));
  }
  return result;
}

module.exports = {
  MAX_HEADLINE_CHARS: C.HEADLINE_MAX_CHARS,
  MIN_HEADLINE_SIZE: C.HEADLINE_MIN_SIZE,
  DEFAULT_HEADLINE_SIZE: C.HEADLINE_DEFAULT_SIZE,
  MAX_BRAND_CHARS: C.BRAND_MAX_CHARS,
  shortenBrandMark,
  shortenHeadline,
  protectHeadlineNames,
  validateAndFixCoverData,
  validateAndFixCoverPage,
};
