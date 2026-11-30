import type { Goal, GoalMilestone } from '@/types';
import { nowIso, uid } from '@/utils/id';
import { repos } from './repositories';

export type GoalInput = Omit<Goal, 'id' | 'createdAt' | 'updatedAt'>;
export type MilestoneDraft = { id?: string; title: string; targetDate: string; completed: boolean };

export const goalService = {
  list: () => repos.goals.list(),
  listMilestones: () => repos.milestones.list(),

  async create(input: GoalInput, milestones: MilestoneDraft[] = []): Promise<Goal> {
    const ts = nowIso();
    const goal: Goal = { ...input, title: input.title.trim(), id: uid(), createdAt: ts, updatedAt: ts };
    await repos.goals.create(goal);
    await this.saveMilestones(goal.id, milestones);
    return goal;
  },

  async update(id: string, patch: Partial<GoalInput>, milestones?: MilestoneDraft[]) {
    const goal = await repos.goals.update(id, { ...patch, updatedAt: nowIso() });
    if (milestones) await this.saveMilestones(id, milestones);
    return goal;
  },

  /** Replace the milestone set of a goal while keeping ids of existing milestones. */
  async saveMilestones(goalId: string, drafts: MilestoneDraft[]) {
    const all = await repos.milestones.list();
    const others = all.filter((m) => m.goalId !== goalId);
    const next: GoalMilestone[] = drafts
      .filter((d) => d.title.trim())
      .map((d) => {
        const prev = all.find((m) => m.id === d.id);
        return {
          id: d.id ?? uid(), goalId, createdAt: prev?.createdAt ?? nowIso(),
          title: d.title.trim(), targetDate: d.targetDate, completed: d.completed,
        };
      });
    await repos.milestones.replaceAll([...others, ...next]);
  },

  async toggleMilestone(id: string) {
    const m = await repos.milestones.get(id);
    if (m) await repos.milestones.update(id, { completed: !m.completed });
  },

  async remove(id: string) {
    await repos.milestones.removeWhere((m) => m.goalId === id);
    for (const t of await repos.tasks.list()) if (t.goalId === id) await repos.tasks.update(t.id, { goalId: null });
    for (const g of await repos.goals.list()) if (g.parentGoalId === id) await repos.goals.update(g.id, { parentGoalId: null });
    await repos.goals.remove(id);
  },
};
