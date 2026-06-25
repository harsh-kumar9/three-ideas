#!/usr/bin/env node
import fs from "node:fs";

const mode = process.argv[2];
const failures = [];

function fail(message) {
  failures.push(message);
}

if (mode === "build") {
  if (process.env.EAS_BUILD_UPLOAD_APPROVED !== "1") {
    fail("EAS_BUILD_UPLOAD_APPROVED=1 is required before running an EAS cloud build because it uploads project source to Expo.");
  }
} else if (mode === "deploy:web") {
  if (process.env.EAS_WEB_DEPLOY_APPROVED !== "1") {
    fail("EAS_WEB_DEPLOY_APPROVED=1 is required before publishing the public web build with EAS Deploy.");
  }
} else if (mode === "submit:ios") {
  if (process.env.APP_STORE_CONNECT_READY !== "1") {
    fail("APP_STORE_CONNECT_READY=1 is required before submitting to App Store Connect.");
  }
} else if (mode === "asc:connect") {
  if (process.env.APP_STORE_CONNECT_READY !== "1") {
    fail("APP_STORE_CONNECT_READY=1 is required before connecting EAS to an App Store Connect app record.");
  }
} else if (mode === "submit:android") {
  if (process.env.PLAY_CONSOLE_READY !== "1") {
    fail("PLAY_CONSOLE_READY=1 is required before submitting to Google Play.");
  }
} else if (mode === "metadata:push") {
  if (process.env.APP_STORE_CONNECT_READY !== "1") {
    fail("APP_STORE_CONNECT_READY=1 is required before pushing App Store metadata.");
  }

  const storeConfig = fs.readFileSync(new URL("../store.config.json", import.meta.url), "utf8");
  if (/replace-with-public-host\.example|TBD/i.test(storeConfig)) {
    fail("store.config.json must use real public support/privacy URLs before pushing App Store metadata.");
  }
} else {
  fail("Usage: node scripts/guard-eas-command.mjs build|deploy:web|asc:connect|submit:ios|submit:android|metadata:push");
}

if (failures.length > 0) {
  for (const message of failures) console.error(`EAS COMMAND GUARD: ${message}`);
  process.exit(1);
}

console.log(`EAS command guard passed for ${mode}.`);
