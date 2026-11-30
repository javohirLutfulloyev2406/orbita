import { SCHEMA_VERSION, SEEDED_KEY, STORAGE_PREFIX } from '@/constants';
import type { ExportBundle, OrbitaData, UserSettings } from '@/types';
import { nowIso } from '@/utils/id';
import { repos } from './repositories';
import { COLLECTIONS, request, StorageError } from './storage';
import { buildDemoData } from './seed';
import { settingsService } from './settingsService';

export const emptyData = (): OrbitaData => ({
  tasks: [], planItems: [], goals: [], milestones: [], habits: [], habitLogs: [],
  journal: [], reflections: [], activities: [], inbox: [],
});

/**
 * Replaces every collection at once via a single backend transaction
 * (POST /api/data/replace-all). A naive per-collection replaceAll loop here
 * would risk foreign-key violations and deadlocks across tasks/plan_items,
 * goals/milestones, habits/habit_logs — see DEPLOY.md.
 */
async function writeAll(data: OrbitaData) {
  await request<void>('/data/replace-all', { method: 'POST', body: JSON.stringify(data) });
}

export const dataService = {
  async loadAll(): Promise<OrbitaData> {
    const entries = await Promise.all(COLLECTIONS.map(async (k) => [k, await repos[k].list()] as const));
    return Object.fromEntries(entries) as unknown as OrbitaData;
  },

  /** Seeds demo data exactly once, on the very first launch. */
  async ensureSeeded(weekStartsOn: 0 | 1) {
    if (localStorage.getItem(SEEDED_KEY)) return;
    await writeAll(buildDemoData(weekStartsOn));
    localStorage.setItem(SEEDED_KEY, nowIso());
  },

  async resetToDemo(weekStartsOn: 0 | 1) {
    await writeAll(buildDemoData(weekStartsOn));
    localStorage.setItem(SEEDED_KEY, nowIso());
  },

  async clearAll() {
    await writeAll(emptyData());
    localStorage.setItem(SEEDED_KEY, nowIso());
  },

  async exportBundle(): Promise<ExportBundle> {
    return { app: 'ORBITA', schemaVersion: SCHEMA_VERSION, exportedAt: nowIso(), data: await this.loadAll(), settings: settingsService.get() };
  },

  async importBundle(raw: string): Promise<UserSettings> {
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { throw new StorageError('That file is not valid JSON.'); }
    const b = parsed as Partial<ExportBundle>;
    if (!b || b.app !== 'ORBITA' || typeof b.data !== 'object' || b.data === null) {
      throw new StorageError('That file is not an ORBITA export.');
    }
    const data = emptyData();
    for (const k of COLLECTIONS) {
      const v = (b.data as unknown as Record<string, unknown>)[k];
      if (v !== undefined && !Array.isArray(v)) throw new StorageError(`The "${k}" section of the file is damaged.`);
      (data as unknown as Record<string, unknown[]>)[k] = (v as unknown[] | undefined) ?? [];
    }
    await writeAll(data);
    localStorage.setItem(SEEDED_KEY, nowIso());
    const settings = { ...settingsService.get(), ...(b.settings ?? {}) } as UserSettings;
    settingsService.save(settings);
    return settings;
  },

  /** Approximate storage use in bytes (UTF-16). */
  usage(): number {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith('orbita')) total += (key.length + (localStorage.getItem(key)?.length ?? 0)) * 2;
    }
    return total;
  },
  prefix: STORAGE_PREFIX,
};
