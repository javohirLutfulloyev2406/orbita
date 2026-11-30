import type { ISODate, PlanItem } from '@/types';
import { nowIso, uid } from '@/utils/id';
import { repos } from './repositories';

export interface ScheduleOptions {
  startTime?: string | null;
  endTime?: string | null;
  isMainFocus?: boolean;
}

async function activeFor(taskId: string) {
  return (await repos.planItems.list()).find((p) => p.taskId === taskId && p.state === 'ACTIVE');
}

async function syncTaskFocusFlag(taskId: string) {
  const active = await activeFor(taskId);
  await repos.tasks.update(taskId, { isMainFocus: !!active?.isMainFocus, updatedAt: nowIso() });
}

async function clearFocusOn(date: ISODate, exceptTaskId?: string) {
  const items = await repos.planItems.list();
  for (const p of items) {
    if (p.date === date && p.state === 'ACTIVE' && p.isMainFocus && p.taskId !== exceptTaskId) {
      await repos.planItems.update(p.id, { isMainFocus: false });
      await repos.tasks.update(p.taskId, { isMainFocus: false });
    }
  }
}

export const planningService = {
  list: () => repos.planItems.list(),

  /** Place a task on a day. If it is already scheduled elsewhere, it is moved (history kept). */
  async schedule(taskId: string, date: ISODate, opts: ScheduleOptions = {}): Promise<PlanItem> {
    const existing = await activeFor(taskId);
    if (existing && existing.date !== date) return this.move(taskId, date, opts);
    if (opts.isMainFocus) await clearFocusOn(date, taskId);
    if (existing) {
      const updated = await repos.planItems.update(existing.id, {
        startTime: opts.startTime !== undefined ? opts.startTime : existing.startTime,
        endTime: opts.endTime !== undefined ? opts.endTime : existing.endTime,
        isMainFocus: opts.isMainFocus ?? existing.isMainFocus,
      });
      await syncTaskFocusFlag(taskId);
      return updated;
    }
    const item: PlanItem = {
      id: uid(), taskId, date, createdAt: nowIso(),
      startTime: opts.startTime ?? null, endTime: opts.endTime ?? null,
      order: Date.now(), isMainFocus: !!opts.isMainFocus,
      state: 'ACTIVE', movedTo: null, movedFrom: null,
    };
    await repos.planItems.create(item);
    await syncTaskFocusFlag(taskId);
    return item;
  },

  /** Move a task to another day. The old placement is marked MOVED so the original plan stays in history. */
  async move(taskId: string, toDate: ISODate, opts: ScheduleOptions = {}): Promise<PlanItem> {
    const existing = await activeFor(taskId);
    if (existing && existing.date === toDate) return existing;
    if (existing) await repos.planItems.update(existing.id, { state: 'MOVED', movedTo: toDate, isMainFocus: false });
    const targetHasFocus = (await repos.planItems.list()).some(
      (p) => p.date === toDate && p.state === 'ACTIVE' && p.isMainFocus,
    );
    const wantsFocus = opts.isMainFocus ?? (!!existing?.isMainFocus && !targetHasFocus);
    if (opts.isMainFocus) await clearFocusOn(toDate, taskId);
    const item: PlanItem = {
      id: uid(), taskId, date: toDate, createdAt: nowIso(),
      startTime: opts.startTime !== undefined ? opts.startTime : existing?.startTime ?? null,
      endTime: opts.endTime !== undefined ? opts.endTime : existing?.endTime ?? null,
      order: Date.now(), isMainFocus: wantsFocus,
      state: 'ACTIVE', movedTo: null, movedFrom: existing?.date ?? null,
    };
    await repos.planItems.create(item);
    const task = await repos.tasks.get(taskId);
    if (task?.status === 'DEFERRED') await repos.tasks.update(taskId, { status: 'PENDING' });
    await syncTaskFocusFlag(taskId);
    return item;
  },

  async moveMany(taskIds: string[], toDate: ISODate) {
    for (const id of taskIds) await this.move(id, toDate, { isMainFocus: false });
  },

  /** Take a task off its day. It returns to the weekly list / unscheduled backlog. */
  async unschedule(taskId: string) {
    const existing = await activeFor(taskId);
    if (existing) await repos.planItems.remove(existing.id);
    await syncTaskFocusFlag(taskId);
  },

  async setMainFocus(date: ISODate, taskId: string | null) {
    await clearFocusOn(date, taskId ?? undefined);
    if (!taskId) return;
    const existing = await activeFor(taskId);
    if (existing && existing.date === date) {
      await repos.planItems.update(existing.id, { isMainFocus: true });
      await syncTaskFocusFlag(taskId);
    } else {
      await this.schedule(taskId, date, { isMainFocus: true });
    }
  },
};
