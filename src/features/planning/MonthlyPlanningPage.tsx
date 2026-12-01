import { useState } from 'react';
import { CalendarDays, Flag, Plus, Star, Target } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MonthCalendar } from '@/components/ui/MonthCalendar';
import { ProgressBar } from '@/components/ui/Progress';
import { CheckCircle } from '@/components/ui/Misc';
import { TaskItem } from '@/components/shared/TaskItem';
import { QuickAdd } from '@/components/shared/QuickAdd';
import { GoalCard } from '@/components/shared/GoalCard';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useForms } from '@/app/providers/formsContext';
import { useToday } from '@/hooks/useToday';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { categoryMeta, PRIORITY_RANK } from '@/constants';
import { endOfMonth, monthKey, startOfMonth } from '@/utils/date';
import { dayProgress, goalProgress, plannedFor, rangeProgress } from '@/utils/metrics';
import { cn } from '@/utils/cn';

export function MonthlyPlanningPage() {
  const t = useToday();
  const { t: tr, tPlural } = useTranslation();
  const fmt = useFormat();
  const { settings } = useSettings();
  const { data, actions } = useData();
  const forms = useForms();
  const [month, setMonth] = useState(t);
  const [selected, setSelected] = useState(t);
  const mk = monthKey(month);
  const from = startOfMonth(month);
  const to = endOfMonth(month);
  const mp = rangeProgress(data, from, to);
  const goals = data.goals.filter((g) => g.type === 'MONTHLY' && monthKey(g.targetDate) === mk && g.status !== 'CANCELLED')
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);
  const goalById = new Map(data.goals.map((g) => [g.id, g]));
  const milestones = data.milestones.filter((m) => monthKey(m.targetDate) === mk).sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  const byId = new Map(data.tasks.map((x) => [x.id, x]));
  const important = data.planItems
    .filter((p) => p.state === 'ACTIVE' && monthKey(p.date) === mk)
    .map((plan) => ({ plan, task: byId.get(plan.taskId)! }))
    .filter((x) => x.task && (x.plan.isMainFocus || x.task.priority === 'HIGH') && x.plan.date >= t)
    .sort((a, b) => a.plan.date.localeCompare(b.plan.date)).slice(0, 8);
  const selectedItems = plannedFor(data, selected);
  const goalAvg = goals.length ? Math.round(goals.reduce((s, g) => s + goalProgress(g, data.milestones), 0) / goals.length) : 0;

  return (
    <div className="grid gap-5 xl:grid-cols-12">
      <div className="space-y-5 xl:col-span-8">
        <Card className="p-4 sm:p-5">
          <MonthCalendar month={month} onMonthChange={(m) => { setMonth(m); }} weekStartsOn={settings.weekStartsOn} today={t}
            selected={selected} onSelect={(d) => { setSelected(d); if (monthKey(d) !== mk) setMonth(d); }}
            renderDay={(d) => {
              const items = plannedFor(data, d);
              if (!items.length) return null;
              const p = dayProgress(data, d);
              const focus = items.find((x) => x.plan.isMainFocus);
              return (
                <div className="mt-1 hidden w-full space-y-0.5 sm:block">
                  {focus && <p className="truncate rounded bg-primary-soft px-1 text-[10px] font-medium text-primary dark:text-[rgb(196,180,255)]">{focus.task.title}</p>}
                  <div className="flex items-center gap-1 px-0.5">
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2"><span className={cn('block h-full rounded-full', p.percent === 100 ? 'bg-success' : 'bg-primary/70')} style={{ width: `${p.percent}%` }} /></span>
                    <span className="text-[10px] tabular-nums text-muted">{p.completed}/{p.total}</span>
                  </div>
                </div>
              );
            }} />
          <div className="mt-2 flex items-center gap-1 sm:hidden">
            <p className="text-xs text-muted">{tr('planning.monthly.tapHint')}</p>
          </div>
        </Card>

        <Card>
          <CardHeader icon={<CalendarDays />} title={fmt.long(selected)} subtitle={tr('planning.monthly.plannedCount', { count: selectedItems.length })}
            action={<Button size="sm" variant="soft" onClick={() => forms.openTask({ date: selected })}><Plus />{tr('common.actions.add')}</Button>} />
          <div className="p-2 pt-3">
            {selectedItems.map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} />)}
            <QuickAdd date={selected} placeholder={tr('planning.monthly.addTaskForDate', { date: fmt.short(selected) })} />
          </div>
        </Card>
      </div>

      <div className="space-y-5 xl:col-span-4">
        <Card className="p-5">
          <p className="text-sm font-semibold">{fmt.monthLabel(month)}</p>
          <div className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted">{tr('planning.monthly.plannedTasksDone')}</p>
              <p className="text-2xl font-semibold tabular-nums">{mp.percent}%</p>
              <p className="text-xs text-muted">{tr('planning.monthly.completedOfTotal', { completed: mp.completed, total: mp.total })}</p>
            </div>
            <div>
              <p className="text-xs text-muted">{tr('planning.monthly.monthlyGoalsLabel')}</p>
              <p className="text-2xl font-semibold tabular-nums">{goalAvg}%</p>
              <p className="text-xs text-muted">{tr('planning.monthly.averageProgress')}</p>
            </div>
          </div>
          <ProgressBar value={mp.percent} className="mt-4" label={tr('planning.monthly.monthProgress')} />
        </Card>

        <Card>
          <CardHeader icon={<Target />} title={tr('planning.monthly.topGoalsTitle')} subtitle={tr('planning.monthly.topGoalsSubtitle')}
            action={goals.length < 3 ? <Button size="sm" variant="soft" onClick={() => forms.openGoal({ type: 'MONTHLY', prefill: { startDate: from, targetDate: to } })}><Plus />{tr('common.actions.add')}</Button> : undefined} />
          <div className="space-y-2 p-4">
            {goals.length === 0 && <p className="text-sm text-muted">{tr('planning.monthly.goalsEmpty')}</p>}
            {goals.slice(0, 3).map((g) => <GoalCard key={g.id} goal={g} milestones={data.milestones} compact onOpen={() => forms.openGoal({ goal: g })} />)}
            {goals.length > 3 && <p className="text-xs text-muted">{tPlural('planning.monthly.moreGoals', goals.length - 3)}</p>}
          </div>
        </Card>

        <Card>
          <CardHeader icon={<Flag />} title={tr('planning.monthly.milestonesTitle')} />
          <div className="p-2 pt-3">
            {milestones.length === 0 ? <p className="px-3 pb-3 text-sm text-muted">{tr('planning.monthly.milestonesEmpty')}</p> : milestones.map((m) => {
              const g = goalById.get(m.goalId);
              return (
                <div key={m.id} className="flex items-start gap-3 rounded-xl px-3 py-2">
                  <CheckCircle size="sm" checked={m.completed} onChange={() => actions.toggleMilestone(m.id)} label={m.title} />
                  <div className="min-w-0 flex-1">
                    <p className={cn('text-sm', m.completed && 'text-muted line-through')}>{m.title}</p>
                    {g && <p className="flex items-center gap-1.5 truncate text-xs text-muted"><span className="size-1.5 rounded-full" style={{ background: categoryMeta(g.category).color }} />{g.title} · {fmt.short(m.targetDate)}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHeader icon={<Star />} title={tr('planning.monthly.importantTitle')} subtitle={tr('planning.monthly.importantSubtitle')} />
          <div className="p-2 pt-3">
            {important.length === 0 ? <p className="px-3 pb-3 text-sm text-muted">{tr('planning.monthly.importantEmpty')}</p>
              : important.map((x) => (
                <button key={x.plan.id} onClick={() => setSelected(x.plan.date)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-surface-2/70">
                  <span className="w-12 shrink-0 text-xs tabular-nums text-muted">{fmt.short(x.plan.date)}</span>
                  <span className={cn('min-w-0 flex-1 truncate text-sm', x.task.status === 'COMPLETED' && 'text-muted line-through')}>{x.task.title}</span>
                  {x.plan.isMainFocus && <Star className="size-3.5 shrink-0 fill-primary text-primary" />}
                </button>
              ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
