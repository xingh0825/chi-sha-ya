import type { HistoryEntry } from '../types';

export const HISTORY_STORAGE_KEY = 'chi_sha_ya_lunch_history_v1';
const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;

function isValidEntry(value: unknown): value is HistoryEntry {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.restaurantId === 'string' && typeof record.timestamp === 'number';
}

function pruneExpired(entries: HistoryEntry[], now: number): HistoryEntry[] {
  return entries.filter((entry) => now - entry.timestamp <= THREE_DAYS_MS);
}

export function loadRecentHistory(now = Date.now()): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const fresh = pruneExpired(parsed.filter(isValidEntry), now);
    if (fresh.length !== parsed.length) {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(fresh));
    }
    return fresh;
  } catch {
    return [];
  }
}

export function recordPick(restaurantId: string, now = Date.now()): HistoryEntry[] {
  const existing = loadRecentHistory(now);
  const updated = pruneExpired([...existing, { restaurantId, timestamp: now }], now);
  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
  return updated;
}

export function clearHistory(): void {
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getRecentPickCounts(history: HistoryEntry[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const entry of history) {
    counts.set(entry.restaurantId, (counts.get(entry.restaurantId) ?? 0) + 1);
  }
  return counts;
}
