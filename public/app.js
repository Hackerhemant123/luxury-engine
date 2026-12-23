const DEFAULT_MAIN_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#221c15"/><stop offset="100%" stop-color="#0b0b0e"/></linearGradient></defs><rect width="1080" height="1350" fill="url(#g)"/><text x="540" y="675" text-anchor="middle" fill="#d4af37" opacity="0.3" font-family="Georgia" font-size="40">DROP MAIN IMAGE</text></svg>'
  );

const DEFAULT_CIRCLE_SVG =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#18181f"/><text x="150" y="165" text-anchor="middle" fill="#d4af37" font-family="Georgia" font-size="64">TMC</text></svg>'
  );

const PRESET_STORAGE_KEY = "luxury_engine_brand_preset_v1";
const PANEL_STATE_KEY = "luxury_engine_panel_states_v1";
const SLIDE_COUNT_KEY = "luxury_engine_slide_count_v1";
const SIDEBAR_HIDDEN_KEY = "luxury_engine_sidebar_hidden_v1";
const DEFAULT_CTA_TEXT =
  "Follow for more legendary moments from the worlds of luxury, wealth and global events";

const CIRCLE_LAYOUT_PRESETS = {
  "1-tl": [{ x: 5, y: 4, size: 230 }],
  "1-tr": [{ x: 73, y: 4, size: 230 }],
  "1-tc": [{ x: 39, y: 4, size: 230 }],
  "2-vs": [{ x: 5, y: 5, size: 220 }, { x: 24, y: 5, size: 220 }],
  "2-bal": [{ x: 6, y: 5, size: 210 }, { x: 74, y: 5, size: 210 }],
  "3-tri": [{ x: 39, y: 3, size: 190 }, { x: 22, y: 15, size: 190 }, { x: 56, y: 15, size: 190 }],
  "3-row": [{ x: 8, y: 5, size: 190 }, { x: 40, y: 5, size: 190 }, { x: 72, y: 5, size: 190 }],
};

function makeCircle(overrides = {}) {
  return {
    show: false,
    image: DEFAULT_CIRCLE_SVG,
    size: 220,
    x: 5,
    y: 4,
    style: "photo",
    borderWidth: 3,
    shadow: true,
    wavyFlag: false,
    zIndex: 5,
    ...overrides,
  };
}

function createDefaultSlide(overrides = {}) {
  return {
    type: "cover",
    template: "portrait",
    mainImage: DEFAULT_MAIN_SVG,
    secondaryImage: DEFAULT_MAIN_SVG,
    thirdImage: DEFAULT_MAIN_SVG,
    collageImages: [DEFAULT_MAIN_SVG, DEFAULT_MAIN_SVG, DEFAULT_MAIN_SVG, DEFAULT_MAIN_SVG],
    collagePreset: "3-grid",
    circles: [
      makeCircle({ show: false, x: 5, y: 4, size: 230, zIndex: 5 }),
      makeCircle({ show: false, x: 26, y: 4, size: 220, zIndex: 6 }),
      makeCircle({ show: false, x: 47, y: 4, size: 200, zIndex: 7 }),
    ],
    circleCount: 0,
    showCircleVs: false,
    circleVsX: 22,
    circleVsY: 10,
    category: "REAL ESTATE",
    categoryX: null,
    categoryY: null,
    presetTint: "#0c1a24",
    headline: overrides.type && overrides.type !== "cover" ? "" : "Gal Gadot's Malibu Penthouse Hits Market at $8.8M",
    subheadline: "",
    bodyText: overrides.type && overrides.type !== "cover" ? "" : "In **2026**, this property set a new benchmark at **$8.8M**.\n\nFeaturing panoramic ocean views and bespoke minimalist architecture.",
    autoBoldNumbers: true,
    headlineSize: (window.CoverConstants && window.CoverConstants.HEADLINE_DEFAULT_SIZE) || 80,
    autoFitHeadline: true,
    tagFontSize: (window.CoverConstants && window.CoverConstants.TAG_FONT_SIZE) || 34,
    tagPaddingX: (window.CoverConstants && window.CoverConstants.TAG_PADDING_X) || 26,
    tagPaddingY: (window.CoverConstants && window.CoverConstants.TAG_PADDING_Y) || 14,
    tagBorderWidth: (window.CoverConstants && window.CoverConstants.TAG_BORDER_WIDTH) || 3,
    autoTint: (window.CoverConstants && window.CoverConstants.AUTO_TINT_DEFAULT) ?? false,
    tintColor: "rgb(18, 16, 14)",
    gradientOpacity: 100,
    autoEnhance: false,
    imageX: 50,
    imageY: 35,
    imageZoom: 100,
    cutoutBgColor: "#1a1a22",
    versusLayout: "side",
    versusLabel1: "",
    versusLabel2: "",
    versusSpecs: [],
    factStats: [{ number: "$4.9M", label: "Auction Price" }, { number: "59", label: "Pieces Worldwide" }],
    showFactImageStrip: false,
    quoteAuthor: "",
    quoteTitle: "",
    quoteBgMode: "black",
    listNumber: "01",
    imageCredit: "",
    imageCreditPosition: "top-left",
    showImageCredit: false,
    showArrow: false,
    arrowX: 68,
    arrowY: 34,
    arrowRotation: 15,
    showTornEdge: false,
    ctaTextSize: 66,
    ctaBottomOffset: 90,
    showCtaHandle: false,
    brandHandle: "@trillionairesmensclub",
    ...overrides,
  };
}

function createDefault5Slides(baseOverrides = {}) {
  return [
    createDefaultSlide({ type: "cover", headline: "Gal Gadot's Malibu Penthouse Hits Marke at $8.8M", ...baseOverrides }),
    createDefaultSlide({ type: "photo-text", bodyText: "In **2026**, this **oceanfront** residence set a new benchmark at **$8.8M**.\n\nCustom travertine and floor-to-ceiling glass define the space.", circles: [makeCircle(), makeCircle(), makeCircle()], ...baseOverrides }),
    createDefaultSlide({ type: "photo-text", bodyText: "Designed for **private entertaining**, the **4,200 sq ft** layout opens onto a sweeping Pacific terrace.", circles: [makeCircle(), makeCircle(), makeCircle()], ...baseOverrides }),
    createDefaultSlide({ type: "photo-caption", headline: "The sunlit oceanfront living salon", circles: [makeCircle(), makeCircle(), makeCircle()], ...baseOverrides }),
    createDefaultSlide({ type: "cta", headline: DEFAULT_CTA_TEXT, circles: [makeCircle(), makeCircle(), makeCircle()], ...baseOverrides }),
  ];
}

const appState = {
  templates: [],
  categoryPresets: [],
  flags: [],
  logos: [],
  history: [],
  recentLibrary: [],
  favoriteLibrary: [],
  activeLibraryTab: "flags",
  activeCircleIdx: 0,
  slides: createDefault5Slides(),
  activeSlideIndex: 0,
  currentPostId: null,
  hookLab: null,
  readyPosts: [],
  queue: [],
  newsItems: [],
  mixDays: 14,
  gridOrderIds: null,
  fetchedImages: [],
  articleSource: "",
  articleAuthor: "",
  showSourceCredit: false,
  brandText: "trillionairesmensclub",
  brandLogo: "",
  brandPosition: "bottom-left",
  brandStyle: "classic-sans",
  brandLogoSize: 52,
  brandLogoX: 0,
  brandLogoY: 0,
  brandLogoOpacity: 100,
  exportScale: 2,
  selectedElement: null,
  lockedElements: {},
  hiddenElements: {},
  showSwipe: true,
  safeZone: false,
};

function currentSlide() {
  return appState.slides[appState.activeSlideIndex] || appState.slides[0];
}

function activeCircle() {
  const s = currentSlide();
  if (!Array.isArray(s.circles)) s.circles = [makeCircle(), makeCircle(), makeCircle()];
  return s.circles[appState.activeCircleIdx] || s.circles[0];
}

const $ = (id) => document.getElementById(id);

const els = {
  statusPill: $("status-pill"),
  workspace: $("workspace"),
  controlsPanel: $("controls-panel"),
  collapseAllBtn: $("collapse-all-btn"),
  expandAllBtn: $("expand-all-btn"),
  hideSidebarBtn: $("hide-sidebar-btn"),
  showSidebarBtn: $("show-sidebar-btn"),
  safeZoneToggle: $("safe-zone-toggle"),
  breakdownSlideCount: $("breakdown-slide-count"),
  resetSlideLayoutBtn: $("reset-slide-layout-btn"),
  resetAll5Btn: $("reset-all-5-btn"),
  addCtaSlideBtn: $("add-cta-slide-btn"),
  tabBreakdown: $("tab-breakdown"),
  tabListicle: $("tab-listicle"),
  tabPaste: $("tab-paste"),
  paneBreakdown: $("pane-breakdown"),
  paneListicle: $("pane-listicle"),
  panePaste: $("pane-paste"),
  articleUrlInput: $("article-url-input"),
  fetchArticleBtn: $("fetch-article-btn"),
  cancelFetchBtn: $("cancel-fetch-btn"),
  fetchLoadingRow: $("fetch-loading-row"),
  fetchLoadingText: $("fetch-loading-text"),
  fetchErrorBanner: $("fetch-error-banner"),
  extractedTitleWrap: $("extracted-title-wrap"),
  extractedTitleInput: $("extracted-title-input"),
  storyBreakdownInput: $("story-breakdown-input"),
  generateBreakdownBtn: $("generate-breakdown-btn"),
  factCheckBox: $("fact-check-box"),
  sourceLine: $("source-line"),
  sourceCreditRow: $("source-credit-row"),
  sourceCreditToggle: $("source-credit-toggle"),
  factCheckList: $("fact-check-list"),
  pasteStoryInput: $("paste-story-input"),
  splitStoryBtn: $("split-story-btn"),
  listicleCoverTitle: $("listicle-cover-title"),
  listicleItemsInput: $("listicle-items-input"),
  listicleReverseToggle: $("listicle-reverse-toggle"),
  buildListicleBtn: $("build-listicle-btn"),
  extractedImagesCard: $("extracted-images-card"),
  extractedImagesSummary: $("extracted-images-summary"),
  extractedImagesGrid: $("extracted-images-grid"),
  extractedUploadInput: $("extracted-upload-input"),
  renderCarouselBtn: $("render-carousel-btn"),
  zipDownloadLink: $("zip-download-link"),
  slideTypeSelect: $("slide-type-select"),
  regenerateSlideBtn: $("regenerate-slide-btn"),
  imageSuggestionBanner: $("image-suggestion-banner"),
  coverTemplateWrap: $("cover-template-wrap"),
  templateList: $("template-list"),
  roundupControls: $("roundup-controls"),
  versusControls: $("versus-controls"),
  versusLayout: $("versus-layout"),
  versusL1: $("versus-l1"),
  versusL2: $("versus-l2"),
  versusSpecsInput: $("versus-specs-input"),
  coverCopyFields: $("cover-copy-fields"),
  categoryPresetSelect: $("category-preset-select"),
  editPresetsBtn: $("edit-presets-btn"),
  customPresetDrawer: $("custom-preset-drawer"),
  newPresetTag: $("new-preset-tag"),
  newPresetTint: $("new-preset-tint"),
  saveNewPresetBtn: $("save-new-preset-btn"),
  categoryInput: $("category-input"),
  resetCategoryPosBtn: $("reset-category-pos-btn"),
  resetTagStyleBtn: $("reset-tag-style-btn"),
  tagFontSize: $("tag-font-size"),
  tagFontSizeVal: $("tag-font-size-val"),
  tagPaddingX: $("tag-padding-x"),
  tagPaddingXVal: $("tag-padding-x-val"),
  tagPaddingY: $("tag-padding-y"),
  tagPaddingYVal: $("tag-padding-y-val"),
  tagBorderWidth: $("tag-border-width"),
  tagBorderWidthVal: $("tag-border-width-val"),
  headlineInput: $("headline-input"),
  subheadlineInput: $("subheadline-input"),
  headlineSize: $("headline-size"),
  headlineSizeVal: $("headline-size-val"),
  autoFitToggle: $("auto-fit-toggle"),
  bodyCopyFields: $("body-copy-fields"),
  bodyTextInput: $("body-text-input"),
  autoBoldNumbers: $("auto-bold-numbers"),
  factboxControls: $("factbox-controls"),
  factboxInput: $("factbox-input"),
  factboxStripToggle: $("factbox-strip-toggle"),
  quoteControls: $("quote-controls"),
  quoteTextInput: $("quote-text-input"),
  quoteAuthorInput: $("quote-author-input"),
  quoteTitleInput: $("quote-title-input"),
  quoteBgMode: $("quote-bg-mode"),
  ctaControls: $("cta-controls"),
  ctaPresetSelect: $("cta-preset-select"),
  ctaTextInput: $("cta-text-input"),
  ctaTextSize: $("cta-text-size"),
  ctaTextSizeVal: $("cta-text-size-val"),
  ctaBottomOffset: $("cta-bottom-offset"),
  ctaBottomOffsetVal: $("cta-bottom-offset-val"),
  ctaHandleToggle: $("cta-handle-toggle"),
  fetchedPickerWrap: $("fetched-picker-wrap"),
  fetchedThumbGrid: $("fetched-thumb-grid"),
  mainDropzone: $("main-dropzone"),
  mainFileInput: $("main-file-input"),
  mainThumb: $("main-thumb"),
  secondaryDropzone: $("secondary-dropzone"),
  secondaryFileInput: $("secondary-file-input"),
  secondaryThumb: $("secondary-thumb"),
  thirdDropzone: $("third-dropzone"),
  thirdFileInput: $("third-file-input"),
  thirdThumb: $("third-thumb"),
  imageCreditInput: $("image-credit-input"),
  imageCreditPos: $("image-credit-pos"),
  showImageCredit: $("show-image-credit"),
  collageControls: $("collage-controls"),
  collagePreset: $("collage-preset"),
  collageUploadBtn: $("collage-upload-btn"),
  collageFilesInput: $("collage-files-input"),
  cutoutColorRow: $("cutout-color-row"),
  cutoutBgColor: $("cutout-bg-color"),
  imageZoom: $("image-zoom"),
  imageZoomVal: $("image-zoom-val"),
  imgNudgeUp: $("img-nudge-up"),
  imgNudgeDown: $("img-nudge-down"),
  imgNudgeLeft: $("img-nudge-left"),
  imgNudgeRight: $("img-nudge-right"),
  imgPosReset: $("img-pos-reset"),
  imgPosReadout: $("img-pos-readout"),
  autoTintToggle: $("auto-tint-toggle"),
  gradientOpacity: $("gradient-opacity"),
  gradientOpacityVal: $("gradient-opacity-val"),
  autoEnhanceToggle: $("auto-enhance-toggle"),
  showArrowToggle: $("show-arrow-toggle"),
  showTornToggle: $("show-torn-toggle"),
  arrowSliders: $("arrow-sliders"),
  arrowX: $("arrow-x"),
  arrowXVal: $("arrow-x-val"),
  arrowY: $("arrow-y"),
  arrowYVal: $("arrow-y-val"),
  arrowRot: $("arrow-rot"),
  arrowRotVal: $("arrow-rot-val"),
  swapCirclesBtn: $("swap-circles-btn"),
  circleLayoutPreset: $("circle-layout-preset"),
  circleVsToggle: $("circle-vs-toggle"),
  tabC1: $("tab-c1"),
  tabC2: $("tab-c2"),
  tabC3: $("tab-c3"),
  activeCircleDropzone: $("active-circle-dropzone"),
  activeCircleFileInput: $("active-circle-file-input"),
  activeCircleThumb: $("active-circle-thumb"),
  activeCircleLabel: $("active-circle-label"),
  activeCircleRemoveBtn: $("active-circle-remove-btn"),
  circleStyleSelect: $("circle-style-select"),
  circleZ: $("circle-z"),
  circleShadowToggle: $("circle-shadow-toggle"),
  circleWavyToggle: $("circle-wavy-toggle"),
  circleSize: $("circle-size"),
  circleSizeVal: $("circle-size-val"),
  circleBorder: $("circle-border"),
  circleBorderVal: $("circle-border-val"),
  circleX: $("circle-x"),
  circleXVal: $("circle-x-val"),
  circleY: $("circle-y"),
  circleYVal: $("circle-y-val"),
  libTabFlags: $("lib-tab-flags"),
  libTabLogos: $("lib-tab-logos"),
  libSearchInput: $("lib-search-input"),
  uploadLogoBtn: $("upload-logo-btn"),
  uploadLogoInput: $("upload-logo-input"),
  libGrid: $("lib-grid"),
  brandText: $("brand-text"),
  brandStyle: $("brand-style"),
  brandPosition: $("brand-position"),
  brandLogoBtn: $("brand-logo-btn"),
  brandLogoClear: $("brand-logo-clear"),
  brandLogoInput: $("brand-logo-input"),
  brandLogoControls: $("brand-logo-controls"),
  brandLogoSize: $("brand-logo-size"),
  brandLogoSizeVal: $("brand-logo-size-val"),
  brandLogoX: $("brand-logo-x"),
  brandLogoXVal: $("brand-logo-x-val"),
  brandLogoY: $("brand-logo-y"),
  brandLogoYVal: $("brand-logo-y-val"),
  brandLogoOpacity: $("brand-logo-opacity"),
  brandLogoOpacityVal: $("brand-logo-opacity-val"),
  exportScale: $("export-scale"),
  showSwipe: $("show-swipe"),
  savePresetBtn: $("save-preset-btn"),
  loadPresetBtn: $("load-preset-btn"),
  renderBtn: $("render-btn"),
  downloadLink: $("download-link"),
  previewTitle: $("preview-title"),
  dimensionsBadge: $("dimensions-badge"),
  contextualToolbar: $("contextual-toolbar"),
  ctxDefaultBar: $("ctx-default-bar"),
  ctxElementBar: $("ctx-element-bar"),
  ctxElBadge: $("ctx-el-badge"),
  ctxControlsSlot: $("ctx-controls-slot"),
  ctxDeselectBtn: $("ctx-deselect-btn"),
  previewStage: $("preview-stage"),
  previewCanvas: $("preview-canvas"),
  pvCoverView: $("pv-cover-view"),
  pvCoverFrames: $("pv-cover-frames"),
  pvEditOverlay: $("pv-edit-overlay"),
  pvArrowUp: $("pv-arrow-up"),
  pvArrowDown: $("pv-arrow-down"),
  pvArrowLeft: $("pv-arrow-left"),
  pvArrowRight: $("pv-arrow-right"),
  pvTagHitbox: $("pv-tag-hitbox"),
  pvHeadlineHitbox: $("pv-headline-hitbox"),
  pvSubheadlineHitbox: $("pv-subheadline-hitbox"),
  pvBrandHitbox: $("pv-brand-hitbox"),
  pvSelectionBox: $("pv-selection-box"),
  pvQuickPill: $("pv-quick-pill"),
  pillLockBtn: $("pill-lock-btn"),
  pillResetBtn: $("pill-reset-btn"),
  pillAlignBtn: $("pill-align-btn"),
  pillHideBtn: $("pill-hide-btn"),
  pillAlignMenu: $("pill-align-menu"),
  pvPreviewError: $("pv-preview-error"),
  pvPreviewErrorMsg: $("pv-preview-error-msg"),
  pvRetryBtn: $("pv-retry-btn"),
  pvCarouselView: $("pv-carousel-view"),
  pvMediaLayer: $("pv-media-layer"),
  pvMain: $("pv-main"),
  pvSecondaryWrap: $("pv-secondary-wrap"),
  pvSecondary: $("pv-secondary"),
  pvFloorShadow: $("pv-floor-shadow"),
  pvScrim: $("pv-scrim"),
  pvCircle1: $("pv-circle1"),
  pvCircle1Img: $("pv-circle1-img"),
  pvCircle2: $("pv-circle2"),
  pvCircle2Img: $("pv-circle2-img"),
  pvCircle3: $("pv-circle3"),
  pvCircle3Img: $("pv-circle3-img"),
  pvCircleVs: $("pv-circle-vs"),
  pvImageCredit: $("pv-image-credit"),
  pvArrowSvg: $("pv-arrow-svg"),
  pvEditorialBlock: $("pv-editorial-block"),
  pvCategory: $("pv-category"),
  pvHeadline: $("pv-headline"),
  pvSubheadline: $("pv-subheadline"),
  pvBrand: $("pv-brand"),
  pvBrandLogo: $("pv-brand-logo"),
  pvBrandText: $("pv-brand-text"),
  pvSwipe: $("pv-swipe"),
  pvSafeZone: $("pv-safe-zone"),
  bottomTabSlides: $("bottom-tab-slides"),
  bottomTabCaption: $("bottom-tab-caption"),
  bottomTabQueue: $("bottom-tab-queue"),
  bottomTabGrid: $("bottom-tab-grid"),
  bottomTabHistory: $("bottom-tab-history"),
  bottomTabMix: $("bottom-tab-mix"),
  bottomTabNews: $("bottom-tab-news"),
  bottomPaneSlides: $("bottom-pane-slides"),
  bottomPaneCaption: $("bottom-pane-caption"),
  bottomPaneQueue: $("bottom-pane-queue"),
  bottomPaneGrid: $("bottom-pane-grid"),
  bottomPaneHistory: $("bottom-pane-history"),
  bottomPaneMix: $("bottom-pane-mix"),
  bottomPaneNews: $("bottom-pane-news"),
  historySearchInput: $("history-search-input"),
  saveAsTemplateBtn: $("save-as-template-btn"),
  queueTitleInput: $("queue-title-input"),
  queueLinkInput: $("queue-link-input"),
  queueCategorySelect: $("queue-category-select"),
  queueDateInput: $("queue-date-input"),
  queueAddBtn: $("queue-add-btn"),
  queueFilterStatus: $("queue-filter-status"),
  queueList: $("queue-list"),
  gridDraftToggle: $("grid-draft-toggle"),
  igGridPreview: $("ig-grid-preview"),
  mixSuggestedBadge: $("mix-suggested-badge"),
  mixWarnings: $("mix-warnings"),
  mixBars: $("mix-bars"),
  newsSearchInput: $("news-search-input"),
  newsCategoryFilter: $("news-category-filter"),
  dailyBriefBtn: $("daily-brief-btn"),
  refreshNewsBtn: $("refresh-news-btn"),
  newsList: $("news-list"),
  slideStrip: $("slide-strip"),
  addSlideBtn: $("add-slide-btn"),
  dupSlideBtn: $("dup-slide-btn"),
  delSlideBtn: $("del-slide-btn"),
  genCaptionBtn: $("gen-caption-btn"),
  copyCaptionBtn: $("copy-caption-btn"),
  captionEmojisToggle: $("caption-emojis-toggle"),
  captionCharCount: $("caption-char-count"),
  captionOutput: $("caption-output"),
  historyList: $("history-list"),
};

function setStatus(text) {
  els.statusPill.textContent = text;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hexToRgb(hex) {
  const c = String(hex || "").replace("#", "");
  if (c.length === 6) return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
  if (c.length === 3) return [parseInt(c[0] + c[0], 16), parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16)];
  return null;
}

function parseRgb(str) {
  const m = String(str || "").match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)/i);
  if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
  return hexToRgb(str);
}

function formatBodyPreview(rawText, autoBoldNumbers) {
  const text = String(rawText || "").trim();
  if (!text) return "";
  return text
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .slice(0, 4)
    .map((block) => {
      let safe = escapeHtml(block).replace(/\n/g, "<br/>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
      if (autoBoldNumbers) {
        safe = safe
          .split(/(<strong>.*?<\/strong>|<br\/>)/g)
          .map((part) =>
            part.startsWith("<strong>") || part === "<br/>"
              ? part
              : part.replace(/(^|[\s(])([$€£]?\d+(?:[,.]\d+)*(?:[BMKbm%]+)?)(?=[\s.,;:!?)]|$)/g, "$1<strong>$2</strong>")
          )
          .join("");
      }
      return `<p class="body-p">${safe}</p>`;
    })
    .join("");
}

function getActiveTemplateObj() {
  const s = currentSlide();
  if (s.type !== "cover") {
    return { id: "portrait", width: 1080, height: 1350, imageSlots: s.type === "split-caption" ? 2 : 1 };
  }
  return appState.templates.find((t) => t.id === s.template) || { id: "portrait", width: 1080, height: 1350, imageSlots: 1 };
}

function sampleDominantDarkTint(imgSrc) {
  const slide = currentSlide();
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 24;
      canvas.height = 24;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, 24, 24);
      const data = ctx.getImageData(0, 0, 24, 24).data;
      let r = 0, g = 0, b = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        r += data[i]; g += data[i + 1]; b += data[i + 2]; count++;
      }
      if (count > 0) {
        const avgR = r / count, avgG = g / count, avgB = b / count;
        const scale = 38 / Math.max(avgR, avgG, avgB, 1);
        slide.tintColor = `rgb(${Math.round(avgR * scale)}, ${Math.round(avgG * scale)}, ${Math.round(avgB * scale)})`;
        updateScrim();
      }
    } catch { }
  };
  img.src = imgSrc;
}

function updateScrim() {
  const s = currentSlide();
  const autoRgb = parseRgb(s.tintColor);
  const presetRgb = parseRgb(s.presetTint);
  let rgb = [0, 0, 0];
  if (!s.autoTint) rgb = presetRgb || [0, 0, 0];
  else if (autoRgb && presetRgb) rgb = [0, 1, 2].map((i) => Math.round((autoRgb[i] + presetRgb[i]) / 2));
  else rgb = autoRgb || presetRgb || [14, 14, 18];

  const [r, g, b] = rgb;
  const opacity = Number.isFinite(Number(s.gradientOpacity)) ? Math.min(100, Math.max(0, Number(s.gradientOpacity))) : 100;
  els.pvScrim.style.background = `linear-gradient(to top, rgba(${r},${g},${b},1) 0%, rgba(${r},${g},${b},0.85) 18%, rgba(${r},${g},${b},0) 40%)`;
  els.pvScrim.style.opacity = String(opacity / 100);
}

function fitPreviewScale() {
  const tpl = getActiveTemplateObj();
  const stageRect = els.previewStage.getBoundingClientRect();
  const scale = Math.min(Math.max(200, stageRect.width - 32) / tpl.width, Math.max(200, stageRect.height - 32) / tpl.height, 1);
  els.previewCanvas.style.width = `${tpl.width}px`;
  els.previewCanvas.style.height = `${tpl.height}px`;
  els.previewCanvas.style.transform = `scale(${scale})`;
}

async function persistUploadedImageWithMeta(dataUrl) {
  try {
    const res = await fetch("/api/images", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dataUrl }),
    });
    const json = await res.json();
    if (json.success && json.data?.url) return json.data;
  } catch { }
  return { url: dataUrl, width: 0, height: 0, lowRes: false };
}

async function persistUploadedImage(dataUrl) {
  const saved = await persistUploadedImageWithMeta(dataUrl);
  return saved.url;
}

function measureImageDimensions(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth || 0, height: img.naturalHeight || 0 });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = src;
  });
}

function assignImageToSlide(slideIdx, imageUrl) {
  const target = appState.slides[slideIdx];
  if (!target || !imageUrl) return;
  target.mainImage = imageUrl;
  target.needsImage = false;
  const matched = (appState.fetchedImages || []).find((i) => i.url === imageUrl);
  if (matched?.credit) {
    target.imageCredit = matched.credit;
    target.showImageCredit = true;
  } else if (!target.imageCredit && appState.articleSource) {
    target.imageCredit = appState.articleSource;
  }
  if (slideIdx === appState.activeSlideIndex) {
    if (els.mainThumb) {
      els.mainThumb.src = imageUrl;
      els.mainThumb.classList.remove("hidden");
    }
    if (els.imageCreditInput) els.imageCreditInput.value = target.imageCredit || "";
    if (els.showImageCredit) els.showImageCredit.checked = Boolean(target.showImageCredit);
    sampleDominantDarkTint(imageUrl);
  }
  updatePreview();
  renderExtractedImagesGrid();
  setStatus(`Assigned image to Slide ${String(slideIdx + 1).padStart(2, "0")}`);
}

async function handleExtractedFilesUpload(fileList) {
  const files = Array.from(fileList || []).filter((f) => f && f.type.startsWith("image/"));
  if (!files.length) return;
  for (const file of files) {
    const dataUrl = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => resolve("");
      reader.readAsDataURL(file);
    });
    if (!dataUrl) continue;
    const saved = await persistUploadedImageWithMeta(dataUrl);
    let width = Number(saved.width) || 0;
    let height = Number(saved.height) || 0;
    if (!width || !height) {
      const measured = await measureImageDimensions(saved.url || dataUrl);
      width = measured.width;
      height = measured.height;
    }
    appState.fetchedImages.push({
      url: saved.url,
      width,
      height,
      lowRes: width > 0 && width < 1080,
      uploaded: true,
    });
  }
  renderExtractedImagesGrid();
  setStatus(`Added ${files.length} image${files.length > 1 ? "s" : ""} to Extracted Images`);
}

