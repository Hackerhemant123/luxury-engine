const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const puppeteer = require("puppeteer");
const { getTemplate, renderTemplateHtml } = require("./templates");
const { renderCarouselSlideHtml, createZipBuffer } = require("./carousel");
const { getMimeFromExt } = require("./image-utils");
const { validateAndFixCoverData, validateAndFixCoverPage } = require("./cover-validator");

const ROOT_DIR = path.resolve(__dirname, "..");
const OUTPUT_DIR = path.join(ROOT_DIR, "outputs");
const LOCAL_URL_MOUNTS = [
  { prefix: "/data/images/", dir: path.join(ROOT_DIR, "data", "images") },
  { prefix: "/assets/logos/", dir: path.join(ROOT_DIR, "assets", "logos") },
  { prefix: "/flags/", dir: path.join(ROOT_DIR, "node_modules", "flag-icons", "flags", "4x3") },
  { prefix: "/outputs/", dir: OUTPUT_DIR },
];

/**
 * Finds a usable Chrome/Edge executable if Puppeteer's bundled browser isn't cached.
 * @returns {string | undefined}
 */
function resolveExecutablePath() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH && fs.existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }

  try {
    const defaultPath = puppeteer.executablePath();
    if (defaultPath && fs.existsSync(defaultPath)) {
      return defaultPath;
    }
  } catch {
    // Fall back to system browsers
  }

  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ];

  return candidates.find((p) => p && fs.existsSync(p));
}

