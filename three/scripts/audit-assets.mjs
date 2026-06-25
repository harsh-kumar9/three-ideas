#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const assetsDir = path.join(root, "assets");
const appConfig = require(path.join(root, "app.config.js")).expo;
const tokens = JSON.parse(fs.readFileSync(path.join(root, "design", "design-tokens.json"), "utf8"));
const failures = [];

const expected = {
  "icon.png": { width: 1024, height: 1024, opaque: true, cornerColor: tokens.color.iconField },
  "adaptive-icon.png": { width: 1024, height: 1024, transparentCorners: true },
  "splash-icon.png": { width: 1024, height: 1024, transparentCorners: true },
  "favicon.png": { width: 96, height: 96, opaque: true, cornerColor: tokens.color.iconField },
  "notification-icon.png": { width: 96, height: 96, transparentCorners: true, whiteOnly: true }
};

function fail(message) {
  failures.push(message);
}

for (const [filename, rules] of Object.entries(expected)) {
  const filePath = path.join(assetsDir, filename);
  if (!fs.existsSync(filePath)) {
    fail(`Missing asset: assets/${filename}`);
    continue;
  }

  const png = readPng(filePath);
  if (png.width !== rules.width || png.height !== rules.height) {
    fail(`assets/${filename} is ${png.width}x${png.height}; expected ${rules.width}x${rules.height}.`);
  }
  if (png.bitDepth !== 8 || png.colorType !== 6) {
    fail(`assets/${filename} must be 8-bit RGBA PNG; found bitDepth=${png.bitDepth}, colorType=${png.colorType}.`);
  }
  if (rules.opaque && png.alpha.transparent > 0) {
    fail(`assets/${filename} should be fully opaque but has ${png.alpha.transparent} transparent pixels.`);
  }
  if (rules.transparentCorners && !cornersAreTransparent(png)) {
    fail(`assets/${filename} should have transparent corners for platform masking/composition.`);
  }
  if (rules.cornerColor && !cornerMatches(png, hex(rules.cornerColor))) {
    fail(`assets/${filename} should use color.canvas in its corners.`);
  }
  if (rules.whiteOnly && hasNonWhiteVisiblePixel(png)) {
    fail(`assets/${filename} should use white-only visible pixels for notification rendering.`);
  }
  if (png.alpha.visible < png.width * png.height * 0.015) {
    fail(`assets/${filename} has too few visible pixels to represent the brand mark.`);
  }
}

assertConfigPath(appConfig.icon, "./assets/icon.png", "expo.icon");
assertConfigPath(appConfig.splash?.image, "./assets/splash-icon.png", "expo.splash.image");
assertConfigPath(appConfig.android?.adaptiveIcon?.foregroundImage, "./assets/adaptive-icon.png", "expo.android.adaptiveIcon.foregroundImage");
assertConfigPath(appConfig.web?.favicon, "./assets/favicon.png", "expo.web.favicon");

const notificationPlugin = appConfig.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === "expo-notifications");
const notificationOptions = Array.isArray(notificationPlugin) ? notificationPlugin[1] : undefined;
assertConfigPath(notificationOptions?.icon, "./assets/notification-icon.png", "expo-notifications.icon");
if (notificationOptions?.color !== tokens.color.accent) fail("expo-notifications.color must match design token color.accent.");

const splashPlugin = appConfig.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === "expo-splash-screen");
const splashOptions = Array.isArray(splashPlugin) ? splashPlugin[1] : undefined;
assertConfigPath(splashOptions?.image, "./assets/splash-icon.png", "expo-splash-screen.image");
if (appConfig.splash?.backgroundColor !== tokens.color.canvas) fail("expo.splash.backgroundColor must match design token color.canvas.");
if (splashOptions?.backgroundColor !== tokens.color.canvas) fail("expo-splash-screen.backgroundColor must match design token color.canvas.");
if (appConfig.android?.adaptiveIcon?.backgroundColor !== tokens.color.iconField) fail("android adaptive icon backgroundColor must match color.iconField.");

if (failures.length > 0) {
  for (const message of failures) console.error(`ASSET AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Asset audit passed: app icons, splash, favicon, notification icon, and Expo config references are aligned.");

function assertConfigPath(value, expectedPath, label) {
  if (value !== expectedPath) fail(`${label} should be ${expectedPath}; found ${value ?? "missing"}.`);
}

function readPng(filePath) {
  const buffer = fs.readFileSync(filePath);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!buffer.subarray(0, 8).equals(signature)) {
    throw new Error(`${filePath} is not a PNG file.`);
  }

  let offset = 8;
  let width;
  let height;
  let bitDepth;
  let colorType;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString("ascii");
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    offset += 12 + length;
  }

  if (!width || !height || bitDepth !== 8 || colorType !== 6) {
    return { width, height, bitDepth, colorType, pixels: Buffer.alloc(0), alpha: { visible: 0, transparent: 0 } };
  }

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)];
    if (filter !== 0) throw new Error(`${filePath} uses unsupported PNG filter ${filter}; generated assets should use filter 0.`);
    raw.copy(pixels, y * stride, y * (stride + 1) + 1, y * (stride + 1) + 1 + stride);
  }

  let visible = 0;
  let transparent = 0;
  for (let index = 3; index < pixels.length; index += 4) {
    if (pixels[index] === 0) transparent += 1;
    else visible += 1;
  }
  return { width, height, bitDepth, colorType, pixels, alpha: { visible, transparent } };
}

function cornersAreTransparent(png) {
  return [
    pixelAt(png, 0, 0),
    pixelAt(png, png.width - 1, 0),
    pixelAt(png, 0, png.height - 1),
    pixelAt(png, png.width - 1, png.height - 1)
  ].every((pixel) => pixel[3] === 0);
}

function cornerMatches(png, color) {
  return [pixelAt(png, 0, 0), pixelAt(png, png.width - 1, png.height - 1)].every(
    (pixel) => pixel[0] === color[0] && pixel[1] === color[1] && pixel[2] === color[2] && pixel[3] === 255
  );
}

function hasNonWhiteVisiblePixel(png) {
  for (let index = 0; index < png.pixels.length; index += 4) {
    if (png.pixels[index + 3] === 0) continue;
    if (png.pixels[index] !== 255 || png.pixels[index + 1] !== 255 || png.pixels[index + 2] !== 255) return true;
  }
  return false;
}

function pixelAt(png, x, y) {
  const index = (y * png.width + x) * 4;
  return [png.pixels[index], png.pixels[index + 1], png.pixels[index + 2], png.pixels[index + 3]];
}

function hex(value) {
  const clean = value.replace("#", "");
  return [
    Number.parseInt(clean.slice(0, 2), 16),
    Number.parseInt(clean.slice(2, 4), 16),
    Number.parseInt(clean.slice(4, 6), 16)
  ];
}
