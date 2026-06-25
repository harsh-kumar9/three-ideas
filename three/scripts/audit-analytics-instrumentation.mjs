#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const failures = [];
const eventTypes = fs.readFileSync(path.join(root, "src", "analytics", "events.ts"), "utf8");
const eventUnion = eventTypes.split("export interface AnalyticsEventProperties")[0];
const declaredEvents = [...eventUnion.matchAll(/\|\s*"([^"]+)"/g)].map((match) => match[1]);
const expectedScreens = ["today", "play", "trail", "trail_detail", "settings", "privacy", "support"];
const emittedEvents = new Map();
const screenViews = new Map();

for (const eventName of declaredEvents) {
  emittedEvents.set(eventName, []);
}
for (const screen of expectedScreens) {
  screenViews.set(screen, []);
}

for (const filePath of listSourceFiles(path.join(root, "app")).concat(listSourceFiles(path.join(root, "src")))) {
  const source = fs.readFileSync(filePath, "utf8");
  const sourceFile = ts.createSourceFile(filePath, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const relativePath = path.relative(root, filePath);

  visit(sourceFile, (node) => {
    if (!ts.isCallExpression(node)) return;
    const eventName = analyticsEventName(node);
    if (!eventName) return;

    if (!emittedEvents.has(eventName)) {
      failures.push(`${relativePath} emits undeclared analytics event: ${eventName}`);
      return;
    }

    emittedEvents.get(eventName).push(relativePath);

    if (eventName === "screen_view") {
      const properties = analyticsProperties(node);
      const screenValue = properties ? stringProperty(properties, "screen") : undefined;
      if (screenValue) {
        if (!screenViews.has(screenValue)) failures.push(`${relativePath} tracks unknown screen_view screen: ${screenValue}`);
        else screenViews.get(screenValue).push(relativePath);
      }
    }
  });
}

for (const [eventName, callSites] of emittedEvents) {
  if (callSites.length === 0) failures.push(`Analytics event ${eventName} is declared but has no product call site.`);
}

for (const [screen, callSites] of screenViews) {
  if (callSites.length === 0) failures.push(`screen_view for ${screen} is not instrumented.`);
}

if (failures.length > 0) {
  for (const message of failures) console.error(`ANALYTICS INSTRUMENTATION ERROR: ${message}`);
  process.exit(1);
}

const eventCount = [...emittedEvents.values()].reduce((sum, callSites) => sum + callSites.length, 0);
console.log(
  `Analytics instrumentation audit passed: ${declaredEvents.length} events, ${eventCount} call sites, and ${expectedScreens.length} screen views covered.`
);

function analyticsEventName(node) {
  if (ts.isIdentifier(node.expression) && node.expression.text === "track") {
    return stringArgument(node, 0);
  }
  if (ts.isIdentifier(node.expression) && node.expression.text === "trackAnalytics") {
    return stringArgument(node, 1);
  }
  return undefined;
}

function analyticsProperties(node) {
  if (ts.isIdentifier(node.expression) && node.expression.text === "track") {
    return objectArgument(node, 1);
  }
  if (ts.isIdentifier(node.expression) && node.expression.text === "trackAnalytics") {
    return objectArgument(node, 2);
  }
  return undefined;
}

function stringArgument(node, index) {
  const argument = node.arguments[index];
  if (!argument) return undefined;
  if (ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument)) return argument.text;
  return undefined;
}

function objectArgument(node, index) {
  const argument = node.arguments[index];
  return argument && ts.isObjectLiteralExpression(argument) ? argument : undefined;
}

function stringProperty(object, propertyName) {
  for (const property of object.properties) {
    if (!ts.isPropertyAssignment(property)) continue;
    const name = property.name;
    const key = ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : undefined;
    if (key !== propertyName) continue;
    const initializer = property.initializer;
    if (ts.isStringLiteral(initializer) || ts.isNoSubstitutionTemplateLiteral(initializer)) return initializer.text;
  }
  return undefined;
}

function visit(node, callback) {
  callback(node);
  ts.forEachChild(node, (child) => visit(child, callback));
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
