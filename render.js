const { renderGraphic } = require("./src/renderer");

async function main() {
  const mainImage = process.argv[2];
  const circleImage = process.argv[3];
  const headline = process.argv[4];
  const templateId = process.argv[5] || "portrait";

  if (!mainImage || !circleImage || !headline) {
    console.error("Usage: node render.js <main_image> <circle_image> <headline> [template]");
    process.exit(1);
  }

  const result = await renderGraphic({
    templateId,
    mainImage,
    circleImage,
    headline,
  });

  console.log(`Image rendered successfully: ${result.outputPath}`);
}

main().catch((err) => {
  console.error("Render failed:", err.message);
  process.exit(1);
});
