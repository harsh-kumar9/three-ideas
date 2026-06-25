#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];

function fail(message) {
  failures.push(message);
}

for (const filePath of listSourceFiles(path.join(root, "app")).concat(listSourceFiles(path.join(root, "src")))) {
  const relativePath = path.relative(root, filePath);
  const text = fs.readFileSync(filePath, "utf8");

  for (const block of extractJsxBlocks(text, "Pressable")) {
    if (!/accessibilityRole=/.test(block)) {
      fail(`${relativePath} has a Pressable without accessibilityRole.`);
    }
    if (!/accessibilityLabel=/.test(block) && !/aria-label=/.test(block)) {
      fail(`${relativePath} has a Pressable without an accessibility label.`);
    }
  }

  for (const block of extractJsxBlocks(text, "TextInput")) {
    if (!/accessibilityLabel=/.test(block)) {
      fail(`${relativePath} has a TextInput without accessibilityLabel.`);
    }
  }

  for (const block of extractJsxBlocks(text, "Switch")) {
    if (!/accessibilityLabel=/.test(block)) {
      fail(`${relativePath} has a Switch without accessibilityLabel.`);
    }
  }
}

const primaryButton = fs.readFileSync(path.join(root, "src", "components", "PrimaryButton.tsx"), "utf8");
if (!/accessibilityState=\{\{ disabled: unavailable, busy: loading \}\}/.test(primaryButton)) {
  fail("PrimaryButton must expose disabled and busy accessibility state.");
}

if (failures.length > 0) {
  for (const message of failures) console.error(`ACCESSIBILITY AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log("Accessibility audit passed: pressables, text inputs, switches, and shared button state have accessible affordances.");

function extractJsxBlocks(text, componentName) {
  const blocks = [];
  const pattern = new RegExp(`<${componentName}\\b`, "g");
  let match;
  while ((match = pattern.exec(text)) !== null) {
    let cursor = match.index;
    let quote;
    while (cursor < text.length) {
      const char = text[cursor];
      if (quote) {
        if (char === quote && text[cursor - 1] !== "\\") quote = undefined;
      } else if (char === '"' || char === "'" || char === "`") {
        quote = char;
      } else if (char === ">") {
        blocks.push(text.slice(match.index, cursor + 1));
        break;
      }
      cursor += 1;
    }
  }
  return blocks;
}

function listSourceFiles(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listSourceFiles(entryPath);
    if (/\.(ts|tsx)$/.test(entry.name)) return [entryPath];
    return [];
  });
}
