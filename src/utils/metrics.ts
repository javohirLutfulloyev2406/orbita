import { PRIORITY_RANK } from '@/constants';
import type { Goal, GoalMilestone, Habit, HabitLog, ISODate, OrbitaData, PlanItem, Task, TimeBlock } from '@/types';
import { addDays, isBetween, startOfWeek, weekDays } from './date';

export interface PlannedTask { task: Task; plan: PlanItem }

const BLOCK_RANK: Record<TimeBlock, number> = { MORNING: 0, AFTERNOON: 1, EVENING: 2, ANYTIME: 3 };
const COUNTABLE = (t: Task) => t.status !== 'CANCELLED' && t.status !== 'ARCHIVED';

export const isDone = (t: Task) => t.status === 'COMPLETED';

export function activePlanByTask(planItems: PlanItem[]): Map<string, PlanItem> {
  const m = new Map<string, PlanItem>();
  for (const p of planItems) if (p.state === 'ACTIVE') m.set(p.taskId, p);
  return m;
}

export function sortPlanned(a: PlannedTask, b: PlannedTask) {
  return (
    BLOCK_RANK[a.task.timeBlock] - BLOCK_RANK[b.task.timeBlock] ||
    (a.plan.startTime ?? '99').localeCompare(b.plan.startTime ?? '99') ||
    PRIORITY_RANK[a.task.priority] - PRIORITY_RANK[b.task.priority] ||
    a.plan.order - b.plan.order
  );
}

/** Tasks actively planned for a date (moved-away placements are excluded). */
export function plannedFor(data: OrbitaData, date: ISODate): PlannedTask[] {
  const byId = new Map(data.tasks.map((t) => [t.id, t]));
  return data.planItems
    .filter((p) => p.date === date && p.state === 'ACTIVE')
    .map((plan) => ({ plan, task: byId.get(plan.taskId)! }))
    .filter((x) => x.task && x.task.status !== 'ARCHIVED')
    .sort(sortPlanned);
}

export interface Progress { total: number; completed: number; percent: number }
export const progressOf = (items: { task: Task }[]): Progress => {
  const counted = items.filter((i) => COUNTABLE(i.task));
  const completed = counted.filter((i) => isDone(i.task)).length;
  return { total: counted.length, completed, percent: counted.length ? Math.round((completed / counted.length) * 100) : 0 };
};

/** Daily progress = completed planned tasks / planned tasks. Bonus activities never count. */
export const dayProgress = (data: OrbitaData, date: ISODate) => progressOf(plannedFor(data, date));

export function rangeProgress(data: OrbitaData, from: ISODate, to: ISODate): Progress {
  const byId = new Map(data.tasks.map((t) => [t.id, t]));
  const items = data.planItems
    .filter((p) => p.state === 'ACTIVE' && isBetween(p.date, from, to))
    .map((p) => ({ task: byId.get(p.taskId)! }))
    .filter((x) => x.task);
  return progressOf(items);
}

export const mainFocusFor = (data: OrbitaData, date: ISODate) =>
  plannedFor(data, date).find((x) => x.plan.isMainFocus);

/** Planned before today, still open. Shown to the user — never moved automatically. */
export function overdue(data: OrbitaData, todayIso: ISODate): PlannedTask[] {
  const byId = new Map(data.tasks.map((t) => [t.id, t]));
  return data.planItems
    .filter((p) => p.state === 'ACTIVE' && p.date < todayIso)
    .map((plan) => ({ plan, task: byId.get(plan.taskId)! }))
    .filter((x) => x.task && (x.task.status === 'PENDING' || x.task.status === 'IN_PROGRESS'))
    .sort((a, b) => b.plan.date.localeCompare(a.plan.date));
}

/** Tasks without an active plan item. `weekStart` narrows to a week's list. */
export function unscheduled(data: OrbitaData, weekStart?: ISODate | null): Task[] {
  const planned = activePlanByTask(data.planItems);
  return data.tasks
    .filter((t) => !planned.has(t.id) && t.status !== 'ARCHIVED' && t.status !== 'CANCELLED')
    .filter((t) => (weekStart === undefined ? true : t.weekStart === weekStart))
    .sort((a, b) => Number(isDone(a)) - Number(isDone(b)) || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
}

// ---------- Goals ----------
export function goalProgress(goal: Goal, milestones: GoalMilestone[]): number {
  if (goal.status === 'COMPLETED') return 100;
  const ms = milestones.filter((m) => m.goalId === goal.id);
  if (ms.length) return Math.round((ms.filter((m) => m.completed).length / ms.length) * 100);
  return Math.max(0, Math.min(100, Math.round(goal.progress)));
}

// ---------- Habits ----------
export const logSet = (logs: HabitLog[], habitId: string) =>
  new Set(logs.filter((l) => l.habitId === habitId && l.completed).map((l) => l.date));

export function habitWeekCount(habit: Habit, logs: HabitLog[], weekStart: ISODate) {
  const s = logSet(logs, habit.id);
  return weekDays(weekStart).filter((d) => s.has(d)).length;
}

/**
 * Streak:
 *  - daily habits: consecutive completed days; today not done yet doesn't break it.
 *  - weekly habits: consecutive weeks that met the target; the current week counts once met.
 */
export function habitStreak(habit: Habit, logs: HabitLog[], todayIso: ISODate, weekStartsOn: 0 | 1) {
  const s = logSet(logs, habit.id);
  if (habit.frequency === 'DAILY') {
    let d = s.has(todayIso) ? todayIso : addDays(todayIso, -1);
    let n = 0;
    while (s.has(d)) { n++; d = addDays(d, -1); }
    return { value: n, unit: n === 1 ? 'day' : 'days' };
  }
  let ws = startOfWeek(todayIso, weekStartsOn);
  const met = (w: ISODate) => weekDays(w).filter((d) => s.has(d)).length >= habit.targetPerWeek;
  if (!met(ws)) ws = addDays(ws, -7);
  let n = 0;
  while (met(ws) && n < 520) { n++; ws = addDays(ws, -7); }
  return { value: n, unit: n === 1 ? 'week' : 'weeks' };
}

/** Share of the target reached over a date range (capped per week). */
export function habitConsistency(habit: Habit, logs: HabitLog[], to: ISODate, weeks: number, weekStartsOn: 0 | 1) {
  let ws = startOfWeek(to, weekStartsOn);
  let done = 0;
  let target = 0;
  const created = habit.createdAt.slice(0, 10);
  for (let i = 0; i < weeks; i++) {
    const days = weekDays(ws).filter((d) => d <= to && d >= created);
    if (days.length) {
      const s = logSet(logs, habit.id);
      const count = days.filter((d) => s.has(d)).length;
      const t = habit.frequency === 'DAILY' ? days.length : Math.min(habit.targetPerWeek, days.length);
      done += Math.min(count, t);
      target += t;
    }
    ws = addDays(ws, -7);
  }
  return target ? Math.round((done / target) * 100) : 0;
}
