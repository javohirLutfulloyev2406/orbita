import type { Activity } from '@/types';
import { nowIso, uid } from '@/utils/id';
import { repos } from './repositories';

export type ActivityInput = Omit<Activity, 'id' | 'createdAt'>;

export const activityService = {
  list: () => repos.activities.list(),
  create: (input: ActivityInput) => repos.activities.create({ ...input, title: input.title.trim(), id: uid(), createdAt: nowIso() }),
  update: (id: string, patch: Partial<ActivityInput>) => repos.activities.update(id, patch),
  remove: (id: string) => repos.activities.remove(id),
};
