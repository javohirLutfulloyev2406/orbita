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
import { addDays, formatShort, isBetween, parseISODate, startOfWeek, weekDays, weekdayShort, relativeDayLabel } from '@/utils/date';
import { dayProgress, plannedFor, rangeProgress, unscheduled } from '@/utils/metrics';
import { cn } from '@/utils/cn';

export function WeeklyPlanningPage() {
  const t = useToday();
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
    if (id) { await actions.schedule(id, date); toast(`Planned for ${relativeDayLabel(date, t).toLowerCase()}`); }
  };

  return (
    <div className="space-y-5">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon-sm" aria-label="Previous week" onClick={() => setWs(addDays(ws, -7))}><ChevronLeft /></Button>
            <Button variant="ghost" size="icon-sm" aria-label="Next week" onClick={() => setWs(addDays(ws, 7))}><ChevronRight /></Button>
          </div>
          <div className="flex-1">
            <p className="text-lg font-semibold tracking-tight">{formatShort(ws)} – {formatShort(we)} {parseISODate(we).getFullYear()}</p>
            <p className="text-xs text-muted">{isThisWeek ? 'This week' : ws < t ? 'Past week' : 'Upcoming week'}</p>
          </div>
          {!isThisWeek && <Button size="sm" variant="secondary" onClick={() => setWs(startOfWeek(t, settings.weekStartsOn))}>This week</Button>}
          <div className="flex w-full items-center gap-3 sm:w-64">
            <ProgressBar value={p.percent} className="h-2 flex-1" label="Week progress" />
            <span className="text-sm tabular-nums text-muted">{p.percent}% · {p.completed}/{p.total}</span>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader icon={<ListTodo />} title="Weekly tasks" subtitle="Drag onto a day, or use the calendar button" />
          <div className="p-2 pt-3">
            {weekList.map((task) => (
              <div key={task.id} draggable onDragStart={(e) => { e.dataTransfer.setData('text/orbita-task', task.id); e.dataTransfer.effectAllowed = 'move'; }}
                className="group flex cursor-grab items-center gap-2 rounded-xl px-2 py-2 hover:bg-surface-2/70 active:cursor-grabbing">
                <GripVertical className="hidden size-4 text-muted/50 sm:block" />
                <button className={cn('min-w-0 flex-1 truncate text-left text-sm font-medium', task.status === 'COMPLETED' && 'text-muted line-through')} onClick={() => forms.openTask({ task })}>{task.title}</button>
                <select aria-label="Assign to day" className="input w-auto py-1 text-xs" value=""
                  onChange={(e) => e.target.value && actions.schedule(task.id, e.target.value)}>
                  <option value="">Assign…</option>
                  {days.map((d) => <option key={d} value={d}>{weekdayShort(d)} {formatShort(d)}</option>)}
                </select>
                <RescheduleMenu label="Schedule for…" onPick={(d) => actions.schedule(task.id, d)} />
              </div>
            ))}
            <QuickAdd weekStart={ws} placeholder="Add a task for this week" />
          </div>
        </Card>
        <Card className="lg:col-span-7">
          <CardHeader icon={<Target />} title="Weekly goals" action={<Button size="sm" variant="soft" onClick={() => forms.openGoal({ type: 'WEEKLY', prefill: { startDate: ws, targetDate: we } })}><Plus />Add goal</Button>} />
          <div className="grid gap-2 p-4 sm:grid-cols-2">
            {weeklyGoals.length === 0
              ? <p className="text-sm text-muted sm:col-span-2">Set one to three outcomes for the week. They can roll up into a yearly goal.</p>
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
                <p className="text-sm font-semibold">{weekdayShort(d)} <span className="font-normal text-muted">{formatShort(d)}</span></p>
                {dp.total > 0 && <span className="text-[11px] tabular-nums text-muted">{dp.completed}/{dp.total}</span>}
              </div>
              <div className="flex-1">
                {list.map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} compact draggable />)}
              </div>
              <QuickAdd date={d} placeholder="Add" className="px-2" />
            </div>
          );
        })}
      </div>
    </div>
  );
}
