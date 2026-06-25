#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const appDir = path.join(root, "app");
const failures = [];
const routes = listFiles(appDir)
  .filter((filePath) => /\.[jt]sx?$/.test(filePath))
  .map(routeFromFile)
  .filter(Boolean);
const routeShapes = new Set(routes.map((route) => route.shape));

function fail(message) {
  failures.push(message);
}

function routeFromFile(filePath) {
  const relativePath = path.relative(appDir, filePath).replace(/\.[jt]sx?$/, "");
  const parts = relativePath.split(path.sep).filter(Boolean);
  if (parts.some((part) => part === "_layout" || part.startsWith("+"))) return undefined;

  const routeParts = [];
  for (const part of parts) {
    if (part === "index") continue;
    if (/^\(.+\)$/.test(part)) continue;
    routeParts.push(part.replace(/^\[[^\]]+\]$/, "[]"));
  }

  return {
    filePath,
    shape: normalizeRouteShape(`/${routeParts.join("/")}`)
  };
}

function normalizeRouteShape(route) {
  const [withoutHash] = route.split("#");
  const [withoutQuery] = withoutHash.split("?");
  const normalized = withoutQuery.replace(/\/+/g, "/").replace(/\/$/, "");
  return normalized.length > 0 ? normalized : "/";
}

function navigationShape(argument) {
  if (ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument)) {
    return normalizeRouteShape(argument.text);
  }

  if (ts.isTemplateExpression(argument)) {
    let shape = argument.head.text;
    for (const span of argument.templateSpans) {
      shape += "[]" + span.literal.text;
    }
    return normalizeRouteShape(shape);
  }

  return undefined;
}

function isRouterNavigation(node) {
  if (!ts.isCallExpression(node)) return false;
  if (!ts.isPropertyAccessExpression(node.expression)) return false;
  const { expression, name } = node.expression;
  return ts.isIdentifier(expression) && expression.text === "router" && ["push", "replace", "navigate"].includes(name.text);
}

for (const filePath of listSourceFiles(path.join(root, "app")).concat(listSourceFiles(path.join(root, "src")))) {
  const source = fs.readFileSync(filePath, "utf8");
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const relativePath = path.relative(root, filePath);

  visit(sourceFile, (node) => {
    if (!isRouterNavigation(node)) return;
    const [argument] = node.arguments;
    if (!argument) {
      fail(`${relativePath} calls router navigation without a route argument.`);
      return;
    }

    const shape = navigationShape(argument);
    if (!shape) return;
    if (/^(https?:|mailto:|tel:)/i.test(shape)) return;
    if (!shape.startsWith("/")) {
      fail(`${relativePath} uses a non-absolute internal route: ${shape}`);
      return;
    }
    if (!routeShapes.has(shape)) {
      fail(`${relativePath} navigates to ${shape}, but no matching app route exists.`);
    }
  });
}

if (failures.length > 0) {
  for (const message of failures) console.error(`NAVIGATION AUDIT ERROR: ${message}`);
  process.exit(1);
}

console.log(`Navigation audit passed: ${routeShapes.size} routes and internal router destinations are aligned.`);

function visit(node, callback) {
  callback(node);
  ts.forEachChild(node, (child) => visit(child, callback));
}

function listSourceFiles(directory) {
  return listFiles(directory).filter((filePath) => /\.[jt]sx?$/.test(filePath));
}

function listFiles(directory) {
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return listFiles(entryPath);
    return [entryPath];
  });
}