async function runLicenseChecksForExtractedImages(articleUrl) {
  const images = appState.fetchedImages || [];
  if (!images.length) return;
  try {
    const res = await fetch("/api/license-check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        articleUrl,
        images: images.map((img) => ({ url: img.url, sourceUrl: img.sourceUrl || "" })),
      }),
    }).then((r) => r.json());
    const results = res?.success && Array.isArray(res?.data?.results) ? res.data.results : [];
    images.forEach((img, idx) => {
      img.licensePending = false;
      img.licenseCheck = results[idx] || { verdict: "YELLOW", reason: "Source unknown" };
    });
  } catch {
    images.forEach((img) => {
      img.licensePending = false;
      img.licenseCheck = { verdict: "YELLOW", reason: "License check failed — verify manually" };
    });
  }
  renderExtractedImagesGrid();
}

function renderExtractedImagesGrid() {
  if (!els.extractedImagesGrid) return;
  const images = appState.fetchedImages || [];
  const activeUrl = currentSlide()?.mainImage || "";

  if (els.extractedImagesSummary) {
    els.extractedImagesSummary.textContent = images.length
      ? `${images.length} image${images.length === 1 ? "" : "s"} · Click to assign or drag onto a slide below`
      : "Fetch an article to extract images, or upload your own below.";
  }

  els.extractedImagesGrid.innerHTML = "";

  images.forEach((img, idx) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.draggable = true;
    tile.className = `extracted-img-tile${activeUrl === img.url ? " active" : ""}`;
    tile.title = "Click to set on current slide, or drag onto any slide in the strip";

    const w = Number(img.width) || 0;
    const h = Number(img.height) || 0;
    const isLowRes = Boolean(img.lowRes || (w > 0 && w < 1080));
    const resText = w > 0 && h > 0 ? `${w}×${h}` : "Image";
    const creditText = img.credit ? img.credit : (appState.articleSource || "Unknown");
    const lc = img.licenseCheck;
    let licenseBadgeHtml = "";
    if (lc && lc.verdict) {
      const v = String(lc.verdict).toLowerCase();
      const cls = v === "green" || v === "red" || v === "yellow" ? v : "yellow";
      const icon = cls === "green" ? "🟢" : cls === "red" ? "🔴" : "🟡";
      const reason = lc.reason || cls.toUpperCase();
      licenseBadgeHtml = `<span class="extracted-license-badge extracted-license-badge--${cls}" title="${escapeHtml(reason)}">${icon} ${escapeHtml(reason)}</span>`;
    } else if (img.licensePending) {
      licenseBadgeHtml = `<span class="extracted-license-badge extracted-license-badge--pending">Checking license...</span>`;
    }

    tile.innerHTML = `
      <img src="${escapeHtml(img.url)}" loading="lazy" alt="Extracted article image ${idx + 1}" />
      ${licenseBadgeHtml}
      ${isLowRes ? '<span class="extracted-warn-badge" title="Low resolution (under 1080px wide)">⚠ Low res</span>' : ""}
      <span class="extracted-res-badge">${escapeHtml(resText)}</span>
      <span class="extracted-credit-bar" title="Who took this photo?: ${escapeHtml(creditText)}">Who took this photo?: ${escapeHtml(creditText)}</span>
    `;

    tile.addEventListener("click", () => {
      assignImageToSlide(appState.activeSlideIndex, img.url);
    });
    tile.addEventListener("dragstart", (e) => {
      e.dataTransfer.effectAllowed = "copy";
      e.dataTransfer.setData("application/x-luxury-image", img.url);
    });

    els.extractedImagesGrid.appendChild(tile);
  });

  const uploadTile = document.createElement("button");
  uploadTile.type = "button";
  uploadTile.className = "extracted-upload-tile";
  uploadTile.innerHTML = `<span class="extracted-upload-plus">+</span><span>Upload your own</span>`;
  uploadTile.addEventListener("click", () => els.extractedUploadInput?.click());
  uploadTile.addEventListener("dragover", (e) => {
    if (e.dataTransfer?.types?.includes("Files")) {
      e.preventDefault();
      uploadTile.classList.add("drag-over");
    }
  });
  uploadTile.addEventListener("dragleave", () => uploadTile.classList.remove("drag-over"));
  uploadTile.addEventListener("drop", (e) => {
    uploadTile.classList.remove("drag-over");
    if (e.dataTransfer?.files?.length) {
      e.preventDefault();
      handleExtractedFilesUpload(e.dataTransfer.files);
    }
  });
  els.extractedImagesGrid.appendChild(uploadTile);
}

function renderCategoryPresets() {
  els.categoryPresetSelect.innerHTML = `<option value="">-- Pick Category Preset --</option>`;
  for (const p of appState.categoryPresets) {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.tag} (${p.layout}, ${p.circles}c)`;
    els.categoryPresetSelect.appendChild(opt);
  }
}

function syncCircleEditor() {
  const c = activeCircle();
  els.activeCircleLabel.textContent = `Circle ${appState.activeCircleIdx + 1} Image`;
  const hasImg = Boolean(c.image && c.show !== false);
  if (els.activeCircleThumb) {
    if (hasImg) {
      els.activeCircleThumb.src = c.image;
      els.activeCircleThumb.classList.remove("hidden");
    } else {
      els.activeCircleThumb.removeAttribute("src");
      els.activeCircleThumb.classList.add("hidden");
    }
  }
  if (els.activeCircleRemoveBtn) {
    els.activeCircleRemoveBtn.classList.toggle("hidden", !hasImg);
  }
  els.circleStyleSelect.value = c.style || "photo";
  els.circleZ.value = c.zIndex || 5;
  els.circleShadowToggle.checked = c.shadow !== false;
  els.circleWavyToggle.checked = Boolean(c.wavyFlag);
  els.circleSize.value = c.size || 220;
  els.circleBorder.value = c.borderWidth ?? 3;
  els.circleX.value = c.x ?? 5;
  els.circleY.value = c.y ?? 4;
  els.circleSizeVal.textContent = `${c.size || 220}px`;
  els.circleBorderVal.textContent = `${c.borderWidth ?? 3}px`;
  els.circleXVal.textContent = `${c.x ?? 5}%`;
  els.circleYVal.textContent = `${c.y ?? 4}%`;
}

function syncControlsFromSlide() {
  const s = currentSlide();
  els.slideTypeSelect.value = s.type;
  els.categoryInput.value = s.category || "";
  els.headlineInput.value = s.headline || "";
  els.subheadlineInput.value = s.subheadline || "";
  els.headlineSize.value = s.headlineSize || 80;
  els.autoFitToggle.checked = s.autoFitHeadline !== false;
  els.bodyTextInput.value = s.bodyText || "";
  els.autoBoldNumbers.checked = s.autoBoldNumbers !== false;
  els.ctaTextInput.value = s.headline || DEFAULT_CTA_TEXT;
  els.ctaTextSize.value = s.ctaTextSize || 66;
  els.ctaBottomOffset.value = s.ctaBottomOffset || 90;
  els.ctaHandleToggle.checked = Boolean(s.showCtaHandle);
  els.versusLayout.value = s.versusLayout || "side";
  els.versusL1.value = s.versusLabel1 || "";
  els.versusL2.value = s.versusLabel2 || "";
  els.versusSpecsInput.value = (s.versusSpecs || []).map((r) => `${r.left}|${r.label}|${r.right}`).join("\n");
  els.factboxInput.value = (s.factStats || []).map((st) => `${st.number} | ${st.label}`).join("\n");
  els.factboxStripToggle.checked = Boolean(s.showFactImageStrip);
  els.quoteTextInput.value = s.headline || "";
  els.quoteAuthorInput.value = s.quoteAuthor || "";
  els.quoteTitleInput.value = s.quoteTitle || "";
  els.quoteBgMode.value = s.quoteBgMode || "black";
  els.imageCreditInput.value = s.imageCredit || "";
  els.imageCreditPos.value = s.imageCreditPosition || "top-left";
  els.showImageCredit.checked = Boolean(s.showImageCredit);
  els.cutoutBgColor.value = s.cutoutBgColor || "#1a1a22";
  els.imageZoom.value = s.imageZoom || 100;
  if (els.gradientOpacity) els.gradientOpacity.value = Number.isFinite(Number(s.gradientOpacity)) ? s.gradientOpacity : 100;
  els.autoTintToggle.checked = s.autoTint !== false;
  els.autoEnhanceToggle.checked = Boolean(s.autoEnhance);
  els.showArrowToggle.checked = Boolean(s.showArrow);
  els.showTornToggle.checked = Boolean(s.showTornEdge);
  els.arrowX.value = s.arrowX ?? 68;
  els.arrowY.value = s.arrowY ?? 34;
  els.arrowRot.value = s.arrowRotation ?? 15;
  els.circleVsToggle.checked = Boolean(s.showCircleVs);

  const count = (s.circles || []).filter((c) => c.show).length;
  document.querySelectorAll(".circle-count-btn").forEach((b) => b.classList.toggle("active", Number(b.dataset.count) === count));
  syncCircleEditor();
  renderTemplateButtons();
  renderExtractedImagesGrid();
}

function focalStyleForSlide(s) {
  const x = Number.isFinite(Number(s.imageX)) ? Number(s.imageX) : 50;
  const y = Number.isFinite(Number(s.imageY)) ? Number(s.imageY) : 50;
  const zoom = Number.isFinite(Number(s.imageZoom)) ? Number(s.imageZoom) : 100;
  return `object-position: ${x}% ${y}%; transform: scale(${zoom / 100}); transform-origin: ${x}% ${y}%;`;
}

function renderCarouselInnerPreview(s) {
  const bodyHtml = formatBodyPreview(s.bodyText, s.autoBoldNumbers !== false);
  const mainSrc = escapeHtml(s.mainImage);
  const secSrc = escapeHtml(s.secondaryImage || s.mainImage);
  const focalCss = focalStyleForSlide(s);
  const gradOp = (Number.isFinite(Number(s.gradientOpacity)) ? Math.min(100, Math.max(0, Number(s.gradientOpacity))) : 100) / 100;

  if (s.type === "text-framed") {
    els.pvCarouselView.innerHTML = `<div class="pv-slide-body"><div class="pv-text-zone">${bodyHtml}</div><div class="pv-framed-wrap"><div class="pv-framed-card"><img src="${mainSrc}" style="${focalCss}" alt="" /></div></div></div>`;
  } else if (s.type === "text-fullbleed") {
    const torn = s.showTornEdge ? `<svg class="pv-torn-svg" viewBox="0 0 1080 44" preserveAspectRatio="none"><path d="M0,0 L1080,0 L1080,22 Q1020,40 960,18 T840,24 T720,16 T600,26 T480,15 T360,25 T240,18 T120,24 T0,18 Z" fill="#000000"/></svg>` : "";
    els.pvCarouselView.innerHTML = `<div class="pv-slide-body"><div class="pv-text-zone">${bodyHtml}</div><div class="pv-fullbleed-bottom"><img src="${mainSrc}" style="${focalCss}" alt="" /><div class="pv-seam-blend"></div>${torn}</div></div>`;
  } else if (s.type === "collage") {
    const preset = s.collagePreset || "3-grid";
    const count = preset === "2-overlap" ? 2 : preset === "4-grid" ? 4 : 3;
    const cards = (s.collageImages || []).slice(0, count).map((src, i) => `<div class="pv-collage-card c-${i + 1}"><img src="${escapeHtml(src)}" alt="" /></div>`).join("");
    els.pvCarouselView.innerHTML = `<div class="pv-slide-body"><div class="pv-text-zone">${bodyHtml}</div><div class="pv-collage-stage collage-${escapeHtml(preset)}">${cards}</div></div>`;
  } else if (s.type === "photo-text") {
    els.pvCarouselView.innerHTML = `<div class="pv-slide-body" data-el="image">
      <img src="${mainSrc}" data-el="image" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;${focalCss}" alt="" />
      <div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,0.98) 0%,rgba(0,0,0,0.85) 34%,rgba(0,0,0,0) 70%);opacity:${gradOp};pointer-events:none;"></div>
      <div data-el="headline" style="position:absolute;bottom:92px;left:50px;right:50px;font-size:34px;font-weight:300;line-height:1.25;color:rgba(255,255,255,0.92);z-index:5;cursor:grab;transform:translate(${s.headlineX || 0}px,${s.headlineY || 0}px);text-align:${s.headlineAlign || "left"};${appState.hiddenElements.headline ? "display:none;" : ""}">${bodyHtml}</div>
    </div>`;
  } else if (s.type === "photo-caption" || s.type === "listicle-item") {
    const badge = s.type === "listicle-item" ? `<div style="position:absolute;top:46px;left:50px;min-width:78px;height:78px;padding:0 18px;border:2px solid #fff;background:rgba(0,0,0,0.62);font-size:40px;font-weight:900;display:flex;align-items:center;justify-content:center;z-index:8;">${escapeHtml(s.listNumber || "01")}</div>` : "";
    els.pvCarouselView.innerHTML = `<div class="pv-slide-body" data-el="image"><img src="${mainSrc}" data-el="image" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;${focalCss}" alt="" /><div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,0.95) 0%,rgba(0,0,0,0.75) 35%,rgba(0,0,0,0) 75%);opacity:${gradOp};pointer-events:none;"></div>${badge}<div style="position:absolute;bottom:92px;left:50px;right:50px;z-index:5;"><div data-el="headline" style="font-size:${s.headlineSize || 44}px;font-weight:800;line-height:1.1;cursor:grab;transform:translate(${s.headlineX || 0}px,${s.headlineY || 0}px);text-align:${s.headlineAlign || "left"};${appState.hiddenElements.headline ? "display:none;" : ""}">${escapeHtml(s.headline)}</div>${s.subheadline ? `<div data-el="subheadline" style="margin-top:12px;font-size:${s.subheadlineSize || 22}px;font-weight:300;color:rgba(255,255,255,0.85);cursor:grab;transform:translate(${s.subheadlineX || 0}px,${s.subheadlineY || 0}px);${appState.hiddenElements.subheadline ? "display:none;" : ""}">${escapeHtml(s.subheadline)}</div>` : ""}</div></div>`;
  } else if (s.type === "split-caption") {
    els.pvCarouselView.innerHTML = `<div class="pv-slide-body"><div style="flex:1;overflow:hidden;border-bottom:3px solid #000;"><img src="${mainSrc}" style="width:100%;height:100%;object-fit:cover;${focalCss}" alt="" /></div><div style="position:relative;flex:1;overflow:hidden;"><img src="${secSrc}" style="width:100%;height:100%;object-fit:cover;" alt="" /><div style="position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,0.95) 0%,rgba(0,0,0,0.75) 35%,rgba(0,0,0,0) 75%);opacity:${gradOp};"></div><div style="position:absolute;bottom:92px;left:50px;right:50px;z-index:5;"><div style="font-size:56px;font-weight:800;line-height:1.08;">${escapeHtml(s.headline)}</div>${s.subheadline ? `<div style="margin-top:12px;font-size:24px;font-weight:300;color:rgba(255,255,255,0.85);">${escapeHtml(s.subheadline)}</div>` : ""}</div></div></div>`;
  } else if (s.type === "fact-box") {
    const stats = (s.factStats && s.factStats.length ? s.factStats : [{ number: "$4.9M", label: "Price" }]).slice(0, 4);
    const cols = stats.length === 1 ? "1fr" : "1fr 1fr";
    const cells = stats.map((st) => `<div style="background:#000;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;"><div style="font-size:112px;font-weight:800;line-height:1;">${escapeHtml(st.number)}</div><div style="margin-top:14px;font-size:30px;font-weight:300;color:rgba(255,255,255,0.82);">${escapeHtml(st.label)}</div></div>`).join("");
    const strip = s.showFactImageStrip ? `<div style="height:260px;overflow:hidden;border-top:1px solid rgba(255,255,255,0.2);"><img src="${mainSrc}" style="width:100%;height:100%;object-fit:cover;${focalCss}" alt="" /></div>` : "";
    els.pvCarouselView.innerHTML = `<div class="pv-slide-body" style="background:#000;"><div style="flex:1;display:grid;grid-template-columns:${cols};gap:1px;padding:70px 50px 90px;background:rgba(255,255,255,0.16);">${cells}</div>${strip}</div>`;
  } else if (s.type === "quote") {
    const bg = s.quoteBgMode === "black" ? "" : `<img src="${mainSrc}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;${focalCss}${s.quoteBgMode === "blurred" ? "filter:blur(18px) scale(1.1);" : ""}" alt="" /><div style="position:absolute;inset:0;background:rgba(0,0,0,0.62);"></div>`;
    els.pvCarouselView.innerHTML = `<div class="pv-slide-body" style="justify-content:center;">${bg}<div style="position:relative;z-index:6;padding:70px 64px;display:flex;flex-direction:column;gap:24px;"><div style="font-family:Georgia,serif;font-size:140px;line-height:0.6;color:rgba(255,255,255,0.35);">&ldquo;</div><div style="font-size:52px;font-weight:700;line-height:1.18;">${escapeHtml(s.headline)}</div><div style="display:flex;align-items:center;gap:18px;"><div><div style="font-size:24px;font-weight:700;">${escapeHtml(s.quoteAuthor)}</div><div style="font-size:18px;font-weight:300;color:rgba(255,255,255,0.75);">${escapeHtml(s.quoteTitle)}</div></div></div></div></div>`;
  } else if (s.type === "cta") {
    const ctaSize = s.ctaTextSize || 66;
    const ctaOffset = s.ctaBottomOffset || 90;
    const handleHtml = s.showCtaHandle ? `<div class="pv-cta-handle">${escapeHtml(s.brandHandle || "@trillionairesmensclub")}</div>` : "";
    els.pvCarouselView.innerHTML = `<div class="pv-slide-body"><img class="pv-cta-fullbleed-bg" src="${mainSrc}" style="${focalCss}" alt="" /><div class="pv-cta-gradient" style="opacity:${gradOp};"></div><div class="pv-cta-text-wrap" style="bottom:${ctaOffset}px;"><div id="pv-cta-headline" class="pv-cta-headline" style="font-size:${ctaSize}px;">${escapeHtml(s.headline || DEFAULT_CTA_TEXT)}</div></div>${handleHtml}</div>`;
  }
}

function renderSlideStrip() {
  els.slideStrip.innerHTML = "";
  appState.slides.forEach((s, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.draggable = true;
    btn.className = `slide-thumb ${idx === appState.activeSlideIndex ? "active" : ""}`;
    const label = s.type === "cover" ? "Cover" : s.type;
    const summary = s.type === "cover" || s.type === "cta" || s.type === "quote" || s.type === "listicle-item" ? s.headline : s.bodyText;
    const warn = s.needsImage ? `<span class="needs-img-tag">⚠ Needs image</span>` : "";
    btn.innerHTML = `<strong>${String(idx + 1).padStart(2, "0")} · ${escapeHtml(label)}</strong><span>${escapeHtml(summary || "Empty")}</span>${warn}`;
    btn.addEventListener("click", () => { appState.activeSlideIndex = idx; syncControlsFromSlide(); updatePreview(); });
    btn.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/plain", String(idx)));
    btn.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (e.dataTransfer?.types?.includes("application/x-luxury-image")) {
        btn.classList.add("drop-target");
      }
    });
    btn.addEventListener("dragleave", () => btn.classList.remove("drop-target"));
    btn.addEventListener("drop", (e) => {
      e.preventDefault();
      btn.classList.remove("drop-target");
      const imageUrl = e.dataTransfer.getData("application/x-luxury-image");
      if (imageUrl) {
        assignImageToSlide(idx, imageUrl);
        return;
      }
      const from = Number(e.dataTransfer.getData("text/plain"));
      if (Number.isInteger(from) && from !== idx) {
        const [moved] = appState.slides.splice(from, 1);
        appState.slides.splice(idx, 0, moved);
        appState.activeSlideIndex = idx;
        syncControlsFromSlide();
        updatePreview();
      }
    });
    els.slideStrip.appendChild(btn);
  });
}

const coverFrameCache = new Map();
const preloadedImageUrls = new Set();

function preloadSlideImages(slide) {
  if (!slide) return;
  const urls = [slide.mainImage, slide.secondaryImage, slide.circleImage, appState.brandLogo].filter(Boolean);
  for (const url of urls) {
    if (preloadedImageUrls.has(url)) continue;
    preloadedImageUrls.add(url);
    const img = new Image();
    img.src = url;
  }
}

function syncHitboxFromIframe(doc, selector, hitboxEl) {
  if (!hitboxEl) return;
  try {
    const target = doc && doc.querySelector(selector);
    if (!target) {
      hitboxEl.classList.add("hidden");
      return;
    }
    const r = target.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      hitboxEl.classList.add("hidden");
      return;
    }
    hitboxEl.style.left = `${r.left}px`;
    hitboxEl.style.top = `${r.top}px`;
    hitboxEl.style.width = `${r.width}px`;
    hitboxEl.style.height = `${r.height}px`;
    hitboxEl.classList.remove("hidden");
  } catch {
    hitboxEl.classList.add("hidden");
  }
}

function syncTagHitbox(iframe) {
  if (!iframe) return;
  try {
    const doc = iframe.contentDocument;
    syncHitboxFromIframe(doc, ".category-pill", els.pvTagHitbox);
    syncHitboxFromIframe(doc, "#headline", els.pvHeadlineHitbox);
    syncHitboxFromIframe(doc, "#subheadline", els.pvSubheadlineHitbox);
    syncHitboxFromIframe(doc, ".brand-badge", els.pvBrandHitbox);
    renderSelectionOverlay();
  } catch {
    els.pvTagHitbox?.classList.add("hidden");
    els.pvHeadlineHitbox?.classList.add("hidden");
    els.pvSubheadlineHitbox?.classList.add("hidden");
    els.pvBrandHitbox?.classList.add("hidden");
  }
}

function renderSharedCoverSlide(s, showSwipeHere) {
  if (!els.pvCoverFrames) return;
  preloadSlideImages(s);
  if (els.pvPreviewError) els.pvPreviewError.classList.add("hidden");

  let html;
  try {
    html = window.CoverTemplate.renderCoverHtml({
      ...s,
      brandText: appState.brandText,
      brandLogo: appState.brandLogo,
      brandPosition: appState.brandPosition,
      brandStyle: appState.brandStyle,
      brandLogoSize: s.brandLogoSize ?? appState.brandLogoSize,
      brandLogoX: s.brandLogoX ?? appState.brandLogoX,
      brandLogoY: s.brandLogoY ?? appState.brandLogoY,
      brandLogoOpacity: s.brandLogoOpacity ?? appState.brandLogoOpacity,
      headlineHidden: Boolean(appState.hiddenElements.headline),
      subheadlineHidden: Boolean(appState.hiddenElements.subheadline),
      categoryHidden: Boolean(appState.hiddenElements.category),
      brandLogoHidden: Boolean(appState.hiddenElements.brandLogo),
      showSwipe: showSwipeHere,
    });
  } catch (err) {
    console.error("[Studio preview] Failed to render cover HTML:", err);
    if (els.pvPreviewErrorMsg) els.pvPreviewErrorMsg.textContent = `Preview error: ${err.message}`;
    if (els.pvPreviewError) els.pvPreviewError.classList.remove("hidden");
    return;
  }

  for (const [id, entry] of coverFrameCache.entries()) {
    if (id !== s.id && entry.iframe) {
      entry.iframe.classList.add("hidden");
    }
  }

  let entry = coverFrameCache.get(s.id);
  if (!entry) {
    const iframe = document.createElement("iframe");
    iframe.className = "pv-cover-iframe";
    iframe.title = `Cover Preview ${s.id}`;
    iframe.setAttribute("sandbox", "allow-same-origin allow-scripts");
    els.pvCoverFrames.appendChild(iframe);
    entry = { iframe, html: "" };
    coverFrameCache.set(s.id, entry);
  }

  entry.iframe.classList.remove("hidden");
  if (entry.html !== html) {
    entry.html = html;
    entry.iframe.onload = () => {
      syncTagHitbox(entry.iframe);
    };
    entry.iframe.onerror = (err) => {
      console.error("[Studio preview] Cover iframe load error:", err);
      if (els.pvPreviewErrorMsg) els.pvPreviewErrorMsg.textContent = "Preview failed to load.";
      if (els.pvPreviewError) els.pvPreviewError.classList.remove("hidden");
    };
    entry.iframe.srcdoc = html;
  } else {
    syncTagHitbox(entry.iframe);
  }
}

function updatePreview() {
  const s = currentSlide();
  const tpl = getActiveTemplateObj();
  const isCover = s.type === "cover";
  const isCta = s.type === "cta";
  const isFact = s.type === "fact-box";
  const isQuote = s.type === "quote";
  const isBody = s.type === "text-framed" || s.type === "text-fullbleed" || s.type === "collage" || s.type === "photo-text";
  const isLast = appState.activeSlideIndex === appState.slides.length - 1;

  els.previewTitle.textContent = `Slide ${appState.activeSlideIndex + 1} of ${appState.slides.length} · Drag image, tag or circles`;
  els.dimensionsBadge.textContent = `${tpl.width} × ${tpl.height} (exports ${tpl.width * (appState.exportScale || 2)}×${tpl.height * (appState.exportScale || 2)})`;

  els.imageSuggestionBanner.classList.toggle("hidden", !s.imageSuggestion);
  if (s.imageSuggestion) els.imageSuggestionBanner.textContent = `Image suggestion: ${s.imageSuggestion}`;

  els.coverTemplateWrap.classList.toggle("hidden", !isCover);
  els.roundupControls.classList.toggle("hidden", !(isCover && s.template === "roundup"));
  els.versusControls.classList.toggle("hidden", !(isCover && s.template === "versus"));
  els.coverCopyFields.classList.toggle("hidden", isBody || isCta || isFact || isQuote);
  els.bodyCopyFields.classList.toggle("hidden", !isBody);
  els.factboxControls.classList.toggle("hidden", !isFact);
  els.quoteControls.classList.toggle("hidden", !isQuote);
  els.ctaControls.classList.toggle("hidden", !isCta);
  els.collageControls.classList.toggle("hidden", s.type !== "collage");
  els.arrowSliders.classList.toggle("hidden", !s.showArrow);

  els.pvCoverView.classList.toggle("hidden", !isCover);
  els.pvCarouselView.classList.toggle("hidden", isCover);

  if (isCover) {
    els.previewCanvas.className = `preview-canvas tpl-${s.template}`;
    const slots = tpl.imageSlots || 1;
    els.secondaryDropzone.classList.toggle("hidden", slots < 2);
    els.thirdDropzone.classList.toggle("hidden", slots < 3);
    els.pvSecondaryWrap.classList.toggle("hidden", slots < 2);
    const isCutout = s.template === "cutout";
    els.cutoutColorRow.classList.toggle("hidden", !isCutout);
    els.pvFloorShadow.classList.toggle("hidden", !isCutout);

    if (isCutout) {
      els.pvMediaLayer.style.background = `radial-gradient(circle at 50% 40%, ${s.cutoutBgColor} 0%, #09090c 100%)`;
      els.pvMain.style.objectPosition = "center center";
      els.pvMain.style.transform = `scale(${s.imageZoom / 100})`;
    } else {
      els.pvMediaLayer.style.background = "";
      els.pvMain.style.objectPosition = `${s.imageX}% ${s.imageY}%`;
      els.pvMain.style.transform = `scale(${s.imageZoom / 100})`;
      els.pvMain.style.transformOrigin = `${s.imageX}% ${s.imageY}%`;
    }

    const filterCss = s.autoEnhance ? "contrast(1.06) saturate(1.08)" : "";
    els.pvMediaLayer.style.filter = filterCss;
    els.pvSecondaryWrap.style.filter = filterCss;
    els.pvMain.src = s.mainImage;
    els.pvSecondary.src = s.secondaryImage;

    const useSharedCoverIframe = isCover && s.template === "portrait" && Boolean(window.CoverTemplate && window.CoverTemplate.renderCoverHtml);
    if (els.pvCoverFrames) els.pvCoverFrames.classList.toggle("hidden", !useSharedCoverIframe);
    if (els.pvEditOverlay) els.pvEditOverlay.classList.toggle("hidden", !useSharedCoverIframe);
    els.pvMediaLayer.classList.toggle("hidden", useSharedCoverIframe);
    els.pvScrim.classList.toggle("hidden", useSharedCoverIframe);
    els.pvEditorialBlock.classList.toggle("hidden", useSharedCoverIframe);
    if (useSharedCoverIframe) {
      const showSwipeHere = appState.slides.length === 1 ? appState.showSwipe : true;
      renderSharedCoverSlide(s, showSwipeHere);
    } else if (els.pvPreviewError) {
      els.pvPreviewError.classList.add("hidden");
    }

    const cat = s.template === "roundup" ? "" : (s.category || "").trim().toUpperCase();
    els.pvCategory.textContent = cat;
    els.pvCategory.classList.toggle("hidden", !cat || useSharedCoverIframe);
    els.pvHeadline.textContent = s.headline || "";
    const sub = s.template === "roundup" ? "" : (s.subheadline || "").trim();
    els.pvSubheadline.textContent = sub;
    els.pvSubheadline.classList.toggle("hidden", !sub);

    let size = s.headlineSize || 80;
    els.pvHeadline.style.fontSize = `${size}px`;
    if (s.autoFitHeadline) {
      while (size > 44) {
        els.pvHeadline.style.fontSize = `${size}px`;
        if (els.pvHeadline.scrollHeight <= size * 1.05 * 3.18) break;
        size -= 2;
      }
    }
    els.pvSubheadline.style.fontSize = `${Math.round(size * 0.38)}px`;

    if (cat && window.CategorySnap?.hasSavedCategoryPosition(s)) {
      if (els.pvCategory.parentElement !== els.pvCoverView) {
        els.pvCoverView.appendChild(els.pvCategory);
      }
      els.pvCategory.classList.add("pv-category-positioned");
      const tagW = els.pvCategory.offsetWidth;
      const tagH = els.pvCategory.offsetHeight;
      if (tagW > 0 && tagH > 0) {
        const clamped = window.CategorySnap.clampCategoryPosition(s.categoryX, s.categoryY, tpl, tagW, tagH);
        s.categoryX = clamped.xPct;
        s.categoryY = clamped.yPct;
      }
      els.pvCategory.style.left = `${s.categoryX}%`;
      els.pvCategory.style.top = `${s.categoryY}%`;
    } else {
      if (els.pvEditorialBlock && els.pvCategory.parentElement !== els.pvEditorialBlock) {
        els.pvEditorialBlock.prepend(els.pvCategory);
      }
      els.pvCategory.classList.remove("pv-category-positioned");
      els.pvCategory.style.left = "";
      els.pvCategory.style.top = "";
    }

    updateScrim();
  } else {
    els.previewCanvas.className = "preview-canvas tpl-portrait";
    els.secondaryDropzone.classList.toggle("hidden", s.type !== "split-caption");
    els.thirdDropzone.classList.add("hidden");
    els.cutoutColorRow.classList.add("hidden");
    renderCarouselInnerPreview(s);
  }

  // 3 Circles
  const cEls = [
    [els.pvCircle1, els.pvCircle1Img],
    [els.pvCircle2, els.pvCircle2Img],
    [els.pvCircle3, els.pvCircle3Img],
  ];
  const useSharedCoverCircles = isCover && s.template === "portrait" && Boolean(window.CoverTemplate);
  (s.circles || []).slice(0, 3).forEach((c, idx) => {
    const [box, img] = cEls[idx];
    img.src = c.image || DEFAULT_CIRCLE_SVG;
    box.className = `pv-circle pv-circle-${idx + 1} style-${c.style || "photo"}${useSharedCoverCircles ? " hitbox-only" : ""}`;
    box.classList.toggle("hidden", !c.show);
    box.style.width = `${c.size}px`;
    box.style.height = `${c.size}px`;
    box.style.left = `${c.x}%`;
    box.style.top = `${c.y}%`;
    box.style.borderWidth = `${c.borderWidth ?? 3}px`;
    box.style.boxShadow = c.shadow === false ? "none" : "0 12px 32px rgba(0,0,0,0.55)";
    box.style.zIndex = String(c.zIndex || 5 + idx);
  });

  els.pvCircleVs.classList.toggle("hidden", !s.showCircleVs);
  els.pvCircleVs.style.left = `${s.circleVsX ?? 22}%`;
  els.pvCircleVs.style.top = `${s.circleVsY ?? 10}%`;

  els.pvImageCredit.classList.toggle("hidden", !(s.showImageCredit && s.imageCredit));
  if (s.showImageCredit && s.imageCredit) {
    els.pvImageCredit.textContent = `Image: ${s.imageCredit}`;
    els.pvImageCredit.style.top = s.imageCreditPosition === "bottom-left" ? "" : "16px";
    els.pvImageCredit.style.bottom = s.imageCreditPosition === "bottom-left" ? "14px" : "";
    els.pvImageCredit.style.left = "50px";
  }

  els.pvArrowSvg.classList.toggle("hidden", !s.showArrow);
  els.pvArrowSvg.style.left = `${s.arrowX}%`;
  els.pvArrowSvg.style.top = `${s.arrowY}%`;
  els.pvArrowSvg.style.transform = `rotate(${s.arrowRotation}deg)`;

  function formatStackedBrandParts(brandText) {
    const clean = String(brandText || "").trim().replace(/^@/, "");
    if (!clean) return { top: "", bottom: "" };
    const compact = clean.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (compact === "trillionairesmensclub") {
      return { top: "TRILLIONAIRES", bottom: "Mens Club" };
    }
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length > 1) return { top: words[0].toUpperCase(), bottom: words.slice(1).join(" ") };
    return { top: clean.toUpperCase(), bottom: "" };
  }

  const logoSize = s.brandLogoSize ?? appState.brandLogoSize ?? 52;
  const logoX = s.brandLogoX ?? appState.brandLogoX ?? 0;
  const logoY = s.brandLogoY ?? appState.brandLogoY ?? 0;
  const logoOpacity = s.brandLogoOpacity ?? appState.brandLogoOpacity ?? 100;
  if (els.brandLogoControls) els.brandLogoControls.classList.toggle("hidden", !appState.brandLogo);
  if (els.brandLogoSize) { els.brandLogoSize.value = logoSize; if (els.brandLogoSizeVal) els.brandLogoSizeVal.textContent = `${logoSize}px`; }
  if (els.brandLogoX) { els.brandLogoX.value = logoX; if (els.brandLogoXVal) els.brandLogoXVal.textContent = `${logoX}px`; }
  if (els.brandLogoY) { els.brandLogoY.value = logoY; if (els.brandLogoYVal) els.brandLogoYVal.textContent = `${logoY}px`; }
  if (els.brandLogoOpacity) { els.brandLogoOpacity.value = logoOpacity; if (els.brandLogoOpacityVal) els.brandLogoOpacityVal.textContent = `${logoOpacity}%`; }

  const showBrand = isCover && !(isCover && s.template === "portrait" && window.CoverTemplate) && (appState.brandText.trim() || appState.brandLogo);
  els.pvBrand.classList.toggle("hidden", !showBrand);
  if (appState.brandLogo) {
    els.pvBrandLogo.src = appState.brandLogo;
    els.pvBrandLogo.style.height = `${logoSize}px`;
    els.pvBrandLogo.style.maxWidth = `${Math.round(logoSize * 5)}px`;
    els.pvBrandLogo.classList.remove("hidden");
    els.pvBrandText.classList.add("hidden");
    els.brandLogoClear.classList.remove("hidden");
  } else {
    els.pvBrandLogo.classList.add("hidden");
    els.pvBrandText.classList.remove("hidden");
    if (appState.brandStyle === "stacked-editorial") {
      const { top, bottom } = formatStackedBrandParts(appState.brandText);
      els.pvBrandText.className = "pv-brand-stacked";
      els.pvBrandText.innerHTML = `<span class="pv-brand-stacked-top">${escapeHtml(top)}</span>${bottom ? `<span class="pv-brand-stacked-sub">${escapeHtml(bottom)}</span>` : ""}`;
    } else {
      els.pvBrandText.className = "pv-brand-text";
      const rawBrand = appState.brandText.trim();
      const compactBrand = rawBrand.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (rawBrand.length > 14) {
        els.pvBrandText.textContent = compactBrand === "trillionairesmensclub" ? "TMC" : rawBrand.slice(0, 14).trim();
      } else {
        els.pvBrandText.textContent = rawBrand;
      }
    }
    els.brandLogoClear.classList.add("hidden");
  }
  const posMap = {
    "bottom-left": { bottom: "48px", left: "96px", top: "", right: "" },
    "bottom-right": { bottom: "48px", right: "96px", top: "", left: "" },
    "top-left": { top: "48px", left: "96px", bottom: "", right: "" },
    "top-right": { top: "48px", right: "96px", bottom: "", left: "" },
  };
  const pos = posMap[appState.brandPosition] || posMap["bottom-left"];
  els.pvBrand.style.top = pos.top;
  els.pvBrand.style.bottom = pos.bottom;
  els.pvBrand.style.left = pos.left;
  els.pvBrand.style.right = pos.right;
  els.pvBrand.style.transform = appState.brandLogo ? `translate(${logoX}px, ${logoY}px)` : "";
  els.pvBrand.style.opacity = appState.brandLogo ? String(logoOpacity / 100) : "";

  const showSwipeHere = (isCta || (isCover && s.template === "portrait" && window.CoverTemplate)) ? false : (appState.slides.length === 1 ? appState.showSwipe : true);
  els.pvSwipe.classList.toggle("hidden", !showSwipeHere);
  els.pvSafeZone.classList.toggle("hidden", !appState.safeZone);

  const C = window.CoverConstants || {};
  if (els.tagFontSize) {
    const tf = s.tagFontSize || C.TAG_FONT_SIZE || 34;
    els.tagFontSize.value = tf;
    if (els.tagFontSizeVal) els.tagFontSizeVal.textContent = `${tf}px`;
  }
  if (els.tagPaddingX) {
    const tpx = s.tagPaddingX || C.TAG_PADDING_X || 26;
    els.tagPaddingX.value = tpx;
    if (els.tagPaddingXVal) els.tagPaddingXVal.textContent = `${tpx}px`;
  }
  if (els.tagPaddingY) {
    const tpy = s.tagPaddingY || C.TAG_PADDING_Y || 14;
    els.tagPaddingY.value = tpy;
    if (els.tagPaddingYVal) els.tagPaddingYVal.textContent = `${tpy}px`;
  }
  if (els.tagBorderWidth) {
    const tbw = s.tagBorderWidth || C.TAG_BORDER_WIDTH || 3;
    els.tagBorderWidth.value = tbw;
    if (els.tagBorderWidthVal) els.tagBorderWidthVal.textContent = `${tbw}px`;
  }

  els.headlineSizeVal.textContent = `${s.headlineSize}px`;
  els.ctaTextSizeVal.textContent = `${s.ctaTextSize || 66}px`;
  els.ctaBottomOffsetVal.textContent = `${s.ctaBottomOffset || 90}px`;
  els.imageZoomVal.textContent = `${s.imageZoom}%`;
  if (els.gradientOpacityVal) els.gradientOpacityVal.textContent = `${Number.isFinite(Number(s.gradientOpacity)) ? s.gradientOpacity : 100}%`;
  if (els.imgPosReadout) els.imgPosReadout.textContent = `Pos: ${Math.round(s.imageX ?? 50)}%, ${Math.round(s.imageY ?? 50)}%`;
  els.arrowXVal.textContent = `${s.arrowX}%`;
  els.arrowYVal.textContent = `${s.arrowY}%`;
  els.arrowRotVal.textContent = `${s.arrowRotation}°`;

  renderSlideStrip();
  fitPreviewScale();
  renderContextualToolbar();
  renderSelectionOverlay();
}

