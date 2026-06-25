#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const assetsDir = path.join(root, "assets");
const designTokens = JSON.parse(fs.readFileSync(path.join(root, "design", "design-tokens.json"), "utf8"));
fs.mkdirSync(assetsDir, { recursive: true });

const colors = {
  canvas: hex(designTokens.color.canvas),
  iconField: hex(designTokens.color.iconField),
  ink: hex(designTokens.color.ink),
  accent: hex(designTokens.color.accent),
  twist: hex(designTokens.color.twist),
  success: hex(designTokens.color.success),
  transparent: [0, 0, 0, 0],
  white: [255, 255, 255, 255]
};

writePng("icon.png", drawMark(1024, colors.iconField, true, "light"));
writePng("adaptive-icon.png", drawMark(1024, colors.transparent, false, "light"));
writePng("splash-icon.png", drawMark(1024, colors.transparent, false));
writePng("favicon.png", drawMark(96, colors.iconField, true, "light"));
writePng("notification-icon.png", drawNotificationIcon(96));

function drawMark(size, background, includeShadow, tone = "brand") {
  const image = createImage(size, size, background);
  const unit = size / 1024;

  if (includeShadow) {
    drawThinkingFork(image, unit, {
      offsetX: 18 * unit,
      offsetY: 22 * unit,
      line: [25, 24, 23, 32],
      joint: [25, 24, 23, 32],
      ideaTop: [25, 24, 23, 32],
      ideaMiddle: [25, 24, 23, 32],
      ideaBottom: [25, 24, 23, 32],
      twist: [25, 24, 23, 32]
    });
  }

  drawThinkingFork(image, unit, markPalette(tone));
  return image;
}

function markPalette(tone) {
  if (tone === "light") {
    return {
      offsetX: 0,
      offsetY: 0,
      line: colors.canvas,
      joint: colors.canvas,
      ideaTop: colors.canvas,
      ideaMiddle: colors.white,
      ideaBottom: colors.canvas,
      twist: colors.twist
    };
  }

  return {
    offsetX: 0,
    offsetY: 0,
    line: colors.accent,
    joint: colors.accent,
    ideaTop: colors.accent,
    ideaMiddle: colors.ink,
    ideaBottom: colors.success,
    twist: colors.twist
  };
}

function drawNotificationIcon(size) {
  const image = createImage(size, size, colors.transparent);
  drawThinkingFork(image, size / 1024, {
    offsetX: 0,
    offsetY: 0,
    line: colors.white,
    joint: colors.white,
    ideaTop: colors.white,
    ideaMiddle: colors.white,
    ideaBottom: colors.white,
    twist: colors.white
  });
  return image;
}

function drawThinkingFork(image, unit, palette) {
  const top = point(306, 292, unit, palette);
  const middle = point(306, 512, unit, palette);
  const bottom = point(306, 732, unit, palette);
  const joint = point(548, 512, unit, palette);
  const twist = point(742, 624, unit, palette);
  const stroke = 64 * unit;

  line(image, top.x, top.y, joint.x, joint.y, palette.line, stroke);
  line(image, middle.x, middle.y, joint.x, joint.y, palette.line, stroke);
  line(image, bottom.x, bottom.y, joint.x, joint.y, palette.line, stroke);
  line(image, joint.x, joint.y, twist.x, twist.y, palette.twist, stroke);

  circle(image, top.x, top.y, 70 * unit, palette.ideaTop);
  circle(image, middle.x, middle.y, 70 * unit, palette.ideaMiddle);
  circle(image, bottom.x, bottom.y, 70 * unit, palette.ideaBottom);
  circle(image, joint.x, joint.y, 86 * unit, palette.joint);
  circle(image, twist.x, twist.y, 86 * unit, palette.twist);
}

function point(x, y, unit, palette) {
  return {
    x: x * unit + palette.offsetX,
    y: y * unit + palette.offsetY
  };
}

function createImage(width, height, fill) {
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = fill[0];
    data[i * 4 + 1] = fill[1];
    data[i * 4 + 2] = fill[2];
    data[i * 4 + 3] = fill[3];
  }
  return { width, height, data };
}

function circle(image, cx, cy, radius, color) {
  const minX = Math.max(0, Math.floor(cx - radius));
  const maxX = Math.min(image.width, Math.ceil(cx + radius));
  const minY = Math.max(0, Math.floor(cy - radius));
  const maxY = Math.min(image.height, Math.ceil(cy + radius));
  for (let y = minY; y < maxY; y += 1) {
    for (let x = minX; x < maxX; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= radius * radius) blendPixel(image, x, y, color);
    }
  }
}

function line(image, x1, y1, x2, y2, color, thickness) {
  const half = thickness / 2;
  const minX = Math.max(0, Math.floor(Math.min(x1, x2) - half));
  const maxX = Math.min(image.width, Math.ceil(Math.max(x1, x2) + half));
  const minY = Math.max(0, Math.floor(Math.min(y1, y2) - half));
  const maxY = Math.min(image.height, Math.ceil(Math.max(y1, y2) + half));
  const lengthSq = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  for (let y = minY; y < maxY; y += 1) {
    for (let x = minX; x < maxX; x += 1) {
      const t = Math.max(0, Math.min(1, ((x - x1) * (x2 - x1) + (y - y1) * (y2 - y1)) / lengthSq));
      const px = x1 + t * (x2 - x1);
      const py = y1 + t * (y2 - y1);
      if ((x - px) ** 2 + (y - py) ** 2 <= half * half) blendPixel(image, x, y, color);
    }
  }
}

function blendPixel(image, x, y, source) {
  const index = (y * image.width + x) * 4;
  const alpha = source[3] / 255;
  const inverse = 1 - alpha;
  image.data[index] = Math.round(source[0] * alpha + image.data[index] * inverse);
  image.data[index + 1] = Math.round(source[1] * alpha + image.data[index + 1] * inverse);
  image.data[index + 2] = Math.round(source[2] * alpha + image.data[index + 2] * inverse);
  image.data[index + 3] = Math.round(255 * (alpha + (image.data[index + 3] / 255) * inverse));
}

function writePng(filename, image) {
  const raw = Buffer.alloc((image.width * 4 + 1) * image.height);
  for (let y = 0; y < image.height; y += 1) {
    const rowStart = y * (image.width * 4 + 1);
    raw[rowStart] = 0;
    image.data.copy(raw, rowStart + 1, y * image.width * 4, (y + 1) * image.width * 4);
  }
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr(image.width, image.height)),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0))
  ]);
  fs.writeFileSync(path.join(assetsDir, filename), png);
}

function ihdr(width, height) {
  const buffer = Buffer.alloc(13);
  buffer.writeUInt32BE(width, 0);
  buffer.writeUInt32BE(height, 4);
  buffer[8] = 8;
  buffer[9] = 6;
  return buffer;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) {
      crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function hex(value) {
  const clean = value.replace("#", "");
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16),
    255
  ];
}
