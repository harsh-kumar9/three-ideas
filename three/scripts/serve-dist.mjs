#!/usr/bin/env node
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const dist = path.join(root, "dist");

export const cleanRoutes = new Map([
  ["/", "index.html"],
  ["/privacy", "privacy.html"],
  ["/support", "support.html"],
  ["/settings", "settings.html"],
  ["/trail", "trail/index.html"],
  ["/_sitemap", "_sitemap.html"],
  ["/+not-found", "+not-found.html"]
]);

export function resolveCleanRoute(pathname) {
  const staticRoute = cleanRoutes.get(pathname);
  if (staticRoute) return staticRoute;
  if (/^\/play\/[^/]+\/?$/.test(pathname)) return "play/[challengeId].html";
  if (/^\/trail\/[^/]+\/?$/.test(pathname)) return "trail/[responseId].html";
  return undefined;
}

const contentTypes = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".ico", "image/x-icon"],
  [".js", "text/javascript; charset=utf-8"],
  [".json", "application/json; charset=utf-8"],
  [".png", "image/png"],
  [".svg", "image/svg+xml"],
  [".ttf", "font/ttf"],
  [".txt", "text/plain; charset=utf-8"],
  [".webmanifest", "application/manifest+json; charset=utf-8"]
]);

export function createDistServer(distDirectory = dist) {
  const distRoot = path.resolve(distDirectory);

  return http.createServer((request, response) => {
    const rawTarget = request.url || "/";
    if (/%2e|%2f|%5c/i.test(rawTarget)) {
      response.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
      response.end("Forbidden");
      return;
    }

    const url = new URL(rawTarget, "http://localhost");
    const cleanRoute = resolveCleanRoute(url.pathname);
    let relativePath;
    try {
      relativePath = cleanRoute ?? decodeURIComponent(url.pathname.replace(/^\/+/, ""));
    } catch {
      response.writeHead(400, { "content-type": "text/plain; charset=utf-8" });
      response.end("Bad request");
      return;
    }
    const filePath = path.resolve(distRoot, relativePath);

    if (filePath !== distRoot && !filePath.startsWith(`${distRoot}${path.sep}`)) {
      response.writeHead(403, { "content-type": "text/plain; charset=utf-8" });
      response.end("Forbidden");
      return;
    }

    fs.stat(filePath, (statError, stat) => {
      if (statError || !stat.isFile()) {
        response.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        response.end("Not found");
        return;
      }

      response.writeHead(200, {
        "cache-control": "no-store",
        "content-type": contentTypes.get(path.extname(filePath)) || "application/octet-stream"
      });
      fs.createReadStream(filePath).pipe(response);
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const host = process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT || "4174");

  if (!fs.existsSync(dist)) {
    console.error("Missing dist/. Run `pnpm build:web` before `pnpm preview:web`.");
    process.exit(1);
  }

  const server = createDistServer(dist);
  server.listen(port, host, () => {
    console.log(`Previewing dist at http://${host}:${port}`);
    console.log("Clean routes enabled for /privacy, /support, /settings, /trail, /play/:challengeId, /trail/:responseId, /_sitemap, and /+not-found.");
  });
}
