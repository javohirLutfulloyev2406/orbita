import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { activityService, type ActivityInput } from '@/services/activityService';
import { dataService, emptyData } from '@/services/dataService';
import { goalService, type GoalInput, type MilestoneDraft } from '@/services/goalService';
import { habitService, type HabitInput } from '@/services/habitService';
import { inboxService, type InboxInput } from '@/services/inboxService';
import { journalService, reflectionService, type JournalInput, type ReflectionInput } from '@/services/journalService';
import { planningService, type ScheduleOptions } from '@/services/planningService';
import { repos } from '@/services/repositories';
import type { CollectionKey } from '@/services/storage';
import { taskService, type TaskInput } from '@/services/taskService';
import type { InboxTarget, ISODate, OrbitaData, TaskStatus } from '@/types';

export const ERROR_EVENT = 'orbita:error';

function buildActions(refresh: (...keys: CollectionKey[]) => Promise<void>) {
  /** Every mutation goes through a service, then re-reads only the collections it touched.
   * Re-throws on failure (after showing the global error toast and resyncing
   * local state with whatever actually landed server-side) — callers that do
   * `await actions.X(); toast('saved')` must NOT reach that success toast, or
   * close a form, or clear an input, when the save genuinely failed. */
  const run = <A extends unknown[], R>(keys: CollectionKey[], fn: (...args: A) => Promise<R>) =>
    async (...args: A): Promise<R> => {
      try {
        const result = await fn(...args);
        await refresh(...keys);
        return result;
      } catch (e) {
        window.dispatchEvent(new CustomEvent(ERROR_EVENT, { detail: e instanceof Error ? e.message : 'Something went wrong.' }));
        await refresh(...keys);
        // Every caller already got its one chance to react via the toast above;
        // re-throwing still lets a caller with its own try/catch see the failure,
        // but when nothing catches it (most callers don't), this tag lets
        // UIProvider's unhandledrejection listener silence the resulting console
        // warning instead of it reading as an unreported bug.
        if (e instanceof Error) (e as Error & { orbitaHandled?: boolean }).orbitaHandled = true;
        throw e;
      }
    };
  const TP: CollectionKey[] = ['tasks', 'planItems'];
  return {
    // tasks & planning
    createTask: run(TP, (input: TaskInput, plan?: { date: ISODate } & ScheduleOptions) => taskService.create(input, plan)),
    updateTask: run(TP, (id: string, patch: Partial<TaskInput>) => taskService.update(id, patch)),
    setTaskStatus: run(TP, (id: string, status: TaskStatus) => taskService.setStatus(id, status)),
    toggleTask: run(TP, (id: string) => taskService.toggleComplete(id)),
    deleteTask: run(TP, (id: string) => taskService.remove(id)),
    schedule: run(TP, (taskId: string, date: ISODate, opts?: ScheduleOptions) => planningService.schedule(taskId, date, opts)),
    moveTask: run(TP, (taskId: string, date: ISODate) => planningService.move(taskId, date)),
    moveTasks: run(TP, (ids: string[], date: ISODate) => planningService.moveMany(ids, date)),
    unschedule: run(TP, (taskId: string) => planningService.unschedule(taskId)),
    setMainFocus: run(TP, (date: ISODate, taskId: string | null) => planningService.setMainFocus(date, taskId)),
    // goals
    createGoal: run(['goals', 'milestones'], (g: GoalInput, ms?: MilestoneDraft[]) => goalService.create(g, ms)),
    updateGoal: run(['goals', 'milestones'], (id: string, g: Partial<GoalInput>, ms?: MilestoneDraft[]) => goalService.update(id, g, ms)),
    deleteGoal: run(['goals', 'milestones', 'tasks'], (id: string) => goalService.remove(id)),
    toggleMilestone: run(['milestones'], (id: string) => goalService.toggleMilestone(id)),
    // habits
    createHabit: run(['habits'], (h: HabitInput) => habitService.create(h)),
    updateHabit: run(['habits'], (id: string, h: Partial<HabitInput>) => habitService.update(id, h)),
    setHabitActive: run(['habits'], (id: string, active: boolean) => habitService.setActive(id, active)),
    deleteHabit: run(['habits', 'habitLogs'], (id: string) => habitService.remove(id)),
    toggleHabit: run(['habitLogs'], (id: string, date: ISODate) => habitService.toggle(id, date)),
    // journal
    createEntry: run(['journal'], (j: JournalInput) => journalService.create(j)),
    updateEntry: run(['journal'], (id: string, j: Partial<JournalInput>) => journalService.update(id, j)),
    deleteEntry: run(['journal'], (id: string) => journalService.remove(id)),
    saveReflection: run(['reflections'], (r: ReflectionInput) => reflectionService.save(r)),
    deleteReflection: run(['reflections'], (id: string) => reflectionService.remove(id)),
    // activities
    createActivity: run(['activities'], (a: ActivityInput) => activityService.create(a)),
    updateActivity: run(['activities'], (id: string, a: Partial<ActivityInput>) => activityService.update(id, a)),
    deleteActivity: run(['activities'], (id: string) => activityService.remove(id)),
    // inbox
    capture: run(['inbox'], (i: InboxInput) => inboxService.create(i)),
    updateInbox: run(['inbox'], (id: string, i: Partial<InboxInput>) => inboxService.update(id, i)),
    markProcessed: run(['inbox'], (id: string, as: InboxTarget | null) => inboxService.markProcessed(id, as)),
    restoreInbox: run(['inbox'], (id: string) => inboxService.restore(id)),
    deleteInbox: run(['inbox'], (id: string) => inboxService.remove(id)),
    clearProcessedInbox: run(['inbox'], () => inboxService.clearProcessed()),
  };
}

export type DataActions = ReturnType<typeof buildActions> & { reloadAll: () => Promise<void> };

interface DataCtx { data: OrbitaData; ready: boolean; actions: DataActions }
const Ctx = createContext<DataCtx | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<OrbitaData>(emptyData);
  const [ready, setReady] = useState(false);

  const reloadAll = useCallback(async () => setData(await dataService.loadAll()), []);
  const refresh = useCallback(async (...keys: CollectionKey[]) => {
    const fresh = await Promise.all(keys.map(async (k) => [k, await repos[k].list()] as const));
    setData((prev) => ({ ...prev, ...Object.fromEntries(fresh) }));
  }, []);

  useEffect(() => {
    // No automatic demo-data seeding here: a brand-new account starts empty.
    // "Reset to demo data" in Settings remains available as an explicit,
    // user-triggered action (see dataService.resetToDemo).
    (async () => {
      await reloadAll();
      setReady(true);
    })();
    // Keep tabs in sync: another ORBITA tab wrote to storage.
    const onStorage = (e: StorageEvent) => { if (e.key?.startsWith('orbita')) void reloadAll(); };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const actions = useMemo<DataActions>(() => ({ ...buildActions(refresh), reloadAll }), [refresh, reloadAll]);
  const value = useMemo(() => ({ data, ready, actions }), [data, ready, actions]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useData must be used inside DataProvider');
  return c;
}
