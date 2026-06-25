export function normalizeExactDuplicate(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase();
}

export function sanitizeSingleLine(value: string, maxLength: number): string {
  return value.replace(/\s*\n+\s*/g, " ").slice(0, maxLength);
}

export function trimStoredText(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function hasExactDuplicates(values: string[]): boolean {
  const seen = new Set<string>();
  for (const value of values) {
    const normalized = normalizeExactDuplicate(value);
    if (!normalized) continue;
    if (seen.has(normalized)) return true;
    seen.add(normalized);
  }
  return false;
}

export function areThreeIdeasValid(ideas: [string, string, string]): boolean {
  return ideas.every((idea) => normalizeExactDuplicate(idea).length > 0) && !hasExactDuplicates(ideas);
}
