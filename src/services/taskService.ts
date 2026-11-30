import type { ISODate, Task, TaskStatus } from '@/types';
import { nowIso, uid } from '@/utils/id';
import { repos } from './repositories';
import { planningService, type ScheduleOptions } from './planningService';

export type TaskInput = Pick<
  Task,
  'title' | 'description' | 'category' | 'priority' | 'estimatedDuration' | 'timeBlock' | 'goalId' | 'weekStart' | 'dueDate'
> & { status?: TaskStatus };

export const taskService = {
  list: () => repos.tasks.list(),

  async create(input: TaskInput, plan?: { date: ISODate } & ScheduleOptions): Promise<Task> {
    const ts = nowIso();
    const task: Task = {
      id: uid(), createdAt: ts, updatedAt: ts,
      title: input.title.trim(), description: input.description.trim(),
      category: input.category, priority: input.priority,
      status: input.status ?? 'PENDING', dueDate: input.dueDate,
      estimatedDuration: input.estimatedDuration, timeBlock: input.timeBlock,
      isMainFocus: false, goalId: input.goalId, weekStart: input.weekStart, completedAt: null,
    };
    await repos.tasks.create(task);
    if (plan) await planningService.schedule(task.id, plan.date, plan);
    return task;
  },

  update: (id: string, patch: Partial<TaskInput>) =>
    repos.tasks.update(id, { ...patch, ...(patch.title ? { title: patch.title.trim() } : {}), updatedAt: nowIso() }),

  async setStatus(id: string, status: TaskStatus) {
    return repos.tasks.update(id, {
      status,
      completedAt: status === 'COMPLETED' ? nowIso() : null,
      updatedAt: nowIso(),
    });
  },

  async toggleComplete(id: string) {
    const task = await repos.tasks.get(id);
    if (!task) return;
    return this.setStatus(id, task.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED');
  },

  /** Deletes the task and every placement of it. */
  async remove(id: string) {
    await repos.planItems.removeWhere((p) => p.taskId === id);
    await repos.tasks.remove(id);
  },
};
