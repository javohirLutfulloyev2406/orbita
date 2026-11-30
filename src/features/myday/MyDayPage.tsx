import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, CheckCircle2, ChevronDown, Clock, Moon, Plus, Repeat, Sparkles, Star, Sun, Sunrise, Sunset, Infinity as Anytime } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { ProgressBar } from '@/components/ui/Progress';
import { TaskItem } from '@/components/shared/TaskItem';
import { QuickAdd } from '@/components/shared/QuickAdd';
import { HabitRow } from '@/components/shared/HabitRow';
import { ActivityItem } from '@/components/shared/ActivityItem';
import { PageHeader } from '@/components/shared/PageHeader';
import { RescheduleMenu } from '@/components/shared/RescheduleMenu';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useForms } from '@/app/providers/formsContext';
import { useUI } from '@/app/providers/UIProvider';
import { useToday } from '@/hooks/useToday';
import { MOODS, TIME_BLOCKS } from '@/constants';
import type { TimeBlock } from '@/types';
import { addDays, formatLong, partOfDay } from '@/utils/date';
import { dayProgress, mainFocusFor, overdue, plannedFor } from '@/utils/metrics';
import { progressMessage } from '@/features/dashboard/DashboardPage';
import { cn } from '@/utils/cn';

const BLOCK_ICON: Record<TimeBlock, React.ReactNode> = {
  MORNING: <Sunrise />, AFTERNOON: <Sun />, EVENING: <Sunset />, ANYTIME: <Anytime />,
};

