import { useState } from 'react';
import { ChevronLeft, ChevronRight, GripVertical, ListTodo, Plus, Target } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { TaskItem } from '@/components/shared/TaskItem';
import { QuickAdd } from '@/components/shared/QuickAdd';
import { GoalCard } from '@/components/shared/GoalCard';
import { RescheduleMenu } from '@/components/shared/RescheduleMenu';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useForms } from '@/app/providers/formsContext';
import { useUI } from '@/app/providers/UIProvider';
import { useToday } from '@/hooks/useToday';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { addDays, isBetween, parseISODate, startOfWeek, weekDays } from '@/utils/date';
import { dayProgress, plannedFor, rangeProgress, unscheduled } from '@/utils/metrics';
import { cn } from '@/utils/cn';

export function WeeklyPlanningPage() {
  const t = useToday();
  const { t: tr } = useTranslation();
  const fmt = useFormat();
  const { settings } = useSettings();
  const { data, actions } = useData();
  const forms = useForms();
  const { toast } = useUI();
  const [ws, setWs] = useState(() => startOfWeek(t, settings.weekStartsOn));
  const [dragOver, setDragOver] = useState<string | null>(null);
  const days = weekDays(ws);
  const we = days[6];
  const p = rangeProgress(data, ws, we);
  const weekList = unscheduled(data, ws);
  const weeklyGoals = data.goals.filter((g) => g.type === 'WEEKLY' && isBetween(g.targetDate, ws, we));
  const isThisWeek = ws === startOfWeek(t, settings.weekStartsOn);

  const drop = async (date: string, e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(null);
    const id = e.dataTransfer.getData('text/orbita-task');
    if (id) { await actions.schedule(id, date); toast(tr('planning.weekly.plannedForToast', { day: fmt.relativeDay(date, t).toLowerCase() })); }
  };

  return (
    <div className="space-y-5">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" aria-label={tr('planning.weekly.prevWeek')} onClick={() => setWs(addDays(ws, -7))}><ChevronLeft /></Button>
            <Button variant="ghost" size="icon-sm" aria-label={tr('planning.weekly.nextWeek')} onClick={() => setWs(addDays(ws, 7))}><ChevronRight /></Button>
          </div>
          <div className="flex-1">
            <p className="text-lg font-semibold tracking-tight">{fmt.short(ws)} – {fmt.short(we)} {parseISODate(we).getFullYear()}</p>
            <p className="text-xs text-muted">{isThisWeek ? tr('planning.weekly.thisWeek') : ws < t ? tr('planning.weekly.pastWeek') : tr('planning.weekly.upcomingWeek')}</p>
          </div>
          {!isThisWeek && <Button size="sm" variant="secondary" onClick={() => setWs(startOfWeek(t, settings.weekStartsOn))}>{tr('planning.weekly.thisWeek')}</Button>}
          <div className="flex w-full items-center gap-3 sm:w-64">
            <ProgressBar value={p.percent} className="h-2 flex-1" label={tr('planning.weekly.weekProgress')} />
            <span className="text-sm tabular-nums text-muted">{p.percent}% · {p.completed}/{p.total}</span>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader icon={<ListTodo />} title={tr('planning.weekly.tasksTitle')} subtitle={tr('planning.weekly.tasksSubtitle')} />
          <div className="p-2 pt-3">
            {weekList.map((task) => (
              <div key={task.id} draggable onDragStart={(e) => { e.dataTransfer.setData('text/orbita-task', task.id); e.dataTransfer.effectAllowed = 'move'; }}
                className="group flex cursor-grab items-center gap-2 rounded-xl px-2 py-2 hover:bg-surface-2/70 active:cursor-grabbing">
                <GripVertical className="hidden size-4 text-muted/50 sm:block" />
                <button className={cn('min-w-0 flex-1 truncate text-left text-sm font-medium', task.status === 'COMPLETED' && 'text-muted line-through')} onClick={() => forms.openTask({ task })}>{task.title}</button>
                <select aria-label={tr('planning.weekly.assignAria')} className="input w-auto py-1 text-xs" value=""
                  onChange={(e) => e.target.value && actions.schedule(task.id, e.target.value)}>
                  <option value="">{tr('planning.weekly.assignOption')}</option>
                  {days.map((d) => <option key={d} value={d}>{fmt.weekdayShort(d)} {fmt.short(d)}</option>)}
                </select>
                <RescheduleMenu label={tr('planning.weekly.scheduleFor')} onPick={(d) => actions.schedule(task.id, d)} />
              </div>
            ))}
            <QuickAdd weekStart={ws} placeholder={tr('planning.weekly.addWeekTaskPlaceholder')} />
          </div>
        </Card>
        <Card className="lg:col-span-7">
          <CardHeader icon={<Target />} title={tr('planning.weekly.goalsTitle')} action={<Button size="sm" variant="soft" onClick={() => forms.openGoal({ type: 'WEEKLY', prefill: { startDate: ws, targetDate: we } })}><Plus />{tr('planning.weekly.addGoal')}</Button>} />
          <div className="grid gap-2 p-4 sm:grid-cols-2">
            {weeklyGoals.length === 0
              ? <p className="text-sm text-muted sm:col-span-2">{tr('planning.weekly.goalsEmpty')}</p>
              : weeklyGoals.map((g) => <GoalCard key={g.id} goal={g} milestones={data.milestones} compact onOpen={() => forms.openGoal({ goal: g })} />)}
          </div>
        </Card>
      </div>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-7">
        {days.map((d) => {
          const list = plannedFor(data, d);
          const dp = dayProgress(data, d);
          return (
            <div key={d}
              onDragOver={(e) => { e.preventDefault(); setDragOver(d); }}
              onDragLeave={() => setDragOver((x) => (x === d ? null : x))}
              onDrop={(e) => drop(d, e)}
              className={cn('card flex min-h-[200px] flex-col p-2 transition-colors', d === t && 'ring-2 ring-primary/50', dragOver === d && 'bg-primary-soft/60')}>
              <div className="flex items-baseline justify-between px-2 pb-2 pt-1">
                <p className="text-sm font-semibold">{fmt.weekdayShort(d)} <span className="font-normal text-muted">{fmt.short(d)}</span></p>
                {dp.total > 0 && <span className="text-[11px] tabular-nums text-muted">{dp.completed}/{dp.total}</span>}
              </div>
              <div className="flex-1">
                {list.map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} compact draggable />)}
              </div>
              <QuickAdd date={d} placeholder={tr('common.actions.add')} className="px-2" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
