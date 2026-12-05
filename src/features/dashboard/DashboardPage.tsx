import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CalendarPlus, CheckSquare, Clock, Clock3, ListChecks, Moon, PenLine, Play, Plus, Repeat,
  Sparkles, Star, Sun, Sunrise, Target, Zap, Check, Pause,
} from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Misc';
import { OrbitRing } from '@/components/ui/Progress';
import { TaskItem } from '@/components/shared/TaskItem';
import { HabitRow } from '@/components/shared/HabitRow';
import { GoalCard } from '@/components/shared/GoalCard';
import { ActivityItem } from '@/components/shared/ActivityItem';
import { CategoryBadge, PriorityBadge } from '@/components/shared/pickers';
import { WeekBars } from '@/components/shared/WeekBars';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useForms } from '@/app/providers/formsContext';
import { useTimeTracking } from '@/store/TimeTrackingProvider';
import { useToday } from '@/hooks/useToday';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { tNav } from '@/i18n/labels';
import { moodMeta } from '@/constants';
import { addDays, monthKey, partOfDay, startOfWeek, weekDays, yearOf } from '@/utils/date';
import { dayProgress, goalProgress, mainFocusFor, overdue, plannedFor } from '@/utils/metrics';
import { formatTrackedDuration } from '@/utils/timeTracking';

type TFn = (path: string, vars?: Record<string, string | number>) => string;
type TPluralFn = (path: string, count: number, vars?: Record<string, string | number>) => string;

export function progressMessage(completed: number, total: number, evening: boolean, t: TFn, tPlural: TPluralFn) {
  if (!total) return t('pages.dashboard.progressEmpty');
  if (completed === total) return t('pages.dashboard.progressAllDone');
  if (evening) return tPlural('pages.dashboard.progressEvening', total, { completed });
  if (completed === 0) return t('pages.dashboard.progressZero');
  if (completed / total < 0.5) return t('pages.dashboard.progressStarted');
  return t('pages.dashboard.progressSteady');
}

