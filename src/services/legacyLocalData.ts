import { STORAGE_PREFIX } from '@/constants';
import type { OrbitaData } from '@/types';
import { COLLECTIONS } from './storage';

function readCollection<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

/**
 * Reads data left behind by a pre-backend, local-only install (same
 * localStorage keys LocalRepository used to write). Returns null when
 * there's nothing to import, so callers can skip offering it.
 */
export function readLegacyLocalData(): OrbitaData | null {
  const entries = COLLECTIONS.map((k) => [k, readCollection(k)] as const);
  const hasAnything = entries.some(([, items]) => items.length > 0);
  if (!hasAnything) return null;
  return Object.fromEntries(entries) as unknown as OrbitaData;
}
