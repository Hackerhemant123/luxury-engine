/**
 * Lightweight, zero-dependency EXIF / IPTC / XMP metadata reader for JPEG and PNG buffers.
 * Extracts Copyright, Creator/Artist, and Credit fields for license risk flagging.
 */

function readUInt16(buf, offset, littleEndian) {
  if (offset + 2 > buf.length) return 0;
  return littleEndian ? buf.readUInt16LE(offset) : buf.readUInt16BE(offset);
}

function readUInt32(buf, offset, littleEndian) {
  if (offset + 4 > buf.length) return 0;
  return littleEndian ? buf.readUInt32LE(offset) : buf.readUInt32BE(offset);
}

function cleanText(str) {
  return String(str || "")
    .replace(/\0+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parseExifTiff(tiffBuf) {
  const out = { copyright: "", creator: "" };
  if (tiffBuf.length < 8) return out;
  const endianTag = tiffBuf.toString("ascii", 0, 2);
  if (endianTag !== "II" && endianTag !== "MM") return out;
  const le = endianTag === "II";
  if (readUInt16(tiffBuf, 2, le) !== 42) return out;
  const ifd0Offset = readUInt32(tiffBuf, 4, le);
  if (!ifd0Offset || ifd0Offset + 2 > tiffBuf.length) return out;

  const entryCount = readUInt16(tiffBuf, ifd0Offset, le);
  for (let i = 0; i < entryCount; i++) {
    const entryOffset = ifd0Offset + 2 + i * 12;
    if (entryOffset + 12 > tiffBuf.length) break;
    const tag = readUInt16(tiffBuf, entryOffset, le);
    const type = readUInt16(tiffBuf, entryOffset + 2, le);
    const count = readUInt32(tiffBuf, entryOffset + 4, le);
    // Type 2 = ASCII string
    if (type !== 2 || count <= 0) continue;
    if (tag !== 0x013b && tag !== 0x8298) continue;

    let str = "";
    if (count <= 4) {
      str = cleanText(tiffBuf.toString("utf8", entryOffset + 8, entryOffset + 8 + count));
    } else {
      const valueOffset = readUInt32(tiffBuf, entryOffset + 8, le);
      if (valueOffset + count <= tiffBuf.length) {
        str = cleanText(tiffBuf.toString("utf8", valueOffset, valueOffset + count));
      }
    }
    if (tag === 0x013b && str) out.creator = str;
    if (tag === 0x8298 && str) out.copyright = str;
  }
  return out;
}

function parseIptcIim(buf) {
  const out = { copyright: "", creator: "", credit: "" };
  for (let i = 0; i + 5 < buf.length; i++) {
    if (buf[i] !== 0x1c || buf[i + 1] !== 0x02) continue;
    const dataset = buf[i + 2];
    const len = buf.readUInt16BE(i + 3);
    if (i + 5 + len > buf.length) break;
    const val = cleanText(buf.toString("utf8", i + 5, i + 5 + len));
    if (dataset === 80 && val && !out.creator) out.creator = val;
    if (dataset === 110 && val && !out.credit) out.credit = val;
    if (dataset === 116 && val && !out.copyright) out.copyright = val;
    i += 4 + len;
  }
  return out;
}

function extractXmlTagText(xml, tagPattern) {
  const m = xml.match(new RegExp(`<${tagPattern}[^>]*>([\\s\\S]*?)</${tagPattern}>`, "i"));
  if (!m) return "";
  return cleanText(m[1].replace(/<[^>]+>/g, " "));
}

function parseXmpString(xml) {
  const out = { copyright: "", creator: "", credit: "", marked: null };
  if (!xml) return out;
  const rights = extractXmlTagText(xml, "dc:rights");
  const creator = extractXmlTagText(xml, "dc:creator");
  const credit = extractXmlTagText(xml, "photoshop:Credit");
  const markedAttr = xml.match(/xmpRights:Marked\s*=\s*["']?(true|false)["']?/i);
  const markedTag = extractXmlTagText(xml, "xmpRights:Marked");
  const markedStr = (markedAttr?.[1] || markedTag || "").toLowerCase();

  if (rights) out.copyright = rights;
  if (creator) out.creator = creator;
  if (credit) out.credit = credit;
  if (markedStr === "true") out.marked = true;
  if (markedStr === "false") out.marked = false;
  return out;
}

function isNonRestrictiveNotice(text) {
  const lower = String(text || "").toLowerCase();
  if (!lower) return true;
  return /\b(public domain|cc0|no known copyright|copyright free)\b/.test(lower);
}

function hasExplicitCopyrightSignal(meta) {
  if (meta.xmpMarked === true) return true;
  if (meta.copyright && !isNonRestrictiveNotice(meta.copyright)) return true;
  const combined = `${meta.credit || ""} ${meta.creator || ""}`.toLowerCase();
  if (/©|\bcopyright\b|\ball rights reserved\b|\bgetty\b|\bshutterstock\b|\balamy\b|\breuters\b|\bassociated press\b|\bafp\b/.test(combined)) {
    return true;
  }
  return false;
}

function extractImageMetadata(buffer) {
  const result = { copyright: "", creator: "", credit: "", xmpMarked: null, hasCopyrightNotice: false };
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return result;

  // JPEG: 0xFF 0xD8
  if (buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 <= buffer.length) {
      if (buffer[offset] !== 0xff) break;
      const marker = buffer[offset + 1];
      if (marker === 0xda || marker === 0xd9) break; // SOS / EOI
      if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd7)) {
        offset += 2;
        continue;
      }
      const segLen = buffer.readUInt16BE(offset + 2);
      if (segLen < 2 || offset + 2 + segLen > buffer.length) break;
      const segData = buffer.subarray(offset + 4, offset + 2 + segLen);

      if (marker === 0xe1) {
        if (segData.subarray(0, 6).toString("ascii") === "Exif\0\0") {
          const exif = parseExifTiff(segData.subarray(6));
          if (exif.copyright && !result.copyright) result.copyright = exif.copyright;
          if (exif.creator && !result.creator) result.creator = exif.creator;
        } else if (segData.subarray(0, 29).toString("ascii") === "http://ns.adobe.com/xap/1.0/\0") {
          const xmp = parseXmpString(segData.subarray(29).toString("utf8"));
          if (xmp.copyright && !result.copyright) result.copyright = xmp.copyright;
          if (xmp.creator && !result.creator) result.creator = xmp.creator;
          if (xmp.credit && !result.credit) result.credit = xmp.credit;
          if (xmp.marked !== null && result.xmpMarked === null) result.xmpMarked = xmp.marked;
        }
      } else if (marker === 0xed) {
        const iptc = parseIptcIim(segData);
        if (iptc.copyright && !result.copyright) result.copyright = iptc.copyright;
        if (iptc.creator && !result.creator) result.creator = iptc.creator;
        if (iptc.credit && !result.credit) result.credit = iptc.credit;
      }

      offset += 2 + segLen;
    }
  } else if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    // PNG chunks
    let offset = 8;
    while (offset + 12 <= buffer.length) {
      const len = buffer.readUInt32BE(offset);
      const type = buffer.toString("ascii", offset + 4, offset + 8);
      if (offset + 12 + len > buffer.length) break;
      const data = buffer.subarray(offset + 8, offset + 8 + len);

      if (type === "tEXt" || type === "iTXt") {
        const nullIdx = data.indexOf(0);
        if (nullIdx > 0) {
          const key = data.subarray(0, nullIdx).toString("latin1");
          const val = cleanText(data.subarray(nullIdx + 1).toString("utf8"));
          if (/^XML:com\.adobe\.xmp$/i.test(key)) {
            const xmp = parseXmpString(val);
            if (xmp.copyright && !result.copyright) result.copyright = xmp.copyright;
            if (xmp.creator && !result.creator) result.creator = xmp.creator;
            if (xmp.credit && !result.credit) result.credit = xmp.credit;
            if (xmp.marked !== null && result.xmpMarked === null) result.xmpMarked = xmp.marked;
          } else if (/^copyright$/i.test(key) && val && !result.copyright) {
            result.copyright = val;
          } else if (/^(author|artist|creator)$/i.test(key) && val && !result.creator) {
            result.creator = val;
          }
        }
      }
      if (type === "IEND") break;
      offset += 12 + len;
    }
  }

  result.hasCopyrightNotice = hasExplicitCopyrightSignal(result);
  return result;
}

module.exports = {
  extractImageMetadata,
};
