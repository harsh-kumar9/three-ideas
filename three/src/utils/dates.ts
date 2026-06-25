export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function dateKeyToUtcMs(dateKey: string): number {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) {
    throw new Error(`Invalid date key: ${dateKey}`);
  }
  return Date.UTC(year, month - 1, day);
}

export function diffDateKeys(fromDateKey: string, toDateKey: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((dateKeyToUtcMs(toDateKey) - dateKeyToUtcMs(fromDateKey)) / msPerDay);
}

export function formatFriendlyDate(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) return dateKey;
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(new Date(year, month - 1, day));
}
