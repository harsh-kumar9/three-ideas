#!/usr/bin/env node
import packageJson from "../package.json" with { type: "json" };

const apiKey = process.env.EXPO_PUBLIC_POSTHOG_API_KEY;
const host = (process.env.EXPO_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com").replace(/\/$/, "");
const dryRun = process.argv.includes("--dry-run");
const failures = [];

function fail(message) {
  failures.push(message);
}

if (!apiKey || !apiKey.startsWith("phc_") || /your_project_key/i.test(apiKey)) {
  fail("Set EXPO_PUBLIC_POSTHOG_API_KEY to the real PostHog Project API key before running this smoke test.");
}
if (process.env.EXPO_PUBLIC_ANALYTICS_DISABLED === "1") {
  fail("EXPO_PUBLIC_ANALYTICS_DISABLED=1 would disable analytics for a TestFlight learning build.");
}
if (!/^https:\/\/[^/]+/.test(host)) {
  fail("EXPO_PUBLIC_POSTHOG_HOST must be an https URL.");
}

const payload = {
  api_key: apiKey,
  event: "posthog_smoke_test",
  distinct_id: "three-release-smoke",
  timestamp: new Date().toISOString(),
  properties: {
    appVersion: packageJson.version,
    platform: "release-smoke",
    schemaVersion: 1,
    source: "developer",
    containsPrivateText: false
  }
};

const forbiddenPayloadText = JSON.stringify(payload);
for (const forbidden of ["ideaText", "finalPath", "promptText", "rawText", "answer", "email", "name"]) {
  if (new RegExp(forbidden, "i").test(forbiddenPayloadText)) {
    fail(`Smoke-test payload unexpectedly contains forbidden text key: ${forbidden}`);
  }
}

if (failures.length > 0) {
  for (const message of failures) console.error(`POSTHOG SMOKE ERROR: ${message}`);
  process.exit(1);
}

if (dryRun) {
  console.log("PostHog smoke payload is valid. Dry run did not send an event.");
  console.log(`Host: ${host}`);
  console.log(`Event: ${payload.event}`);
  process.exit(0);
}

const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), 5000);

try {
  const response = await fetch(`${host}/capture/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: controller.signal
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    console.error(`POSTHOG SMOKE ERROR: capture returned HTTP ${response.status}.`);
    if (body) console.error(body.slice(0, 500));
    process.exit(1);
  }

  console.log("PostHog smoke event accepted.");
  console.log("Verify the posthog_smoke_test event in the PostHog project before the TestFlight learning build.");
} catch (error) {
  console.error(`POSTHOG SMOKE ERROR: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
} finally {
  clearTimeout(timeout);
}
