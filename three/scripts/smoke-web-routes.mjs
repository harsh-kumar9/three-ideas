#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDistServer } from "./serve-dist.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const dist = path.join(root, "dist");
const host = "127.0.0.1";
const failures = [];

const routeChecks = [
  ["/", ["Three ideas. One choice. One twist.", "Loading your ideas..."]],
  ["/privacy", ["Your answers stay on this device", "draft/background", "reminder permission", "never include written idea text"]],
  ["/support", ["Need help with THREE", "feedback prompt does not attach"]],
  ["/settings", ["Usage analytics", "Delete local data"]],
  ["/trail", ["Trail"]],
  ["/play/s01-01-rain-check", ["This challenge is not available."]],
  ["/trail/response-smoke", ["This idea is not available."]],
  ["/_sitemap", []],
  ["/+not-found", ["Page could not be found", "Return to Today"]]
];

function fail(message) {
  failures.push(message);
}

if (!fs.existsSync(dist)) {
  fail("Missing dist/. Run `pnpm build:web` before `pnpm smoke:web-routes`.");
}

let server;
if (failures.length === 0) {
  server = createDistServer(dist);
  await listen(server);
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : undefined;

  if (!port) {
    fail("Preview server did not expose a localhost port.");
  } else {
    const origin = `http://${host}:${port}`;

    for (const [route, needles] of routeChecks) {
      await expectRoute(origin, route, needles);
    }

    await expectStatus(origin, "/missing-route", 404);
    await expectRawStatus(origin, "/%2e%2e/package.json", 403);
    await expectRawStatus(origin, "/..%2fpackage.json", 403);
  }
}

if (server) await close(server);

if (failures.length > 0) {
  for (const message of failures) console.error(`WEB ROUTE SMOKE ERROR: ${message}`);
  process.exit(1);
}

console.log(`Web route smoke passed: ${routeChecks.length} clean routes returned expected release content.`);

async function listen(serverToStart) {
  await new Promise((resolve, reject) => {
    serverToStart.once("error", reject);
    serverToStart.listen(0, host, resolve);
  });
}

async function close(serverToClose) {
  await new Promise((resolve, reject) => {
    serverToClose.close((error) => (error ? reject(error) : resolve()));
  });
}

async function expectRoute(origin, route, needles) {
  const response = await fetch(`${origin}${route}`);
  const body = await response.text();
  const contentType = response.headers.get("content-type") ?? "";

  if (response.status !== 200) {
    fail(`${route} returned ${response.status}; expected 200.`);
  }
  if (!contentType.includes("text/html")) {
    fail(`${route} returned content-type ${contentType}; expected text/html.`);
  }

  for (const needle of needles) {
    if (!body.includes(needle)) {
      fail(`${route} response is missing expected copy: ${needle}`);
    }
  }
}

async function expectStatus(origin, route, expectedStatus) {
  const response = await fetch(`${origin}${route}`);
  await response.arrayBuffer();
  if (response.status !== expectedStatus) {
    fail(`${route} returned ${response.status}; expected ${expectedStatus}.`);
  }
}

async function expectRawStatus(origin, route, expectedStatus) {
  const url = new URL(origin);
  const status = await new Promise((resolve, reject) => {
    const request = http.request(
      {
        host: url.hostname,
        port: url.port,
        method: "GET",
        path: route
      },
      (response) => {
        response.resume();
        response.on("end", () => resolve(response.statusCode));
      }
    );
    request.on("error", reject);
    request.end();
  });

  if (status !== expectedStatus) {
    fail(`${route} returned ${status}; expected ${expectedStatus}.`);
  }
}
