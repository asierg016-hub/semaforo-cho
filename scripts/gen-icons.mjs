import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function blend(dst, idx, r, g, b, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  dst[idx] = Math.round(dst[idx] * (1 - a) + r * a);
  dst[idx + 1] = Math.round(dst[idx + 1] * (1 - a) + g * a);
  dst[idx + 2] = Math.round(dst[idx + 2] * (1 - a) + b * a);
  dst[idx + 3] = 255;
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    const t = y / size;
    const bgR = Math.round(11 + t * 8);
    const bgG = Math.round(17 + t * 14);
    const bgB = Math.round(32 + t * 24);
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      rgba[idx] = bgR;
      rgba[idx + 1] = bgG;
      rgba[idx + 2] = bgB;
      rgba[idx + 3] = 255;
    }
  }
  const cx = size * 0.5;
  const pillW = size * 0.38;
  const pillH = size * 0.74;
  const pillR = pillW * 0.5;
  const topY = size * 0.5 - pillH * 0.5 + pillR;
  const botY = size * 0.5 + pillH * 0.5 - pillR;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const clampedY = Math.max(topY, Math.min(botY, y));
      const dist = Math.hypot(x - cx, y - clampedY);
      const edge = pillR - dist;
      const idx = (y * size + x) * 4;
      if (edge > -1) blend(rgba, idx, 23, 37, 66, Math.min(1, edge + 1));
      const borderDist = Math.abs(dist - pillR);
      if (borderDist < size * 0.014) {
        blend(rgba, idx, 148, 163, 184, 0.25 * (1 - borderDist / (size * 0.014)));
      }
    }
  }
  const dots = [
    { cy: size * 0.29, color: [239, 68, 68] },
    { cy: size * 0.5, color: [245, 158, 11] },
    { cy: size * 0.71, color: [16, 185, 129] },
  ];
  const dotR = size * 0.088;
  const glowR = size * 0.175;
  for (const dot of dots) {
    const [r, g, b] = dot.color;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const d = Math.hypot(x - cx, y - dot.cy);
        if (d < glowR) {
          const idx = (y * size + x) * 4;
          blend(rgba, idx, r, g, b, 0.28 * Math.pow(1 - d / glowR, 2));
          if (d < dotR + 1.5) blend(rgba, idx, r, g, b, Math.max(0, Math.min(1, dotR + 0.75 - d)));
          const hd = Math.hypot(x - (cx - dotR * 0.28), y - (dot.cy - dotR * 0.28));
          if (hd < dotR * 0.35) {
            blend(rgba, idx, 255, 255, 255, 0.35 * (1 - hd / (dotR * 0.35)));
          }
        }
      }
    }
  }
  return encodePNG(size, size, rgba);
}

const outDir = path.resolve('public');
fs.mkdirSync(outDir, { recursive: true });
for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]) {
  fs.writeFileSync(path.join(outDir, name), renderIcon(size));
}