function getSelectedHitboxElement(sel) {
  if (!sel) return null;
  const s = currentSlide();
  const isCover = s.type === "cover";
  const useIframe = isCover && s.template === "portrait" && Boolean(window.CoverTemplate);
  if (sel === "category") return useIframe ? els.pvTagHitbox : els.pvCategory;
  if (sel === "headline") return useIframe ? els.pvHeadlineHitbox : (isCover ? els.pvHeadline : els.pvCarouselView?.querySelector('[data-el="headline"]'));
  if (sel === "subheadline") return useIframe ? els.pvSubheadlineHitbox : (isCover ? els.pvSubheadline : els.pvCarouselView?.querySelector('[data-el="subheadline"]'));
  if (sel === "brandLogo") return useIframe ? els.pvBrandHitbox : els.pvBrand;
  if (sel === "circle1") return els.pvCircle1;
  if (sel === "circle2") return els.pvCircle2;
  if (sel === "circle3") return els.pvCircle3;
  if (sel === "image") return els.previewCanvas;
  return null;
}

function renderSelectionOverlay() {
  if (!els.pvSelectionBox || !els.previewCanvas) return;
  const sel = appState.selectedElement;
  const target = getSelectedHitboxElement(sel);
  if (!sel || !target || target.classList.contains("hidden")) {
    els.pvSelectionBox.classList.add("hidden");
    if (typeof renderQuickActionPill === "function") renderQuickActionPill(null);
    return;
  }

  const cRect = els.previewCanvas.getBoundingClientRect();
  const tRect = target.getBoundingClientRect();
  if (!cRect.width || !cRect.height || !tRect.width || !tRect.height) {
    els.pvSelectionBox.classList.add("hidden");
    if (typeof renderQuickActionPill === "function") renderQuickActionPill(null);
    return;
  }

  const tpl = getActiveTemplateObj();
  const scaleX = cRect.width / tpl.width;
  const scaleY = cRect.height / tpl.height;
  const left = sel === "image" ? 4 : Math.max(0, (tRect.left - cRect.left) / scaleX - 4);
  const top = sel === "image" ? 4 : Math.max(0, (tRect.top - cRect.top) / scaleY - 4);
  const width = sel === "image" ? tpl.width - 8 : Math.min(tpl.width - left, tRect.width / scaleX + 8);
  const height = sel === "image" ? tpl.height - 8 : Math.min(tpl.height - top, tRect.height / scaleY + 8);

  els.pvSelectionBox.style.left = `${left}px`;
  els.pvSelectionBox.style.top = `${top}px`;
  els.pvSelectionBox.style.width = `${width}px`;
  els.pvSelectionBox.style.height = `${height}px`;
  els.pvSelectionBox.classList.remove("hidden");
  renderQuickActionPill({ left, top, width, height });
}

function renderQuickActionPill(box) {
  if (!els.pvQuickPill) return;
  const sel = appState.selectedElement;
  if (!sel || !box) {
    els.pvQuickPill.classList.add("hidden");
    els.pillAlignMenu?.classList.add("hidden");
    return;
  }

  const tpl = getActiveTemplateObj();
  els.pvQuickPill.classList.remove("hidden");
  if (els.pillLockBtn) {
    const locked = Boolean(appState.lockedElements[sel]);
    els.pillLockBtn.classList.toggle("active", locked);
    els.pillLockBtn.textContent = locked ? "🔒 Locked" : "🔒 Lock";
  }

  const pillW = els.pvQuickPill.offsetWidth || 440;
  const pillH = els.pvQuickPill.offsetHeight || 56;
  const margin = 16;
  const preferredTop = box.top - pillH - 14;
  const fallbackTop = Math.min(tpl.height - pillH - margin, box.top + box.height + 14);
  const clampedTop = preferredTop >= margin ? preferredTop : Math.max(margin, fallbackTop);
  const preferredLeft = box.left + box.width / 2 - pillW / 2;
  const clampedLeft = Math.max(margin, Math.min(tpl.width - pillW - margin, preferredLeft));

  els.pvQuickPill.style.left = `${Math.round(clampedLeft)}px`;
  els.pvQuickPill.style.top = `${Math.round(clampedTop)}px`;
}

const ELEMENT_LABELS = {
  headline: "Headline",
  subheadline: "Subheadline",
  category: "Category Tag",
  brandLogo: "Brand Logo",
  circle1: "Circle 1",
  circle2: "Circle 2",
  circle3: "Circle 3",
  image: "Background Image",
};

function selectElement(elId) {
  appState.selectedElement = elId || null;
  renderContextualToolbar();
  if (typeof renderSelectionOverlay === "function") renderSelectionOverlay();
}

function renderContextualToolbar() {
  if (!els.ctxDefaultBar || !els.ctxElementBar || !els.ctxControlsSlot) return;
  const sel = appState.selectedElement;
  if (!sel) {
    els.ctxDefaultBar.classList.remove("hidden");
    els.ctxElementBar.classList.add("hidden");
    return;
  }

  els.ctxDefaultBar.classList.add("hidden");
  els.ctxElementBar.classList.remove("hidden");
  if (els.ctxElBadge) els.ctxElBadge.textContent = ELEMENT_LABELS[sel] || sel.toUpperCase();

  const s = currentSlide();
  const slot = els.ctxControlsSlot;
  slot.innerHTML = "";

  const makeStepper = (label, value, min, max, step, unit, onChange) => {
    const wrap = document.createElement("div");
    wrap.className = "ctx-ctrl-group";
    wrap.innerHTML = `<span>${label}</span><button type="button" class="ctx-btn" data-d="-1">−</button><span class="ctx-val-pill">${value}${unit}</span><button type="button" class="ctx-btn" data-d="1">+</button><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" />`;
    const pill = wrap.querySelector(".ctx-val-pill");
    const range = wrap.querySelector('input[type="range"]');
    const commit = (next) => {
      const clamped = Math.max(min, Math.min(max, Number(next)));
      pill.textContent = `${clamped}${unit}`;
      range.value = String(clamped);
      onChange(clamped);
    };
    wrap.querySelectorAll("button").forEach((b) => {
      b.addEventListener("click", () => commit(Number(range.value) + Number(b.dataset.d) * step));
    });
    range.addEventListener("input", () => commit(range.value));
    return wrap;
  };

  const makeAlignBtns = (currentAlign, onChange) => {
    const wrap = document.createElement("div");
    wrap.className = "ctx-ctrl-group";
    ["left", "center", "right"].forEach((align) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `ctx-btn${(currentAlign || "left") === align ? " active" : ""}`;
      btn.textContent = align[0].toUpperCase() + align.slice(1);
      btn.addEventListener("click", () => onChange(align));
      wrap.appendChild(btn);
    });
    return wrap;
  };

  if (sel === "headline") {
    slot.appendChild(makeStepper("Size", s.headlineSize || 80, 40, 110, 2, "px", (v) => {
      s.headlineSize = v;
      if (els.headlineSize) els.headlineSize.value = String(v);
      updatePreview();
    }));
    slot.appendChild(makeAlignBtns(s.headlineAlign || "left", (align) => {
      s.headlineAlign = align;
      updatePreview();
    }));
    const fitBtn = document.createElement("button");
    fitBtn.type = "button";
    fitBtn.className = `ctx-btn${s.autoFitHeadline !== false ? " active" : ""}`;
    fitBtn.textContent = "Auto-Fit";
    fitBtn.addEventListener("click", () => {
      s.autoFitHeadline = s.autoFitHeadline === false;
      if (els.autoFitHeadline) els.autoFitHeadline.checked = s.autoFitHeadline;
      updatePreview();
    });
    slot.appendChild(fitBtn);
  } else if (sel === "subheadline") {
    slot.appendChild(makeStepper("Size", s.subheadlineSize || 34, 20, 56, 2, "px", (v) => {
      s.subheadlineSize = v;
      updatePreview();
    }));
    slot.appendChild(makeAlignBtns(s.subheadlineAlign || "left", (align) => {
      s.subheadlineAlign = align;
      updatePreview();
    }));
    slot.appendChild(makeStepper("Opacity", s.subheadlineOpacity ?? 85, 20, 100, 5, "%", (v) => {
      s.subheadlineOpacity = v;
      updatePreview();
    }));
  } else if (sel === "category") {
    const C = window.CoverConstants || {};
    slot.appendChild(makeStepper("Size", s.tagFontSize || C.TAG_FONT_SIZE || 34, 20, 64, 2, "px", (v) => {
      s.tagFontSize = v;
      updatePreview();
    }));
    slot.appendChild(makeStepper("Border", s.tagBorderWidth || C.TAG_BORDER_WIDTH || 3, 1, 10, 1, "px", (v) => {
      s.tagBorderWidth = v;
      updatePreview();
    }));
    slot.appendChild(makeStepper("Pad X", s.tagPaddingX || C.TAG_PADDING_X || 26, 12, 64, 2, "px", (v) => {
      s.tagPaddingX = v;
      updatePreview();
    }));
  } else if (sel === "brandLogo") {
    const posWrap = document.createElement("div");
    posWrap.className = "ctx-ctrl-group";
    posWrap.innerHTML = `<span>Corner</span><select><option value="bottom-left">Bottom-Left</option><option value="top-left">Top-Left</option><option value="top-right">Top-Right</option><option value="bottom-right">Bottom-Right</option></select>`;
    const selEl = posWrap.querySelector("select");
    selEl.value = appState.brandPosition || "bottom-left";
    selEl.addEventListener("change", () => {
      appState.brandPosition = selEl.value;
      if (els.brandPosition) els.brandPosition.value = selEl.value;
      updatePreview();
    });
    slot.appendChild(posWrap);
    slot.appendChild(makeStepper("Size", s.brandLogoSize ?? appState.brandLogoSize ?? 52, 20, 200, 4, "px", (v) => {
      appState.brandLogoSize = v;
      s.brandLogoSize = v;
      updatePreview();
    }));
    slot.appendChild(makeStepper("Opacity", s.brandLogoOpacity ?? appState.brandLogoOpacity ?? 100, 10, 100, 5, "%", (v) => {
      appState.brandLogoOpacity = v;
      s.brandLogoOpacity = v;
      updatePreview();
    }));
  } else if (sel === "circle1" || sel === "circle2" || sel === "circle3") {
    const idx = Number(sel.replace("circle", "")) - 1;
    const c = (s.circles && s.circles[idx]) || activeCircle();
    slot.appendChild(makeStepper("Size", c.size || 220, 80, 420, 10, "px", (v) => {
      c.size = v;
      updatePreview();
    }));
    slot.appendChild(makeStepper("Border", c.borderWidth ?? 6, 0, 12, 1, "px", (v) => {
      c.borderWidth = v;
      updatePreview();
    }));
  } else if (sel === "image") {
    slot.appendChild(makeStepper("Zoom", s.imageZoom || 100, 100, 220, 5, "%", (v) => {
      s.imageZoom = v;
      if (els.imageZoom) els.imageZoom.value = String(v);
      updatePreview();
    }));
    slot.appendChild(makeStepper("Scrim", Number.isFinite(Number(s.gradientOpacity)) ? s.gradientOpacity : 100, 0, 100, 5, "%", (v) => {
      s.gradientOpacity = v;
      if (els.gradientOpacity) els.gradientOpacity.value = String(v);
      updatePreview();
    }));
    const enhBtn = document.createElement("button");
    enhBtn.type = "button";
    enhBtn.className = `ctx-btn${s.autoEnhance ? " active" : ""}`;
    enhBtn.textContent = "Enhance";
    enhBtn.addEventListener("click", () => {
      s.autoEnhance = !s.autoEnhance;
      if (els.autoEnhance) els.autoEnhance.checked = s.autoEnhance;
      updatePreview();
    });
    slot.appendChild(enhBtn);
  }
}

function renderTemplateButtons() {
  const s = currentSlide();
  els.templateList.innerHTML = "";
  for (const tpl of appState.templates) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `template-btn ${tpl.id === s.template ? "active" : ""}`;
    btn.innerHTML = `<span class="tpl-name">${tpl.name}</span><span class="tpl-dims">${tpl.width} × ${tpl.height}</span>`;
    btn.addEventListener("click", () => {
      s.template = tpl.id;
      if (tpl.defaultHeadlineSize) {
        s.headlineSize = tpl.defaultHeadlineSize;
        els.headlineSize.value = tpl.defaultHeadlineSize;
      }
      if (tpl.id === "roundup" && !s.headline.includes("luxury")) {
        s.headline = "What just happened in the world of luxury in the last 24 hours?";
        els.headlineInput.value = s.headline;
      }
      renderTemplateButtons();
      updatePreview();
    });
    els.templateList.appendChild(btn);
  }
}

function renderLibraryGrid() {
  const q = (els.libSearchInput.value || "").trim().toLowerCase();
  const items = appState.activeLibraryTab === "flags" ? appState.flags : appState.logos;
  const favSet = new Set(appState.favoriteLibrary);
  const recentOrder = new Map(appState.recentLibrary.map((id, i) => [id, i]));

  const filtered = items
    .filter((item) => !q || item.name.toLowerCase().includes(q) || (item.code || "").toLowerCase().includes(q))
    .sort((a, b) => {
      const fa = favSet.has(a.id) ? 0 : 1;
      const fb = favSet.has(b.id) ? 0 : 1;
      if (fa !== fb) return fa - fb;
      const ra = recentOrder.has(a.id) ? recentOrder.get(a.id) : 9999;
      const rb = recentOrder.has(b.id) ? recentOrder.get(b.id) : 9999;
      return ra - rb;
    })
    .slice(0, 32);

  els.libGrid.innerHTML = "";
  for (const item of filtered) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.draggable = true;
    btn.className = "lib-item";
    const isFav = favSet.has(item.id);
    btn.innerHTML = `<span class="lib-star ${isFav ? "fav" : ""}" title="Favorite">${isFav ? "★" : "☆"}</span><img src="${escapeHtml(item.url)}" alt="" /><span>${escapeHtml(item.name)}</span>`;

    btn.addEventListener("click", (e) => {
      if (e.target.classList.contains("lib-star")) {
        e.stopPropagation();
        if (favSet.has(item.id)) appState.favoriteLibrary = appState.favoriteLibrary.filter((x) => x !== item.id);
        else appState.favoriteLibrary.unshift(item.id);
        fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ favoriteLibrary: appState.favoriteLibrary }) }).catch(() => { });
        renderLibraryGrid();
        return;
      }
      const c = activeCircle();
      c.image = item.url;
      c.show = true;
      if (appState.activeLibraryTab === "logos" && c.style === "photo") c.style = "logo-black";
      appState.recentLibrary = [item.id, ...appState.recentLibrary.filter((x) => x !== item.id)].slice(0, 20);
      fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ recentLibrary: appState.recentLibrary }) }).catch(() => { });
      syncCircleEditor();
      updatePreview();
      renderLibraryGrid();
    });
    btn.addEventListener("dragstart", (e) => e.dataTransfer.setData("application/x-lib-url", item.url));
    els.libGrid.appendChild(btn);
  }
}

function renderHistoryList() {
  const q = (els.historySearchInput?.value || "").trim().toLowerCase();
  const filtered = appState.history.filter(
    (h) => !q || (h.headline || "").toLowerCase().includes(q) || (h.category || "").toLowerCase().includes(q)
  );
  els.historyList.innerHTML = "";
  if (!filtered.length) {
    els.historyList.innerHTML = `<p class="hint">No rendered posts saved yet.</p>`;
    return;
  }
  filtered.slice(0, 20).forEach((h) => {
    const row = document.createElement("div");
    row.className = "history-row";
    row.innerHTML = `<div style="min-width:0;flex:1;">
        <strong>${escapeHtml(h.headline || "Untitled")}</strong>
        <span style="color:var(--muted);font-size:12px;"> (${escapeHtml(h.category || "Post")} · ${escapeHtml((h.createdAt || "").slice(0, 10))})</span>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;">
        <button type="button" class="btn-chip hist-open">Open</button>
        <button type="button" class="btn-chip hist-dup">Duplicate</button>
        <button type="button" class="btn-chip hist-del">Delete</button>
      </div>`;
    row.querySelector(".hist-open").addEventListener("click", () => {
      if (Array.isArray(h.slides) && h.slides.length) {
        appState.slides = JSON.parse(JSON.stringify(h.slides));
        appState.activeSlideIndex = 0;
        syncControlsFromSlide();
        updatePreview();
        setStatus("Opened saved post");
      }
    });
    row.querySelector(".hist-dup").addEventListener("click", () => {
      if (Array.isArray(h.slides) && h.slides.length) {
        appState.slides = JSON.parse(JSON.stringify(h.slides));
        appState.activeSlideIndex = 0;
        syncControlsFromSlide();
        updatePreview();
        setStatus("Duplicated post as new draft");
      }
    });
    row.querySelector(".hist-del").addEventListener("click", async () => {
      const res = await fetch(`/api/history/${encodeURIComponent(h.id)}`, { method: "DELETE" }).then((r) => r.json());
      if (res.success) {
        appState.history = res.data;
        renderHistoryList();
        renderGridPreview();
      }
    });
    els.historyList.appendChild(row);
  });
}

function renderQueueList() {
  const statusFilter = els.queueFilterStatus?.value || "";
  const items = appState.queue.filter((q) => !statusFilter || q.status === statusFilter);
  els.queueList.innerHTML = "";
  if (!items.length) {
    els.queueList.innerHTML = `<p class="hint">Queue is empty. Add a story idea above.</p>`;
    return;
  }
  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "history-row";
    row.innerHTML = `<div style="min-width:0;flex:1;">
        <span class="status-chip status-${escapeHtml(item.status)}">${escapeHtml(item.status)}</span>
        <strong style="margin-left:6px;">${escapeHtml(item.title || "Untitled")}</strong>
        <span style="color:var(--muted);font-size:12px;"> (${escapeHtml(item.category || "News")})</span>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;">
        <button type="button" class="btn-chip q-start">Start post</button>
        <button type="button" class="btn-chip q-posted">Mark posted</button>
        <button type="button" class="btn-chip q-del">Del</button>
      </div>`;
    row.querySelector(".q-start").addEventListener("click", async () => {
      if (item.sourceLink) {
        els.articleUrlInput.value = item.sourceLink;
      } else {
        els.storyBreakdownInput.value = item.title;
      }
      currentSlide().category = String(item.category || "News").toUpperCase();
      els.categoryInput.value = currentSlide().category;
      await fetch(`/api/queue/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Draft" }),
      }).then((r) => r.json()).then((j) => { if (j.success) appState.queue = j.data; });
      renderQueueList();
      updatePreview();
      els.tabBreakdown.click();
      setStatus(`Started "${item.title}"`);
    });
    row.querySelector(".q-posted").addEventListener("click", async () => {
      const res = await fetch(`/api/queue/${encodeURIComponent(item.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Posted" }),
      }).then((r) => r.json());
      if (res.success) { appState.queue = res.data; renderQueueList(); }
    });
    row.querySelector(".q-del").addEventListener("click", async () => {
      const res = await fetch(`/api/queue/${encodeURIComponent(item.id)}`, { method: "DELETE" }).then((r) => r.json());
      if (res.success) { appState.queue = res.data; renderQueueList(); }
    });
    els.queueList.appendChild(row);
  });
}

