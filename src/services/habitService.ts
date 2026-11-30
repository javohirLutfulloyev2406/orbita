import type { Habit, ISODate } from '@/types';
import { nowIso, uid } from '@/utils/id';
import { repos } from './repositories';

export type HabitInput = Omit<Habit, 'id' | 'createdAt'>;

export const habitService = {
  list: () => repos.habits.list(),
  listLogs: () => repos.habitLogs.list(),
  create: (input: HabitInput) => repos.habits.create({ ...input, id: uid(), createdAt: nowIso() }),
  update: (id: string, patch: Partial<HabitInput>) => repos.habits.update(id, patch),
  setActive: (id: string, isActive: boolean) => repos.habits.update(id, { isActive }),

  /** One log per habit per day. Toggling removes the log rather than storing a "false" row. */
  async toggle(habitId: string, date: ISODate): Promise<boolean> {
    const logs = await repos.habitLogs.list();
    const existing = logs.find((l) => l.habitId === habitId && l.date === date);
    if (existing) {
      await repos.habitLogs.remove(existing.id);
      return false;
    }
    await repos.habitLogs.create({ id: uid(), habitId, date, completed: true, completedAt: nowIso(), createdAt: nowIso() });
    return true;
  },

  async remove(id: string) {
    await repos.habitLogs.removeWhere((l) => l.habitId === id);
    await repos.habits.remove(id);
  },
};
