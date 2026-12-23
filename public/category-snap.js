(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory(require("../src/cover-constants"));
  } else {
    root.CategorySnap = factory(root.CoverConstants);
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (C) {
  const SAFE_LEFT = (C && C.SAFE_LEFT) || 96;
  const SAFE_RIGHT = (C && C.SAFE_RIGHT) || 96;
  const SAFE_BOTTOM = (C && C.SAFE_BOTTOM) || 48;

  function round2(n) {
    return Math.round(n * 100) / 100;
  }

  function hasSavedCategoryPosition(slide) {
    if (!slide) return false;
    const x = slide.categoryX;
    const y = slide.categoryY;
    return (
      x !== null &&
      x !== undefined &&
      x !== "" &&
      Number.isFinite(Number(x)) &&
      y !== null &&
      y !== undefined &&
      y !== "" &&
      Number.isFinite(Number(y))
    );
  }

  function getCategorySafeBounds(tpl, tagW, tagH) {
    const W = Number(tpl && tpl.width) || 1080;
    const H = Number(tpl && tpl.height) || 1350;
    const safeTagW = Math.max(20, Number(tagW) || 160);
    const safeTagH = Math.max(16, Number(tagH) || 36);

    const minX = SAFE_LEFT;
    const maxX = Math.max(minX, W - SAFE_RIGHT - safeTagW);
    const minY = SAFE_BOTTOM;
    const maxY = Math.max(minY, H - SAFE_BOTTOM - safeTagH);

    return {
      width: W,
      height: H,
      minX,
      maxX,
      minY,
      maxY,
      minXPct: round2((minX / W) * 100),
      maxXPct: round2((maxX / W) * 100),
      minYPct: round2((minY / H) * 100),
      maxYPct: round2((maxY / H) * 100),
    };
  }

  function clampCategoryPosition(xPct, yPct, tpl, tagW, tagH) {
    const b = getCategorySafeBounds(tpl, tagW, tagH);
    const nx = Number.isFinite(Number(xPct)) ? Number(xPct) : b.minXPct;
    const ny = Number.isFinite(Number(yPct)) ? Number(yPct) : b.minYPct;
    return {
      xPct: round2(Math.min(b.maxXPct, Math.max(b.minXPct, nx))),
      yPct: round2(Math.min(b.maxYPct, Math.max(b.minYPct, ny))),
    };
  }

  function getCategorySnapPoints(tpl, tagW, tagH, defaultPos) {
    const b = getCategorySafeBounds(tpl, tagW, tagH);
    const rawDefX = defaultPos && Number.isFinite(Number(defaultPos.xPct)) ? Number(defaultPos.xPct) : b.minXPct;
    const rawDefY =
      defaultPos && Number.isFinite(Number(defaultPos.yPct))
        ? Number(defaultPos.yPct)
        : round2(((b.maxY - 220) / b.height) * 100);
    const defClamped = clampCategoryPosition(rawDefX, rawDefY, tpl, tagW, tagH);

    return [
      { id: "default", label: "Default (above headline)", xPct: defClamped.xPct, yPct: defClamped.yPct },
      { id: "top-left", label: "Top-Left", xPct: b.minXPct, yPct: b.minYPct },
      { id: "top-right", label: "Top-Right", xPct: b.maxXPct, yPct: b.minYPct },
      { id: "bottom-left", label: "Bottom-Left", xPct: b.minXPct, yPct: b.maxYPct },
      { id: "bottom-right", label: "Bottom-Right", xPct: b.maxXPct, yPct: b.maxYPct },
    ];
  }

  function clampCategoryToCanvas(xPct, yPct, tpl, tagW, tagH) {
    const W = Number(tpl && tpl.width) || 1080;
    const H = Number(tpl && tpl.height) || 1350;
    const safeTagW = Math.max(20, Number(tagW) || 160);
    const safeTagH = Math.max(16, Number(tagH) || 36);
    const maxXPct = round2(Math.max(0, ((W - safeTagW) / W) * 100));
    const maxYPct = round2(Math.max(0, ((H - safeTagH) / H) * 100));
    const nx = Number.isFinite(Number(xPct)) ? Number(xPct) : 0;
    const ny = Number.isFinite(Number(yPct)) ? Number(yPct) : 0;
    return {
      xPct: round2(Math.min(maxXPct, Math.max(0, nx))),
      yPct: round2(Math.min(maxYPct, Math.max(0, ny))),
    };
  }

  function snapCategoryPosition(xPct, yPct, tpl, tagW, tagH, defaultPos, thresholdPx) {
    const threshold = Number.isFinite(Number(thresholdPx)) ? Number(thresholdPx) : 36;
    const clamped = clampCategoryPosition(xPct, yPct, tpl, tagW, tagH);
    const W = Number(tpl && tpl.width) || 1080;
    const H = Number(tpl && tpl.height) || 1350;
    const px = (clamped.xPct / 100) * W;
    const py = (clamped.yPct / 100) * H;

    const snaps = getCategorySnapPoints(tpl, tagW, tagH, defaultPos);
    let best = null;
    let bestDist = Infinity;

    for (const sp of snaps) {
      const spX = (sp.xPct / 100) * W;
      const spY = (sp.yPct / 100) * H;
      const dist = Math.hypot(px - spX, py - spY);
      if (dist < bestDist) {
        bestDist = dist;
        best = sp;
      }
    }

    if (best && bestDist <= threshold) {
      return {
        xPct: best.xPct,
        yPct: best.yPct,
        snappedId: best.id,
        snappedLabel: best.label,
      };
    }

    return {
      xPct: clamped.xPct,
      yPct: clamped.yPct,
      snappedId: null,
      snappedLabel: "",
    };
  }

  return {
    SAFE_LEFT,
    SAFE_RIGHT,
    SAFE_BOTTOM,
    hasSavedCategoryPosition,
    getCategorySafeBounds,
    clampCategoryPosition,
    clampCategoryToCanvas,
    getCategorySnapPoints,
    snapCategoryPosition,
  };
});
