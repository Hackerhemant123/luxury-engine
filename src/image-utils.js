const path = require("path");

function parsePngDimensions(buf) {
  if (buf.length < 24) return null;
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return {
      format: "png",
      ext: "png",
      mime: "image/png",
      width: buf.readUInt32BE(16),
      height: buf.readUInt32BE(20),
    };
  }
  return null;
}

function parseGifDimensions(buf) {
  if (buf.length < 10) return null;
  const sig = buf.toString("ascii", 0, 6);
  if (sig === "GIF87a" || sig === "GIF89a") {
    return {
      format: "gif",
      ext: "gif",
      mime: "image/gif",
      width: buf.readUInt16LE(6),
      height: buf.readUInt16LE(8),
    };
  }
  return null;
}

function parseJpegDimensions(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 3 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    while (offset < buf.length && buf[offset] === 0xff) offset += 1;
    if (offset >= buf.length) break;
    const marker = buf[offset];
    offset += 1;
    if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      continue;
    }
    if (offset + 2 > buf.length) break;
    const segLen = buf.readUInt16BE(offset);
    if (segLen < 2 || offset + segLen > buf.length) break;

    const isSof =
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc;
    if (isSof && offset + 7 <= buf.length) {
      return {
        format: "jpeg",
        ext: "jpg",
        mime: "image/jpeg",
        height: buf.readUInt16BE(offset + 3),
        width: buf.readUInt16BE(offset + 5),
      };
    }
    offset += segLen;
  }
  return null;
}

function parseWebpDimensions(buf) {
  if (buf.length < 30) return null;
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8 " && buf.length >= 30 && buf[23] === 0x9d && buf[24] === 0x01 && buf[25] === 0x2a) {
    return {
      format: "webp",
      ext: "webp",
      mime: "image/webp",
      width: buf.readUInt16LE(26) & 0x3fff,
      height: buf.readUInt16LE(28) & 0x3fff,
    };
  }
  if (chunk === "VP8L" && buf.length >= 25 && buf[20] === 0x2f) {
    const bits = buf.readUInt32LE(21);
    return {
      format: "webp",
      ext: "webp",
      mime: "image/webp",
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  if (chunk === "VP8X" && buf.length >= 30) {
    return {
      format: "webp",
      ext: "webp",
      mime: "image/webp",
      width: 1 + buf.readUIntLE(24, 3),
      height: 1 + buf.readUIntLE(27, 3),
    };
  }
  return null;
}

function parseIsoBmffDimensions(buf) {
  if (buf.length < 16 || buf.toString("ascii", 4, 8) !== "ftyp") return null;
  const brand = buf.toString("ascii", 8, 12);
  if (!["avif", "avis", "heic", "heix", "hevc", "mif1", "msf1"].includes(brand)) return null;
  const idx = buf.indexOf(Buffer.from("ispe"));
  if (idx !== -1 && idx + 16 <= buf.length) {
    const width = buf.readUInt32BE(idx + 8);
    const height = buf.readUInt32BE(idx + 12);
    if (width > 0 && height > 0) {
      const isAvif = brand === "avif" || brand === "avis";
      return {
        format: isAvif ? "avif" : "heic",
        ext: isAvif ? "avif" : "heic",
        mime: isAvif ? "image/avif" : "image/heic",
        width,
        height,
      };
    }
  }
  return null;
}

function parseBmpDimensions(buf) {
  if (buf.length < 26 || buf.toString("ascii", 0, 2) !== "BM") return null;
  return {
    format: "bmp",
    ext: "bmp",
    mime: "image/bmp",
    width: Math.abs(buf.readInt32LE(18)),
    height: Math.abs(buf.readInt32LE(22)),
  };
}

function isSvgBuffer(buf) {
  const head = buf.subarray(0, 512).toString("utf8").trimStart().toLowerCase();
  return head.startsWith("<svg") || (head.startsWith("<?xml") && head.includes("<svg"));
}

function getImageDimensions(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 8) return null;
  if (isSvgBuffer(buf)) return { format: "svg", ext: "svg", mime: "image/svg+xml", width: 0, height: 0 };
  return (
    parsePngDimensions(buf) ||
    parseJpegDimensions(buf) ||
    parseWebpDimensions(buf) ||
    parseGifDimensions(buf) ||
    parseIsoBmffDimensions(buf) ||
    parseBmpDimensions(buf)
  );
}

function getMimeFromExt(filePath) {
  const ext = path.extname(String(filePath || "")).toLowerCase();
  const map = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".avif": "image/avif",
    ".bmp": "image/bmp",
  };
  return map[ext] || "image/png";
}

module.exports = {
  getImageDimensions,
  getMimeFromExt,
};