function renderGridPreview() {
  const showDraft = els.gridDraftToggle?.checked;
  const posts = appState.history.slice(0, showDraft ? 11 : 12);
  els.igGridPreview.innerHTML = "";
  if (showDraft) {
    const cell = document.createElement("div");
    cell.className = "ig-grid-cell";
    cell.innerHTML = `<img src="${escapeHtml(currentSlide().mainImage)}" alt="" /><span class="ig-grid-draft-tag">DRAFT</span>`;
    els.igGridPreview.appendChild(cell);
  }
  posts.forEach((p, idx) => {
    const cell = document.createElement("div");
    cell.className = "ig-grid-cell";
    cell.draggable = true;
    const thumb = p.url || p.slides?.[0]?.mainImage || DEFAULT_MAIN_SVG;
    cell.innerHTML = `<img src="${escapeHtml(thumb)}" alt="${escapeHtml(p.headline || "")}" />`;
    cell.addEventListener("dragstart", (e) => e.dataTransfer.setData("text/grid-idx", String(idx)));
    cell.addEventListener("dragover", (e) => e.preventDefault());
    cell.addEventListener("drop", (e) => {
      e.preventDefault();
      const from = Number(e.dataTransfer.getData("text/grid-idx"));
      if (Number.isInteger(from) && from !== idx) {
        const [moved] = appState.history.splice(from, 1);
        appState.history.splice(idx, 0, moved);
        renderGridPreview();
      }
    });
    els.igGridPreview.appendChild(cell);
  });
}

async function loadContentMix(days = appState.mixDays) {
  appState.mixDays = days;
  try {
    const res = await fetch(`/api/content-mix?days=${days}`).then((r) => r.json());
    if (!res.success) return;
    const { breakdown, warnings, suggestedCategory } = res.data;
    els.mixSuggestedBadge.textContent = `Next suggested: ${suggestedCategory}`;
    els.mixWarnings.innerHTML = warnings.slice(0, 3).map((w) => `<div>⚠ ${escapeHtml(w)}</div>`).join("");
    els.mixBars.innerHTML = breakdown
      .map(
        (b) => `<div class="mix-bar-row">
          <span>${escapeHtml(b.category)}</span>
          <div class="mix-bar-track"><div class="mix-bar-fill" style="width:${Math.min(100, b.actualPct)}%;"></div></div>
          <span>${b.actualPct}% / ${b.targetPct}%</span>
        </div>`
      )
      .join("");
  } catch { }
}

function renderNewsItems(items) {
  els.newsList.innerHTML = "";
  if (!items.length) {
    els.newsList.innerHTML = `<p class="hint">No news items loaded yet. Click Refresh or Daily Brief.</p>`;
    return;
  }
  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "history-row";
    row.innerHTML = `<div style="min-width:0;flex:1;">
        <div><span class="badge" style="font-size:10px;padding:2px 6px;">Source: ${escapeHtml(item.sourceName)}</span> <strong style="margin-left:4px;">${escapeHtml(item.title)}</strong></div>
        <div style="color:var(--muted);font-size:12px;margin-top:2px;">${escapeHtml(item.snippet || "")}</div>
      </div>
      <div style="display:flex;gap:6px;flex-shrink:0;">
        <button type="button" class="btn-chip n-queue">+ Queue</button>
        <button type="button" class="btn-chip n-start">Start post</button>
      </div>`;
    row.querySelector(".n-queue").addEventListener("click", async () => {
      const res = await fetch("/api/queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: item.title, category: item.category, sourceLink: item.link, status: "Idea" }),
      }).then((r) => r.json());
      if (res.success) { appState.queue = res.data; renderQueueList(); setStatus("Added to Queue"); }
    });
    row.querySelector(".n-start").addEventListener("click", () => {
      els.articleUrlInput.value = item.link;
      els.tabBreakdown.click();
      els.fetchArticleBtn.click();
    });
    els.newsList.appendChild(row);
  });
}

function bindDropzone(zone, input, thumb, onLoad) {
  const handleFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const savedUrl = await persistUploadedImage(reader.result);
      if (thumb) { thumb.src = savedUrl; thumb.classList.remove("hidden"); }
      onLoad(savedUrl);
    };
    reader.readAsDataURL(file);
  };
  zone.addEventListener("click", () => input.click());
  zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("drag-over"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("drag-over"));
  zone.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.classList.remove("drag-over");
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleFile(file);
      return;
    }
    const droppedUrl = e.dataTransfer?.getData("application/x-luxury-image") || e.dataTransfer?.getData("text/uri-list") || "";
    if (droppedUrl && (/^(https?:\/\/|data:image\/|\/data\/images\/|\/assets\/)/i.test(droppedUrl.trim()))) {
      const cleanUrl = droppedUrl.trim();
      if (thumb) { thumb.src = cleanUrl; thumb.classList.remove("hidden"); }
      onLoad(cleanUrl);
    }
  });
  input.addEventListener("change", () => handleFile(input.files[0]));
}

function bindDragPosition(el, getOrigin, onMove) {
  let dragging = false, startX = 0, startY = 0, orig = { x: 0, y: 0 };
  el.addEventListener("mousedown", (e) => { e.preventDefault(); e.stopPropagation(); dragging = true; startX = e.clientX; startY = e.clientY; orig = getOrigin(); });
  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const rect = els.previewCanvas.getBoundingClientRect();
    onMove(orig.x + ((e.clientX - startX) / rect.width) * 100, orig.y + ((e.clientY - startY) / rect.height) * 100);
  });
  window.addEventListener("mouseup", () => { dragging = false; });
}

