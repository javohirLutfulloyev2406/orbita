import type { DailyReflection, ISODate, JournalEntry } from '@/types';
import { nowIso, uid } from '@/utils/id';
import { repos } from './repositories';

export type JournalInput = Omit<JournalEntry, 'id' | 'createdAt' | 'updatedAt'>;
export type ReflectionInput = Omit<DailyReflection, 'id' | 'createdAt' | 'updatedAt'>;

export const journalService = {
  list: () => repos.journal.list(),
  create: (input: JournalInput) => {
    const ts = nowIso();
    return repos.journal.create({ ...input, id: uid(), createdAt: ts, updatedAt: ts });
  },
  update: (id: string, patch: Partial<JournalInput>) => repos.journal.update(id, { ...patch, updatedAt: nowIso() }),
  remove: (id: string) => repos.journal.remove(id),
};

export const reflectionService = {
  list: () => repos.reflections.list(),
  getByDate: async (date: ISODate) => (await repos.reflections.list()).find((r) => r.date === date),
  /** One reflection per day: saving again updates it. */
  async save(input: ReflectionInput) {
    const existing = await this.getByDate(input.date);
    if (existing) return repos.reflections.update(existing.id, { ...input, updatedAt: nowIso() });
    const ts = nowIso();
    return repos.reflections.create({ ...input, id: uid(), createdAt: ts, updatedAt: ts });
  },
  remove: (id: string) => repos.reflections.remove(id),
};
