import type { AnalyticsEventProperties } from "./events";

export function sanitizeAnalyticsProperties(properties: AnalyticsEventProperties & Record<string, unknown>) {
  const safe: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (/(answer|ideaText|finalPath|freeText|rawText|promptText)/i.test(key)) continue;
    if (typeof value === "string") safe[key] = value.slice(0, 120);
    else if (typeof value === "number" && Number.isFinite(value)) safe[key] = value;
    else if (typeof value === "boolean") safe[key] = value;
  }
  return safe;
}