async function init() {
  try {
    const [tplRes, setRes, flagRes, logoRes, histRes, queueRes, readyRes] = await Promise.all([
      fetch("/api/templates").then((r) => r.json()),
      fetch("/api/settings").then((r) => r.json()),
      fetch("/api/flags").then((r) => r.json()),
      fetch("/api/logos").then((r) => r.json()),
      fetch("/api/history").then((r) => r.json()),
      fetch("/api/queue").then((r) => r.json()),
      fetch("/api/ready-posts").then((r) => r.json()).catch(() => ({ success: false })),
    ]);
    if (tplRes.success) appState.templates = tplRes.data;
    if (setRes.success && setRes.data) {
      appState.categoryPresets = setRes.data.categoryPresets || [];
      appState.recentLibrary = setRes.data.recentLibrary || [];
      appState.favoriteLibrary = setRes.data.favoriteLibrary || [];
      if (setRes.data.brandText) {
        appState.brandText = setRes.data.brandText;
        els.brandText.value = appState.brandText;
      }
      if (setRes.data.brandStyle) {
        appState.brandStyle = setRes.data.brandStyle;
        if (els.brandStyle) els.brandStyle.value = appState.brandStyle;
      }
      if (setRes.data.brandPosition) {
        appState.brandPosition = setRes.data.brandPosition;
        if (els.brandPosition) els.brandPosition.value = appState.brandPosition;
      }
    }
    if (flagRes.success) appState.flags = flagRes.data;
    if (logoRes.success) appState.logos = logoRes.data;
    if (histRes.success) appState.history = histRes.data;
    if (queueRes.success) appState.queue = queueRes.data;
    if (readyRes?.success && Array.isArray(readyRes.data)) {
      appState.readyPosts = readyRes.data;
      updateReadyBadge(readyRes.data.length);
    }
  } catch {
    setStatus("Loaded offline defaults");
  }

  renderCategoryPresets();
  if (els.queueCategorySelect) {
    els.queueCategorySelect.innerHTML = appState.categoryPresets.map((p) => `<option value="${escapeHtml(p.tag)}">${escapeHtml(p.tag)}</option>`).join("");
  }
  renderTemplateButtons();
  renderExtractedImagesGrid();
  renderLibraryGrid();
  renderHistoryList();
  renderQueueList();
  renderGridPreview();
  loadContentMix(14);

  // Top builder tabs
  const switchBuilderTab = (tab) => {
    els.tabBreakdown.classList.toggle("active", tab === "breakdown");
    els.tabListicle.classList.toggle("active", tab === "listicle");
    els.tabPaste.classList.toggle("active", tab === "paste");
    els.paneBreakdown.classList.toggle("hidden", tab !== "breakdown");
    els.paneListicle.classList.toggle("hidden", tab !== "listicle");
    els.panePaste.classList.toggle("hidden", tab !== "paste");
  };
  els.tabBreakdown.addEventListener("click", () => switchBuilderTab("breakdown"));
  els.tabListicle.addEventListener("click", () => switchBuilderTab("listicle"));
  els.tabPaste.addEventListener("click", () => switchBuilderTab("paste"));

  const bottomTabs = [
    ["slides", els.bottomTabSlides, els.bottomPaneSlides],
    ["caption", els.bottomTabCaption, els.bottomPaneCaption],
  ];
  const switchBottomTab = (tab) => {
    bottomTabs.forEach(([id, btn, pane]) => {
      if (btn) btn.classList.toggle("active", id === tab);
      if (pane) pane.classList.toggle("hidden", id !== tab);
    });
  };
  bottomTabs.forEach(([id, btn]) => { if (btn) btn.addEventListener("click", () => switchBottomTab(id)); });

  // Queue, History, Mix, News listeners
  els.historySearchInput.addEventListener("input", renderHistoryList);
  els.saveAsTemplateBtn.addEventListener("click", async () => {
    const s = currentSlide();
    await fetch("/api/custom-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: `${s.category || "Custom"} Template`, template: s.template, category: s.category, presetTint: s.presetTint, headlineSize: s.headlineSize }),
    });
    setStatus("Saved layout as template");
  });

  els.queueAddBtn.addEventListener("click", async () => {
    const title = els.queueTitleInput.value.trim();
    if (!title) return setStatus("Enter a story idea title");
    const res = await fetch("/api/queue", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        category: els.queueCategorySelect.value || "News",
        sourceLink: els.queueLinkInput.value.trim(),
        targetDate: els.queueDateInput.value,
        status: "Idea",
      }),
    }).then((r) => r.json());
    if (res.success) {
      appState.queue = res.data;
      els.queueTitleInput.value = "";
      els.queueLinkInput.value = "";
      renderQueueList();
      setStatus("Added to Queue");
    }
  });
  els.queueFilterStatus.addEventListener("change", renderQueueList);
  els.gridDraftToggle.addEventListener("change", renderGridPreview);

  document.querySelectorAll(".mix-days-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".mix-days-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      loadContentMix(Number(btn.dataset.days));
    });
  });

  const fetchNewsUi = async (refresh = false) => {
    setStatus("Loading RSS news...");
    const q = encodeURIComponent(els.newsSearchInput.value.trim());
    const cat = encodeURIComponent(els.newsCategoryFilter.value);
    const res = await fetch(`/api/news?q=${q}&category=${cat}${refresh ? "&refresh=1" : ""}`).then((r) => r.json());
    if (res.success) {
      appState.newsItems = res.data.items;
      renderNewsItems(appState.newsItems);
      setStatus(`Loaded ${appState.newsItems.length} news items`);
    }
  };
  els.refreshNewsBtn.addEventListener("click", () => fetchNewsUi(true));
  els.newsSearchInput.addEventListener("input", () => fetchNewsUi(false));
  els.newsCategoryFilter.addEventListener("change", () => fetchNewsUi(false));
  els.dailyBriefBtn.addEventListener("click", async () => {
    setStatus("Building Daily Brief (Top 10)...");
    const res = await fetch("/api/daily-brief").then((r) => r.json());
    if (res.success) {
      renderNewsItems(res.data.items || []);
      setStatus(`Daily Brief: Top ${res.data.items?.length || 0} (Focus: ${res.data.suggestedCategory})`);
    }
  });

  // Category Presets
  els.categoryPresetSelect.addEventListener("change", () => {
    const preset = appState.categoryPresets.find((p) => p.id === els.categoryPresetSelect.value);
    if (!preset) return;
    const s = currentSlide();
    s.category = preset.tag.toUpperCase();
    s.presetTint = preset.tint;
    s.template = preset.layout;
    els.categoryInput.value = s.category;
    s.circles.forEach((c, idx) => {
      c.show = idx < preset.circles;
      if (preset.logoCircle && idx === 0) c.style = "logo-black";
    });
    syncControlsFromSlide();
    updatePreview();
  });

  els.editPresetsBtn.addEventListener("click", () => els.customPresetDrawer.classList.toggle("hidden"));
  els.saveNewPresetBtn.addEventListener("click", async () => {
    const tag = els.newPresetTag.value.trim();
    if (!tag) return;
    appState.categoryPresets.push({
      id: tag.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      tag,
      tint: els.newPresetTint.value,
      layout: "portrait",
      circles: 1,
    });
    renderCategoryPresets();
    els.newPresetTag.value = "";
    els.customPresetDrawer.classList.add("hidden");
    await fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ categoryPresets: appState.categoryPresets }) }).catch(() => { });
    setStatus(`Saved preset "${tag}"`);
  });

  // Roundup & Versus controls
  document.querySelectorAll(".roundup-period").forEach((btn) => {
    btn.addEventListener("click", () => {
      currentSlide().headline = btn.dataset.text;
      els.headlineInput.value = btn.dataset.text;
      updatePreview();
    });
  });
  els.versusLayout.addEventListener("change", (e) => { currentSlide().versusLayout = e.target.value; updatePreview(); });
  els.versusL1.addEventListener("input", (e) => { currentSlide().versusLabel1 = e.target.value; updatePreview(); });
  els.versusL2.addEventListener("input", (e) => { currentSlide().versusLabel2 = e.target.value; updatePreview(); });
  els.versusSpecsInput.addEventListener("input", (e) => {
    currentSlide().versusSpecs = e.target.value.split(/\r?\n/).filter(Boolean).slice(0, 3).map((line) => {
      const [left, label, right] = line.split("|").map((x) => (x || "").trim());
      return { left, label, right };
    });
    updatePreview();
  });

  // Listicle builder
  els.buildListicleBtn.addEventListener("click", () => {
    const lines = els.listicleItemsInput.value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return setStatus("Add at least 1 listicle item");
    const reverse = els.listicleReverseToggle.checked;
    const baseMain = currentSlide().mainImage;
    const items = lines.map((line, idx) => {
      const [rawTitle, rawSub] = line.split("|");
      return createDefaultSlide({
        type: "listicle-item",
        listNumber: String(idx + 1).padStart(2, "0"),
        headline: (rawTitle || "").trim(),
        subheadline: (rawSub || "").trim(),
        mainImage: baseMain,
      });
    });
    if (reverse) items.reverse();
    appState.slides = [
      createDefaultSlide({ type: "cover", headline: els.listicleCoverTitle.value.trim() || `${lines.length} Iconic Highlights`, mainImage: baseMain }),
      ...items,
      createDefaultSlide({ type: "cta", headline: DEFAULT_CTA_TEXT, mainImage: baseMain }),
    ];
    appState.activeSlideIndex = 0;
    syncControlsFromSlide();
    updatePreview();
    setStatus(`Built ${appState.slides.length}-slide Listicle`);
    generateAndSetCaption({ silent: true });
  });

  // Fact Box & Quote controls
  els.factboxInput.addEventListener("input", (e) => {
    currentSlide().factStats = e.target.value.split(/\r?\n/).filter(Boolean).slice(0, 4).map((l) => {
      const [number, label] = l.split("|").map((x) => (x || "").trim());
      return { number, label };
    });
    updatePreview();
  });
  els.factboxStripToggle.addEventListener("change", (e) => { currentSlide().showFactImageStrip = e.target.checked; updatePreview(); });
  els.quoteTextInput.addEventListener("input", (e) => { currentSlide().headline = e.target.value; updatePreview(); });
  els.quoteAuthorInput.addEventListener("input", (e) => { currentSlide().quoteAuthor = e.target.value; updatePreview(); });
  els.quoteTitleInput.addEventListener("input", (e) => { currentSlide().quoteTitle = e.target.value; updatePreview(); });
  els.quoteBgMode.addEventListener("change", (e) => { currentSlide().quoteBgMode = e.target.value; updatePreview(); });

  // Circle 0/1/2/3 + Library + Drag-to-circle
  document.querySelectorAll(".circle-count-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cnt = Number(btn.dataset.count);
      currentSlide().circles.forEach((c, idx) => { c.show = idx < cnt; });
      syncControlsFromSlide();
      updatePreview();
    });
  });

  els.circleLayoutPreset.addEventListener("change", (e) => {
    const pts = CIRCLE_LAYOUT_PRESETS[e.target.value];
    if (!pts) return;
    currentSlide().circles.forEach((c, idx) => {
      if (pts[idx]) {
        c.show = true;
        c.x = pts[idx].x;
        c.y = pts[idx].y;
        c.size = pts[idx].size;
      } else {
        c.show = false;
      }
    });
    syncControlsFromSlide();
    updatePreview();
  });

  els.swapCirclesBtn.addEventListener("click", () => {
    const cs = currentSlide().circles;
    if (cs.length >= 2) {
      const tmp = cs[0].image;
      cs[0].image = cs[1].image;
      cs[1].image = tmp;
      updatePreview();
    }
  });
  els.circleVsToggle.addEventListener("change", (e) => { currentSlide().showCircleVs = e.target.checked; updatePreview(); });

  [els.tabC1, els.tabC2, els.tabC3].forEach((tab, idx) => {
    tab.addEventListener("click", () => {
      appState.activeCircleIdx = idx;
      [els.tabC1, els.tabC2, els.tabC3].forEach((t, i) => t.classList.toggle("active", i === idx));
      syncCircleEditor();
    });
  });

  els.circleStyleSelect.addEventListener("change", (e) => { activeCircle().style = e.target.value; updatePreview(); });
  els.circleZ.addEventListener("input", (e) => { activeCircle().zIndex = Number(e.target.value); updatePreview(); });
  els.circleShadowToggle.addEventListener("change", (e) => { activeCircle().shadow = e.target.checked; updatePreview(); });
  els.circleWavyToggle.addEventListener("change", (e) => { activeCircle().wavyFlag = e.target.checked; updatePreview(); });
  els.circleSize.addEventListener("input", (e) => { activeCircle().size = Number(e.target.value); syncCircleEditor(); updatePreview(); });
  els.circleBorder.addEventListener("input", (e) => { activeCircle().borderWidth = Number(e.target.value); syncCircleEditor(); updatePreview(); });
  els.circleX.addEventListener("input", (e) => { activeCircle().x = Number(e.target.value); syncCircleEditor(); updatePreview(); });
  els.circleY.addEventListener("input", (e) => { activeCircle().y = Number(e.target.value); syncCircleEditor(); updatePreview(); });

  els.libTabFlags.addEventListener("click", () => {
    appState.activeLibraryTab = "flags";
    els.libTabFlags.classList.add("active");
    els.libTabLogos.classList.remove("active");
    els.uploadLogoBtn.classList.add("hidden");
    renderLibraryGrid();
  });
  els.libTabLogos.addEventListener("click", () => {
    appState.activeLibraryTab = "logos";
    els.libTabLogos.classList.add("active");
    els.libTabFlags.classList.remove("active");
    els.uploadLogoBtn.classList.remove("hidden");
    renderLibraryGrid();
  });
  els.libSearchInput.addEventListener("input", renderLibraryGrid);

  els.uploadLogoBtn.addEventListener("click", () => els.uploadLogoInput.click());
  els.uploadLogoInput.addEventListener("change", () => {
    const file = els.uploadLogoInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await fetch("/api/logos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dataUrl: reader.result, filename: file.name }),
      });
      const json = await res.json();
      if (json.success) {
        const list = await fetch("/api/logos").then((r) => r.json());
        if (list.success) appState.logos = list.data;
        renderLibraryGrid();
        setStatus(`Uploaded logo "${file.name}"`);
      }
    };
    reader.readAsDataURL(file);
  });

  // Drop library item directly onto preview circles
  [els.pvCircle1, els.pvCircle2, els.pvCircle3].forEach((circleEl, idx) => {
    circleEl.addEventListener("dragover", (e) => e.preventDefault());
    circleEl.addEventListener("drop", (e) => {
      e.preventDefault();
      const libUrl = e.dataTransfer.getData("application/x-lib-url");
      if (libUrl) {
        currentSlide().circles[idx].image = libUrl;
        currentSlide().circles[idx].show = true;
        updatePreview();
      }
    });
    circleEl.addEventListener("mousedown", () => selectElement(`circle${idx + 1}`));
    bindDragPosition(circleEl, () => ({ x: currentSlide().circles[idx].x, y: currentSlide().circles[idx].y }), (nx, ny) => {
      if (appState.lockedElements[`circle${idx + 1}`]) return;
      currentSlide().circles[idx].x = Math.round(Math.min(95, Math.max(-20, nx)));
      currentSlide().circles[idx].y = Math.round(Math.min(95, Math.max(-20, ny)));
      if (appState.activeCircleIdx === idx) syncCircleEditor();
      updatePreview();
    });
  });

  // Caption Generator
  const updateCaptionCount = () => {
    els.captionCharCount.textContent = `${els.captionOutput.value.length} / 2200`;
  };
  els.captionOutput.addEventListener("input", updateCaptionCount);

  async function generateAndSetCaption({ silent = false, hook = "" } = {}) {
    if (els.genCaptionBtn) els.genCaptionBtn.disabled = true;
    if (!silent) setStatus("Generating caption...");
    try {
      const credits = [...new Set(appState.slides.map((s) => s.imageCredit).filter(Boolean))];
      const res = await fetch("/api/caption", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slides: appState.slides,
          category: currentSlide().category,
          sourceText: els.storyBreakdownInput.value,
          credits,
          sourceName: appState.articleSource,
          author: appState.articleAuthor,
          includeEmojis: els.captionEmojisToggle.checked,
          ...(hook ? { hook } : {}),
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      els.captionOutput.value = json.data.caption;
      updateCaptionCount();
      if (!silent) setStatus("Caption ready");
    } catch (err) {
      if (!silent) setStatus(`Caption error: ${err.message}`);
    } finally {
      if (els.genCaptionBtn) els.genCaptionBtn.disabled = false;
    }
  }

  els.genCaptionBtn.addEventListener("click", () => generateAndSetCaption({ silent: false }));

  els.copyCaptionBtn.addEventListener("click", async () => {
    await navigator.clipboard.writeText(els.captionOutput.value || "");
    setStatus("Caption copied!");
  });

  // Slide Strip, Copy, Credits, Dropzones, Fetch Article, Render
  els.addSlideBtn.addEventListener("click", () => {
    appState.slides.push(createDefaultSlide({ type: "photo-text", circles: [makeCircle(), makeCircle(), makeCircle()] }));
    appState.activeSlideIndex = appState.slides.length - 1;
    syncControlsFromSlide();
    updatePreview();
  });
  els.addCtaSlideBtn.addEventListener("click", () => {
    appState.slides.push(createDefaultSlide({ type: "cta", headline: DEFAULT_CTA_TEXT, mainImage: currentSlide().mainImage, circles: [makeCircle(), makeCircle(), makeCircle()] }));
    appState.activeSlideIndex = appState.slides.length - 1;
    syncControlsFromSlide();
    updatePreview();
    setStatus("Added CTA slide");
  });
  els.resetSlideLayoutBtn.addEventListener("click", () => {
    const idx = appState.activeSlideIndex;
    const defaultTypes = ["cover", "photo-text", "photo-text", "photo-caption", "photo-caption"];
    currentSlide().type = defaultTypes[idx] || (idx % 2 === 1 ? "photo-text" : "photo-caption");
    syncControlsFromSlide();
    updatePreview();
    setStatus("Reset slide to default layout");
  });
  els.resetAll5Btn.addEventListener("click", () => {
    const defaultTypes = ["cover", "photo-text", "photo-text", "photo-caption", "cta"];
    appState.slides = appState.slides.slice(0, 5).map((s, idx) => ({ ...s, type: defaultTypes[idx] }));
    while (appState.slides.length < 5) {
      const t = defaultTypes[appState.slides.length];
      appState.slides.push(createDefaultSlide({ type: t, headline: t === "cta" ? DEFAULT_CTA_TEXT : "", circles: [makeCircle(), makeCircle(), makeCircle()] }));
    }
    appState.activeSlideIndex = 0;
    syncControlsFromSlide();
    updatePreview();
    setStatus("Reset to 5-slide default layout (with CTA last)");
  });
  els.dupSlideBtn.addEventListener("click", () => {
    appState.slides.splice(appState.activeSlideIndex + 1, 0, JSON.parse(JSON.stringify(currentSlide())));
    appState.activeSlideIndex++;
    syncControlsFromSlide();
    updatePreview();
  });
  els.delSlideBtn.addEventListener("click", () => {
    if (appState.slides.length <= 1) return;
    appState.slides.splice(appState.activeSlideIndex, 1);
    appState.activeSlideIndex = Math.max(0, appState.activeSlideIndex - 1);
    syncControlsFromSlide();
    updatePreview();
  });

  els.slideTypeSelect.addEventListener("change", (e) => { currentSlide().type = e.target.value; syncControlsFromSlide(); updatePreview(); });
  els.categoryInput.addEventListener("input", (e) => { currentSlide().category = e.target.value; updatePreview(); });
  els.resetCategoryPosBtn?.addEventListener("click", () => {
    currentSlide().categoryX = null;
    currentSlide().categoryY = null;
    updatePreview();
    setStatus("Category tag position reset");
  });
  els.resetTagStyleBtn?.addEventListener("click", () => {
    const C = window.CoverConstants || {};
    const s = currentSlide();
    s.categoryX = null;
    s.categoryY = null;
    s.tagFontSize = C.TAG_FONT_SIZE || 34;
    s.tagPaddingX = C.TAG_PADDING_X || 26;
    s.tagPaddingY = C.TAG_PADDING_Y || 14;
    s.tagBorderWidth = C.TAG_BORDER_WIDTH || 3;
    updatePreview();
    setStatus("Tag reset to rulebook defaults");
  });
  els.tagFontSize?.addEventListener("input", (e) => {
    const minF = (window.CoverConstants && window.CoverConstants.TAG_FONT_SIZE) || 34;
    currentSlide().tagFontSize = Math.max(minF, Number(e.target.value));
    updatePreview();
  });
  els.tagPaddingX?.addEventListener("input", (e) => {
    currentSlide().tagPaddingX = Number(e.target.value);
    updatePreview();
  });
  els.tagPaddingY?.addEventListener("input", (e) => {
    currentSlide().tagPaddingY = Number(e.target.value);
    updatePreview();
  });
  els.tagBorderWidth?.addEventListener("input", (e) => {
    const minB = (window.CoverConstants && window.CoverConstants.TAG_BORDER_WIDTH) || 3;
    currentSlide().tagBorderWidth = Math.max(minB, Number(e.target.value));
    updatePreview();
  });
  els.headlineInput.addEventListener("input", (e) => { currentSlide().headline = e.target.value; updatePreview(); });
  els.subheadlineInput.addEventListener("input", (e) => { currentSlide().subheadline = e.target.value; updatePreview(); });
  els.headlineSize.addEventListener("input", (e) => { currentSlide().headlineSize = Number(e.target.value); updatePreview(); });
  els.autoFitToggle.addEventListener("change", (e) => { currentSlide().autoFitHeadline = e.target.checked; updatePreview(); });
  els.bodyTextInput.addEventListener("input", (e) => { currentSlide().bodyText = e.target.value; updatePreview(); });
  els.autoBoldNumbers.addEventListener("change", (e) => { currentSlide().autoBoldNumbers = e.target.checked; updatePreview(); });
  els.ctaPresetSelect.addEventListener("change", (e) => { if (e.target.value !== "custom") { currentSlide().headline = e.target.value; els.ctaTextInput.value = e.target.value; updatePreview(); } });
  els.ctaTextInput.addEventListener("input", (e) => { currentSlide().headline = e.target.value; els.ctaPresetSelect.value = "custom"; updatePreview(); });
  els.ctaTextSize.addEventListener("input", (e) => { currentSlide().ctaTextSize = Number(e.target.value); updatePreview(); });
  els.ctaBottomOffset.addEventListener("input", (e) => { currentSlide().ctaBottomOffset = Number(e.target.value); updatePreview(); });
  els.ctaHandleToggle.addEventListener("change", (e) => { currentSlide().showCtaHandle = e.target.checked; updatePreview(); });
  els.imageCreditInput.addEventListener("input", (e) => { currentSlide().imageCredit = e.target.value; updatePreview(); });
  els.imageCreditPos.addEventListener("change", (e) => { currentSlide().imageCreditPosition = e.target.value; updatePreview(); });
  els.showImageCredit.addEventListener("change", (e) => { currentSlide().showImageCredit = e.target.checked; updatePreview(); });
  els.collagePreset.addEventListener("change", (e) => { currentSlide().collagePreset = e.target.value; updatePreview(); });
  els.collageUploadBtn?.addEventListener("click", () => els.collageFilesInput?.click());
  els.collageFilesInput?.addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (!files.length) return;
    setStatus(`Uploading ${files.length} collage image(s)...`);
    const uploaded = [];
    for (const file of files) {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Failed to read image file"));
        reader.readAsDataURL(file);
      });
      uploaded.push(await persistUploadedImage(dataUrl));
    }
    const existing = Array.isArray(currentSlide().collageImages) ? currentSlide().collageImages : [];
    const nextImages = [0, 1, 2, 3].map((idx) => uploaded[idx] || existing[idx] || DEFAULT_MAIN_SVG);
    currentSlide().collageImages = nextImages;
    e.target.value = "";
    updatePreview();
    setStatus(`Uploaded ${uploaded.length} collage image(s)`);
  });
  els.cutoutBgColor.addEventListener("input", (e) => { currentSlide().cutoutBgColor = e.target.value; updatePreview(); });
  els.imageZoom.addEventListener("input", (e) => { currentSlide().imageZoom = Number(e.target.value); updatePreview(); });
  els.gradientOpacity?.addEventListener("input", (e) => { currentSlide().gradientOpacity = Number(e.target.value); updatePreview(); });
  els.autoTintToggle.addEventListener("change", (e) => { currentSlide().autoTint = e.target.checked; updatePreview(); });
  els.autoEnhanceToggle.addEventListener("change", (e) => { currentSlide().autoEnhance = e.target.checked; updatePreview(); });
  els.safeZoneToggle.addEventListener("change", (e) => { appState.safeZone = e.target.checked; updatePreview(); });
  els.showArrowToggle.addEventListener("change", (e) => { currentSlide().showArrow = e.target.checked; updatePreview(); });
  els.showTornToggle.addEventListener("change", (e) => { currentSlide().showTornEdge = e.target.checked; updatePreview(); });
  els.arrowX.addEventListener("input", (e) => { currentSlide().arrowX = Number(e.target.value); updatePreview(); });
  els.arrowY.addEventListener("input", (e) => { currentSlide().arrowY = Number(e.target.value); updatePreview(); });
  els.arrowRot.addEventListener("input", (e) => { currentSlide().arrowRotation = Number(e.target.value); updatePreview(); });

  els.brandText.addEventListener("input", (e) => { appState.brandText = e.target.value; updatePreview(); });
  els.brandStyle?.addEventListener("change", (e) => { appState.brandStyle = e.target.value; updatePreview(); });
  els.brandPosition.addEventListener("change", (e) => { appState.brandPosition = e.target.value; updatePreview(); });
  els.showSwipe.addEventListener("change", (e) => { appState.showSwipe = e.target.checked; updatePreview(); });
  els.brandLogoBtn.addEventListener("click", () => els.brandLogoInput.click());
  els.brandLogoClear.addEventListener("click", () => { appState.brandLogo = ""; updatePreview(); });
  els.brandLogoInput.addEventListener("change", () => {
    const file = els.brandLogoInput.files[0];
    if (!file) return;
    const r = new FileReader();
    r.onload = async () => { appState.brandLogo = await persistUploadedImage(r.result); updatePreview(); };
    r.readAsDataURL(file);
  });
  els.brandLogoSize?.addEventListener("input", (e) => {
    const v = Number(e.target.value);
    appState.brandLogoSize = v;
    if (currentSlide()) currentSlide().brandLogoSize = v;
    updatePreview();
  });
  els.brandLogoX?.addEventListener("input", (e) => {
    const v = Number(e.target.value);
    appState.brandLogoX = v;
    if (currentSlide()) currentSlide().brandLogoX = v;
    updatePreview();
  });
  els.brandLogoY?.addEventListener("input", (e) => {
    const v = Number(e.target.value);
    appState.brandLogoY = v;
    if (currentSlide()) currentSlide().brandLogoY = v;
    updatePreview();
  });
  els.brandLogoOpacity?.addEventListener("input", (e) => {
    const v = Number(e.target.value);
    appState.brandLogoOpacity = v;
    if (currentSlide()) currentSlide().brandLogoOpacity = v;
    updatePreview();
  });
  els.exportScale?.addEventListener("change", (e) => {
    appState.exportScale = Number(e.target.value) === 3 ? 3 : 2;
    if (els.renderBtn) els.renderBtn.textContent = `Render HQ PNG (${appState.exportScale}x)`;
    updatePreview();
  });

  els.savePresetBtn.addEventListener("click", async () => {
    const payload = {
      brandText: appState.brandText,
      brandLogo: appState.brandLogo,
      brandPosition: appState.brandPosition,
      brandStyle: appState.brandStyle,
      brandLogoSize: appState.brandLogoSize,
      brandLogoX: appState.brandLogoX,
      brandLogoY: appState.brandLogoY,
      brandLogoOpacity: appState.brandLogoOpacity,
      showSwipe: appState.showSwipe,
    };
    localStorage.setItem(PRESET_STORAGE_KEY, JSON.stringify(payload));
    await fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).catch(() => { });
    setStatus("Brand preset saved");
  });
  els.loadPresetBtn.addEventListener("click", () => {
    const raw = localStorage.getItem(PRESET_STORAGE_KEY);
    if (!raw) return setStatus("No saved preset");
    Object.assign(appState, JSON.parse(raw));
    els.brandText.value = appState.brandText;
    if (els.brandStyle) els.brandStyle.value = appState.brandStyle || "classic-sans";
    if (els.brandPosition) els.brandPosition.value = appState.brandPosition || "bottom-left";
    updatePreview();
    setStatus("Brand preset loaded");
  });

  bindDropzone(els.mainDropzone, els.mainFileInput, els.mainThumb, (url) => { currentSlide().mainImage = url; sampleDominantDarkTint(url); updatePreview(); });
  bindDropzone(els.secondaryDropzone, els.secondaryFileInput, els.secondaryThumb, (url) => { currentSlide().secondaryImage = url; updatePreview(); });
  bindDropzone(els.thirdDropzone, els.thirdFileInput, els.thirdThumb, (url) => { currentSlide().thirdImage = url; updatePreview(); });
  bindDropzone(els.activeCircleDropzone, els.activeCircleFileInput, els.activeCircleThumb, (url) => { activeCircle().image = url; activeCircle().show = true; syncCircleEditor(); updatePreview(); });
  els.activeCircleRemoveBtn?.addEventListener("click", () => {
    const c = activeCircle();
    c.image = "";
    c.show = false;
    syncCircleEditor();
    updatePreview();
    setStatus(`Removed Circle ${appState.activeCircleIdx + 1} image`);
  });

  bindDragPosition(els.pvMediaLayer, () => ({ x: currentSlide().imageX, y: currentSlide().imageY }), (nx, ny) => {
    currentSlide().imageX = Math.round(Math.min(100, Math.max(0, nx)));
    currentSlide().imageY = Math.round(Math.min(100, Math.max(0, ny)));
    updatePreview();
  });

  bindDragPosition(els.pvCarouselView, () => ({ x: currentSlide().imageX, y: currentSlide().imageY }), (nx, ny) => {
    currentSlide().imageX = Math.round(Math.min(100, Math.max(0, nx)));
    currentSlide().imageY = Math.round(Math.min(100, Math.max(0, ny)));
    updatePreview();
  });

  bindDragPosition(els.pvArrowSvg, () => ({ x: currentSlide().arrowX ?? 68, y: currentSlide().arrowY ?? 34 }), (nx, ny) => {
    const s = currentSlide();
    s.arrowX = Math.round(Math.min(100, Math.max(0, nx)));
    s.arrowY = Math.round(Math.min(100, Math.max(0, ny)));
    if (els.arrowX) els.arrowX.value = s.arrowX;
    if (els.arrowY) els.arrowY.value = s.arrowY;
    updatePreview();
  });

  const nudgeImage = (dx, dy, e) => {
    const step = e?.shiftKey ? 5 : 1;
    const s = currentSlide();
    s.imageX = Math.round(Math.min(100, Math.max(0, (s.imageX ?? 50) + dx * step)));
    s.imageY = Math.round(Math.min(100, Math.max(0, (s.imageY ?? 50) + dy * step)));
    updatePreview();
  };
  els.imgNudgeUp?.addEventListener("click", (e) => nudgeImage(0, -1, e));
  els.imgNudgeDown?.addEventListener("click", (e) => nudgeImage(0, 1, e));
  els.imgNudgeLeft?.addEventListener("click", (e) => nudgeImage(-1, 0, e));
  els.imgNudgeRight?.addEventListener("click", (e) => nudgeImage(1, 0, e));

  els.pvArrowUp?.addEventListener("mousedown", (e) => e.stopPropagation());
  els.pvArrowDown?.addEventListener("mousedown", (e) => e.stopPropagation());
  els.pvArrowLeft?.addEventListener("mousedown", (e) => e.stopPropagation());
  els.pvArrowRight?.addEventListener("mousedown", (e) => e.stopPropagation());
  els.pvArrowUp?.addEventListener("click", (e) => { e.stopPropagation(); nudgeImage(0, -1, e); });
  els.pvArrowDown?.addEventListener("click", (e) => { e.stopPropagation(); nudgeImage(0, 1, e); });
  els.pvArrowLeft?.addEventListener("click", (e) => { e.stopPropagation(); nudgeImage(-1, 0, e); });
  els.pvArrowRight?.addEventListener("click", (e) => { e.stopPropagation(); nudgeImage(1, 0, e); });

  els.pvRetryBtn?.addEventListener("click", () => {
    coverFrameCache.delete(currentSlide().id);
    updatePreview();
  });

  if (els.pvEditOverlay) {
    let imgDragging = false;
    let imgStartX = 0;
    let imgStartY = 0;
    let imgOrig = { x: 50, y: 35 };

    els.pvEditOverlay.addEventListener("mousedown", (e) => {
      if (e.target.closest(".pv-img-arrow") || e.target.closest("#pv-tag-hitbox") || e.target.closest(".pv-el-hitbox")) return;
      e.preventDefault();
      e.stopPropagation();
      els.pvEditOverlay.focus({ preventScroll: true });
      selectElement("image");
      if (appState.lockedElements.image) return;
      const s = currentSlide();
      imgDragging = true;
      imgStartX = e.clientX;
      imgStartY = e.clientY;
      imgOrig = { x: Number(s.imageX ?? 50), y: Number(s.imageY ?? 35) };
    });

    // Hitbox click & drag in 1080x1350 design space for headline, subheadline, brandLogo, and inner carousel slides
    let elDragging = null;
    const startDesignElDrag = (elId, e) => {
      e.preventDefault();
      e.stopPropagation();
      selectElement(elId);
      if (appState.lockedElements[elId]) return;
      const s = currentSlide();
      const cRect = els.previewCanvas.getBoundingClientRect();
      const tpl = getActiveTemplateObj();
      if (!cRect.width || !cRect.height) return;
      elDragging = {
        elId,
        startX: e.clientX,
        startY: e.clientY,
        scaleX: cRect.width / tpl.width,
        scaleY: cRect.height / tpl.height,
        origX: elId === "brandLogo" ? Number(s.brandLogoX ?? appState.brandLogoX ?? 0)
          : elId === "headline" ? Number(s.headlineX ?? 0)
          : elId === "subheadline" ? Number(s.subheadlineX ?? 0)
          : 0,
        origY: elId === "brandLogo" ? Number(s.brandLogoY ?? appState.brandLogoY ?? 0)
          : elId === "headline" ? Number(s.headlineY ?? 0)
          : elId === "subheadline" ? Number(s.subheadlineY ?? 0)
          : 0,
      };
    };

    [els.pvHeadlineHitbox, els.pvSubheadlineHitbox, els.pvBrandHitbox].forEach((hb) => {
      hb?.addEventListener("mousedown", (e) => {
        if (hb.dataset.el) startDesignElDrag(hb.dataset.el, e);
      });
    });

    els.pvCarouselView?.addEventListener("mousedown", (e) => {
      const targetEl = e.target.closest("[data-el]");
      const elId = targetEl?.dataset?.el || "image";
      if (elId === "headline" || elId === "subheadline") {
        startDesignElDrag(elId, e);
      } else {
        selectElement("image");
      }
    });

    window.addEventListener("mousemove", (e) => {
      if (!elDragging) return;
      const dx = Math.round((e.clientX - elDragging.startX) / elDragging.scaleX);
      const dy = Math.round((e.clientY - elDragging.startY) / elDragging.scaleY);
      const s = currentSlide();
      if (elDragging.elId === "brandLogo") {
        const nx = Math.max(-300, Math.min(300, elDragging.origX + dx));
        const ny = Math.max(-300, Math.min(300, elDragging.origY + dy));
        appState.brandLogoX = nx;
        appState.brandLogoY = ny;
        s.brandLogoX = nx;
        s.brandLogoY = ny;
      } else if (elDragging.elId === "headline") {
        s.headlineX = Math.max(-600, Math.min(600, elDragging.origX + dx));
        s.headlineY = Math.max(-900, Math.min(600, elDragging.origY + dy));
      } else if (elDragging.elId === "subheadline") {
        s.subheadlineX = Math.max(-600, Math.min(600, elDragging.origX + dx));
        s.subheadlineY = Math.max(-900, Math.min(600, elDragging.origY + dy));
      }
      updatePreview();
    });

    window.addEventListener("mouseup", () => {
      elDragging = null;
    });

    window.addEventListener("mousemove", (e) => {
      if (!imgDragging) return;
      const rect = els.previewCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = imgOrig.x + ((e.clientX - imgStartX) / rect.width) * 100;
      const ny = imgOrig.y + ((e.clientY - imgStartY) / rect.height) * 100;
      const s = currentSlide();
      s.imageX = Math.round(Math.min(100, Math.max(0, nx)));
      s.imageY = Math.round(Math.min(100, Math.max(0, ny)));
      updatePreview();
    });

    window.addEventListener("mouseup", () => {
      imgDragging = false;
    });

    els.pvEditOverlay.addEventListener("keydown", (e) => {
      if (e.key === "ArrowUp") { e.preventDefault(); nudgeImage(0, -1, e); }
      else if (e.key === "ArrowDown") { e.preventDefault(); nudgeImage(0, 1, e); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); nudgeImage(-1, 0, e); }
      else if (e.key === "ArrowRight") { e.preventDefault(); nudgeImage(1, 0, e); }
    });
  }
  els.imgPosReset?.addEventListener("click", () => {
    const s = currentSlide();
    s.imageX = 50;
    s.imageY = 50;
    s.imageZoom = 100;
    if (els.imageZoom) els.imageZoom.value = 100;
    updatePreview();
    setStatus("Reset image position & zoom");
  });

  (function bindCategoryTagDrag() {
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let orig = { x: 0, y: 0 };
    let canvasRect = null;
    let tagW = 160;
    let tagH = 36;
    let defaultPos = null;
    let lastSnapId = null;

    const startTagDrag = (e, tagEl) => {
      const s = currentSlide();
      if (s.type !== "cover" || s.template === "roundup" || !window.CategorySnap) return;
      e.preventDefault();
      e.stopPropagation();
      selectElement("category");
      if (appState.lockedElements.category) return;

      canvasRect = els.previewCanvas.getBoundingClientRect();
      const tagRect = tagEl.getBoundingClientRect();
      const tpl = getActiveTemplateObj();
      tagW = tagEl.offsetWidth || 160;
      tagH = tagEl.offsetHeight || 56;

      defaultPos = {
        xPct: (96 / tpl.width) * 100,
        yPct: 76,
      };

      orig = window.CategorySnap.hasSavedCategoryPosition(s)
        ? { x: Number(s.categoryX), y: Number(s.categoryY) }
        : {
            x: ((tagRect.left - canvasRect.left) / canvasRect.width) * 100,
            y: ((tagRect.top - canvasRect.top) / canvasRect.height) * 100,
          };

      dragging = true;
      moved = false;
      lastSnapId = null;
      startX = e.clientX;
      startY = e.clientY;
    };

    els.pvCategory.addEventListener("mousedown", (e) => startTagDrag(e, els.pvCategory));
    els.pvTagHitbox?.addEventListener("mousedown", (e) => startTagDrag(e, els.pvTagHitbox));

    window.addEventListener("mousemove", (e) => {
      if (!dragging || !canvasRect) return;
      const dxPx = e.clientX - startX;
      const dyPx = e.clientY - startY;
      if (!moved && Math.hypot(dxPx, dyPx) < 3) return;
      moved = true;

      const s = currentSlide();
      const tpl = getActiveTemplateObj();
      const nx = orig.x + (dxPx / canvasRect.width) * 100;
      const ny = orig.y + (dyPx / canvasRect.height) * 100;
      const snapped = window.CategorySnap.snapCategoryPosition(nx, ny, tpl, tagW, tagH, defaultPos, 36);

      lastSnapId = snapped.snappedId;
      s.categoryX = snapped.xPct;
      s.categoryY = snapped.yPct;

      els.pvCategory.classList.add("dragging");
      els.pvCategory.classList.toggle("snapped", Boolean(snapped.snappedId));
      els.pvTagHitbox?.classList.add("dragging");
      els.pvTagHitbox?.classList.toggle("snapped", Boolean(snapped.snappedId));
      updatePreview();
      setStatus(snapped.snappedLabel ? `Snapped: ${snapped.snappedLabel}` : "Moving category tag");
    });

    window.addEventListener("mouseup", () => {
      if (!dragging) return;
      dragging = false;
      els.pvCategory.classList.remove("dragging", "snapped");
      els.pvTagHitbox?.classList.remove("dragging", "snapped");
      if (moved) {
        const s = currentSlide();
        if (lastSnapId === "default") {
          s.categoryX = null;
          s.categoryY = null;
          setStatus("Category tag snapped to default position");
        }
        updatePreview();
      }
    });
  })();

  // Story Breakdown + Fetch Article
  let fetchAbortController = null;
  function renderFactCheckChecklist(items) {
    if (!items || !items.length) { els.factCheckBox.classList.add("hidden"); return; }
    els.factCheckList.innerHTML = items.map((item) => `<label class="fact-item"><span><input type="checkbox" ${item.inSource ? "checked" : ""} /> Slide ${item.slideIndex + 1}: <strong>${escapeHtml(item.value)}</strong></span><span class="${item.inSource ? "fact-badge-ok" : "fact-badge-warn"}">${item.inSource ? "✓ In source" : "⚠ Verify"}</span></label>`).join("");
    els.factCheckBox.classList.remove("hidden");
  }

  // Collapsible Sidebar Panels + Collapse/Expand All + Hide Sidebar (H)
  function initCollapsiblePanels() {
    let savedStates = {};
    try { savedStates = JSON.parse(localStorage.getItem(PANEL_STATE_KEY) || "{}"); } catch { }
    const cards = Array.from(els.controlsPanel.querySelectorAll(":scope > .card"));

    cards.forEach((card, idx) => {
      const h2 = card.querySelector("h2");
      if (!h2) return;
      const key = `panel_${idx}_${h2.textContent.trim().toLowerCase().replace(/\W+/g, "_")}`;
      const headerRow = card.querySelector(".card-head-row");
      const titleText = h2.textContent.trim();

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "card-collapse-bar";
      btn.innerHTML = `<span>${escapeHtml(titleText)}</span><span class="card-collapse-chevron">▾</span>`;

      const bodyWrap = document.createElement("div");
      bodyWrap.className = "card-collapse-body";

      if (headerRow) {
        h2.replaceWith(btn);
        while (headerRow.nextSibling) bodyWrap.appendChild(headerRow.nextSibling);
        card.appendChild(bodyWrap);
      } else {
        h2.replaceWith(btn);
        while (btn.nextSibling) bodyWrap.appendChild(btn.nextSibling);
        card.appendChild(bodyWrap);
      }

      if (savedStates[key]) card.classList.add("collapsed");

      btn.addEventListener("click", () => {
        card.classList.toggle("collapsed");
        savedStates[key] = card.classList.contains("collapsed");
        localStorage.setItem(PANEL_STATE_KEY, JSON.stringify(savedStates));
      });
    });

    els.collapseAllBtn.addEventListener("click", () => {
      cards.forEach((c, idx) => {
        c.classList.add("collapsed");
        const k = Object.keys(savedStates)[idx];
      });
      cards.forEach((c, idx) => {
        const label = c.querySelector(".card-collapse-bar span")?.textContent || "";
        savedStates[`panel_${idx}_${label.trim().toLowerCase().replace(/\W+/g, "_")}`] = true;
      });
      localStorage.setItem(PANEL_STATE_KEY, JSON.stringify(savedStates));
    });

    els.expandAllBtn.addEventListener("click", () => {
      cards.forEach((c, idx) => {
        c.classList.remove("collapsed");
        const label = c.querySelector(".card-collapse-bar span")?.textContent || "";
        savedStates[`panel_${idx}_${label.trim().toLowerCase().replace(/\W+/g, "_")}`] = false;
      });
      localStorage.setItem(PANEL_STATE_KEY, JSON.stringify(savedStates));
    });
  }

  function setSidebarHidden(hidden) {
    els.workspace.classList.toggle("sidebar-hidden", hidden);
    els.showSidebarBtn.classList.toggle("hidden", !hidden);
    localStorage.setItem(SIDEBAR_HIDDEN_KEY, hidden ? "1" : "0");
    setTimeout(fitPreviewScale, 20);
  }

  els.hideSidebarBtn.addEventListener("click", () => setSidebarHidden(true));
  els.showSidebarBtn.addEventListener("click", () => setSidebarHidden(false));
  window.addEventListener("keydown", (e) => {
    const tag = (document.activeElement?.tagName || "").toUpperCase();
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.key === "h" || e.key === "H") {
      setSidebarHidden(!els.workspace.classList.contains("sidebar-hidden"));
    }
  });

  if (localStorage.getItem(SIDEBAR_HIDDEN_KEY) === "1") setSidebarHidden(true);
  initCollapsiblePanels();

  els.extractedUploadInput?.addEventListener("change", async () => {
    if (els.extractedUploadInput.files?.length) {
      await handleExtractedFilesUpload(els.extractedUploadInput.files);
      els.extractedUploadInput.value = "";
    }
  });

  // Slide Count Selector (persisted, default 5)
  const savedCount = Number(localStorage.getItem(SLIDE_COUNT_KEY)) || 5;
  els.breakdownSlideCount.value = String(savedCount);
  els.generateBreakdownBtn.textContent = `Generate Carousel (${savedCount} Slides)`;
  els.breakdownSlideCount.addEventListener("change", () => {
    const cnt = Number(els.breakdownSlideCount.value) || 5;
    localStorage.setItem(SLIDE_COUNT_KEY, String(cnt));
    els.generateBreakdownBtn.textContent = `Generate Carousel (${cnt} Slides)`;
  });

  async function runBreakdown(input, images = [], sourceName = "") {
    appState.currentPostId = null;
    appState.hookLab = null;
    const slideCount = Number(els.breakdownSlideCount.value) || 5;
    const articleUrl = els.articleUrlInput?.value?.trim() || "";
    const res = await fetch("/api/story-breakdown", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input, slideCount, articleUrl }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    appState.hookLab = json.data.hookLab || null;
    const baseMain = currentSlide().mainImage;
    appState.slides = json.data.slides.map((s, idx) => {
      const chosenImg = images[idx] || images[0] || null;
      const imgCredit = chosenImg?.credit || "";
      return createDefaultSlide({
        ...s,
        mainImage: chosenImg?.url || baseMain,
        needsImage: images.length > 0 && images.length < 3 && idx >= images.length,
        imageCredit: imgCredit,
        showImageCredit: Boolean(imgCredit),
        sourceCredit: sourceName || appState.articleSource,
        showSourceCredit: appState.showSourceCredit,
      });
    });
    appState.activeSlideIndex = 0;
    syncControlsFromSlide();
    updatePreview();
    if (sourceName || appState.articleSource || appState.articleAuthor) {
      const parts = [
        appState.articleAuthor ? `Author: ${appState.articleAuthor}` : "",
        (sourceName || appState.articleSource) ? `Source: ${sourceName || appState.articleSource}` : "",
      ].filter(Boolean);
      els.sourceLine.textContent = parts.join(" · ");
      els.sourceLine.classList.remove("hidden");
      els.sourceCreditRow.classList.remove("hidden");
    }
    renderFactCheckChecklist(json.data.factCheck);
    const chosenHook = appState.hookLab?.ok ? appState.hookLab.hook : "";
    await generateAndSetCaption({ silent: true, hook: chosenHook });
    if (appState.hookLab?.ok) {
      setStatus(`Generated ${appState.slides.length} slides + caption (Hook Lab: ${appState.hookLab.formula} · ${appState.hookLab.score})`);
    } else if (appState.hookLab?.needsReview) {
      setStatus(`Generated ${appState.slides.length} slides + caption (Hook Lab fallback — needs review)`);
    } else {
      setStatus(`Generated ${appState.slides.length} slides + caption`);
    }
  }

  els.cancelFetchBtn.addEventListener("click", () => {
    if (fetchAbortController) fetchAbortController.abort();
    els.fetchArticleBtn.disabled = false;
    els.cancelFetchBtn.classList.add("hidden");
    els.fetchLoadingRow.classList.add("hidden");
    setStatus("Fetch canceled");
  });

  els.fetchArticleBtn.addEventListener("click", async () => {
    const url = els.articleUrlInput.value.trim();
    if (!url) return setStatus("Paste an article URL first");
    els.fetchErrorBanner.classList.add("hidden");
    els.fetchArticleBtn.disabled = true;
    els.cancelFetchBtn.classList.remove("hidden");
    els.fetchLoadingRow.classList.remove("hidden");
    els.fetchLoadingText.textContent = "Resolving link...";
    fetchAbortController = new AbortController();
    try {
      const res = await fetch("/api/fetch-article", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }), signal: fetchAbortController.signal });
      const json = await res.json();
      if (!json.success) throw Object.assign(new Error(json.error), { reason: json.reason });
      if (json.data.finalUrl) els.articleUrlInput.value = json.data.finalUrl;
      appState.fetchedImages = json.data.images || [];
      appState.articleSource = json.data.source || "";
      appState.articleAuthor = json.data.author || "";
      els.storyBreakdownInput.value = (json.data.title ? `${json.data.title}. ` : "") + json.data.text.slice(0, 2800);
      if (appState.fetchedImages[0]?.url) {
        currentSlide().mainImage = appState.fetchedImages[0].url;
        if (appState.fetchedImages[0].credit) {
          currentSlide().imageCredit = appState.fetchedImages[0].credit;
          currentSlide().showImageCredit = true;
          if (els.imageCreditInput) els.imageCreditInput.value = appState.fetchedImages[0].credit;
          if (els.showImageCredit) els.showImageCredit.checked = true;
        }
        if (els.mainThumb) {
          els.mainThumb.src = appState.fetchedImages[0].url;
          els.mainThumb.classList.remove("hidden");
        }
        sampleDominantDarkTint(appState.fetchedImages[0].url);
      }
      if (els.extractedImagesCard?.classList.contains("collapsed") && appState.fetchedImages.length > 0) {
        els.extractedImagesCard.querySelector(".card-collapse-bar")?.click();
      }
      if (appState.fetchedImages.length > 0) {
        appState.fetchedImages.forEach((img) => { img.licensePending = true; });
      }
      renderExtractedImagesGrid();
      if (appState.fetchedImages.length > 0) {
        runLicenseChecksForExtractedImages(json.data.finalUrl || url);
      }
      if (json.data.source || json.data.author) {
        currentSlide().sourceCredit = json.data.source || "";
        const parts = [
          json.data.author ? `Author: ${json.data.author}` : "",
          json.data.source ? `Source: ${json.data.source}` : "",
        ].filter(Boolean);
        els.sourceLine.textContent = parts.join(" · ");
        els.sourceLine.classList.remove("hidden");
        els.sourceCreditRow.classList.remove("hidden");
      }
      updatePreview();
      setStatus("Article fetched — pick slide count and click Generate Carousel");
    } catch (err) {
      if (err.name === "AbortError") return;
      els.fetchErrorBanner.textContent = `${err.message || "This site blocks reading. Paste the article text instead"}${err.reason ? ` (${err.reason})` : ""}`;
      els.fetchErrorBanner.classList.remove("hidden");
      els.storyBreakdownInput.focus();
      setStatus("Link blocked or unreadable");
    } finally {
      fetchAbortController = null;
      els.fetchArticleBtn.disabled = false;
      els.cancelFetchBtn.classList.add("hidden");
      els.fetchLoadingRow.classList.add("hidden");
    }
  });

  els.sourceCreditToggle?.addEventListener("change", (e) => {
    appState.showSourceCredit = Boolean(e.target.checked);
    appState.slides.forEach((slide) => {
      slide.showSourceCredit = appState.showSourceCredit;
      if (!slide.sourceCredit && appState.articleSource) {
        slide.sourceCredit = appState.articleSource;
      }
    });
    updatePreview();
    setStatus(appState.showSourceCredit ? "Source credit enabled on last slide" : "Source credit hidden");
  });

  els.regenerateSlideBtn?.addEventListener("click", async () => {
    const input = els.storyBreakdownInput.value.trim();
    if (!input) return setStatus("Enter a topic or article first");
    els.regenerateSlideBtn.disabled = true;
    const prevLabel = els.regenerateSlideBtn.textContent;
    els.regenerateSlideBtn.textContent = "Regenerating...";
    setStatus("Regenerating active slide...");
    try {
      const res = await fetch("/api/story-breakdown/regenerate-slide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input,
          slideIndex: appState.activeSlideIndex,
          slide: currentSlide(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success || !json.data?.slide) {
        throw new Error(json.error || "Slide regeneration failed");
      }
      appState.slides[appState.activeSlideIndex] = createDefaultSlide({
        ...currentSlide(),
        ...json.data.slide,
      });
      syncControlsFromSlide();
      updatePreview();
      setStatus(`Regenerated slide ${appState.activeSlideIndex + 1}`);
    } catch (err) {
      setStatus(`Regenerate failed: ${err.message || "Unknown error"}`);
    } finally {
      els.regenerateSlideBtn.disabled = false;
      els.regenerateSlideBtn.textContent = prevLabel;
    }
  });

  els.generateBreakdownBtn.addEventListener("click", async () => {
    const input = els.storyBreakdownInput.value.trim();
    if (!input) return setStatus("Enter a topic or article");
    const cnt = Number(els.breakdownSlideCount.value) || 5;
    els.generateBreakdownBtn.disabled = true;
    els.generateBreakdownBtn.textContent = "Generating slides...";
    setStatus("Generating slides with AI...");
    try {
      await runBreakdown(input, appState.fetchedImages, appState.articleSource);
    } catch (err) {
      setStatus(err.message || "Generation failed");
    } finally {
      els.generateBreakdownBtn.disabled = false;
      els.generateBreakdownBtn.textContent = `Generate Carousel (${cnt} Slides)`;
    }
  });

  els.splitStoryBtn.addEventListener("click", () => {
    appState.currentPostId = null;
    const lines = els.pasteStoryInput.value.split(/\n\s*\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) return setStatus("Paste at least 2 paragraphs");
    const baseMain = currentSlide().mainImage;
    appState.slides = [
      createDefaultSlide({ type: "cover", headline: lines[0], mainImage: baseMain }),
      ...lines.slice(1, -1).map((t) => createDefaultSlide({ type: "text-framed", bodyText: t, mainImage: baseMain })),
      createDefaultSlide({ type: "cta", headline: lines[lines.length - 1], mainImage: baseMain }),
    ];
    appState.activeSlideIndex = 0;
    syncControlsFromSlide();
    updatePreview();
    generateAndSetCaption({ silent: true });
  });

  els.renderBtn.addEventListener("click", async () => {
    const s = currentSlide();
    els.renderBtn.disabled = true;
    els.downloadLink.classList.add("hidden");
    setStatus("Rendering 2x HQ PNG...");
    try {
      const res = await fetch("/api/render", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...s,
          main_image: s.mainImage,
          secondary_image: s.secondaryImage,
          third_image: s.thirdImage,
          brandText: appState.brandText,
          brandLogo: appState.brandLogo,
          brandPosition: appState.brandPosition,
          brandStyle: appState.brandStyle,
          brandLogoSize: s.brandLogoSize ?? appState.brandLogoSize,
          brandLogoX: s.brandLogoX ?? appState.brandLogoX,
          brandLogoY: s.brandLogoY ?? appState.brandLogoY,
          brandLogoOpacity: s.brandLogoOpacity ?? appState.brandLogoOpacity,
          deviceScaleFactor: appState.exportScale || 2,
          showSwipe: appState.showSwipe,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      els.downloadLink.href = json.data.url;
      els.downloadLink.download = json.data.filename;
      els.downloadLink.classList.remove("hidden");
      setStatus(`Rendered ${json.data.width}×${json.data.height}`);

      const histRes = await fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: s.headline,
          category: s.category,
          caption: els.captionOutput.value,
          url: json.data.url,
          slides: appState.slides,
        }),
      }).then((r) => r.json());
      if (histRes.success) { appState.history = histRes.data; renderHistoryList(); renderGridPreview(); loadContentMix(appState.mixDays); }
      await saveToReadyPosts([{ index: 0, type: s.type || "cover", filename: json.data.filename }]);
    } catch (err) {
      setStatus(`Render error: ${err.message}`);
    } finally {
      els.renderBtn.disabled = false;
    }
  });

  let renderedCarouselSlides = [];

  els.zipDownloadLink.addEventListener("click", async () => {
    if (!renderedCarouselSlides.length) return;
    els.zipDownloadLink.disabled = true;
    setStatus(`Downloading ${renderedCarouselSlides.length} PNG slides...`);
    try {
      for (let i = 0; i < renderedCarouselSlides.length; i += 1) {
        const s = renderedCarouselSlides[i];
        const a = document.createElement("a");
        a.href = s.url;
        a.download = s.filename || `slide-${String(i + 1).padStart(2, "0")}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        if (i < renderedCarouselSlides.length - 1) {
          await new Promise((r) => setTimeout(r, 180));
        }
      }
      setStatus(`Downloaded ${renderedCarouselSlides.length} PNG slides`);
    } finally {
      els.zipDownloadLink.disabled = false;
    }
  });

  els.renderCarouselBtn.addEventListener("click", async () => {
    els.renderCarouselBtn.disabled = true;
    els.zipDownloadLink.classList.add("hidden");
    renderedCarouselSlides = [];
    setStatus(`Rendering ${appState.slides.length} slides at 2x...`);
    try {
      const res = await fetch("/api/render-carousel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slides: appState.slides,
          brandText: appState.brandText,
          brandLogo: appState.brandLogo,
          brandPosition: appState.brandPosition,
          brandStyle: appState.brandStyle,
          brandLogoSize: appState.brandLogoSize,
          brandLogoX: appState.brandLogoX,
          brandLogoY: appState.brandLogoY,
          brandLogoOpacity: appState.brandLogoOpacity,
          deviceScaleFactor: appState.exportScale || 2,
        }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.error);
      renderedCarouselSlides = Array.isArray(json.data.slides) ? json.data.slides : [];
      els.zipDownloadLink.textContent = `Download All Slides (${renderedCarouselSlides.length} PNG)`;
      els.zipDownloadLink.classList.remove("hidden");
      setStatus(`Rendered ${renderedCarouselSlides.length} PNG slides`);
      await saveToReadyPosts(
        renderedCarouselSlides.map((s, idx) => ({
          index: idx,
          type: appState.slides[idx]?.type || "slide",
          filename: s.filename,
        }))
      );
    } catch (err) {
      setStatus(`Carousel error: ${err.message}`);
    } finally {
      els.renderCarouselBtn.disabled = false;
    }
  });

  els.ctxDeselectBtn?.addEventListener("click", () => selectElement(null));
  els.pillLockBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const sel = appState.selectedElement;
    if (!sel) return;
    appState.lockedElements[sel] = !appState.lockedElements[sel];
    renderSelectionOverlay();
  });
  els.pillResetBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const sel = appState.selectedElement;
    if (!sel) return;
    const s = currentSlide();
    if (sel === "headline") { s.headlineX = 0; s.headlineY = 0; s.headlineAlign = "left"; }
    else if (sel === "subheadline") { s.subheadlineX = 0; s.subheadlineY = 0; s.subheadlineAlign = "left"; }
    else if (sel === "category") { s.categoryX = null; s.categoryY = null; }
    else if (sel === "brandLogo") { appState.brandLogoX = 0; appState.brandLogoY = 0; s.brandLogoX = 0; s.brandLogoY = 0; }
    else if (sel === "image") { s.imageX = 50; s.imageY = 35; s.imageZoom = 100; }
    else if (sel.startsWith("circle")) {
      const idx = Number(sel.replace("circle", "")) - 1;
      if (s.circles && s.circles[idx]) { s.circles[idx].x = 70; s.circles[idx].y = 4 + idx * 24; }
    }
    updatePreview();
  });
  els.pillAlignBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    els.pillAlignMenu?.classList.toggle("hidden");
    renderSelectionOverlay();
  });
  els.pillAlignMenu?.querySelectorAll("[data-pill-align]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const align = btn.dataset.pillAlign;
      const sel = appState.selectedElement;
      const s = currentSlide();
      if (sel === "headline") s.headlineAlign = align;
      else if (sel === "subheadline") s.subheadlineAlign = align;
      else if (sel === "brandLogo") {
        appState.brandPosition = align === "right" ? "bottom-right" : "bottom-left";
        if (els.brandPosition) els.brandPosition.value = appState.brandPosition;
      } else if (sel === "category") {
        s.categoryX = align === "left" ? 9 : align === "center" ? 42 : 72;
        if (!Number.isFinite(Number(s.categoryY))) s.categoryY = 56;
      }
      els.pillAlignMenu?.classList.add("hidden");
      updatePreview();
    });
  });
  els.pillHideBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    const sel = appState.selectedElement;
    if (!sel) return;
    const s = currentSlide();
    if (sel.startsWith("circle")) {
      const idx = Number(sel.replace("circle", "")) - 1;
      if (s.circles && s.circles[idx]) s.circles[idx].show = false;
    } else if (sel !== "image") {
      appState.hiddenElements[sel] = true;
    }
    selectElement(null);
    updatePreview();
  });
  document.querySelectorAll("[data-select-el]").forEach((btn) => {
    btn.addEventListener("click", () => selectElement(btn.dataset.selectEl));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && appState.selectedElement) {
      selectElement(null);
    }
  });

  window.addEventListener("resize", fitPreviewScale);

  // PeakCut App Shell: Sidebar Navigation, Home News, Settings & Page Mounts
  const SIDEBAR_COLLAPSED_KEY = "luxury_engine_sidebar_collapsed_v1";
  const pageEls = {
    home: $("page-home"),
    studio: $("page-studio"),
    ready: $("page-ready"),
    scheduled: $("page-scheduled"),
    queue: $("page-queue"),
    history: $("page-history"),
    news: $("page-news"),
    settings: $("page-settings"),
  };
  const pageTitles = {
    home: "Home",
    studio: "Studio",
    ready: "Ready To Post",
    scheduled: "Schedule content",
    queue: "Queue",
    history: "History & Grid",
    news: "News & Daily Brief",
    settings: "Settings",
  };

  // Move Queue, History, Grid, Mix, News panes into their dedicated pages
  $("queue-page-mount").appendChild(els.bottomPaneQueue);
  els.bottomPaneQueue.classList.remove("hidden");
  $("history-page-mount").appendChild(els.bottomPaneHistory);
  els.bottomPaneHistory.classList.remove("hidden");
  $("grid-page-mount").appendChild(els.bottomPaneGrid);
  els.bottomPaneGrid.classList.remove("hidden");
  $("mix-page-mount").appendChild(els.bottomPaneMix);
  els.bottomPaneMix.classList.remove("hidden");
  $("news-page-mount").appendChild(els.bottomPaneNews);
  els.bottomPaneNews.classList.remove("hidden");

  function switchAppPage(pageId) {
    Object.entries(pageEls).forEach(([id, el]) => {
      if (el) el.classList.toggle("hidden", id !== pageId);
    });
    document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.page === pageId);
    });
    $("page-heading").textContent = pageTitles[pageId] || "Luxury Engine";
    if (pageId === "studio") setTimeout(fitPreviewScale, 20);
    if (pageId === "ready" || pageId === "scheduled") loadReadyPosts();
    if (pageId === "history") { renderHistoryList(); renderGridPreview(); loadContentMix(appState.mixDays); }
    if (pageId === "queue") renderQueueList();
    if (pageId === "settings") initSettingsPage();
  }

  document.querySelectorAll(".sidebar-nav .nav-item, #sidebar-ai-card").forEach((btn) => {
    btn.addEventListener("click", () => switchAppPage(btn.dataset.page));
  });
  $("home-open-ai-btn").addEventListener("click", () => switchAppPage("settings"));

  const appSidebar = $("app-sidebar");
  $("sidebar-collapse-icon-btn").addEventListener("click", () => {
    appSidebar.classList.toggle("collapsed");
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, appSidebar.classList.contains("collapsed") ? "1" : "0");
    setTimeout(fitPreviewScale, 180);
  });
  if (localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1") appSidebar.classList.add("collapsed");

  // Home Dummy News -> Click card -> Show "Create post" -> Redirect to Studio
  const DUMMY_HOME_NEWS = [
    {
      id: "n1",
      category: "Watches",
      source: "Hodinkee",
      title: "Jacob & Co. Unveils $2.7M Bugatti Tourbillon With Working W16 Automaton",
      summary: "Limited to 18 pieces worldwide, featuring a sapphire crystal case and 16-cylinder miniature engine block.",
      body: "In 2026, Jacob & Co. unveiled a $2.7 million Bugatti Tourbillon timepiece in Geneva. Only 18 pieces will be produced worldwide. The watch houses a working 16-cylinder miniature engine automaton carved from solid sapphire crystal.",
    },
    {
      id: "n2",
      category: "Hotels",
      source: "Luxurious",
      title: "Ranjit Bindra Expands Bastian Hospitality With New Alibag Party-Wellness Hotel",
      summary: "After turning Mumbai and Goa dining into an after-hours ritual, Bastian enters destination hospitality.",
      body: "Ranjit Bindra, founder of Bastian Hospitality, is expanding beyond late-night dining in Mumbai and Goa. After Bastian At The Top and Bastian Riviera, the group is launching a destination party and wellness hotel in Alibag.",
    },
    {
      id: "n3",
      category: "Cars",
      source: "Autocar",
      title: "Ferrari Becomes Most Valuable Formula 1 Team at $9.5 Billion Valuation",
      summary: "Scuderia Ferrari leads the 2026 grid in brand value ahead of Mercedes and Red Bull Racing.",
      body: "In 2026, Ferrari reached a record $9.5 billion valuation as the most valuable Formula 1 team. Scuderia Ferrari's commercial growth and heritage pushed it ahead of every rival on the grid.",
    },
    {
      id: "n4",
      category: "Real Estate",
      source: "Robb Report",
      title: "Historic $85M Malibu Oceanfront Estate Hits Market With Private Helipad",
      summary: "Spanning 14,000 sq ft with 180-degree Pacific views, travertine salon, and 12-car subterranean vault.",
      body: "A landmark $85 million oceanfront estate in Malibu has entered the market. Spanning 14,000 sq ft, the residence includes a private helipad, climate-controlled 12-car subterranean garage, and 180-degree Pacific views.",
    },
  ];

  let selectedHomeNews = null;
  let activeHomeBucket = "";
  const homeNewsGrid = $("home-news-grid");
  const homeCreateBtn = $("home-create-post-btn");
  const homeBucketPills = $("home-bucket-pills");

  function applyCategoryPresetByName(catName) {
    const lower = String(catName || "").toLowerCase();
    const preset = appState.categoryPresets.find(
      (p) => p.tag.toLowerCase() === lower || lower.includes(p.tag.toLowerCase())
    );
    if (preset) {
      currentSlide().category = preset.tag.toUpperCase();
      currentSlide().presetTint = preset.tint;
      currentSlide().template = preset.layout;
      els.categoryInput.value = currentSlide().category;
    } else {
      currentSlide().category = String(catName || "STORY").toUpperCase();
      els.categoryInput.value = currentSlide().category;
    }
  }

  function renderHomeNewsCards(items) {
    homeNewsGrid.innerHTML = "";
    items.slice(0, 12).forEach((item) => {
      const card = document.createElement("div");
      card.className = "home-news-card";
      card.innerHTML = `<span class="badge">${escapeHtml(item.category)} · ${escapeHtml(item.sourceName || item.source || "")}</span>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.snippet || item.summary || "")}</p>
        <button type="button" class="btn btn-primary btn-sm home-card-create-btn">Create post →</button>`;
      card.querySelector(".home-card-create-btn").addEventListener("click", (e) => {
        e.stopPropagation();
        selectedHomeNews = item;
        homeCreateBtn.click();
      });
      card.addEventListener("click", () => {
        selectedHomeNews = item;
        document.querySelectorAll(".home-news-card").forEach((c) => c.classList.remove("selected"));
        card.classList.add("selected");
        homeCreateBtn.classList.remove("hidden");
      });
      homeNewsGrid.appendChild(card);
    });
  }

  function renderHomeBuckets(buckets = ["Watches", "Cars", "FORMULA 1", "Hotels", "Fashion", "Industry", "Celebs", "Jewellery", "Real Estate & Yachts", "Founders", "Trending"]) {
    homeBucketPills.innerHTML = "";
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = `btn-chip ${activeHomeBucket === "" ? "active" : ""}`;
    allBtn.textContent = "All";
    allBtn.addEventListener("click", () => loadHomeNews(""));
    homeBucketPills.appendChild(allBtn);

    buckets.forEach((b) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `btn-chip ${activeHomeBucket === b ? "active" : ""}`;
      btn.textContent = b;
      btn.addEventListener("click", () => loadHomeNews(b));
      homeBucketPills.appendChild(btn);
    });
  }

  function openSettingsTab(stab) {
    switchAppPage("settings");
    document.querySelectorAll(".settings-nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.stab === stab));
    ["ai", "rss", "apps", "storage", "appearance"].forEach((id) => {
      const el = $(`stab-${id}`);
      if (el) el.classList.toggle("hidden", id !== stab);
    });
  }

  function renderHomeEmptyState(hasFeeds) {
    homeNewsGrid.innerHTML = "";
    const empty = document.createElement("div");
    empty.className = "home-news-card";
    empty.style.gridColumn = "1 / -1";
    empty.innerHTML = hasFeeds
      ? `<h3>No articles found</h3><p>No stories matched this filter from your RSS Feeder websites.</p>`
      : `<h3>No RSS Feeder websites added yet</h3>
         <p>Add your custom luxury news websites in Settings → RSS Feeder to see articles here.</p>
         <button type="button" class="btn btn-primary btn-sm" id="home-open-rss-btn">Open RSS Feeder →</button>`;
    homeNewsGrid.appendChild(empty);
    const openBtn = $("home-open-rss-btn");
    if (openBtn) {
      openBtn.addEventListener("click", () => openSettingsTab("rss"));
    }
  }

  async function loadHomeNews(bucket = "") {
    activeHomeBucket = bucket;
    renderHomeBuckets();
    try {
      const res = await fetch(`/api/news?category=${encodeURIComponent(bucket)}`).then((r) => r.json());
      if (res.success && res.data) {
        const items = res.data.items || [];
        const feeds = res.data.feeds || [];
        if (items.length > 0) {
          renderHomeNewsCards(items);
        } else {
          renderHomeEmptyState(feeds.length > 0);
        }
        return;
      }
    } catch { }
    renderHomeEmptyState(false);
  }

  renderHomeBuckets();
  loadHomeNews("");

  homeCreateBtn.addEventListener("click", async () => {
    if (!selectedHomeNews) return;
    applyCategoryPresetByName(selectedHomeNews.category);
    switchAppPage("studio");
    if (selectedHomeNews.link) {
      els.articleUrlInput.value = selectedHomeNews.link;
      els.fetchArticleBtn.click();
    } else {
      els.storyBreakdownInput.value = `${selectedHomeNews.title}. ${selectedHomeNews.body || selectedHomeNews.snippet || ""}`;
      await runBreakdown(els.storyBreakdownInput.value, [], selectedHomeNews.sourceName || selectedHomeNews.source);
    }
  });

  $("home-recap-btn").addEventListener("click", async () => {
    setStatus("Building 24h Roundup Recap...");
    try {
      const res = await fetch("/api/recap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ period: "24h" }) }).then((r) => r.json());
      if (!res.success) throw new Error(res.error);
      const baseMain = currentSlide().mainImage;
      appState.slides = res.data.slides.map((s) => createDefaultSlide({ ...s, mainImage: baseMain }));
      appState.activeSlideIndex = 0;
      syncControlsFromSlide();
      updatePreview();
      switchAppPage("studio");
      setStatus("Loaded 24h Roundup Recap");
    } catch (err) {
      setStatus(`Recap error: ${err.message}`);
    }
  });

  // Load KPI Stats & Settings
  async function refreshHomeStats() {
    try {
      const res = await fetch("/api/stats").then((r) => r.json());
      if (!res.success) return;
      const d = res.data;
      $("kpi-drafts").textContent = d.draftsInProgress;
      $("kpi-today").textContent = d.renderedToday;
      $("kpi-queued").textContent = d.queuedIdeas;
      $("kpi-week").textContent = d.postsThisWeek;
      $("home-ai-banner").classList.toggle("hidden", d.aiReady);
      $("sidebar-ai-status").textContent = `${d.aiProvider} · ${d.aiReady ? d.aiModel : "Not set"}`;
    } catch { }
  }

  function applyAppearance(appearance = {}) {
    document.body.classList.toggle("theme-dark", appearance.theme === "dark");
    document.body.classList.toggle("accent-gold", appearance.accent === "gold");
  }

  // Settings Sub-tabs & Actions
  document.querySelectorAll(".settings-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".settings-nav-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const stab = btn.dataset.stab;
      ["ai", "rss", "apps", "storage", "appearance"].forEach((id) => {
        $(`stab-${id}`).classList.toggle("hidden", id !== stab);
      });
    });
  });

  function renderRssFeederList(feeds = []) {
    const listEl = $("rss-feeder-list");
    if (!listEl) return;
    listEl.innerHTML = "";
    if (!feeds.length) {
      listEl.innerHTML = `<p class="hint">No websites added yet. Paste a luxury website URL above to start pulling articles.</p>`;
      return;
    }
    const catOptions = ["Auto", "Watches", "Cars", "FORMULA 1", "Hotels", "Fashion", "Industry", "Celebs", "Jewellery", "Real Estate & Yachts", "Founders", "Trending"];
    feeds.forEach((feed) => {
      const row = document.createElement("div");
      row.className = "ig-status-card";
      row.style.marginBottom = "0";
      const curCat = feed.category || "Auto";
      const selectOpts = catOptions
        .map((opt) => `<option value="${escapeHtml(opt)}"${opt === curCat ? " selected" : ""}>${opt === "Auto" ? "Auto-detect" : escapeHtml(opt)}</option>`)
        .join("");
      row.innerHTML = `<div style="min-width:0; flex:1;">
          <div class="ig-status-title">${escapeHtml(feed.name || feed.url)} <span class="badge">${curCat === "Auto" ? "Auto-detect" : escapeHtml(curCat)}</span></div>
          <div class="hint" style="margin:2px 0 0; word-break:break-all;">${escapeHtml(feed.url)}</div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex:0 0 auto;">
          <select class="rss-cat-select" aria-label="Feed category" style="width:auto;min-width:130px;padding:6px 10px;font-size:12px;">${selectOpts}</select>
          <button type="button" class="btn btn-secondary btn-sm rss-remove-btn" data-id="${escapeHtml(feed.id)}">Remove</button>
        </div>`;
      row.querySelector(".rss-cat-select").addEventListener("change", async (e) => {
        const statusEl = $("rss-feeder-status");
        const nextCat = e.target.value;
        try {
          const res = await fetch(`/api/rss-feeds/${encodeURIComponent(feed.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ category: nextCat }),
          }).then((r) => r.json());
          if (!res.success) throw new Error(res.error || "Could not update category");
          renderRssFeederList(res.data.feeds || []);
          if (statusEl) statusEl.textContent = `Updated ${feed.name || feed.url} to ${nextCat === "Auto" ? "Auto-detect" : nextCat}`;
          loadHomeNews(activeHomeBucket);
        } catch (err) {
          if (statusEl) statusEl.textContent = `Error: ${err.message}`;
        }
      });
      row.querySelector(".rss-remove-btn").addEventListener("click", async () => {
        const statusEl = $("rss-feeder-status");
        try {
          const res = await fetch(`/api/rss-feeds/${encodeURIComponent(feed.id)}`, { method: "DELETE" }).then((r) => r.json());
          if (!res.success) throw new Error(res.error || "Could not remove feed");
          renderRssFeederList(res.data.feeds || []);
          if (statusEl) statusEl.textContent = `Removed ${feed.name || feed.url}`;
          loadHomeNews(activeHomeBucket);
        } catch (err) {
          if (statusEl) statusEl.textContent = `Error: ${err.message}`;
        }
      });
      listEl.appendChild(row);
    });
  }

  async function loadRssFeederSettings() {
    try {
      const res = await fetch("/api/rss-feeds").then((r) => r.json());
      if (res.success && res.data) {
        renderRssFeederList(res.data.feeds || []);
      }
    } catch {
      // ignore
    }
  }

  if ($("add-rss-btn")) {
    $("add-rss-btn").addEventListener("click", async () => {
      const urlEl = $("set-rss-url");
      const nameEl = $("set-rss-name");
      const catEl = $("set-rss-category");
      const statusEl = $("rss-feeder-status");
      const btn = $("add-rss-btn");
      const url = (urlEl?.value || "").trim();
      if (!url) {
        if (statusEl) statusEl.textContent = "Please enter a website or RSS URL.";
        return;
      }
      btn.disabled = true;
      btn.textContent = "Finding feed...";
      if (statusEl) statusEl.textContent = "Checking website for RSS feed...";
      try {
        const res = await fetch("/api/rss-feeds", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            url,
            name: (nameEl?.value || "").trim(),
            category: catEl?.value || "Industry",
          }),
        }).then((r) => r.json());
        if (!res.success) throw new Error(res.error || "Failed to add website");
        if (urlEl) urlEl.value = "";
        if (nameEl) nameEl.value = "";
        renderRssFeederList(res.data.feeds || []);
        const count = Number(res.data.itemCount || 0);
        if (statusEl) statusEl.textContent = `Added "${res.data.feed?.name || url}" (${count} articles found).`;
        loadHomeNews(activeHomeBucket);
      } catch (err) {
        if (statusEl) statusEl.textContent = `Error: ${err.message}`;
      } finally {
        btn.disabled = false;
        btn.textContent = "Add Website";
      }
    });
  }

  if ($("clear-rss-btn")) {
    $("clear-rss-btn").addEventListener("click", async () => {
      const statusEl = $("rss-feeder-status");
      try {
        const res = await fetch("/api/rss-feeds/clear", { method: "POST" }).then((r) => r.json());
        if (!res.success) throw new Error(res.error || "Could not clear feeds");
        renderRssFeederList([]);
        if (statusEl) statusEl.textContent = "Removed all RSS feeds.";
        loadHomeNews("");
      } catch (err) {
        if (statusEl) statusEl.textContent = `Error: ${err.message}`;
      }
    });
  }

  function updateIgRedirectUri() {
    const publicBase = ($("set-ig-publicurl")?.value || "").trim().replace(/\/+$/, "");
    const base = publicBase || window.location.origin || "http://localhost:3000";
    if ($("ig-callback-url")) $("ig-callback-url").value = `${base}/oauth/instagram/callback`;
  }

  function renderIgConnectionUi(ig = {}) {
    const statusEl = $("ig-connection-status");
    const subEl = $("ig-connection-sub");
    const connectBtn = $("ig-connect-btn");
    const reconnectBtn = $("ig-reconnect-btn");
    const disconnectBtn = $("ig-disconnect-btn");
    if (!statusEl) return;

    const hasCreds = Boolean(ig.canOAuthConnect);
    if (connectBtn) {
      connectBtn.disabled = !hasCreds;
      connectBtn.classList.toggle("hidden", Boolean(ig.connected));
    }
    if (reconnectBtn) reconnectBtn.classList.toggle("hidden", !ig.connected || !hasCreds);
    if (disconnectBtn) disconnectBtn.classList.toggle("hidden", !ig.connected);

    if (ig.connected) {
      const userLabel = ig.username ? `@${ig.username}` : (ig.userId || "Instagram account");
      const expText = ig.expiresInDays !== null && ig.expiresInDays !== undefined
        ? ` - expires in ${ig.expiresInDays} day${ig.expiresInDays === 1 ? "" : "s"}`
        : "";
      statusEl.textContent = `Connected as ${userLabel}${expText}`;
      subEl.textContent = ig.publicBaseUrl
        ? `Ready to publish via ${ig.publicBaseUrl}`
        : "Add an HTTPS Public Base URL below so Meta can fetch rendered images.";
    } else {
      statusEl.textContent = "Not connected";
      subEl.textContent = hasCreds
        ? "App ID & Secret saved — click Connect Instagram to sign in with Meta."
        : "Save your App ID & App Secret (or paste a manual token), then connect.";
    }
  }

  async function initSettingsPage() {
    try {
      const [setRes, storeRes] = await Promise.all([
        fetch("/api/settings").then((r) => r.json()),
        fetch("/api/storage-info").then((r) => r.json()),
      ]);
      if (setRes.success && setRes.data) {
        const s = setRes.data;
        $("set-ai-provider").value = s.aiConfig?.provider || "openrouter";
        $("set-ai-baseurl").value = s.aiConfig?.baseUrl || "https://openrouter.ai/api/v1";
        // Show masked value when a key exists (from settings or .env)
        $("set-ai-key").value = s.aiConfig?.keySaved && s.aiConfig?.apiKey ? s.aiConfig.apiKey : "";
        $("set-ai-model").value = s.aiConfig?.model || "openai/gpt-4o-mini";

        // Show source note below the API key field
        const noteEl = $("ai-key-source-note");
        if (noteEl) {
          if (s.aiConfig?.keySource === "env") {
            noteEl.textContent = "Loaded from .env";
            noteEl.style.display = "";
          } else if (s.aiConfig?.keySource === "settings") {
            noteEl.textContent = "Saved in settings";
            noteEl.style.display = "";
          } else {
            noteEl.style.display = "none";
          }
        }

        // Auto-test on load when a key is available
        if (s.aiConfig?.keySaved) {
          $("ai-test-badge").textContent = "Testing...";
          fetch("/api/ai/test", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              provider: s.aiConfig.provider,
              baseUrl: s.aiConfig.baseUrl,
              model: s.aiConfig.model,
            }),
          })
            .then((r) => r.json())
            .then((testRes) => {
              $("ai-test-badge").textContent = testRes.data?.ok
                ? `✓ Ready (${testRes.data.provider} · ${testRes.data.model})`
                : `✕ ${testRes.data?.message || "Failed"}`;
            })
            .catch(() => {
              $("ai-test-badge").textContent = "✕ Test failed";
            });
        }

        const ig = s.instagram || {};
        $("set-ig-appid").value = ig.appId || "";
        $("set-ig-secret").value = ig.hasSecret ? (ig.secretMasked || "••••") : "";
        if ($("set-ig-publicurl")) $("set-ig-publicurl").value = ig.publicBaseUrl || "";
        if ($("set-ig-userid")) $("set-ig-userid").value = ig.userId || "";
        if ($("set-ig-token")) $("set-ig-token").value = ig.accessToken || "";
        updateIgRedirectUri();
        renderIgConnectionUi(ig);

        const buf = s.buffer || {};
        if ($("set-buffer-key")) $("set-buffer-key").value = buf.hasApiKey ? (buf.apiKey || "••••") : "";
        if ($("buffer-test-badge")) $("buffer-test-badge").textContent = buf.hasApiKey ? "Key saved" : "Not tested";

        const cld = s.cloudinary || {};
        if ($("set-cld-cloudname")) $("set-cld-cloudname").value = cld.cloudName || "";
        if ($("set-cld-preset")) $("set-cld-preset").value = cld.uploadPreset || "";
        if ($("set-cld-key")) $("set-cld-key").value = cld.hasApiKey ? (cld.apiKey || "••••") : "";
        if ($("set-cld-secret")) $("set-cld-secret").value = cld.hasApiSecret ? (cld.apiSecret || "••••") : "";
        if ($("cloudinary-status-badge")) {
          const cldReady = Boolean(cld.cloudName && (cld.uploadPreset || (cld.hasApiKey && cld.hasApiSecret)));
          $("cloudinary-status-badge").textContent = cldReady ? "Configured" : "Not configured";
        }

        $("set-theme").value = s.appearance?.theme || "light";
        $("set-accent").value = s.appearance?.accent || "orange";
        applyAppearance(s.appearance);

        const hl = s.hookLab || {};
        if ($("set-hooklab-enabled")) $("set-hooklab-enabled").checked = Boolean(hl.enabled);
        if ($("set-hooklab-minscore")) $("set-hooklab-minscore").value = String(hl.minScore ?? 70);
        if ($("set-hooklab-mode")) $("set-hooklab-mode").value = hl.mode === "auto-buffer" ? "auto-buffer" : "review";
      }
      if (storeRes.success && storeRes.data) {
        $("storage-path-input").value = storeRes.data.path;
        $("storage-usage-text").textContent = `Luxury Engine uses ${storeRes.data.usedMb} MB in data & outputs.`;
      }
      await loadRssFeederSettings();
    } catch { }
  }

  async function saveAndTestAi() {
    const rawKey = $("set-ai-key").value.trim();
    const aiConfig = {
      provider: $("set-ai-provider").value,
      baseUrl: $("set-ai-baseurl").value.trim(),
      apiKey: rawKey,
      model: $("set-ai-model").value.trim(),
    };
    $("ai-test-badge").textContent = "Testing...";
    try {
      const saveRes = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aiConfig }),
      });
      const saveJson = await saveRes.json();
      if (!saveRes.ok || !saveJson.success) {
        throw new Error(saveJson.error || "Failed to save AI settings");
      }
      if (saveJson.data?.aiConfig) {
        const savedAi = saveJson.data.aiConfig;
        $("set-ai-key").value = savedAi.keySaved && savedAi.apiKey ? savedAi.apiKey : "";
        // Update source note after saving
        const noteEl = $("ai-key-source-note");
        if (noteEl) {
          if (savedAi.keySource === "env") {
            noteEl.textContent = "Loaded from .env";
            noteEl.style.display = "";
          } else if (savedAi.keySource === "settings") {
            noteEl.textContent = "Saved in settings";
            noteEl.style.display = "";
          } else {
            noteEl.style.display = "none";
          }
        }
      }
      const testPayload = {
        provider: aiConfig.provider,
        baseUrl: aiConfig.baseUrl,
        model: aiConfig.model,
        ...(rawKey && !rawKey.startsWith("••••") ? { apiKey: rawKey } : {}),
      };
      const testRes = await fetch("/api/ai/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testPayload),
      }).then((r) => r.json());
      $("ai-test-badge").textContent = testRes.data?.ok ? `✓ Ready (${testRes.data.provider} · ${testRes.data.model})` : `✕ ${testRes.data?.message || "Failed"}`;
      // Startup Preflight Health Check
  let lastPreflightReport = null;

  function renderPreflightModal(report) {
    const listEl = $("preflight-checks-list");
    const subEl = $("preflight-modal-subtitle");
    if (!listEl || !report) return;
    if (subEl) {
      const checkedTime = report.checkedAt ? new Date(report.checkedAt).toLocaleTimeString() : "";
      subEl.textContent = report.errorCount > 0
        ? `${report.errorCount} issue${report.errorCount === 1 ? "" : "s"} found — fix before posting or scheduling (${checkedTime})`
        : report.warnCount > 0
          ? `Ready with ${report.warnCount} optional warning${report.warnCount === 1 ? "" : "s"} (${checkedTime})`
          : `All systems ready (${checkedTime})`;
    }
    listEl.innerHTML = (report.checks || [])
      .map((c) => {
        const tagText = c.status === "ok" ? "OK" : c.status === "warn" ? "WARN" : "BROKEN";
        return `<div class="preflight-check-row is-${escapeHtml(c.status)}">
          <div>
            <div class="preflight-check-title">${escapeHtml(c.label)}</div>
            <div class="preflight-check-detail">${escapeHtml(c.detail)}</div>
          </div>
          <span class="preflight-status-tag ${escapeHtml(c.status)}">${tagText}</span>
        </div>`;
      })
      .join("");
  }

  function openPreflightModal() {
    if (lastPreflightReport) renderPreflightModal(lastPreflightReport);
    $("preflight-modal")?.classList.remove("hidden");
  }

  function closePreflightModal() {
    $("preflight-modal")?.classList.add("hidden");
  }

  async function runPreflightCheck({ openIfIssues = false, forceOpen = false } = {}) {
    const pill = $("preflight-pill");
    if (pill) {
      pill.textContent = "Checking...";
      pill.className = "preflight-pill";
    }
    try {
      const res = await fetch("/api/preflight");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Preflight failed");
      const report = json.data;
      lastPreflightReport = report;
      if (pill) {
        if (report.errorCount > 0) {
          pill.textContent = `${report.errorCount} Issue${report.errorCount === 1 ? "" : "s"}`;
          pill.className = "preflight-pill is-error";
        } else if (report.warnCount > 0) {
          pill.textContent = `Ready (${report.warnCount} Warn)`;
          pill.className = "preflight-pill is-warn";
        } else {
          pill.textContent = "All Systems Ready";
          pill.className = "preflight-pill is-ok";
        }
      }
      renderPreflightModal(report);
      if (forceOpen || (openIfIssues && report.errorCount > 0)) {
        openPreflightModal();
      }
    } catch {
      if (pill) {
        pill.textContent = "Check Failed";
        pill.className = "preflight-pill is-error";
      }
    }
  }

  $("preflight-pill")?.addEventListener("click", () => {
    if (lastPreflightReport) {
      openPreflightModal();
    } else {
      runPreflightCheck({ forceOpen: true });
    }
  });
  $("preflight-modal-close")?.addEventListener("click", closePreflightModal);
  $("preflight-done-btn")?.addEventListener("click", closePreflightModal);
  $("preflight-modal")?.addEventListener("click", (e) => {
    if (e.target?.id === "preflight-modal") closePreflightModal();
  });
  $("preflight-recheck-btn")?.addEventListener("click", () => runPreflightCheck({ forceOpen: true }));
  $("preflight-settings-btn")?.addEventListener("click", () => {
    closePreflightModal();
    switchAppPage("settings");
  });

  runPreflightCheck({ openIfIssues: true });
  refreshHomeStats();
    } catch (err) {
      $("ai-test-badge").textContent = `✕ ${err.message || "Failed"}`;
    }
  }

  $("save-test-ai-btn").addEventListener("click", saveAndTestAi);
  $("test-ai-again-btn").addEventListener("click", saveAndTestAi);
  $("save-hooklab-btn")?.addEventListener("click", async () => {
    try {
      const hookLab = {
        enabled: Boolean($("set-hooklab-enabled")?.checked),
        minScore: Math.max(0, Math.min(100, Number($("set-hooklab-minscore")?.value) || 70)),
        mode: $("set-hooklab-mode")?.value === "auto-buffer" ? "auto-buffer" : "review",
      };
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hookLab }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to save Hook Lab settings");
      showToast(`Hook Lab ${hookLab.enabled ? "enabled" : "disabled"} (min score ${hookLab.minScore})`);
    } catch (err) {
      showToast(err.message || "Failed to save Hook Lab settings", { error: true });
    }
  });
  $("set-ig-publicurl")?.addEventListener("input", updateIgRedirectUri);
  $("copy-ig-callback-btn").addEventListener("click", () => {
    navigator.clipboard.writeText($("ig-callback-url").value);
    setStatus("Callback URL copied");
    showToast("Redirect URI copied");
  });
  $("save-ig-btn").addEventListener("click", async () => {
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instagram: {
            appId: $("set-ig-appid").value.trim(),
            appSecret: $("set-ig-secret").value.trim(),
            publicBaseUrl: $("set-ig-publicurl")?.value.trim() || "",
            userId: $("set-ig-userid")?.value.trim() || "",
            accessToken: $("set-ig-token")?.value.trim() || "",
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Failed to save Instagram settings");
      if (json.data?.instagram) {
        const ig = json.data.instagram;
        $("set-ig-appid").value = ig.appId || "";
        $("set-ig-secret").value = ig.hasSecret ? (ig.secretMasked || "••••") : "";
        if ($("set-ig-token")) $("set-ig-token").value = ig.accessToken || "";
        updateIgRedirectUri();
        renderIgConnectionUi(ig);
      }
      setStatus("Instagram settings saved");
      showToast("Instagram settings saved");
    } catch (err) {
      showToast(err.message || "Failed to save Instagram settings", { error: true });
    }
  });
  $("ig-connect-btn")?.addEventListener("click", () => { window.location.href = "/oauth/instagram/start"; });
  $("ig-reconnect-btn")?.addEventListener("click", () => { window.location.href = "/oauth/instagram/start"; });
  $("ig-disconnect-btn")?.addEventListener("click", async () => {
    const res = await fetch("/api/instagram/disconnect", { method: "POST" }).then((r) => r.json());
    if (res.success) {
      if ($("set-ig-userid")) $("set-ig-userid").value = "";
      if ($("set-ig-token")) $("set-ig-token").value = "";
      if ($("ig-test-badge")) $("ig-test-badge").textContent = "Disconnected";
      renderIgConnectionUi(res.data);
      showToast("Instagram disconnected");
    }
  });
  $("test-ig-btn")?.addEventListener("click", async () => {
    const badge = $("ig-test-badge");
    if (badge) badge.textContent = "Testing...";
    const res = await fetch("/api/instagram/test", { method: "POST" }).then((r) => r.json());
    if (res.success && res.data?.ok) {
      if (badge) badge.textContent = `✓ @${res.data.username || res.data.userId}`;
      initSettingsPage();
      showToast(`Connected as @${res.data.username || res.data.userId}`);
    } else {
      const msg = res.data?.message || res.error || "Connection failed";
      if (badge) badge.textContent = `✕ ${msg}`;
      showToast(msg, { error: true });
    }
  });
  $("save-buffer-btn")?.addEventListener("click", async () => {
    const badge = $("buffer-test-badge");
    const apiKey = $("set-buffer-key")?.value.trim() || "";
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ buffer: { apiKey } }),
    }).then((r) => r.json());
    if (!res.success) {
      showToast(res.error || "Failed to save Buffer key", { error: true });
      return;
    }
    const savedBuf = res.data?.buffer || {};
    if ($("set-buffer-key")) $("set-buffer-key").value = savedBuf.hasApiKey ? (savedBuf.apiKey || "••••") : "";
    if (badge) badge.textContent = savedBuf.hasApiKey ? "Key saved" : "Not set";
    showToast("Buffer API key saved");
  });

  $("test-buffer-btn")?.addEventListener("click", async () => {
    const badge = $("buffer-test-badge");
    if (badge) badge.textContent = "Testing...";
    const res = await fetch("/api/buffer/test", { method: "POST" }).then((r) => r.json());
    if (res.success && res.data?.ok) {
      if (badge) badge.textContent = `✓ ${res.data.message || "Connected"}`;
      showToast(res.data.message || "Buffer connected");
    } else {
      const msg = res.data?.message || res.error || "Buffer connection failed";
      if (badge) badge.textContent = `✕ ${msg}`;
      showToast(msg, { error: true });
    }
  });

  $("save-cloudinary-btn")?.addEventListener("click", async () => {
    const cloudinary = {
      cloudName: $("set-cld-cloudname")?.value.trim() || "",
      uploadPreset: $("set-cld-preset")?.value.trim() || "",
      apiKey: $("set-cld-key")?.value.trim() || "",
      apiSecret: $("set-cld-secret")?.value.trim() || "",
    };
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cloudinary }),
    }).then((r) => r.json());
    if (!res.success) {
      showToast(res.error || "Failed to save Cloudinary settings", { error: true });
      return;
    }
    const saved = res.data?.cloudinary || {};
    if ($("set-cld-key")) $("set-cld-key").value = saved.hasApiKey ? (saved.apiKey || "••••") : "";
    if ($("set-cld-secret")) $("set-cld-secret").value = saved.hasApiSecret ? (saved.apiSecret || "••••") : "";
    const cldReady = Boolean(saved.cloudName && (saved.uploadPreset || (saved.hasApiKey && saved.hasApiSecret)));
    if ($("cloudinary-status-badge")) $("cloudinary-status-badge").textContent = cldReady ? "Configured" : "Not configured";
    showToast("Cloudinary settings saved");
  });

  $("open-storage-btn").addEventListener("click", () => fetch("/api/storage/open", { method: "POST" }));
  $("save-appearance-btn").addEventListener("click", async () => {
    const appearance = { theme: $("set-theme").value, accent: $("set-accent").value };
    applyAppearance(appearance);
    await fetch("/api/settings", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ appearance }) });
    setStatus("Appearance saved");
  });

  // Ready To Post: Save on Render, Grid, Filters, Modal, Actions
  const popupQueue = [];
  let activePopup = null;

  function closeActivePopup(result) {
    if (!activePopup) return;
    const backdrop = $("ig-popup-backdrop");
    if (backdrop) backdrop.classList.add("hidden");
    const resolve = activePopup.resolve;
    activePopup = null;
    resolve(result);
    if (popupQueue.length > 0) {
      const next = popupQueue.shift();
      renderPopup(next);
    }
  }

  function renderPopup(entry) {
    const backdrop = $("ig-popup-backdrop");
    const card = $("ig-popup-card");
    const titleEl = $("ig-popup-title");
    const msgEl = $("ig-popup-message");
    const actionsEl = $("ig-popup-actions");
    if (!backdrop || !card || !titleEl || !msgEl || !actionsEl) {
      entry.resolve(null);
      return;
    }

    activePopup = entry;
    card.classList.toggle("is-error", entry.variant === "error");
    titleEl.textContent = entry.title || "";
    msgEl.textContent = entry.message || "";
    actionsEl.innerHTML = "";

    const actions = Array.isArray(entry.actions) && entry.actions.length
      ? entry.actions
      : [{ label: "OK", value: true, style: "primary" }];

    actions.forEach((act, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `ig-popup-btn${act.style ? ` ${act.style}` : ""}`;
      btn.textContent = act.label;
      btn.addEventListener("click", () => {
        if (typeof act.onClick === "function") act.onClick();
        closeActivePopup(act.value !== undefined ? act.value : act.label);
      });
      actionsEl.appendChild(btn);
      if (idx === 0) setTimeout(() => btn.focus(), 0);
    });

    backdrop.classList.remove("hidden");
  }

  function showPopup(opts = {}) {
    return new Promise((resolve) => {
      const entry = {
        title: opts.title || "",
        message: opts.message || "",
        variant: opts.variant || "default",
        actions: opts.actions || [],
        dismissible: opts.dismissible !== false,
        dismissValue: opts.dismissValue !== undefined ? opts.dismissValue : null,
        resolve,
      };
      if (activePopup) {
        popupQueue.push(entry);
      } else {
        renderPopup(entry);
      }
    });
  }

  function showConfirm({ title = "Confirm", message = "", confirmText = "Delete", cancelText = "Cancel", danger = true } = {}) {
    return showPopup({
      title,
      message,
      dismissValue: false,
      actions: [
        { label: confirmText, value: true, style: danger ? "danger" : "primary" },
        { label: cancelText, value: false, style: "muted" },
      ],
    });
  }

  (function bindPopupDismiss() {
    const backdrop = $("ig-popup-backdrop");
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop && activePopup && activePopup.dismissible) {
          closeActivePopup(activePopup.dismissValue);
        }
      });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && activePopup && activePopup.dismissible) {
        closeActivePopup(activePopup.dismissValue);
      }
    });
  })();

  function showToast(message, options = {}) {
    const actions = [];
    if (options.linkText && typeof options.onLinkClick === "function") {
      actions.push({
        label: options.linkText,
        value: "link",
        style: "primary",
        onClick: options.onLinkClick,
      });
      actions.push({ label: "OK", value: "ok", style: "muted" });
    } else {
      actions.push({ label: "OK", value: "ok", style: options.error ? "danger" : "primary" });
    }

    const title = options.title || (options.error ? "Action failed" : String(message || "Done"));
    const body = options.title || options.error ? String(message || "") : String(options.subtitle || "");

    return showPopup({
      title,
      message: body,
      variant: options.error ? "error" : "default",
      actions,
    });
  }

  function updateReadyBadge(count) {
    const badge = $("ready-count-badge");
    if (badge) badge.textContent = String(count);
    const schedBadge = $("scheduled-count-badge");
    if (schedBadge) {
      const schedCount = (appState.readyPosts || []).filter((p) => p.status === "scheduled" || p.status === "missed").length;
      schedBadge.textContent = String(schedCount);
    }
  }

  async function saveToReadyPosts(renderedFiles) {
    try {
      const cover = appState.slides[0] || currentSlide();
      const payload = {
        id: appState.currentPostId || undefined,
        title: cover?.headline || currentSlide().headline || "Untitled Post",
        category: cover?.category || currentSlide().category || "",
        sourceUrl: els.articleUrlInput?.value?.trim() || "",
        renderedFiles,
        caption: els.captionOutput?.value || "",
        ...(appState.hookLab ? { hookLab: appState.hookLab } : {}),
        ...(appState.hookLab?.needsReview ? { status: "needs-review" } : {}),
        studioState: {
          slides: appState.slides,
          activeSlideIndex: appState.activeSlideIndex,
          brandText: appState.brandText,
          brandLogo: appState.brandLogo,
          brandPosition: appState.brandPosition,
          brandStyle: appState.brandStyle,
          brandLogoSize: appState.brandLogoSize,
          brandLogoX: appState.brandLogoX,
          brandLogoY: appState.brandLogoY,
          brandLogoOpacity: appState.brandLogoOpacity,
          showSwipe: appState.showSwipe,
          articleUrl: els.articleUrlInput?.value?.trim() || "",
          articleSource: appState.articleSource || "",
        },
      };
      const res = await fetch("/api/ready-posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Save failed");
      appState.currentPostId = json.data.id;
      const listRes = await fetch("/api/ready-posts").then((r) => r.json());
      if (listRes.success && Array.isArray(listRes.data)) {
        appState.readyPosts = listRes.data;
        updateReadyBadge(listRes.data.length);
      }
      showToast("Saved to Ready To Post", {
        linkText: "Open →",
        onLinkClick: () => switchAppPage("ready"),
      });
    } catch (err) {
      showToast(`Could not save to Ready To Post: ${err.message}`, { error: true });
    }
  }

  let readyFilterStatus = "all";
  let readyModalPost = null;
  let readyModalSlideIdx = 0;

  function formatRelativeTime(iso) {
    const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso || 0).getTime()) / 1000));
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return new Date(iso).toLocaleDateString();
  }

  function renderReadyModalSlide() {
    if (!readyModalPost) return;
    const slides = readyModalPost.slides || [];
    const total = slides.length || 1;
    readyModalSlideIdx = Math.max(0, Math.min(total - 1, readyModalSlideIdx));
    const current = slides[readyModalSlideIdx];
    const imgEl = $("ready-modal-img");
    if (current) {
      imgEl.src = `/ready-files/${encodeURIComponent(readyModalPost.id)}/${encodeURIComponent(current.file)}?t=${encodeURIComponent(readyModalPost.updatedAt || "")}`;
    } else {
      imgEl.removeAttribute("src");
    }
    $("ready-slide-counter").textContent = `${readyModalSlideIdx + 1} / ${total}`;
  }

  function openReadyModal(post) {
    readyModalPost = post;
    readyModalSlideIdx = 0;
    $("ready-modal-category").textContent = post.category || "POST";
    $("ready-modal-title").textContent = post.title || "Untitled Post";
    $("ready-modal-caption").value = post.caption || "";
    renderReadyModalSlide();
    $("ready-modal").classList.remove("hidden");
  }

  function closeReadyModal() {
    readyModalPost = null;
    $("ready-modal").classList.add("hidden");
  }

  function formatScheduledLabel(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }

  function toLocalDatetimeInput(date) {
    const d = new Date(date);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function getQuickScheduleSlots() {
    const now = new Date();
    const today8 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20, 0, 0, 0);
    if (today8.getTime() <= now.getTime()) today8.setDate(today8.getDate() + 1);
    const tomorrow9 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0, 0);
    const tomorrow8 = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 20, 0, 0, 0);
    return [
      { label: today8.getDate() === now.getDate() ? "Today 8 PM" : "Tomorrow 8 PM", date: today8 },
      { label: "Tomorrow 9 AM", date: tomorrow9 },
      ...(today8.getDate() === now.getDate() ? [{ label: "Tomorrow 8 PM", date: tomorrow8 }] : []),
    ];
  }

  async function publishPostToInstagram(post, triggerBtn) {
    const origText = triggerBtn ? triggerBtn.textContent : "";
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.textContent = "Posting...";
    }
    try {
      const res = await fetch("/api/instagram/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ readyPostId: post.id }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Publish failed");
      appState.readyPosts = appState.readyPosts.map((x) => (x.id === post.id ? json.data : x));
      updateReadyBadge(appState.readyPosts.length);
      renderReadyGrid();
      renderScheduledGrid();
      showToast("Posted to Instagram!");
    } catch (err) {
      await loadReadyPosts();
      showToast(`Instagram error: ${err.message}`, { error: true });
    } finally {
      if (triggerBtn) {
        triggerBtn.disabled = false;
        triggerBtn.textContent = origText;
      }
    }
  }

  function buildSchedulePickerHtml(post) {
    const defaultVal = post.scheduledAt ? toLocalDatetimeInput(post.scheduledAt) : toLocalDatetimeInput(Date.now() + 3600000);
    const slotsHtml = getQuickScheduleSlots()
      .map((s) => `<button type="button" class="btn-chip s-quick" data-iso="${escapeHtml(s.date.toISOString())}">${escapeHtml(s.label)}</button>`)
      .join("");
    return `<div class="schedule-picker-box hidden">
      <div class="preset-row">${slotsHtml}</div>
      <div style="display:flex;gap:6px;align-items:center;">
        <input type="datetime-local" class="s-dt-input" value="${escapeHtml(defaultVal)}" />
        <button type="button" class="btn btn-primary btn-sm s-confirm" style="flex:0 0 auto;">Save</button>
      </div>
    </div>`;
  }

  function wireSchedulePicker(card, post) {
    const box = card.querySelector(".schedule-picker-box");
    const input = card.querySelector(".s-dt-input");
    if (!box || !input) return;

    async function saveSchedule(iso) {
      try {
        const res = await fetch(`/api/ready-posts/${encodeURIComponent(post.id)}/schedule`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scheduledAt: iso }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error(json.error || "Schedule failed");
        appState.readyPosts = appState.readyPosts.map((x) => (x.id === post.id ? json.data : x));
        updateReadyBadge(appState.readyPosts.length);
        renderReadyGrid();
        renderScheduledGrid();
        showToast(`Scheduled for ${formatScheduledLabel(json.data.scheduledAt)}`);
      } catch (err) {
        showToast(`Schedule failed: ${err.message}`, { error: true });
      }
    }

    card.querySelectorAll(".s-quick").forEach((btn) => {
      btn.addEventListener("click", () => saveSchedule(btn.dataset.iso));
    });
    card.querySelector(".s-confirm")?.addEventListener("click", () => {
      const val = input.value;
      if (!val) return showToast("Pick a date and time", { error: true });
      saveSchedule(new Date(val).toISOString());
    });
  }

  function renderReadyGrid() {
    const grid = $("ready-posts-grid");
    const emptyEl = $("ready-empty-state");
    if (!grid || !emptyEl) return;

    const q = ($("ready-search-input")?.value || "").trim().toLowerCase();
    const filtered = (appState.readyPosts || []).filter((p) => {
      if (readyFilterStatus !== "all" && p.status !== readyFilterStatus) return false;
      if (q && !String(p.title || "").toLowerCase().includes(q) && !String(p.category || "").toLowerCase().includes(q)) return false;
      return true;
    });

    grid.innerHTML = "";
    emptyEl.classList.toggle("hidden", filtered.length > 0);
    if (!filtered.length) return;

    filtered.forEach((post) => {
      const card = document.createElement("div");
      card.className = "ready-card";
      const coverFile = post.slides?.[0]?.file || "slide-01.png";
      const thumbUrl = `/ready-files/${encodeURIComponent(post.id)}/${encodeURIComponent(coverFile)}?t=${encodeURIComponent(post.updatedAt || "")}`;
      const slideCount = (post.slides || []).length;
      const schedLabel = post.scheduledAt && (post.status === "scheduled" || post.status === "missed" || post.status === "buffer-scheduled")
        ? ` · ${formatScheduledLabel(post.bufferScheduledAt || post.scheduledAt)}`
        : "";
      const statusText =
        post.status === "buffer-scheduled"
          ? "Scheduled in Buffer"
          : post.status === "needs-review" || post.hookLab?.needsReview
            ? "Needs Review"
            : (post.status || "ready");
      const hookLabHtml = post.hookLab?.ok
        ? `<div class="ready-hooklab-meta" style="font-size:12px;color:var(--color-muted,#9ca3af);margin:4px 0 6px;padding:6px 8px;border-radius:6px;background:rgba(255,255,255,0.04);">
            <strong>Hook Lab:</strong> ${escapeHtml(post.hookLab.formula || "Hook")} · <strong>${escapeHtml(String(post.hookLab.score ?? ""))}</strong>/100<br/>
            <span>"${escapeHtml(post.hookLab.hook || "")}"</span>
           </div>`
        : post.hookLab?.needsReview
          ? `<div class="ready-hooklab-meta" style="font-size:12px;color:#f59e0b;margin:4px 0 6px;">Hook Lab fallback · Needs review (${escapeHtml(post.hookLab.reason || "below minimum score")})</div>`
          : "";
      const errorHtml = post.lastError
        ? `<div class="ready-error-banner">${escapeHtml(post.lastError)}</div>`
        : "";
      const permalinkHtml = post.permalink
        ? `<a class="btn-chip" href="${escapeHtml(post.permalink)}" target="_blank" rel="noopener">View on IG</a>`
        : "";

      card.innerHTML = `
        <div class="ready-card-thumb-wrap">
          <img src="${thumbUrl}" loading="lazy" alt="${escapeHtml(post.title)}" />
          <span class="ready-slide-count-pill">${slideCount} ${slideCount === 1 ? "slide" : "slides"}</span>
        </div>
        <div class="ready-card-body">
          <div class="ready-card-meta">
            <span class="badge">${escapeHtml(post.category || "LUXURY")}</span>
            <span class="ready-status-pill ${escapeHtml(post.status || "ready")}">${escapeHtml(statusText)}${escapeHtml(schedLabel)}</span>
          </div>
          <h3 class="ready-card-title">${escapeHtml(post.title)}</h3>
          <div class="ready-card-time">${escapeHtml(formatRelativeTime(post.updatedAt || post.createdAt))}</div>
          ${hookLabHtml}
          ${errorHtml}
          <p class="ready-card-caption">${escapeHtml(post.caption || "No caption yet.")}</p>
          <div class="ready-card-actions">
            <button type="button" class="btn btn-primary btn-sm r-ig-publish" ${post.status === "publishing" ? "disabled" : ""}>${post.status === "publishing" ? "Posting..." : "Post to Instagram"}</button>
            <button type="button" class="btn btn-secondary btn-sm r-buffer">Post to Buffer</button>
            <button type="button" class="btn btn-secondary btn-sm r-schedule">Schedule</button>
            <a class="btn-chip" href="/api/ready-posts/${encodeURIComponent(post.id)}/download">Download ZIP</a>
            <button type="button" class="btn-chip r-copy">Copy caption</button>
            <button type="button" class="btn-chip r-studio">Open in Studio</button>
            <button type="button" class="btn-chip r-queue">Move to Queue</button>
            <button type="button" class="btn-chip r-posted">Mark as Posted</button>
            ${permalinkHtml}
            <button type="button" class="btn-chip r-delete">Delete</button>
          </div>
          ${buildSchedulePickerHtml(post)}
        </div>`;

      card.querySelector(".ready-card-thumb-wrap").addEventListener("click", () => openReadyModal(post));
      const igBtn = card.querySelector(".r-ig-publish");
      igBtn.addEventListener("click", () => publishPostToInstagram(post, igBtn));
      card.querySelector(".r-buffer").addEventListener("click", () => openBufferModal(post));
      card.querySelector(".r-schedule").addEventListener("click", () => {
        card.querySelector(".schedule-picker-box")?.classList.toggle("hidden");
      });
      wireSchedulePicker(card, post);

      card.querySelector(".r-copy").addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(post.caption || "");
          showToast("Caption copied");
        } catch {
          showToast("Could not copy caption", { error: true });
        }
      });

      card.querySelector(".r-studio").addEventListener("click", () => {
        if (post.studioState && Array.isArray(post.studioState.slides)) {
          appState.slides = post.studioState.slides.map((s) => createDefaultSlide(s));
          appState.activeSlideIndex = Number(post.studioState.activeSlideIndex) || 0;
          if (post.studioState.brandText) appState.brandText = post.studioState.brandText;
          if (post.studioState.brandLogo !== undefined) appState.brandLogo = post.studioState.brandLogo;
          if (post.studioState.brandPosition) { appState.brandPosition = post.studioState.brandPosition; if (els.brandPosition) els.brandPosition.value = appState.brandPosition; }
          if (post.studioState.brandStyle) { appState.brandStyle = post.studioState.brandStyle; if (els.brandStyle) els.brandStyle.value = appState.brandStyle; }
          if (post.studioState.brandLogoSize !== undefined) appState.brandLogoSize = post.studioState.brandLogoSize;
          if (post.studioState.brandLogoX !== undefined) appState.brandLogoX = post.studioState.brandLogoX;
          if (post.studioState.brandLogoY !== undefined) appState.brandLogoY = post.studioState.brandLogoY;
          if (post.studioState.brandLogoOpacity !== undefined) appState.brandLogoOpacity = post.studioState.brandLogoOpacity;
          if (post.studioState.showSwipe !== undefined) appState.showSwipe = post.studioState.showSwipe;
          if (post.studioState.articleUrl !== undefined && els.articleUrlInput) els.articleUrlInput.value = post.studioState.articleUrl;
          appState.articleSource = post.studioState.articleSource || "";
        }
        if (els.captionOutput) els.captionOutput.value = post.caption || "";
        appState.currentPostId = post.id;
        syncControlsFromSlide();
        updatePreview();
        switchAppPage("studio");
        setStatus(`Loaded "${post.title}" in Studio`);
      });

      card.querySelector(".r-queue").addEventListener("click", async () => {
        try {
          const qRes = await fetch("/api/queue", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: post.title,
              category: post.category || "News",
              sourceLink: post.sourceUrl || "",
              status: "Ready",
              notes: post.caption || "",
            }),
          }).then((r) => r.json());
          if (qRes.success) {
            appState.queue = qRes.data;
            renderQueueList();
          }
          const pRes = await fetch(`/api/ready-posts/${encodeURIComponent(post.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "queued" }),
          }).then((r) => r.json());
          if (pRes.success) {
            appState.readyPosts = appState.readyPosts.map((x) => (x.id === post.id ? pRes.data : x));
            renderReadyGrid();
            showToast("Moved to Queue");
          }
        } catch (err) {
          showToast(`Queue failed: ${err.message}`, { error: true });
        }
      });

      card.querySelector(".r-posted").addEventListener("click", async () => {
        try {
          const pRes = await fetch(`/api/ready-posts/${encodeURIComponent(post.id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: "posted" }),
          }).then((r) => r.json());
          if (pRes.success) {
            appState.readyPosts = appState.readyPosts.map((x) => (x.id === post.id ? pRes.data : x));
            renderReadyGrid();
            showToast("Marked as Posted");
          }
        } catch (err) {
          showToast(`Update failed: ${err.message}`, { error: true });
        }
      });

      card.querySelector(".r-delete").addEventListener("click", async () => {
        const confirmed = await showConfirm({
          title: "Delete post?",
          message: `Are you sure you want to delete "${post.title}" and its rendered slides?`,
          confirmText: "Delete",
          cancelText: "Cancel",
          danger: true,
        });
        if (!confirmed) return;
        try {
          const dRes = await fetch(`/api/ready-posts/${encodeURIComponent(post.id)}`, { method: "DELETE" }).then((r) => r.json());
          if (!dRes.success) throw new Error(dRes.error || "Delete failed");
          appState.readyPosts = appState.readyPosts.filter((x) => x.id !== post.id);
          if (appState.currentPostId === post.id) appState.currentPostId = null;
          updateReadyBadge(appState.readyPosts.length);
          renderReadyGrid();
          showToast("Post deleted");
        } catch (err) {
          showToast(`Delete failed: ${err.message}`, { error: true });
        }
      });

      grid.appendChild(card);
    });
  }

  function renderScheduledGrid() {
    const grid = $("scheduled-posts-grid");
    const emptyEl = $("scheduled-empty-state");
    if (!grid || !emptyEl) return;

    const scheduled = (appState.readyPosts || [])
      .filter((p) => p.status === "scheduled" || p.status === "missed" || p.status === "publishing")
      .sort((a, b) => new Date(a.scheduledAt || 0).getTime() - new Date(b.scheduledAt || 0).getTime());

    grid.innerHTML = "";
    emptyEl.classList.toggle("hidden", scheduled.length > 0);
    if (!scheduled.length) return;

    scheduled.forEach((post) => {
      const card = document.createElement("div");
      card.className = "ready-card";
      const coverFile = post.slides?.[0]?.file || "slide-01.png";
      const thumbUrl = `/ready-files/${encodeURIComponent(post.id)}/${encodeURIComponent(coverFile)}?t=${encodeURIComponent(post.updatedAt || "")}`;
      const slideCount = (post.slides || []).length;
      const errorHtml = post.lastError
        ? `<div class="ready-error-banner">${escapeHtml(post.lastError)}</div>`
        : "";

      card.innerHTML = `
        <div class="ready-card-thumb-wrap">
          <img src="${thumbUrl}" loading="lazy" alt="${escapeHtml(post.title)}" />
          <span class="ready-slide-count-pill">${slideCount} ${slideCount === 1 ? "slide" : "slides"}</span>
        </div>
        <div class="ready-card-body">
          <div class="ready-card-meta">
            <span class="badge">${escapeHtml(post.category || "LUXURY")}</span>
            <span class="ready-status-pill ${escapeHtml(post.status)}">${escapeHtml(post.status)} · ${escapeHtml(formatScheduledLabel(post.scheduledAt))}</span>
          </div>
          <h3 class="ready-card-title">${escapeHtml(post.title)}</h3>
          ${errorHtml}
          <p class="ready-card-caption">${escapeHtml(post.caption || "No caption yet.")}</p>
          <div class="ready-card-actions">
            <button type="button" class="btn btn-primary btn-sm s-post-now" ${post.status === "publishing" ? "disabled" : ""}>${post.status === "publishing" ? "Posting..." : "Post Now"}</button>
            <button type="button" class="btn btn-secondary btn-sm s-resched">Reschedule</button>
            <button type="button" class="btn-chip s-cancel">Cancel Schedule</button>
          </div>
          ${buildSchedulePickerHtml(post)}
        </div>`;

      card.querySelector(".ready-card-thumb-wrap").addEventListener("click", () => openReadyModal(post));
      const postNowBtn = card.querySelector(".s-post-now");
      postNowBtn.addEventListener("click", () => publishPostToInstagram(post, postNowBtn));
      card.querySelector(".s-resched").addEventListener("click", () => {
        card.querySelector(".schedule-picker-box")?.classList.toggle("hidden");
      });
      card.querySelector(".s-cancel").addEventListener("click", async () => {
        try {
          const res = await fetch(`/api/ready-posts/${encodeURIComponent(post.id)}/unschedule`, { method: "POST" }).then((r) => r.json());
          if (!res.success) throw new Error(res.error || "Cancel failed");
          appState.readyPosts = appState.readyPosts.map((x) => (x.id === post.id ? res.data : x));
          updateReadyBadge(appState.readyPosts.length);
          renderReadyGrid();
          renderScheduledGrid();
          showToast("Schedule cancelled");
        } catch (err) {
          showToast(`Cancel failed: ${err.message}`, { error: true });
        }
      });
      wireSchedulePicker(card, post);
      grid.appendChild(card);
    });
  }

  async function loadReadyPosts() {
    const skel = $("ready-loading-skeleton");
    const grid = $("ready-posts-grid");
    const emptyEl = $("ready-empty-state");
    if (skel) skel.classList.remove("hidden");
    if (grid) grid.innerHTML = "";
    if (emptyEl) emptyEl.classList.add("hidden");
    try {
      const res = await fetch("/api/ready-posts").then((r) => r.json());
      if (res.success && Array.isArray(res.data)) {
        appState.readyPosts = res.data;
        updateReadyBadge(res.data.length);
      }
    } catch {
      showToast("Could not load Ready To Post", { error: true });
    } finally {
      if (skel) skel.classList.add("hidden");
      renderReadyGrid();
      renderScheduledGrid();
    }
  }

  document.querySelectorAll("#ready-filter-pills .btn-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      readyFilterStatus = btn.dataset.status || "all";
      document.querySelectorAll("#ready-filter-pills .btn-chip").forEach((b) => b.classList.toggle("active", b === btn));
      renderReadyGrid();
    });
  });
  $("ready-search-input")?.addEventListener("input", renderReadyGrid);
  let bufferModalPost = null;
  let bufferCalYear = 2026;
  let bufferCalMonth = 0;

  function getKolkataNowParts() {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value || "00";
    return {
      date: `${get("year")}-${get("month")}-${get("day")}`,
      time: `${get("hour")}:${get("minute")}`,
    };
  }

  function getDefaultKolkataDateTime() {
    const future = new Date(Date.now() + 60 * 60 * 1000);
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(future);
    const get = (t) => parts.find((p) => p.type === t)?.value || "00";
    return {
      date: `${get("year")}-${get("month")}-${get("day")}`,
      time: `${get("hour")}:${get("minute")}`,
    };
  }

  function format12HourTime(hhmm) {
    const [hRaw, mRaw] = String(hhmm || "00:00").split(":").map(Number);
    const h = Number.isFinite(hRaw) ? hRaw : 0;
    const m = Number.isFinite(mRaw) ? mRaw : 0;
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = h % 12 || 12;
    return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
  }

  function populateBufferTimeSlots() {
    const sel = $("buffer-time-slot-select");
    if (!sel || sel.options.length > 0) return;
    const opts = [`<option value="">Custom time</option>`];
    for (let h = 0; h < 24; h += 1) {
      for (let m = 0; m < 60; m += 15) {
        const val = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
        opts.push(`<option value="${val}">${format12HourTime(val)}</option>`);
      }
    }
    sel.innerHTML = opts.join("");
  }

  function updateBufferCaptionMeta() {
    const text = $("buffer-caption-input")?.value || "";
    const charEl = $("buffer-char-count");
    const hashEl = $("buffer-hashtag-count");
    if (charEl) {
      charEl.textContent = `${text.length.toLocaleString()} / 2,200`;
      charEl.classList.toggle("is-over", text.length > 2200);
    }
    if (hashEl) {
      const tags = (text.match(/#[A-Za-z0-9_]+/g) || []).length;
      const remaining = 30 - tags;
      hashEl.textContent = remaining >= 0 ? `# Remaining: ${remaining}` : `# Over limit by ${Math.abs(remaining)}`;
      hashEl.classList.toggle("is-over", remaining < 0);
    }
  }

  function isKolkataDateTimeInPast(dateVal, timeVal) {
    if (!dateVal || !timeVal) return false;
    const ms = Date.parse(`${dateVal}T${timeVal}:00+05:30`);
    return Number.isFinite(ms) && ms <= Date.now();
  }

  function updateBufferScheduleSummary() {
    const dateVal = $("buffer-date-input")?.value || "";
    const timeVal = $("buffer-time-input")?.value || "";
    const sumEl = $("buffer-schedule-summary");
    const submitBtn = $("buffer-schedule-submit");
    const isPast = isKolkataDateTimeInPast(dateVal, timeVal);
    if (sumEl) {
      sumEl.classList.toggle("is-past", isPast);
      if (dateVal && timeVal) {
        const [y, m, d] = dateVal.split("-").map(Number);
        const dt = new Date(Date.UTC(y, m - 1, d));
        const dateLabel = dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
        sumEl.textContent = isPast
          ? `${dateLabel} • ${format12HourTime(timeVal)} IST (in the past)`
          : `${dateLabel} • ${format12HourTime(timeVal)} IST`;
      } else {
        sumEl.textContent = "Pick a date & time";
      }
    }
    if (submitBtn && submitBtn.textContent !== "Uploading & Scheduling...") {
      submitBtn.disabled = isPast || !dateVal || !timeVal;
    }
    document.querySelectorAll("#buffer-quick-slots .buffer-slot-pill").forEach((pill) => {
      pill.classList.toggle("active", pill.dataset.time === timeVal);
    });
    const slotSel = $("buffer-time-slot-select");
    if (slotSel) {
      const hasOpt = Array.from(slotSel.options).some((o) => o.value === timeVal);
      slotSel.value = hasOpt ? timeVal : "";
    }
  }

  function renderBufferCalendar() {
    const labelEl = $("buffer-cal-month-label");
    const daysEl = $("buffer-cal-days");
    if (!labelEl || !daysEl) return;

    const monthDate = new Date(Date.UTC(bufferCalYear, bufferCalMonth, 1));
    labelEl.textContent = monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });

    const firstWeekday = monthDate.getUTCDay();
    const daysInMonth = new Date(Date.UTC(bufferCalYear, bufferCalMonth + 1, 0)).getUTCDate();
    const selectedDate = $("buffer-date-input")?.value || "";
    const todayDate = getKolkataNowParts().date;

    daysEl.innerHTML = "";
    for (let i = 0; i < firstWeekday; i += 1) {
      const spacer = document.createElement("span");
      daysEl.appendChild(spacer);
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${bufferCalYear}-${String(bufferCalMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "buffer-cal-day";
      btn.textContent = String(d);
      if (iso === todayDate) btn.classList.add("is-today");
      if (iso === selectedDate) btn.classList.add("is-selected");
      if (iso < todayDate) btn.disabled = true;
      btn.addEventListener("click", () => {
        if ($("buffer-date-input")) $("buffer-date-input").value = iso;
        renderBufferCalendar();
        updateBufferScheduleSummary();
      });
      daysEl.appendChild(btn);
    }
  }

  function renderBufferSlidesStrip(post) {
    const strip = $("buffer-slides-strip");
    const countPill = $("buffer-modal-slide-count");
    const slides = Array.isArray(post?.slides) ? post.slides : [];
    if (countPill) countPill.textContent = `${slides.length} slide${slides.length === 1 ? "" : "s"}`;
    if (!strip) return;
    if (!slides.length) {
      strip.innerHTML = `<span style="font-size:12px;color:var(--muted);">No slide previews available</span>`;
      return;
    }
    strip.innerHTML = slides
      .map((s, idx) => `<div class="buffer-slide-thumb"><img src="/ready-files/${encodeURIComponent(post.id)}/${encodeURIComponent(s.file)}" alt="Slide ${idx + 1}" /><span>${idx + 1}</span></div>`)
      .join("");
  }

  $("buffer-cal-prev")?.addEventListener("click", () => {
    bufferCalMonth -= 1;
    if (bufferCalMonth < 0) { bufferCalMonth = 11; bufferCalYear -= 1; }
    renderBufferCalendar();
  });

  $("buffer-cal-next")?.addEventListener("click", () => {
    bufferCalMonth += 1;
    if (bufferCalMonth > 11) { bufferCalMonth = 0; bufferCalYear += 1; }
    renderBufferCalendar();
  });

  document.querySelectorAll("#buffer-quick-slots .buffer-slot-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      if ($("buffer-time-input")) $("buffer-time-input").value = pill.dataset.time || "18:30";
      updateBufferScheduleSummary();
    });
  });

  $("buffer-time-slot-select")?.addEventListener("change", (e) => {
    if (e.target.value && $("buffer-time-input")) {
      $("buffer-time-input").value = e.target.value;
      updateBufferScheduleSummary();
    }
  });

  $("buffer-time-input")?.addEventListener("input", updateBufferScheduleSummary);
  $("buffer-caption-input")?.addEventListener("input", updateBufferCaptionMeta);

  async function openBufferModal(post) {
    bufferModalPost = post;
    const modal = $("buffer-modal");
    const sel = $("buffer-channel-select");
    const errBox = $("buffer-modal-error");
    if (!modal || !sel) return;
    if (errBox) { errBox.textContent = ""; errBox.classList.add("hidden"); }

    populateBufferTimeSlots();
    const defDt = getDefaultKolkataDateTime();
    const [y, m] = defDt.date.split("-").map(Number);
    bufferCalYear = y;
    bufferCalMonth = m - 1;

    if ($("buffer-modal-post-title")) $("buffer-modal-post-title").textContent = post.title || "Untitled Post";
    if ($("buffer-date-input")) $("buffer-date-input").value = defDt.date;
    if ($("buffer-time-input")) $("buffer-time-input").value = defDt.time;
    if ($("buffer-caption-input")) $("buffer-caption-input").value = post.caption || "";

    renderBufferSlidesStrip(post);
    renderBufferCalendar();
    updateBufferCaptionMeta();
    updateBufferScheduleSummary();

    sel.innerHTML = `<option value="">Loading channels...</option>`;
    modal.classList.remove("hidden");

    try {
      const res = await fetch("/api/buffer/channels");
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Could not load Buffer channels");
      }
      const channels = json.data?.channels || [];
      if (!channels.length) {
        sel.innerHTML = `<option value="">No channels found in Buffer</option>`;
        if (errBox) {
          errBox.textContent = "No Buffer channels found. Connect an Instagram channel in Buffer first.";
          errBox.classList.remove("hidden");
        }
        return;
      }
      sel.innerHTML = channels
        .map((c) => {
          const svc = String(c.service || "").toUpperCase();
          const label = `${c.displayName || c.name || c.id} (${svc})`;
          return `<option value="${escapeHtml(c.id)}">${escapeHtml(label)}</option>`;
        })
        .join("");
    } catch (err) {
      sel.innerHTML = `<option value="">Failed to load channels</option>`;
      if (errBox) {
        errBox.textContent = err.message || "Failed to load Buffer channels";
        errBox.classList.remove("hidden");
      }
    }
  }

  function closeBufferModal() {
    $("buffer-modal")?.classList.add("hidden");
    bufferModalPost = null;
  }

  $("buffer-modal-close")?.addEventListener("click", closeBufferModal);
  $("buffer-modal-cancel")?.addEventListener("click", closeBufferModal);
  $("buffer-modal")?.addEventListener("click", (e) => {
    if (e.target.id === "buffer-modal") closeBufferModal();
  });

  $("buffer-schedule-submit")?.addEventListener("click", async () => {
    if (!bufferModalPost) return;
    const btn = $("buffer-schedule-submit");
    const errBox = $("buffer-modal-error");
    const channelId = $("buffer-channel-select")?.value || "";
    const date = $("buffer-date-input")?.value || "";
    const time = $("buffer-time-input")?.value || "";
    const caption = $("buffer-caption-input")?.value || "";
    if (errBox) { errBox.textContent = ""; errBox.classList.add("hidden"); }

    btn.disabled = true;
    const prevText = btn.textContent;
    btn.textContent = "Uploading & Scheduling...";
    try {
      const res = await fetch("/api/buffer/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId: bufferModalPost.id, channelId, date, time, caption }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.error || "Buffer scheduling failed");
      }
      const updated = json.data?.post;
      if (updated) {
        const idx = appState.readyPosts.findIndex((p) => p.id === updated.id);
        if (idx >= 0) appState.readyPosts[idx] = updated;
      }
      closeBufferModal();
      renderReadyGrid();
      showToast(`Scheduled in Buffer for ${date} ${time} IST`);
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message || "Failed to schedule in Buffer";
        errBox.classList.remove("hidden");
      }
      showToast(err.message || "Buffer scheduling failed", { error: true });
    } finally {
      btn.disabled = false;
      btn.textContent = prevText;
    }
  });

  $("ready-modal-close")?.addEventListener("click", closeReadyModal);
  $("ready-modal")?.addEventListener("click", (e) => { if (e.target === $("ready-modal")) closeReadyModal(); });
  $("ready-slide-prev")?.addEventListener("click", () => { readyModalSlideIdx -= 1; renderReadyModalSlide(); });
  $("ready-slide-next")?.addEventListener("click", () => { readyModalSlideIdx += 1; renderReadyModalSlide(); });
  let touchStartX = 0;
  $("ready-slide-stage")?.addEventListener("touchstart", (e) => { touchStartX = e.changedTouches?.[0]?.clientX || 0; }, { passive: true });
  $("ready-slide-stage")?.addEventListener("touchend", (e) => {
    const dx = (e.changedTouches?.[0]?.clientX || 0) - touchStartX;
    if (Math.abs(dx) > 40) {
      readyModalSlideIdx += dx < 0 ? 1 : -1;
      renderReadyModalSlide();
    }
  });
  $("ready-modal-save-caption")?.addEventListener("click", async () => {
    if (!readyModalPost) return;
    const caption = $("ready-modal-caption").value;
    try {
      const res = await fetch(`/api/ready-posts/${encodeURIComponent(readyModalPost.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ caption }),
      }).then((r) => r.json());
      if (!res.success) throw new Error(res.error || "Save failed");
      readyModalPost = res.data;
      appState.readyPosts = appState.readyPosts.map((x) => (x.id === res.data.id ? res.data : x));
      renderReadyGrid();
      showToast("Caption saved");
    } catch (err) {
      showToast(`Save failed: ${err.message}`, { error: true });
    }
  });
  $("ready-modal-copy-caption")?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("ready-modal-caption").value || "");
      showToast("Caption copied");
    } catch {
      showToast("Could not copy caption", { error: true });
    }
  });

  // Startup Preflight Health Check
  let lastPreflightReport = null;

  function renderPreflightModal(report) {
    const listEl = $("preflight-checks-list");
    const subEl = $("preflight-modal-subtitle");
    if (!listEl || !report) return;
    if (subEl) {
      const checkedTime = report.checkedAt ? new Date(report.checkedAt).toLocaleTimeString() : "";
      subEl.textContent = report.errorCount > 0
        ? `${report.errorCount} issue${report.errorCount === 1 ? "" : "s"} found — fix before posting or scheduling (${checkedTime})`
        : report.warnCount > 0
          ? `Ready with ${report.warnCount} optional warning${report.warnCount === 1 ? "" : "s"} (${checkedTime})`
          : `All systems ready (${checkedTime})`;
    }
    listEl.innerHTML = (report.checks || [])
      .map((c) => {
        const tagText = c.status === "ok" ? "OK" : c.status === "warn" ? "WARN" : "BROKEN";
        return `<div class="preflight-check-row is-${escapeHtml(c.status)}">
          <div>
            <div class="preflight-check-title">${escapeHtml(c.label)}</div>
            <div class="preflight-check-detail">${escapeHtml(c.detail)}</div>
          </div>
          <span class="preflight-status-tag ${escapeHtml(c.status)}">${tagText}</span>
        </div>`;
      })
      .join("");
  }

  function openPreflightModal() {
    if (lastPreflightReport) renderPreflightModal(lastPreflightReport);
    $("preflight-modal")?.classList.remove("hidden");
  }

  function closePreflightModal() {
    $("preflight-modal")?.classList.add("hidden");
  }

  async function runPreflightCheck({ openIfIssues = false, forceOpen = false } = {}) {
    const pill = $("preflight-pill");
    if (pill) {
      pill.textContent = "Checking...";
      pill.className = "preflight-pill";
    }
    try {
      const res = await fetch("/api/preflight");
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || "Preflight failed");
      const report = json.data;
      lastPreflightReport = report;
      if (pill) {
        if (report.errorCount > 0) {
          pill.textContent = `${report.errorCount} Issue${report.errorCount === 1 ? "" : "s"}`;
          pill.className = "preflight-pill is-error";
        } else if (report.warnCount > 0) {
          pill.textContent = `Ready (${report.warnCount} Warn)`;
          pill.className = "preflight-pill is-warn";
        } else {
          pill.textContent = "All Systems Ready";
          pill.className = "preflight-pill is-ok";
        }
      }
      renderPreflightModal(report);
      if (forceOpen || (openIfIssues && report.errorCount > 0)) {
        openPreflightModal();
      }
    } catch {
      if (pill) {
        pill.textContent = "Check Failed";
        pill.className = "preflight-pill is-error";
      }
    }
  }

  $("preflight-pill")?.addEventListener("click", () => {
    if (lastPreflightReport) {
      openPreflightModal();
    } else {
      runPreflightCheck({ forceOpen: true });
    }
  });
  $("preflight-modal-close")?.addEventListener("click", closePreflightModal);
  $("preflight-done-btn")?.addEventListener("click", closePreflightModal);
  $("preflight-modal")?.addEventListener("click", (e) => {
    if (e.target?.id === "preflight-modal") closePreflightModal();
  });
  $("preflight-recheck-btn")?.addEventListener("click", () => runPreflightCheck({ forceOpen: true }));
  $("preflight-settings-btn")?.addEventListener("click", () => {
    closePreflightModal();
    switchAppPage("settings");
  });

  runPreflightCheck({ openIfIssues: true });
  refreshHomeStats();
  initSettingsPage().then(() => {
    const params = new URLSearchParams(window.location.search);
    const pageParam = params.get("page");
    const stabParam = params.get("stab");
    const igStatus = params.get("ig_status");
    const igError = params.get("ig_error");
    const igUser = params.get("ig_user");
    if (pageParam && pageEls[pageParam]) switchAppPage(pageParam);
    if (stabParam) {
      document.querySelectorAll(".settings-nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.stab === stabParam));
      ["ai", "rss", "apps", "storage", "appearance"].forEach((id) => {
        const el = $(`stab-${id}`);
        if (el) el.classList.toggle("hidden", id !== stabParam);
      });
    }
    if (igStatus === "connected") {
      showToast(`Connected as @${igUser || "Instagram"}`);
      window.history.replaceState({}, "", "/");
    } else if (igError) {
      showToast(`Instagram connection: ${igError}`, { error: true });
      window.history.replaceState({}, "", "/");
    }
  });

  syncControlsFromSlide();
  updatePreview();
}

init();
