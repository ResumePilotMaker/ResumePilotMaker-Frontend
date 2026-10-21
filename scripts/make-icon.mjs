/**
 * Generates the application icon without any image dependency.
 *
 * `build/icon.png` is the source art (512 px) and `build/icon.ico` is the
 * multi-size Windows icon electron-builder embeds in the executable and the
 * installer. Re-run with `npm run icon` after changing the design; the two
 * generated files are committed so a build never depends on this script.
 *
 * The mark: a blue-to-violet rounded square with a white resume page, a folded
 * corner, and three text lines. It is drawn at 4x and box-filtered down, which
 * is what gives the small sizes their anti-aliased edges.
 */

import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const OUT_DIR = path.join(import.meta.dirname, "..", "build");

const COLORS = {
  gradientStart: [37, 99, 235], // blue-600
  gradientEnd: [124, 58, 237], // violet-600
  page: [255, 255, 255],
  fold: [219, 234, 254], // blue-100
  lineStrong: [37, 99, 235],
  lineMid: [96, 165, 250],
  lineLight: [147, 197, 253],
};

const clamp01 = (value) => Math.min(1, Math.max(0, value));

const insideRoundedRect = (x, y, left, top, right, bottom, radius) => {
  if (x < left || x > right || y < top || y > bottom) return false;

  const cx = Math.min(Math.max(x, left + radius), right - radius);
  const cy = Math.min(Math.max(y, top + radius), bottom - radius);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= radius * radius;
};

const insideTriangle = (x, y, a, b, c) => {
  const sign = (p, q, r) =>
    (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  const d1 = sign([x, y], a, b);
  const d2 = sign([x, y], b, c);
  const d3 = sign([x, y], c, a);
  const hasNegative = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPositive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNegative && hasPositive);
};

const mix = (from, to, t) => [
  Math.round(from[0] + (to[0] - from[0]) * t),
  Math.round(from[1] + (to[1] - from[1]) * t),
  Math.round(from[2] + (to[2] - from[2]) * t),
];

/** Paints one icon at `size` and returns straight (non-premultiplied) RGBA. */
const renderIcon = (size) => {
  const scale = size < 64 ? 8 : 4;
  const big = size * scale;
  const pixels = Buffer.alloc(size * size * 4);

  // Coverage buffers at supersampled resolution, averaged afterwards.
  const cover = {
    background: new Uint8Array(big * big),
    page: new Uint8Array(big * big),
    fold: new Uint8Array(big * big),
    lineStrong: new Uint8Array(big * big),
    lineMid: new Uint8Array(big * big),
    lineLight: new Uint8Array(big * big),
  };

  for (let y = 0; y < big; y += 1) {
    const v = (y + 0.5) / big;
    for (let x = 0; x < big; x += 1) {
      const u = (x + 0.5) / big;
      const i = y * big + x;

      if (!insideRoundedRect(u, v, 0.02, 0.02, 0.98, 0.98, 0.22)) continue;
      cover.background[i] = 1;

      const pageLeft = 0.285;
      const pageTop = 0.2;
      const pageRight = 0.715;
      const pageBottom = 0.8;
      const foldStart = 0.6;

      const inPage = insideRoundedRect(
        u,
        v,
        pageLeft,
        pageTop,
        pageRight,
        pageBottom,
        0.035,
      );
      // The folded corner is the part of the page above the diagonal cut.
      const cutAway =
        u > foldStart && v < pageTop + 0.1 && u - foldStart > v - pageTop;

      if (inPage && !cutAway) cover.page[i] = 1;

      if (
        insideTriangle(
          u,
          v,
          [foldStart, pageTop],
          [pageRight, pageTop + 0.1],
          [foldStart, pageTop + 0.1],
        )
      ) {
        cover.fold[i] = 1;
      }

      const line = (top, height, left, width) =>
        insideRoundedRect(u, v, left, top, left + width, top + height, height / 2);

      if (line(0.4, 0.055, 0.355, 0.235)) cover.lineStrong[i] = 1;
      if (line(0.5, 0.05, 0.355, 0.29)) cover.lineMid[i] = 1;
      if (line(0.59, 0.05, 0.355, 0.21)) cover.lineLight[i] = 1;
    }
  }

  const samples = scale * scale;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let alpha = 0;
      let r = 0;
      let g = 0;
      let b = 0;

      for (let sy = 0; sy < scale; sy += 1) {
        for (let sx = 0; sx < scale; sx += 1) {
          const bigX = x * scale + sx;
          const bigY = y * scale + sy;
          const i = bigY * big + bigX;
          if (!cover.background[i]) continue;

          const t = clamp01(((bigX + 0.5) / big + (bigY + 0.5) / big) / 2);
          let color = mix(COLORS.gradientStart, COLORS.gradientEnd, t);

          if (cover.page[i]) color = COLORS.page;
          if (cover.fold[i]) color = COLORS.fold;
          if (cover.lineStrong[i]) color = COLORS.lineStrong;
          if (cover.lineMid[i]) color = COLORS.lineMid;
          if (cover.lineLight[i]) color = COLORS.lineLight;

          alpha += 1;
          r += color[0];
          g += color[1];
          b += color[2];
        }
      }

      if (alpha === 0) continue;
      const index = (y * size + x) * 4;
      pixels[index] = Math.round(r / alpha);
      pixels[index + 1] = Math.round(g / alpha);
      pixels[index + 2] = Math.round(b / alpha);
      pixels[index + 3] = Math.round((alpha / samples) * 255);
    }
  }

  return pixels;
};

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(typeAndData));
  return Buffer.concat([length, typeAndData, crc]);
};

const encodePng = (size, rgba) => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8; // bit depth
  header[9] = 6; // RGBA
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  // One filter byte (0 = none) per scanline.
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

/** ICO container holding PNG images (supported by Windows Vista and later). */
const encodeIco = (images) => {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2); // 1 = icon
  header.writeUInt16LE(images.length, 4);

  const directory = Buffer.alloc(images.length * 16);
  let offset = header.length + directory.length;

  images.forEach(({ size, png }, index) => {
    const entry = index * 16;
    directory[entry] = size >= 256 ? 0 : size;
    directory[entry + 1] = size >= 256 ? 0 : size;
    directory[entry + 2] = 0; // palette
    directory[entry + 3] = 0;
    directory.writeUInt16LE(1, entry + 4); // colour planes
    directory.writeUInt16LE(32, entry + 6); // bits per pixel
    directory.writeUInt32LE(png.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });

  return Buffer.concat([header, directory, ...images.map((image) => image.png)]);
};

fs.mkdirSync(OUT_DIR, { recursive: true });

const master = encodePng(512, renderIcon(512));
fs.writeFileSync(path.join(OUT_DIR, "icon.png"), master);

const icoSizes = [16, 24, 32, 48, 64, 128, 256];
const ico = encodeIco(
  icoSizes.map((size) => ({ size, png: encodePng(size, renderIcon(size)) })),
);
fs.writeFileSync(path.join(OUT_DIR, "icon.ico"), ico);

console.log(
  `icon.png ${master.length} bytes, icon.ico ${ico.length} bytes (${icoSizes.join(", ")})`,
);