export function MyDayPage() {
  const { data, actions } = useData();
  const { settings } = useSettings();
  const forms = useForms();
  const { confirm, toast } = useUI();
  const nav = useNavigate();
  const t = useToday();
  const [showDone, setShowDone] = useState(true);
  const stage = partOfDay(new Date(), settings.eveningStartsAt);
  const items = plannedFor(data, t);
  const p = dayProgress(data, t);
  const focus = mainFocusFor(data, t);
  const open = items.filter((x) => x.task.status !== 'COMPLETED' && x.task.status !== 'CANCELLED');
  const done = items.filter((x) => x.task.status === 'COMPLETED');
  const od = overdue(data, t);
  const habits = data.habits.filter((h) => h.isActive);
  const bonus = data.activities.filter((a) => a.date === t);
  const reflection = data.reflections.find((r) => r.date === t);
  const tomorrowCount = plannedFor(data, addDays(t, 1)).length;

  const moveUnfinished = async () => {
    const ids = open.map((x) => x.task.id);
    if (!ids.length) return;
    if (await confirm({ title: `Move ${ids.length} unfinished ${ids.length === 1 ? 'task' : 'tasks'} to tomorrow?`, body: 'They keep their history — today will still show they were planned here.', confirmLabel: 'Move to tomorrow' })) {
      await actions.moveTasks(ids, addDays(t, 1));
      toast(`Moved ${ids.length} to tomorrow`);
    }
  };

  return (
    <div>
      <PageHeader title="My Day" subtitle={formatLong(t)}
        actions={<>
          <Button variant="secondary" onClick={() => forms.openReflection()}><Moon />{reflection ? 'Edit reflection' : 'Reflect'}</Button>
          <Button onClick={() => forms.openTask({ date: t })}><Plus />Add task</Button>
        </>} />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Progress + focus */}
          <div className="grid gap-5 md:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-semibold">Today’s progress</p>
                <p className="text-2xl font-semibold tabular-nums">{p.percent}%</p>
              </div>
              <ProgressBar value={p.percent} className="mt-3 h-2" label="Today’s progress" />
              <p className="mt-3 text-sm text-muted">{p.completed} of {p.total} planned tasks completed{bonus.length ? ` · ${bonus.length} bonus ${bonus.length === 1 ? 'activity' : 'activities'}` : ''}</p>
              <p className="mt-1 text-sm">{progressMessage(p.completed, p.total, stage === 'evening')}</p>
            </Card>
            <Card className={cn('p-5', focus && focus.task.status !== 'COMPLETED' && 'border-primary/40 bg-gradient-to-br from-primary-soft/70 to-surface')}>
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-sm font-semibold"><Star className="size-4 fill-primary text-primary" />Main focus</p>
                {open.length > 0 && (
                  <Dropdown label="Choose main focus" trigger={(pp) => <Button {...pp} size="sm" variant="ghost">{focus ? 'Change' : 'Choose'}<ChevronDown /></Button>}
                    items={[
                      ...open.filter((x) => !x.plan.isMainFocus).map((x) => ({ label: x.task.title, onSelect: () => actions.setMainFocus(t, x.task.id) })),
                      ...(focus ? ['divider' as const, { label: 'Clear main focus', onSelect: () => actions.setMainFocus(t, null) }] : []),
                    ]} />
                )}
              </div>
              {focus ? (
                <div className="mt-3">
                  <TaskItem task={focus.task} plan={focus.plan} />
                  {focus.task.status !== 'COMPLETED' && (
                    <div className="mt-2 flex gap-2 px-3">
                      <Button size="sm" variant={focus.task.status === 'IN_PROGRESS' ? 'soft' : 'secondary'}
                        onClick={() => actions.setTaskStatus(focus.task.id, focus.task.status === 'IN_PROGRESS' ? 'PENDING' : 'IN_PROGRESS')}>
                        {focus.task.status === 'IN_PROGRESS' ? 'Pause' : 'Start now'}
                      </Button>
                      <Button size="sm" onClick={() => actions.setTaskStatus(focus.task.id, 'COMPLETED')}>Complete</Button>
                    </div>
                  )}
                  {focus.task.status === 'COMPLETED' && <p className="mt-2 px-3 text-sm text-success">Done — the most important thing is behind you.</p>}
                </div>
              ) : (
                <div className="mt-3">
                  <p className="text-sm text-muted">Pick the one task that would make today worthwhile, and do it first.</p>
                  <Button size="sm" className="mt-3" onClick={() => forms.openTask({ date: t, focus: true, prefill: { priority: 'HIGH' } })}><Plus />New focus task</Button>
                </div>
              )}
            </Card>
          </div>

          {/* Overdue */}
          {od.length > 0 && (
            <Card className="border-warning/40">
              <CardHeader icon={<Clock />} title="From earlier days" subtitle="Still open. You decide where they go."
                action={<Button size="sm" variant="soft" onClick={async () => { await actions.moveTasks(od.map((x) => x.task.id), t); toast(`Moved ${od.length} to today`); }}>Move all to today</Button>} />
              <div className="p-2 pt-3">{od.map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} showDate />)}</div>
            </Card>
          )}

          {/* Time blocks */}
          <Card>
            <CardHeader icon={<CheckCircle2 />} title="Plan for today" subtitle={`${open.length} to do · ${done.length} done`}
              action={open.length > 0 && stage === 'evening' ? <Button size="sm" variant="ghost" onClick={moveUnfinished}>Move unfinished to tomorrow</Button> : undefined} />
            <div className="space-y-4 p-3 pt-4">
              {TIME_BLOCKS.map((b) => {
                const list = open.filter((x) => x.task.timeBlock === b.id);
                if (b.id === 'ANYTIME' && list.length === 0) return null;
                return (
                  <section key={b.id}>
                    <div className="mb-1 flex items-center gap-2 px-3 text-xs font-medium text-muted [&_svg]:size-3.5">
                      {BLOCK_ICON[b.id]}<span>{b.label}</span><span className="text-muted/60">{b.hint}</span>
                    </div>
                    {list.map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} />)}
                    <QuickAdd date={t} timeBlock={b.id} placeholder={`Add to ${b.label.toLowerCase()}`} />
                  </section>
                );
              })}
            </div>
            {done.length > 0 && (
              <div className="border-t border-line p-3">
                <button onClick={() => setShowDone((s) => !s)} className="flex w-full items-center gap-2 px-3 py-1 text-xs font-medium text-muted">
                  <ChevronDown className={cn('size-3.5 transition-transform', !showDone && '-rotate-90')} />Completed ({done.length})
                </button>
                {showDone && done.map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} />)}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-5 lg:col-span-4">
          <Card>
            <CardHeader icon={<Repeat />} title="Habits" action={<Button size="sm" variant="ghost" onClick={() => nav('/habits')}>Manage</Button>} />
            <div className="p-2 pt-3">
              {habits.length ? habits.map((h) => <HabitRow key={h.id} habit={h} logs={data.habitLogs} date={t} />)
                : <p className="px-3 pb-3 text-sm text-muted">No active habits. <button className="text-primary hover:underline" onClick={() => forms.openHabit()}>Create one</button>.</p>}
            </div>
          </Card>

          <Card>
            <CardHeader icon={<Sparkles />} title="Bonus activities" subtitle="Don’t count toward planned progress"
              action={<Button size="sm" variant="soft" onClick={() => forms.openActivity({ date: t })}><Plus />Add</Button>} />
            <div className="p-2 pt-3">
              {bonus.length ? bonus.map((a) => <ActivityItem key={a.id} activity={a} />)
                : <p className="px-3 pb-3 text-sm text-muted">Did something useful that wasn’t planned? Note it here.</p>}
            </div>
          </Card>

          <Card className="p-5">
            <p className="flex items-center gap-2 text-sm font-semibold"><Moon className="size-4 text-primary" />Daily reflection</p>
            {reflection ? (
              <button onClick={() => forms.openReflection()} className="mt-3 block w-full rounded-xl bg-surface-2/70 p-3 text-left text-sm hover:bg-surface-2">
                <p className="flex items-center gap-2"><span className="text-xl">{MOODS.find((m) => m.id === reflection.mood)?.emoji}</span>Energy {reflection.energyLevel}/5</p>
                {reflection.biggestAchievement && <p className="mt-2 text-muted"><span className="font-medium text-ink">Achievement: </span>{reflection.biggestAchievement}</p>}
                {reflection.tomorrowFocus && <p className="mt-1 text-muted"><span className="font-medium text-ink">Tomorrow: </span>{reflection.tomorrowFocus}</p>}
              </button>
            ) : (
              <>
                <p className="mt-2 text-sm text-muted">{stage === 'evening' ? 'The day is winding down. How did it go?' : 'Come back this evening to look back on the day.'}</p>
                <Button size="sm" variant={stage === 'evening' ? 'primary' : 'secondary'} className="mt-3" onClick={() => forms.openReflection()}>Write reflection</Button>
              </>
            )}
          </Card>

          <Card className="p-5">
            <p className="flex items-center gap-2 text-sm font-semibold"><CalendarPlus className="size-4 text-primary" />Tomorrow</p>
            <p className="mt-2 text-sm text-muted">{tomorrowCount ? `${tomorrowCount} ${tomorrowCount === 1 ? 'task' : 'tasks'} planned so far.` : 'Nothing planned yet.'}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => nav(`/planning/daily?date=${addDays(t, 1)}`)}>Plan tomorrow</Button>
              {open.length > 0 && (
                <RescheduleMenu label="Move all unfinished to…" onPick={async (d) => { await actions.moveTasks(open.map((x) => x.task.id), d); toast(`Moved ${open.length} tasks`); }}
                  trigger={(pp) => <Button {...pp} size="sm" variant="secondary">Move unfinished…</Button>} />
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
