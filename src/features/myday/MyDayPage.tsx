import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarPlus, CheckCircle2, ChevronDown, Clock, Clock3, Moon, Plus, Repeat, Sparkles, Star, Sun, Sunrise, Sunset, Infinity as Anytime } from 'lucide-react';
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
import { useTimeTracking } from '@/store/TimeTrackingProvider';
import { useToday } from '@/hooks/useToday';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { tNav, tTimeBlockHint, tTimeBlockLabel } from '@/i18n/labels';
import { MOODS, TIME_BLOCKS } from '@/constants';
import type { TimeBlock } from '@/types';
import { addDays, partOfDay } from '@/utils/date';
import { dayProgress, mainFocusFor, overdue, plannedFor } from '@/utils/metrics';
import { formatTrackedDuration } from '@/utils/timeTracking';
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
  const { t: tr, tPlural } = useTranslation();
  const fmt = useFormat();
  const timer = useTimeTracking();
  const activeTrackedTask = timer.active ? data.tasks.find((x) => x.id === timer.active?.taskId) : undefined;
  const trackedDuration = (seconds: number) => formatTrackedDuration(seconds, tr('common.date.hourUnit'), tr('common.date.minuteUnit'));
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
    if (await confirm({ title: tPlural('pages.myDay.moveUnfinishedConfirmTitle', ids.length), body: tr('pages.myDay.moveUnfinishedConfirmBody'), confirmLabel: tr('pages.myDay.moveToTomorrow') })) {
      await actions.moveTasks(ids, addDays(t, 1));
      toast(tPlural('pages.myDay.movedToTomorrow', ids.length));
    }
  };

  return (
    <div>
      <PageHeader title={tNav(tr, 'myDay')} subtitle={fmt.long(t)}
        actions={<>
          <Button variant="secondary" onClick={() => forms.openReflection()}><Moon />{reflection ? tr('pages.myDay.editReflection') : tr('pages.myDay.reflect')}</Button>
          <Button onClick={() => forms.openTask({ date: t })}><Plus />{tr('pages.myDay.addTask')}</Button>
        </>} />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Progress + focus */}
          <div className="grid gap-5 md:grid-cols-2">
            <Card className="p-5">
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-semibold">{tr('pages.myDay.todaysProgress')}</p>
                <p className="text-2xl font-semibold tabular-nums">{p.percent}%</p>
              </div>
              <ProgressBar value={p.percent} className="mt-3 h-2" label={tr('pages.myDay.todaysProgress')} />
              <p className="mt-3 text-sm text-muted">{tPlural('pages.myDay.plannedCompleted', p.total, { completed: p.completed })}{bonus.length ? tPlural('pages.myDay.bonusSuffix', bonus.length) : ''}</p>
              <p className="mt-1 text-sm">{progressMessage(p.completed, p.total, stage === 'evening', tr, tPlural)}</p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                <Clock3 className="size-3.5" />{tr('timeTracking.todayTime')}: {trackedDuration(timer.summary?.todaySeconds ?? 0)}
                {activeTrackedTask && <span className="truncate text-primary"> · {activeTrackedTask.title}</span>}
              </p>
            </Card>
            <Card className={cn('p-5', focus && focus.task.status !== 'COMPLETED' && 'border-primary/40 bg-gradient-to-br from-primary-soft/70 to-surface')}>
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-sm font-semibold"><Star className="size-4 fill-primary text-primary" />{tr('pages.myDay.mainFocus')}</p>
                {open.length > 0 && (
                  <Dropdown label={tr('pages.myDay.chooseMainFocusLabel')} trigger={(pp) => <Button {...pp} size="sm" variant="ghost">{focus ? tr('pages.myDay.change') : tr('pages.myDay.choose')}<ChevronDown /></Button>}
                    items={[
                      ...open.filter((x) => !x.plan.isMainFocus).map((x) => ({ label: x.task.title, onSelect: () => actions.setMainFocus(t, x.task.id) })),
                      ...(focus ? ['divider' as const, { label: tr('pages.myDay.clearMainFocus'), onSelect: () => actions.setMainFocus(t, null) }] : []),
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
                        {focus.task.status === 'IN_PROGRESS' ? tr('pages.myDay.pause') : tr('pages.myDay.startNow')}
                      </Button>
                      <Button size="sm" onClick={() => actions.setTaskStatus(focus.task.id, 'COMPLETED')}>{tr('pages.myDay.complete')}</Button>
                    </div>
                  )}
                  {focus.task.status === 'COMPLETED' && <p className="mt-2 px-3 text-sm text-success">{tr('pages.myDay.focusDoneMessage')}</p>}
                </div>
              ) : (
                <div className="mt-3">
                  <p className="text-sm text-muted">{tr('pages.myDay.mainFocusPrompt')}</p>
                  <Button size="sm" className="mt-3" onClick={() => forms.openTask({ date: t, focus: true, prefill: { priority: 'HIGH' } })}><Plus />{tr('pages.myDay.newFocusTask')}</Button>
                </div>
              )}
            </Card>
          </div>

          {/* Overdue */}
          {od.length > 0 && (
            <Card className="border-warning/40">
              <CardHeader icon={<Clock />} title={tr('pages.myDay.fromEarlierTitle')} subtitle={tr('pages.myDay.fromEarlierSubtitle')}
                action={<Button size="sm" variant="soft" onClick={async () => { await actions.moveTasks(od.map((x) => x.task.id), t); toast(tPlural('pages.myDay.movedToToday', od.length)); }}>{tr('pages.myDay.moveAllToday')}</Button>} />
              <div className="p-2 pt-3">{od.map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} showDate />)}</div>
            </Card>
          )}

          {/* Time blocks */}
          <Card>
            <CardHeader icon={<CheckCircle2 />} title={tr('pages.myDay.planForToday')} subtitle={tr('pages.myDay.planSubtitle', { open: open.length, done: done.length })}
              action={open.length > 0 && stage === 'evening' ? <Button size="sm" variant="ghost" onClick={moveUnfinished}>{tr('pages.myDay.moveUnfinishedToTomorrow')}</Button> : undefined} />
            <div className="space-y-4 p-3 pt-4">
              {TIME_BLOCKS.map((b) => {
                const list = open.filter((x) => x.task.timeBlock === b.id);
                if (b.id === 'ANYTIME' && list.length === 0) return null;
                return (
                  <section key={b.id}>
                    <div className="mb-1 flex items-center gap-2 px-3 text-xs font-medium text-muted [&_svg]:size-3.5">
                      {BLOCK_ICON[b.id]}<span>{tTimeBlockLabel(tr, b.id)}</span><span className="text-muted/60">{tTimeBlockHint(tr, b.id)}</span>
                    </div>
                    {list.map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} />)}
                    <QuickAdd date={t} timeBlock={b.id} placeholder={tr('pages.myDay.addToBlock', { block: tTimeBlockLabel(tr, b.id).toLowerCase() })} />
                  </section>
                );
              })}
            </div>
            {done.length > 0 && (
              <div className="border-t border-line p-3">
                <button onClick={() => setShowDone((s) => !s)} className="flex w-full items-center gap-2 px-3 py-1 text-xs font-medium text-muted">
                  <ChevronDown className={cn('size-3.5 transition-transform', !showDone && '-rotate-90')} />{tr('pages.myDay.completedCount', { count: done.length })}
                </button>
                {showDone && done.map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} />)}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-5 lg:col-span-4">
          <Card>
            <CardHeader icon={<Repeat />} title={tNav(tr, 'habits')} action={<Button size="sm" variant="ghost" onClick={() => nav('/habits')}>{tr('pages.myDay.manage')}</Button>} />
            <div className="p-2 pt-3">
              {habits.length ? habits.map((h) => <HabitRow key={h.id} habit={h} logs={data.habitLogs} date={t} />)
                : <p className="px-3 pb-3 text-sm text-muted">{tr('pages.myDay.noActiveHabits')} <button className="text-primary hover:underline" onClick={() => forms.openHabit()}>{tr('pages.myDay.createOne')}</button>.</p>}
            </div>
          </Card>

          <Card>
            <CardHeader icon={<Sparkles />} title={tr('pages.myDay.bonusActivities')} subtitle={tr('pages.myDay.bonusSubtitle')}
              action={<Button size="sm" variant="soft" onClick={() => forms.openActivity({ date: t })}><Plus />{tr('common.actions.add')}</Button>} />
            <div className="p-2 pt-3">
              {bonus.length ? bonus.map((a) => <ActivityItem key={a.id} activity={a} />)
                : <p className="px-3 pb-3 text-sm text-muted">{tr('pages.myDay.bonusEmpty')}</p>}
            </div>
          </Card>

          <Card className="p-5">
            <p className="flex items-center gap-2 text-sm font-semibold"><Moon className="size-4 text-primary" />{tr('pages.myDay.dailyReflection')}</p>
            {reflection ? (
              <button onClick={() => forms.openReflection()} className="mt-3 block w-full rounded-xl bg-surface-2/70 p-3 text-left text-sm hover:bg-surface-2">
                <p className="flex items-center gap-2"><span className="text-xl">{MOODS.find((m) => m.id === reflection.mood)?.emoji}</span>{tr('pages.myDay.energyLevel', { n: reflection.energyLevel })}</p>
                {reflection.biggestAchievement && <p className="mt-2 text-muted"><span className="font-medium text-ink">{tr('pages.myDay.achievementLabel')}</span>{reflection.biggestAchievement}</p>}
                {reflection.tomorrowFocus && <p className="mt-1 text-muted"><span className="font-medium text-ink">{tr('pages.myDay.tomorrowLabel')}</span>{reflection.tomorrowFocus}</p>}
              </button>
            ) : (
              <>
                <p className="mt-2 text-sm text-muted">{stage === 'evening' ? tr('pages.myDay.eveningPrompt') : tr('pages.myDay.notEveningYetPrompt')}</p>
                <Button size="sm" variant={stage === 'evening' ? 'primary' : 'secondary'} className="mt-3" onClick={() => forms.openReflection()}>{tr('pages.myDay.writeReflection')}</Button>
              </>
            )}
          </Card>

          <Card className="p-5">
            <p className="flex items-center gap-2 text-sm font-semibold"><CalendarPlus className="size-4 text-primary" />{tr('pages.myDay.tomorrow')}</p>
            <p className="mt-2 text-sm text-muted">{tomorrowCount ? tPlural('pages.myDay.tomorrowPlannedCount', tomorrowCount) : tr('pages.myDay.tomorrowNothingPlanned')}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => nav(`/planning/daily?date=${addDays(t, 1)}`)}>{tr('pages.myDay.planTomorrow')}</Button>
              {open.length > 0 && (
                <RescheduleMenu label={tr('pages.myDay.moveAllUnfinishedTo')} onPick={async (d) => { await actions.moveTasks(open.map((x) => x.task.id), d); toast(tPlural('pages.myDay.movedTasksCount', open.length)); }}
                  trigger={(pp) => <Button {...pp} size="sm" variant="secondary">{tr('pages.myDay.moveUnfinishedEllipsis')}</Button>} />
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
