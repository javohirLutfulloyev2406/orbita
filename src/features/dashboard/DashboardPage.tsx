import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight, BookOpen, CalendarPlus, CheckSquare, Clock, ListChecks, Moon, PenLine, Play, Plus, Repeat,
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
import { useToday } from '@/hooks/useToday';
import { moodMeta } from '@/constants';
import { addDays, formatDuration, formatLong, monthKey, partOfDay, relativeDayLabel, startOfWeek, weekDays, weekdayShort, yearOf } from '@/utils/date';
import { dayProgress, goalProgress, mainFocusFor, overdue, plannedFor } from '@/utils/metrics';

export function progressMessage(completed: number, total: number, evening: boolean) {
  if (!total) return 'Your day is open. Add the few things that matter most.';
  if (completed === total) return 'Everything you planned is done. Well earned.';
  if (evening) return `You completed ${completed} of ${total} planned tasks. Review what matters most and adjust tomorrow.`;
  if (completed === 0) return 'Make today count. Focus on what matters.';
  if (completed / total < 0.5) return 'Good start. Keep the momentum going.';
  return 'Steady progress. Keep going.';
}

export function DashboardPage() {
  const { data, actions } = useData();
  const { settings } = useSettings();
  const forms = useForms();
  const nav = useNavigate();
  const t = useToday();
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
    return { label: weekdayShort(d), percent: p.percent, completed: p.completed, total: p.total, isToday: d === t, future: d > t };
  });
  const monthlyGoals = data.goals.filter((g) => g.type === 'MONTHLY' && monthKey(g.targetDate) === monthKey(t) && g.status !== 'CANCELLED').slice(0, 3);
  const yearlyGoals = data.goals.filter((g) => g.type === 'YEARLY' && yearOf(g.targetDate) === yearOf(t) && g.status !== 'CANCELLED');
  const latestEntry = [...data.journal].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))[0];
  const latestReflection = [...data.reflections].sort((a, b) => b.date.localeCompare(a.date))[0];
  const greeting = stage === 'morning' ? 'Good morning' : stage === 'day' ? 'Good afternoon' : 'Good evening';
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
              <p className="text-sm text-white/60">{formatLong(t)}</p>
              <h1 className="mt-1 text-[28px] font-semibold leading-tight tracking-tight sm:text-[32px]">{greeting}{name ? `, ${name}` : ''}</h1>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-white/75">{progressMessage(progress.completed, progress.total, stage === 'evening')}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {stage === 'morning' && (
                  <Link to="/my-day" className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-[#17172B] hover:bg-white/90"><Sunrise className="size-4" />Review today’s plan</Link>
                )}
                {stage === 'day' && (
                  <Link to="/my-day" className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-[#17172B] hover:bg-white/90"><Sun className="size-4" />Open My Day</Link>
                )}
                {stage === 'evening' && !reflectedToday && (
                  <button onClick={() => forms.openReflection()} className="inline-flex items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-[#17172B] hover:bg-white/90"><Moon className="size-4" />Reflect on today</button>
                )}
                {stage === 'evening' && (
                  <Link to={`/planning/daily?date=${addDays(t, 1)}`} className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-sm font-medium hover:bg-white/15"><CalendarPlus className="size-4" />Plan tomorrow</Link>
                )}
                {od.length > 0 && settings.notificationPreferences.overdueReminders && (
                  <Link to="/my-day" className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-3.5 py-2 text-sm font-medium hover:bg-white/15">
                    <Clock className="size-4" />{od.length} earlier {od.length === 1 ? 'task' : 'tasks'} to review
                  </Link>
                )}
              </div>
            </div>
            <OrbitRing value={progress.percent} size={148} light>
              <div>
                <p className="text-3xl font-semibold tabular-nums">{progress.percent}%</p>
                <p className="text-xs text-white/60">{progress.completed}/{progress.total} tasks</p>
              </div>
            </OrbitRing>
          </div>
        </section>

        <Card className="flex flex-col p-5 lg:col-span-4">
          <div className="flex items-center gap-2 text-sm font-semibold"><Star className="size-4 fill-primary text-primary" />Main focus</div>
          {focus ? (
            <div className="mt-3 flex flex-1 flex-col">
              <p className="text-xs text-muted">Eat that frog — do this first.</p>
              <p className={`mt-2 text-lg font-semibold leading-snug ${focus.task.status === 'COMPLETED' ? 'text-muted line-through' : ''}`}>{focus.task.title}</p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <PriorityBadge p={focus.task.priority} /><CategoryBadge id={focus.task.category} />
                {focus.task.estimatedDuration ? <span className="inline-flex items-center gap-1"><Clock className="size-3" />{formatDuration(focus.task.estimatedDuration)}</span> : null}
              </div>
              <div className="mt-auto flex gap-2 pt-5">
                {focus.task.status === 'COMPLETED' ? (
                  <Button variant="secondary" className="flex-1" onClick={() => actions.setTaskStatus(focus.task.id, 'PENDING')}>Reopen</Button>
                ) : (
                  <>
                    <Button variant={focus.task.status === 'IN_PROGRESS' ? 'soft' : 'secondary'} className="flex-1"
                      onClick={() => actions.setTaskStatus(focus.task.id, focus.task.status === 'IN_PROGRESS' ? 'PENDING' : 'IN_PROGRESS')}>
                      {focus.task.status === 'IN_PROGRESS' ? <><Pause />Pause</> : <><Play />Start</>}
                    </Button>
                    <Button className="flex-1" onClick={() => actions.setTaskStatus(focus.task.id, 'COMPLETED')}><Check />Complete</Button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-center">
              <p className="mt-2 text-sm text-muted">What is the one task that would make today worthwhile?</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button onClick={() => forms.openTask({ date: t, focus: true, prefill: { priority: 'HIGH' } })}><Plus />Set main focus</Button>
                {open.length > 0 && <Button variant="secondary" onClick={() => nav('/my-day')}>Pick from today</Button>}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* ---------- Quick actions ---------- */}
      <div className="scroll-thin -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-3 sm:px-0 lg:grid-cols-6">
        {[
          { label: 'Add task', icon: CheckSquare, fn: () => forms.openTask({ date: t }) },
          { label: 'Create goal', icon: Target, fn: () => forms.openGoal() },
          { label: 'Write journal', icon: PenLine, fn: () => forms.openJournal() },
          { label: 'Log habit', icon: Repeat, fn: () => nav('/habits') },
          { label: 'Add activity', icon: Sparkles, fn: () => forms.openActivity() },
          { label: 'Quick capture', icon: Zap, fn: () => forms.openCapture() },
        ].map((a) => (
          <button key={a.label} onClick={a.fn}
            className="flex shrink-0 items-center gap-2.5 rounded-2xl border border-line/70 bg-surface px-4 py-3 text-sm font-medium shadow-card transition-colors hover:border-primary/40">
            <span className="grid size-8 place-items-center rounded-lg bg-primary-soft text-primary dark:text-[rgb(196,180,255)]"><a.icon className="size-4" /></span>
            {a.label}
          </button>
        ))}
      </div>

      {/* ---------- Today & habits ---------- */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader icon={<ListChecks />} title="Today’s plan" subtitle={`${progress.completed} of ${progress.total} completed`}
            action={<>
              <Button size="sm" variant="ghost" onClick={() => nav('/my-day')}>View all</Button>
              <Button size="sm" variant="soft" onClick={() => forms.openTask({ date: t })}><Plus />Add</Button>
            </>} />
          <div className="p-2 pt-3">
            {today.length === 0 ? (
              <EmptyState compact icon={<ListChecks />} title="Nothing planned yet" body="Add two or three tasks that move your goals forward." action={<Button size="sm" onClick={() => forms.openTask({ date: t })}><Plus />Add a task</Button>} />
            ) : (
              <>
                {todayList.slice(0, 10).map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} />)}
                {today.length > 10 && <button onClick={() => nav('/my-day')} className="w-full rounded-xl px-3 py-2 text-left text-sm text-primary hover:bg-surface-2">+ {today.length - 10} more in My Day</button>}
              </>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader icon={<Repeat />} title="Habits today"
            subtitle={habits.length ? `${habits.filter((h) => data.habitLogs.some((l) => l.habitId === h.id && l.date === t)).length} of ${habits.length} logged` : undefined}
            action={<Button size="sm" variant="ghost" onClick={() => nav('/habits')}>All habits</Button>} />
          <div className="p-2 pt-3">
            {habits.length === 0
              ? <EmptyState compact icon={<Repeat />} title="No habits yet" body="Small, repeatable actions add up." action={<Button size="sm" onClick={() => forms.openHabit()}><Plus />Create habit</Button>} />
              : habits.map((h) => <HabitRow key={h.id} habit={h} logs={data.habitLogs} date={t} />)}
          </div>
        </Card>
      </div>

      {/* ---------- Week & goals ---------- */}
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader icon={<CalendarPlus />} title="This week" subtitle="Planned tasks completed each day"
            action={<Button size="sm" variant="ghost" onClick={() => nav('/planning/weekly')}>Plan week</Button>} />
          <div className="px-3 pb-4 pt-2"><WeekBars days={week} /></div>
        </Card>
        <Card className="lg:col-span-5">
          <CardHeader icon={<Target />} title="Goals" subtitle="This month"
            action={<Button size="sm" variant="ghost" onClick={() => nav('/goals')}>All goals</Button>} />
          <div className="space-y-2 p-4">
            {monthlyGoals.length === 0
              ? <EmptyState compact icon={<Target />} title="No goals for this month" action={<Button size="sm" onClick={() => forms.openGoal({ type: 'MONTHLY' })}><Plus />Add monthly goal</Button>} />
              : monthlyGoals.map((g) => <GoalCard key={g.id} goal={g} milestones={data.milestones} compact onOpen={() => nav(`/goals?goal=${g.id}`)} />)}
            {yearlyGoals.length > 0 && (
              <div className="pt-2">
                <p className="mb-2 text-xs font-medium text-muted">This year</p>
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
          <CardHeader icon={<Sparkles />} title="Bonus activities" subtitle="Unplanned, still worth noting"
            action={<Button size="sm" variant="soft" onClick={() => forms.openActivity({ date: t })}><Plus />Add</Button>} />
          <div className="p-2 pt-3">
            {bonus.length === 0
              ? <p className="px-3 pb-3 text-sm text-muted">Helped someone, learned something, fixed something? Record it here — it won’t affect your planned progress.</p>
              : bonus.map((a) => <ActivityItem key={a.id} activity={a} />)}
          </div>
        </Card>

        <Card>
          <CardHeader icon={<CalendarPlus />} title="Tomorrow" subtitle={formatLong(addDays(t, 1))}
            action={<Button size="sm" variant="soft" onClick={() => nav(`/planning/daily?date=${addDays(t, 1)}`)}>Plan tomorrow</Button>} />
          <div className="p-2 pt-3">
            {tomorrow.length === 0
              ? <p className="px-3 pb-3 text-sm text-muted">Nothing planned yet. A few minutes tonight makes tomorrow morning easier.</p>
              : tomorrow.slice(0, 5).map((x) => (
                <div key={x.plan.id} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm">
                  {x.plan.isMainFocus ? <Star className="size-3.5 fill-primary text-primary" /> : <span className="ml-1 mr-0.5 size-1.5 rounded-full bg-muted/50" />}
                  <span className="flex-1 truncate">{x.task.title}</span>
                  <CategoryBadge id={x.task.category} />
                </div>
              ))}
            {tomorrow.length > 5 && <p className="px-3 pb-2 text-xs text-muted">+ {tomorrow.length - 5} more</p>}
          </div>
        </Card>

        <Card className="md:col-span-2 lg:col-span-1">
          <CardHeader icon={<BookOpen />} title="Journal"
            action={<Button size="sm" variant="soft" onClick={() => forms.openJournal()}><PenLine />Write</Button>} />
          <div className="p-5 pt-3">
            {latestEntry ? (
              <button onClick={() => nav(`/journal?entry=${latestEntry.id}`)} className="block w-full rounded-xl bg-surface-2/70 p-4 text-left hover:bg-surface-2">
                <p className="text-xs text-muted">{relativeDayLabel(latestEntry.date)}</p>
                <p className="mt-1 font-semibold">{latestEntry.title}</p>
                <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-muted">{latestEntry.content}</p>
              </button>
            ) : <p className="text-sm text-muted">Your journal is empty. Write a few lines about today.</p>}
            {latestReflection && (
              <p className="mt-3 flex items-center gap-2 text-xs text-muted">
                <span className="text-base">{moodMeta(latestReflection.mood).emoji}</span>
                Last reflection {relativeDayLabel(latestReflection.date).toLowerCase()} · energy {latestReflection.energyLevel}/5
              </p>
            )}
            <button onClick={() => nav('/journal')} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Open journal<ArrowRight className="size-3.5" /></button>
          </div>
        </Card>
      </div>
    </div>
  );
}
