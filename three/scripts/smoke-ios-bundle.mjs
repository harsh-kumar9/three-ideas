#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "three-ios-bundle-"));
const bundleOutput = path.join(tmpRoot, "main.jsbundle");
const assetsDest = path.join(tmpRoot, "assets");
const expoBin = process.platform === "win32" ? "expo.cmd" : "expo";

try {
  const result = spawnSync(
    expoBin,
    [
      "export:embed",
      "--entry-file",
      "node_modules/expo-router/entry.js",
      "--platform",
      "ios",
      "--dev",
      "false",
      "--reset-cache",
      "--bundle-output",
      bundleOutput,
      "--assets-dest",
      assetsDest,
      "--minify",
      "false"
    ],
    { encoding: "utf8", stdio: "pipe" }
  );

  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);

  if (result.status !== 0) {
    console.error(`iOS bundle smoke failed with exit code ${result.status ?? "unknown"}.`);
    process.exit(result.status ?? 1);
  }
  if (!fs.existsSync(bundleOutput) || fs.statSync(bundleOutput).size === 0) {
    console.error("iOS bundle smoke did not create a non-empty main.jsbundle.");
    process.exit(1);
  }

  console.log(`iOS bundle smoke passed: ${path.basename(bundleOutput)} created.`);
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
