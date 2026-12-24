import type { Threshold } from "./types";

const KEY = "threshold.entries.v1";

export function loadThresholds(): Threshold[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Threshold[];
    if (!Array.isArray(parsed)) return [];
    return parsed.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch {
    return [];
  }
}

export function saveThresholds(items: Threshold[]): void {
  localStorage.setItem(KEY, JSON.stringify(items));
}

export function exportJson(items: Threshold[]): string {
  return JSON.stringify(items, null, 2);
}

export function importJson(text: string): Threshold[] {
  const parsed = JSON.parse(text) as Threshold[];
  if (!Array.isArray(parsed)) throw new Error("Invalid format");
  return parsed;
}