export function DashboardPage() {
  const { data, actions } = useData();
  const { settings } = useSettings();
  const forms = useForms();
  const nav = useNavigate();
  const t = useToday();
  const { t: tr, tPlural } = useTranslation();
  const fmt = useFormat();
  const timer = useTimeTracking();
  const activeTrackedTask = timer.active ? data.tasks.find((x) => x.id === timer.active?.taskId) : undefined;
  const trackedDuration = (seconds: number) => formatTrackedDuration(seconds, tr('common.date.hourUnit'), tr('common.date.minuteUnit'));
  const stage = partOfDay(new Date(), settings.eveningStartsAt);
  const today = plannedFor(data, t);
  const progress = dayProgress(data, t);
  const focus = mainFocusFor(data, t);
  const tomorrow = plannedFor(data, addDays(t, 1));
  const od = overdue(data, t);
  const bonus = data.activities.filter((a) => a.date === t);
  const habits = data.habits.filter((h) => h.isActive);
  const reflectedToday = data.reflections.some((r) => r.date === t);
  const ws = startOfWeek(t, settings.weekStartsOn);
  const week = weekDays(ws).map((d) => {
    const p = dayProgress(data, d);
    return { label: fmt.weekdayShort(d), percent: p.percent, completed: p.completed, total: p.total, isToday: d === t, future: d > t };
  });
  const monthlyGoals = data.goals.filter((g) => g.type === 'MONTHLY' && monthKey(g.targetDate) === monthKey(t) && g.status !== 'CANCELLED').slice(0, 3);
  const yearlyGoals = data.goals.filter((g) => g.type === 'YEARLY' && yearOf(g.targetDate) === yearOf(t) && g.status !== 'CANCELLED');
  const latestEntry = [...data.journal].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))[0];
  const latestReflection = [...data.reflections].sort((a, b) => b.date.localeCompare(a.date))[0];
  const greeting = stage === 'morning' ? tr('pages.dashboard.greetingMorning') : stage === 'day' ? tr('pages.dashboard.greetingAfternoon') : tr('pages.dashboard.greetingEvening');
  const name = settings.displayName.split(' ')[0];
  const open = today.filter((x) => x.task.status !== 'COMPLETED');
  // Open tasks first so new and remaining work is always visible; completed ones follow.
  const todayList = [...open, ...today.filter((x) => x.task.status === 'COMPLETED')];

  return (
    <div className="space-y-5">
      {/* ---------- Welcome & focus ---------- */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="relative overflow-hidden rounded-3xl bg-[#17172B] p-6 text-white shadow-card sm:p-7 lg:col-span-8 dark:bg-[#141428] dark:ring-1 dark:ring-white/5">
          <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[#7653E8]/40 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-[#4F35B5]/30 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-white/60">{fmt.long(t)}</p>
              <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]">{greeting}{name ? `, ${name}` : ''}</h1>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-white/75">{progressMessage(progress.completed, progress.total, stage === 'evening', tr, tPlural)}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {stage === 'morning' && (
                  <Link to="/my-day" className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-[#17172B] hover:bg-white/90"><Sunrise className="size-4" />{tr('pages.dashboard.reviewPlan')}</Link>
                )}
                {stage === 'day' && (
                  <Link to="/my-day" className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-[#17172B] hover:bg-white/90"><Sun className="size-4" />{tr('pages.dashboard.openMyDay')}</Link>
                )}
                {stage === 'evening' && !reflectedToday && (
                  <button onClick={() => forms.openReflection()} className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-[#17172B] hover:bg-white/90"><Moon className="size-4" />{tr('pages.dashboard.reflectToday')}</button>
                )}
                {stage === 'evening' && (
                  <Link to={`/planning/daily?date=${addDays(t, 1)}`} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-sm font-medium hover:bg-white/15"><CalendarPlus className="size-4" />{tr('pages.dashboard.planTomorrow')}</Link>
                )}
                {od.length > 0 && settings.notificationPreferences.overdueReminders && (
                  <Link to="/my-day" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-sm font-medium hover:bg-white/15">
                    <Clock className="size-4" />{tPlural('pages.dashboard.earlierToReview', od.length)}
                  </Link>
                )}
              </div>
              <p className="mt-4 flex items-center gap-1.5 text-xs text-white/60">
                <Clock3 className="size-3.5" />{tr('timeTracking.todayTime')}: {trackedDuration(timer.summary?.todaySeconds ?? 0)}
                {activeTrackedTask && <span className="truncate text-white/90"> · {activeTrackedTask.title}</span>}
              </p>
            </div>
            <OrbitRing value={progress.percent} size={148} light>
              <div>
                <p className="text-3xl font-semibold tabular-nums">{progress.percent}%</p>
                <p className="text-xs text-white/60">{tr('pages.dashboard.ringTasks', { completed: progress.completed, total: progress.total })}</p>
              </div>
            </OrbitRing>
          </div>
        </section>

        <Card className="flex flex-col p-5 lg:col-span-4">
          <div className="flex items-center gap-2 text-sm font-semibold"><Star className="size-4 fill-primary text-primary" />{tr('pages.dashboard.mainFocus')}</div>
          {focus ? (
            <div className="mt-3 flex flex-1 flex-col">
              <p className="text-xs text-muted">{tr('pages.dashboard.mainFocusHint')}</p>
              <p className={`mt-2 text-lg font-semibold leading-snug ${focus.task.status === 'COMPLETED' ? 'text-muted line-through' : ''}`}>{focus.task.title}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <PriorityBadge p={focus.task.priority} /><CategoryBadge id={focus.task.category} />
                {focus.task.estimatedDuration ? <span className="inline-flex items-center gap-1"><Clock className="size-3" />{fmt.duration(focus.task.estimatedDuration)}</span> : null}
              </div>
              <div className="mt-auto flex gap-2 pt-5">
                {focus.task.status === 'COMPLETED' ? (
                  <Button variant="secondary" className="flex-1" onClick={() => actions.setTaskStatus(focus.task.id, 'PENDING')}>{tr('pages.dashboard.reopen')}</Button>
                ) : (
                  <>
                    <Button variant={focus.task.status === 'IN_PROGRESS' ? 'soft' : 'secondary'} className="flex-1"
                      onClick={() => actions.setTaskStatus(focus.task.id, focus.task.status === 'IN_PROGRESS' ? 'PENDING' : 'IN_PROGRESS')}>
                      {focus.task.status === 'IN_PROGRESS' ? <><Pause />{tr('pages.dashboard.pause')}</> : <><Play />{tr('pages.dashboard.start')}</>}
                    </Button>
                    <Button className="flex-1" onClick={() => actions.setTaskStatus(focus.task.id, 'COMPLETED')}><Check />{tr('pages.dashboard.complete')}</Button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-center">
              <p className="mt-2 text-sm text-muted">{tr('pages.dashboard.mainFocusPrompt')}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => forms.openTask({ date: t, focus: true, prefill: { priority: 'HIGH' } })}><Plus />{tr('pages.dashboard.setMainFocus')}</Button>
                {open.length > 0 && <Button variant="secondary" onClick={() => nav('/my-day')}>{tr('pages.dashboard.pickFromToday')}</Button>}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* ---------- Quick actions ---------- */}
      <div className="scroll-thin -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
        {[
          { key: 'quickAddTask', icon: CheckSquare, fn: () => forms.openTask({ date: t }) },
          { key: 'quickAddGoal', icon: Target, fn: () => forms.openGoal() },
          { key: 'quickAddJournal', icon: PenLine, fn: () => forms.openJournal() },
          { key: 'quickAddHabit', icon: Repeat, fn: () => nav('/habits') },
          { key: 'quickAddActivity', icon: Sparkles, fn: () => forms.openActivity() },
          { key: 'quickAddCapture', icon: Zap, fn: () => forms.openCapture() },
        ].map((a) => (
          <button key={a.key} onClick={a.fn}
            className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-line/70 bg-surface px-4 py-3 text-sm font-medium shadow-card transition-colors hover:border-primary/40">
            <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary dark:text-[rgb(196,180,255)]"><a.icon className="size-4" /></span>
            {tr(`pages.dashboard.${a.key}`)}
          </button>
        ))}
      </div>

      {/* ---------- Today & habits ---------- */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader icon={<ListChecks />} title={tr('pages.dashboard.todaysPlan')} subtitle={tr('pages.dashboard.completedOfTotal', { completed: progress.completed, total: progress.total })}
            action={<>
              <Button size="sm" variant="ghost" onClick={() => nav('/my-day')}>{tr('pages.dashboard.viewAll')}</Button>
              <Button size="sm" variant="soft" onClick={() => forms.openTask({ date: t })}><Plus />{tr('common.actions.add')}</Button>
            </>} />
          <div className="p-2 pt-3">
            {today.length === 0 ? (
              <EmptyState compact icon={<ListChecks />} title={tr('pages.dashboard.nothingPlannedTitle')} body={tr('pages.dashboard.nothingPlannedBody')} action={<Button size="sm" onClick={() => forms.openTask({ date: t })}><Plus />{tr('pages.dashboard.addTask')}</Button>} />
            ) : (
              <>
                {todayList.slice(0, 10).map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} />)}
                {today.length > 10 && <button onClick={() => nav('/my-day')} className="w-full rounded-xl px-3 py-2 text-left text-sm text-primary hover:bg-surface-2">{tr('pages.dashboard.moreInMyDay', { count: today.length - 10 })}</button>}
              </>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader icon={<Repeat />} title={tr('pages.dashboard.habitsToday')}
            subtitle={habits.length ? tr('pages.dashboard.habitsLoggedOfTotal', { logged: habits.filter((h) => data.habitLogs.some((l) => l.habitId === h.id && l.date === t)).length, total: habits.length }) : undefined}
            action={<Button size="sm" variant="ghost" onClick={() => nav('/habits')}>{tr('pages.dashboard.allHabits')}</Button>} />
          <div className="p-2 pt-3">
            {habits.length === 0
              ? <EmptyState compact icon={<Repeat />} title={tr('pages.dashboard.noHabitsTitle')} body={tr('pages.dashboard.noHabitsBody')} action={<Button size="sm" onClick={() => forms.openHabit()}><Plus />{tr('pages.dashboard.createHabit')}</Button>} />
              : habits.map((h) => <HabitRow key={h.id} habit={h} logs={data.habitLogs} date={t} />)}
          </div>
        </Card>
      </div>

      {/* ---------- Week & goals ---------- */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader icon={<CalendarPlus />} title={tr('pages.dashboard.thisWeek')} subtitle={tr('pages.dashboard.weekSubtitle')}
            action={<Button size="sm" variant="ghost" onClick={() => nav('/planning/weekly')}>{tr('pages.dashboard.planWeek')}</Button>} />
          <div className="px-3 pb-4 pt-2"><WeekBars days={week} /></div>
        </Card>
        <Card className="lg:col-span-5">
          <CardHeader icon={<Target />} title={tNav(tr, 'goals')} subtitle={tr('pages.dashboard.thisMonth')}
            action={<Button size="sm" variant="ghost" onClick={() => nav('/goals')}>{tr('pages.dashboard.allGoals')}</Button>} />
          <div className="space-y-2 p-4">
            {monthlyGoals.length === 0
              ? <EmptyState compact icon={<Target />} title={tr('pages.dashboard.noGoalsTitle')} action={<Button size="sm" onClick={() => forms.openGoal({ type: 'MONTHLY' })}><Plus />{tr('pages.dashboard.addMonthlyGoal')}</Button>} />
              : monthlyGoals.map((g) => <GoalCard key={g.id} goal={g} milestones={data.milestones} compact onOpen={() => nav(`/goals?goal=${g.id}`)} />)}
            {yearlyGoals.length > 0 && (
              <div className="pt-2">
                <p className="mb-2 text-xs font-medium text-muted">{tr('pages.dashboard.thisYear')}</p>
                <div className="space-y-2.5">
                  {yearlyGoals.slice(0, 3).map((g) => {
                    const p = goalProgress(g, data.milestones);
                    return (
                      <button key={g.id} onClick={() => nav('/planning/yearly')} className="flex w-full items-center gap-3 text-left text-sm">
                        <span className="min-w-0 flex-1 truncate">{g.title}</span>
                        <span className="h-1.5 w-20 overflow-hidden rounded-full bg-surface-2"><span className="block h-full rounded-full bg-primary/70" style={{ width: `${p}%` }} /></span>
                        <span className="w-9 text-right text-xs tabular-nums text-muted">{p}%</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      {/* ---------- Bonus, tomorrow, journal ---------- */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader icon={<Sparkles />} title={tr('pages.dashboard.bonusActivities')} subtitle={tr('pages.dashboard.bonusSubtitle')}
            action={<Button size="sm" variant="soft" onClick={() => forms.openActivity({ date: t })}><Plus />{tr('common.actions.add')}</Button>} />
          <div className="p-2 pt-3">
            {bonus.length === 0
              ? <p className="px-3 pb-3 text-sm text-muted">{tr('pages.dashboard.bonusEmpty')}</p>
              : bonus.map((a) => <ActivityItem key={a.id} activity={a} />)}
          </div>
        </Card>

        <Card>
          <CardHeader icon={<CalendarPlus />} title={tr('pages.dashboard.tomorrow')} subtitle={fmt.long(addDays(t, 1))}
            action={<Button size="sm" variant="soft" onClick={() => nav(`/planning/daily?date=${addDays(t, 1)}`)}>{tr('pages.dashboard.planTomorrow')}</Button>} />
          <div className="p-2 pt-3">
            {tomorrow.length === 0
              ? <p className="px-3 pb-3 text-sm text-muted">{tr('pages.dashboard.tomorrowEmpty')}</p>
              : tomorrow.slice(0, 5).map((x) => (
                <div key={x.plan.id} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm">
                  {x.plan.isMainFocus ? <Star className="size-3.5 fill-primary text-primary" /> : <span className="ml-1 mr-0.5 size-1.5 rounded-full bg-muted/50" />}
                  <span className="flex-1 truncate">{x.task.title}</span>
                  <CategoryBadge id={x.task.category} />
                </div>
              ))}
            {tomorrow.length > 5 && <p className="px-3 pb-2 text-xs text-muted">{tr('pages.dashboard.moreCount', { count: tomorrow.length - 5 })}</p>}
          </div>
        </Card>

        <Card className="md:col-span-2 lg:col-span-1">
          <CardHeader icon={<BookOpen />} title={tNav(tr, 'journal')}
            action={<Button size="sm" variant="soft" onClick={() => forms.openJournal()}><PenLine />{tr('pages.dashboard.write')}</Button>} />
          <div className="p-5 pt-3">
            {latestEntry ? (
              <button onClick={() => nav(`/journal?entry=${latestEntry.id}`)} className="block w-full rounded-xl bg-surface-2/70 p-4 text-left hover:bg-surface-2">
                <p className="text-xs text-muted">{fmt.relativeDay(latestEntry.date)}</p>
                <p className="mt-1 font-semibold">{latestEntry.title}</p>
                <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-muted">{latestEntry.content}</p>
              </button>
            ) : <p className="text-sm text-muted">{tr('pages.dashboard.journalEmpty')}</p>}
            {latestReflection && (
              <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                <span className="text-base">{moodMeta(latestReflection.mood).emoji}</span>
                {tr('pages.dashboard.lastReflection', { relative: fmt.relativeDay(latestReflection.date).toLowerCase(), energy: latestReflection.energyLevel })}
              </p>
            )}
            <button onClick={() => nav('/journal')} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">{tr('pages.dashboard.openJournal')}<ArrowRight className="size-3.5" /></button>
          </div>
        </Card>
      </div>
    </div>
  );
}