function resolveMountedLocalFile(urlOrPath) {
  let pathname = urlOrPath;
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//i.test(urlOrPath)) {
    try {
      pathname = new URL(urlOrPath).pathname;
    } catch {
      return null;
    }
  }
  const cleanPath = pathname.split(/[?#]/)[0];
  for (const mount of LOCAL_URL_MOUNTS) {
    if (cleanPath.startsWith(mount.prefix)) {
      const rel = decodeURIComponent(cleanPath.slice(mount.prefix.length));
      const candidate = path.resolve(mount.dir, rel);
      const baseWithSep = mount.dir.endsWith(path.sep) ? mount.dir : mount.dir + path.sep;
      if ((candidate === mount.dir || candidate.startsWith(baseWithSep)) && fs.existsSync(candidate)) {
        return candidate;
      }
    }
  }
  return null;
}

function localFileToDataUrl(filePath) {
  const buf = fs.readFileSync(filePath);
  const mime = getMimeFromExt(filePath);
  return `data:${mime};base64,${buf.toString("base64")}`;
}

/**
 * Normalizes an image input (data URL, local server mount URL, raw base64, or local file path)
 * into a src string suitable for headless Chrome.
 * @param {string} input
 * @returns {string}
 */
function normalizeImageSrc(input) {
  if (!input || typeof input !== "string") {
    throw new Error("Image input must be a non-empty string");
  }
  const trimmed = input.trim();
  if (trimmed.startsWith("data:image/")) {
    return trimmed;
  }
  if (trimmed.startsWith("file://")) {
    return trimmed;
  }
  const mountedFile = resolveMountedLocalFile(trimmed);
  if (mountedFile) {
    return localFileToDataUrl(mountedFile);
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  const resolved = path.resolve(trimmed);
  if (fs.existsSync(resolved)) {
    return localFileToDataUrl(resolved);
  }
  // Treat as raw base64 PNG if not a file path
  return `data:image/png;base64,${trimmed}`;
}

function resolveScaleFactor(input) {
  const raw = Number(input ?? process.env.EXPORT_SCALE_FACTOR ?? 2);
  return raw === 3 ? 3 : 2;
}

async function waitForFontsAndImages(page) {
  await page.evaluate(async () => {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const imgs = Array.from(document.querySelectorAll("img"));
    await Promise.all(
      imgs.map((img) => {
        if (img.complete && img.naturalWidth > 0) {
          return typeof img.decode === "function" ? img.decode().catch(() => {}) : Promise.resolve();
        }
        if (img.complete) return Promise.resolve();
        return new Promise((resolve) => {
          const finish = () => {
            if (typeof img.decode === "function") {
              img.decode().catch(() => {}).finally(resolve);
            } else {
              resolve();
            }
          };
          img.addEventListener("load", finish, { once: true });
          img.addEventListener("error", resolve, { once: true });
        });
      })
    );
  });
}

/**
 * Renders a luxury graphic to PNG using Puppeteer and saves it under outputs/.
 * @param {{ templateId?: string, mainImage: string, circleImage: string, headline: string, outputDir?: string }} options
 * @returns {Promise<{ filename: string, outputPath: string, buffer: Buffer, width: number, height: number }>}
 */
async function renderGraphic(options) {
  const {
    templateId = "portrait",
    mainImage,
    secondaryImage,
    thirdImage,
    circleImage,
    circle2Image,
    circles,
    headline,
    subheadline,
    category,
    categoryX,
    categoryY,
    tagFontSize,
    tagPaddingX,
    tagPaddingY,
    tagBorderWidth,
    headlineSize,
    headlineX,
    headlineY,
    headlineAlign,
    headlineHidden,
    subheadlineX,
    subheadlineY,
    subheadlineSize,
    subheadlineAlign,
    subheadlineOpacity,
    subheadlineHidden,
    categoryHidden,
    brandLogoHidden,
    autoFitHeadline,
    circleSize,
    circleX,
    circleY,
    showCircle,
    circle1LogoMode,
    showCircle2,
    circle2Size,
    circle2X,
    circle2Y,
    circle2LogoMode,
    showCircleVs,
    circleVsX,
    circleVsY,
    autoTint,
    tintColor,
    presetTint,
    gradientOpacity,
    autoEnhance,
    imageX,
    imageY,
    imageZoom,
    image2X,
    image2Y,
    image2Zoom,
    image3X,
    image3Y,
    image3Zoom,
    cutoutBgColor,
    versusLayout,
    versusLabel1,
    versusLabel2,
    versusSpecs,
    imageCredit,
    imageCreditPosition,
    showImageCredit,
    brandText,
    brandLogo,
    brandPosition,
    brandStyle,
    brandLogoSize,
    brandLogoX,
    brandLogoY,
    brandLogoOpacity,
    deviceScaleFactor,
    showSwipe,
    outputDir = OUTPUT_DIR,
  } = options;

  const tpl = getTemplate(templateId);
  const normalizedCircles = Array.isArray(circles)
    ? circles.map((c) => ({ ...c, image: c.image ? normalizeImageSrc(c.image) : "" }))
    : undefined;

  const rawTemplateData = {
    mainImage: normalizeImageSrc(mainImage),
    secondaryImage: secondaryImage ? normalizeImageSrc(secondaryImage) : "",
    thirdImage: thirdImage ? normalizeImageSrc(thirdImage) : "",
    circleImage: circleImage ? normalizeImageSrc(circleImage) : "",
    circle2Image: circle2Image ? normalizeImageSrc(circle2Image) : "",
    circles: normalizedCircles,
    headline,
    subheadline,
    category,
    categoryX,
    categoryY,
    tagFontSize,
    tagPaddingX,
    tagPaddingY,
    tagBorderWidth,
    headlineSize,
    headlineX,
    headlineY,
    headlineAlign,
    headlineHidden,
    subheadlineX,
    subheadlineY,
    subheadlineSize,
    subheadlineAlign,
    subheadlineOpacity,
    subheadlineHidden,
    categoryHidden,
    brandLogoHidden,
    autoFitHeadline,
    circleSize,
    circleX,
    circleY,
    showCircle,
    circle1LogoMode,
    showCircle2,
    circle2Size,
    circle2X,
    circle2Y,
    circle2LogoMode,
    showCircleVs,
    circleVsX,
    circleVsY,
    autoTint,
    tintColor,
    presetTint,
    gradientOpacity,
    autoEnhance,
    imageX,
    imageY,
    imageZoom,
    image2X,
    image2Y,
    image2Zoom,
    image3X,
    image3Y,
    image3Zoom,
    cutoutBgColor,
    versusLayout,
    versusLabel1,
    versusLabel2,
    versusSpecs,
    imageCredit,
    imageCreditPosition,
    showImageCredit,
    brandText,
    brandLogo: brandLogo ? normalizeImageSrc(brandLogo) : "",
    brandPosition,
    brandStyle,
    brandLogoSize,
    brandLogoX,
    brandLogoY,
    brandLogoOpacity,
    showSwipe,
  };

  const isCover = tpl.id === "portrait";
  const coverChecked = isCover ? validateAndFixCoverData(rawTemplateData) : { data: rawTemplateData, fixed: [], warnings: [] };
  const html = renderTemplateHtml(tpl.id, coverChecked.data);

  fs.mkdirSync(outputDir, { recursive: true });
  const filename = `render-${Date.now()}-${crypto.randomBytes(3).toString("hex")}.png`;
  const outputPath = path.join(outputDir, filename);

  const executablePath = resolveExecutablePath();
  const browser = await puppeteer.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const scaleFactor = resolveScaleFactor(deviceScaleFactor);
    const page = await browser.newPage();
    await page.setViewport({ width: tpl.width, height: tpl.height, deviceScaleFactor: scaleFactor });
    await page.setContent(html, { waitUntil: "load" });
    await waitForFontsAndImages(page);
    const pageValidation = isCover ? await validateAndFixCoverPage(page) : null;
    const buffer = await page.screenshot({ path: outputPath, type: "png", fullPage: false });
    return {
      filename,
      outputPath,
      buffer: Buffer.from(buffer),
      width: tpl.width * scaleFactor,
      height: tpl.height * scaleFactor,
      ...(pageValidation ? { validation: pageValidation } : {}),
    };
  } finally {
    await browser.close();
  }
}

/**
 * Renders a full carousel of slides at 2x (2160x2700) and bundles them into a ZIP.
 */
async function renderCarousel(slides, meta = {}) {
  const outputDir = meta.outputDir || OUTPUT_DIR;
  fs.mkdirSync(outputDir, { recursive: true });
  const batchId = `carousel-${Date.now()}`;
  const executablePath = resolveExecutablePath();

  const browser = await puppeteer.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const renderedSlides = [];
    const zipEntries = [];

    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
      const normalized = {
        ...slide,
        mainImage: slide.mainImage ? normalizeImageSrc(slide.mainImage) : "",
        secondaryImage: slide.secondaryImage ? normalizeImageSrc(slide.secondaryImage) : "",
        thirdImage: slide.thirdImage ? normalizeImageSrc(slide.thirdImage) : "",
        circleImage: slide.circleImage ? normalizeImageSrc(slide.circleImage) : "",
        circle2Image: slide.circle2Image ? normalizeImageSrc(slide.circle2Image) : "",
        circles: Array.isArray(slide.circles)
          ? slide.circles.map((c) => ({ ...c, image: c.image ? normalizeImageSrc(c.image) : "" }))
          : slide.circles,
        collageImages: Array.isArray(slide.collageImages)
          ? slide.collageImages.map((src) => (src ? normalizeImageSrc(src) : "")).filter(Boolean)
          : [],
      };

      const isCoverSlide = i === 0 || normalized.type === "cover";
      const slideInput = isCoverSlide
        ? validateAndFixCoverData({
            ...normalized,
            brandText: meta.brandText ?? normalized.brandText,
            brandLogo: meta.brandLogo ? normalizeImageSrc(meta.brandLogo) : normalized.brandLogo,
          }).data
        : normalized;

      const html = renderCarouselSlideHtml(slideInput, {
        index: i,
        total: slides.length,
        brandText: meta.brandText || "",
        brandLogo: meta.brandLogo ? normalizeImageSrc(meta.brandLogo) : "",
        brandPosition: meta.brandPosition,
        brandStyle: meta.brandStyle,
        brandLogoSize: meta.brandLogoSize,
        brandLogoX: meta.brandLogoX,
        brandLogoY: meta.brandLogoY,
        brandLogoOpacity: meta.brandLogoOpacity,
      });

      const scaleFactor = resolveScaleFactor(meta.deviceScaleFactor);
      const page = await browser.newPage();
      await page.setViewport({ width: 1080, height: 1350, deviceScaleFactor: scaleFactor });
      await page.setContent(html, { waitUntil: "load" });
      await waitForFontsAndImages(page);
      if (isCoverSlide) {
        await validateAndFixCoverPage(page);
      }

      const num = String(i + 1).padStart(2, "0");
      const filename = `${batchId}-slide-${num}.png`;
      const outputPath = path.join(outputDir, filename);
      const buffer = Buffer.from(await page.screenshot({ path: outputPath, type: "png", fullPage: false }));
      await page.close();

      renderedSlides.push({
        filename,
        outputPath,
        slideName: `slide-${num}.png`,
        width: 1080 * scaleFactor,
        height: 1350 * scaleFactor,
      });
      zipEntries.push({ name: `slide-${num}.png`, data: buffer });
    }

    const zipFilename = `${batchId}.zip`;
    const zipPath = path.join(outputDir, zipFilename);
    fs.writeFileSync(zipPath, createZipBuffer(zipEntries));

    return {
      slides: renderedSlides,
      zipFilename,
      zipPath,
    };
  } finally {
    await browser.close();
  }
}

module.exports = {
  renderGraphic,
  renderCarousel,
  normalizeImageSrc,
  resolveExecutablePath,
  OUTPUT_DIR,
};
