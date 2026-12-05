import { useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardHeader } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Field';
import { Stat } from '@/components/ui/Misc';
import { ProgressBar } from '@/components/ui/Progress';
import { PageHeader } from '@/components/shared/PageHeader';
import { WeekBars } from '@/components/shared/WeekBars';
import { categoryMeta } from '@/constants';
import { tCategory } from '@/i18n/labels';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useFormat } from '@/hooks/useFormat';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useToday } from '@/hooks/useToday';
import { useTimeTracking } from '@/store/TimeTrackingProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { timeTrackingService } from '@/services/timeTrackingService';
import type { CategoryId } from '@/types';
import type { TimeSessionDailyPoint } from '@/types/timeTracking';
import { addDays, endOfMonth, isBetween, startOfMonth, startOfWeek, weekDays } from '@/utils/date';
import { dayProgress, goalProgress, habitConsistency, plannedFor, rangeProgress } from '@/utils/metrics';
import { formatTrackedDuration } from '@/utils/timeTracking';

type Range = 7 | 30 | 90;

export function AnalyticsPage() {
  const { data } = useData();
  const { settings } = useSettings();
  const { t: tr, tPlural } = useTranslation();
  const fmt = useFormat();
  const c = useThemeColors();
  const t = useToday();
  const { toast } = useUI();
  const timer = useTimeTracking();
  const [range, setRange] = useState<Range>(30);
  const [dailyPoints, setDailyPoints] = useState<TimeSessionDailyPoint[]>([]);
  const from = addDays(t, -(range - 1));
  const ws = startOfWeek(t, settings.weekStartsOn);
  const trackedDuration = (seconds: number) => formatTrackedDuration(seconds, tr('common.date.hourUnit'), tr('common.date.minuteUnit'));

  useEffect(() => {
    let mounted = true;
    const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
    void timeTrackingService.daily(range, timeZone).then((points) => { if (mounted) setDailyPoints(points); })
      .catch((error: unknown) => toast(error instanceof Error ? error.message : tr('timeTracking.historyLoadError')));
    return () => { mounted = false; };
  }, [range, toast, tr]);

  const dailySeries = useMemo(() => dailyPoints.map((p) => ({
    label: range === 7 ? fmt.weekdayShort(p.date) : fmt.short(p.date),
    Minutes: Math.round(p.seconds / 60),
  })), [dailyPoints, range, fmt]);

  const taskTimeSeries = useMemo(() => {
    const byId = new Map(data.tasks.map((x) => [x.id, x]));
    return (timer.summary?.taskTotals ?? [])
      .filter((row) => row.seconds > 0)
      .slice(0, 8)
      .map((row) => ({ label: byId.get(row.taskId)?.title ?? row.taskId, Minutes: Math.round(row.seconds / 60) }));
  }, [timer.summary, data.tasks]);

  const today = dayProgress(data, t);
  const week = rangeProgress(data, ws, addDays(ws, 6));
  const month = rangeProgress(data, startOfMonth(t), endOfMonth(t));
  const period = rangeProgress(data, from, t);
  const bonus = data.activities.filter((a) => isBetween(a.date, from, t));
  const activeHabits = data.habits.filter((h) => h.isActive);
  const habitRows = activeHabits.map((h) => ({ h, v: habitConsistency(h, data.habitLogs, t, Math.ceil(range / 7), settings.weekStartsOn) }));
  const habitAvg = habitRows.length ? Math.round(habitRows.reduce((s, r) => s + r.v, 0) / habitRows.length) : 0;

  const series = useMemo(() => {
    // Bucket by day for 7/30 days, by week for 90 days, so bars stay readable.
    if (range === 90) {
      const out = [];
      let w = startOfWeek(from, settings.weekStartsOn);
      while (w <= t) {
        const p = rangeProgress(data, w, addDays(w, 6) > t ? t : addDays(w, 6));
        const b = data.activities.filter((a) => isBetween(a.date, w, addDays(w, 6))).length;
        out.push({ label: fmt.short(w), Planned: p.total, Completed: p.completed, Bonus: b });
        w = addDays(w, 7);
      }
      return out;
    }
    return Array.from({ length: range }, (_, i) => {
      const d = addDays(from, i);
      const items = plannedFor(data, d);
      const done = items.filter((x) => x.task.status === 'COMPLETED').length;
      return { label: range === 7 ? fmt.weekdayShort(d) : fmt.short(d), Planned: items.length, Completed: done, Bonus: data.activities.filter((a) => a.date === d).length };
    });
  }, [data, range, from, t, settings.weekStartsOn, fmt]);

  const categories = useMemo(() => {
    const m = new Map<CategoryId, { planned: number; done: number }>();
    const byId = new Map(data.tasks.map((x) => [x.id, x]));
    data.planItems.filter((p) => p.state === 'ACTIVE' && isBetween(p.date, from, t)).forEach((p) => {
      const task = byId.get(p.taskId);
      if (!task) return;
      const v = m.get(task.category) ?? { planned: 0, done: 0 };
      v.planned++;
      if (task.status === 'COMPLETED') v.done++;
      m.set(task.category, v);
    });
    return Array.from(m.entries()).sort((a, b) => b[1].planned - a[1].planned);
  }, [data, from, t]);
  const maxCat = Math.max(1, ...categories.map(([, v]) => v.planned));

  const weekBars = weekDays(ws).map((d) => {
    const p = dayProgress(data, d);
    return { label: fmt.weekdayShort(d), percent: p.percent, completed: p.completed, total: p.total, isToday: d === t, future: d > t };
  });
  const goals = data.goals.filter((g) => g.status !== 'CANCELLED' && (g.type !== 'WEEKLY' || g.targetDate >= t))
    .sort((a, b) => ['YEARLY', 'MONTHLY', 'WEEKLY'].indexOf(a.type) - ['YEARLY', 'MONTHLY', 'WEEKLY'].indexOf(b.type));

  return (
    <div>
      <PageHeader title={tr('insights.analytics.title')} subtitle={tr('insights.analytics.subtitle')}
        actions={<Segmented value={range} onChange={setRange} options={[{ value: 7, label: tr('insights.analytics.range7') }, { value: 30, label: tr('insights.analytics.range30') }, { value: 90, label: tr('insights.analytics.range90') }]} />} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="card p-4"><Stat label={tr('insights.analytics.today')} value={`${today.percent}%`} sub={tPlural('insights.analytics.tasksCountOf', today.total, { completed: today.completed })} /></div>
        <div className="card p-4"><Stat label={tr('insights.analytics.thisWeek')} value={`${week.percent}%`} sub={tPlural('insights.analytics.tasksCountOf', week.total, { completed: week.completed })} /></div>
        <div className="card p-4"><Stat label={tr('insights.analytics.thisMonth')} value={`${month.percent}%`} sub={tPlural('insights.analytics.tasksCountOf', month.total, { completed: month.completed })} /></div>
        <div className="card p-4"><Stat label={tr('insights.analytics.bonusActivities', { range })} value={bonus.length} sub={tr('insights.analytics.bonusSub')} /></div>
        <div className="card col-span-2 p-4 lg:col-span-1"><Stat label={tr('insights.analytics.habitConsistencyStat', { range })} value={`${habitAvg}%`} sub={tr('insights.analytics.habitConsistencyStatSub')} /></div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader title={tr('insights.analytics.plannedVsCompleted')} subtitle={tPlural('insights.analytics.plannedCompletedSummary', period.total, { completed: period.completed, range, percent: period.percent })} />
          <div className="px-2 pb-4 pt-4">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={series} margin={{ top: 4, right: 12, left: -16, bottom: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke={c.line} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: c.muted, fontSize: 11 }} interval={range === 30 ? 4 : 0} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: c.muted, fontSize: 11 }} />
                <Tooltip cursor={{ fill: c.surface2 }} contentStyle={{ background: c.surface, border: `1px solid ${c.line}`, borderRadius: 10, fontSize: 12, color: c.ink }} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, color: c.muted }} />
                <Bar dataKey="Planned" name={tr('insights.analytics.plannedLegend')} fill={c.line} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Completed" name={tr('insights.analytics.completedLegend')} fill={c.primary} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Bonus" name={tr('insights.analytics.bonusLegend')} fill={c.warning} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="lg:col-span-4">
          <CardHeader title={tr('insights.analytics.thisWeek')} subtitle={tr('insights.analytics.dailyCompletion')} />
          <div className="px-3 pb-4 pt-3"><WeekBars days={weekBars} height={240} /></div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader title={tr('insights.analytics.whereYourPlansGo')} subtitle={tr('insights.analytics.plannedByArea', { range })} />
          <div className="space-y-3 p-5">
            {categories.length === 0 ? <p className="text-sm text-muted">{tr('insights.analytics.noPlannedTasks')}</p> : categories.map(([id, v]) => {
              const cat = categoryMeta(id);
              return (
                <div key={id}>
                  <div className="mb-1 flex justify-between text-sm"><span>{tCategory(tr, id)}</span><span className="tabular-nums text-muted">{v.done}/{v.planned}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-surface-2">
                    <div className="relative h-full rounded-full" style={{ width: `${(v.planned / maxCat) * 100}%`, background: `${cat.color}40` }}>
                      <div className="h-full rounded-full" style={{ width: `${(v.done / v.planned) * 100}%`, background: cat.color }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <CardHeader title={tr('insights.analytics.habitConsistencyTitle')} subtitle={tr('insights.analytics.habitConsistencySub', { range })} />
          <div className="space-y-3 p-5">
            {habitRows.length === 0 ? <p className="text-sm text-muted">{tr('insights.analytics.noActiveHabits')}</p> : habitRows.map(({ h, v }) => (
              <div key={h.id}>
                <div className="mb-1 flex justify-between text-sm"><span>{h.icon} {h.title}</span><span className="tabular-nums text-muted">{v}%</span></div>
                <ProgressBar value={v} className="h-2" tone={v >= 80 ? 'success' : 'primary'} />
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title={tr('insights.analytics.goalProgress')} />
          <div className="space-y-3 p-5">
            {goals.length === 0 ? <p className="text-sm text-muted">{tr('insights.analytics.noActiveGoals')}</p> : goals.slice(0, 8).map((g) => {
              const p = goalProgress(g, data.milestones);
              return (
                <div key={g.id}>
                  <div className="mb-1 flex justify-between gap-2 text-sm"><span className="truncate">{g.title}</span><span className="shrink-0 tabular-nums text-muted">{p}%</span></div>
                  <ProgressBar value={p} className="h-2" tone={g.status === 'COMPLETED' ? 'success' : 'primary'} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <p className="mb-2 mt-7 text-sm font-semibold">{tr('timeTracking.analytics.sectionTitle')}</p>
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4"><Stat label={tr('insights.analytics.today')} value={trackedDuration(timer.summary?.todaySeconds ?? 0)} /></div>
        <div className="card p-4"><Stat label={tr('insights.analytics.thisWeek')} value={trackedDuration(timer.summary?.weekSeconds ?? 0)} /></div>
        <div className="card p-4"><Stat label={tr('insights.analytics.thisMonth')} value={trackedDuration(timer.summary?.monthSeconds ?? 0)} /></div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={tr('timeTracking.analytics.dailyActivity')} />
          <div className="px-2 pb-4 pt-4">
            {dailySeries.every((p) => p.Minutes === 0) ? (
              <p className="px-3 text-sm text-muted">{tr('timeTracking.analytics.noData')}</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={dailySeries} margin={{ top: 4, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={c.line} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: c.muted, fontSize: 11 }} interval={range === 30 ? 4 : range === 90 ? 12 : 0} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: c.muted, fontSize: 11 }} />
                  <Tooltip cursor={{ fill: c.surface2 }} contentStyle={{ background: c.surface, border: `1px solid ${c.line}`, borderRadius: 10, fontSize: 12, color: c.ink }} />
                  <Bar dataKey="Minutes" fill={c.primary} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
        <Card>
          <CardHeader title={tr('timeTracking.analytics.timeByTasks')} />
          <div className="px-2 pb-4 pt-4">
            {taskTimeSeries.length === 0 ? (
              <p className="px-3 text-sm text-muted">{tr('timeTracking.analytics.noData')}</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={taskTimeSeries} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
                  <CartesianGrid horizontal={false} stroke={c.line} />
                  <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: c.muted, fontSize: 11 }} />
                  <YAxis type="category" dataKey="label" width={110} axisLine={false} tickLine={false} tick={{ fill: c.muted, fontSize: 11 }} />
                  <Tooltip cursor={{ fill: c.surface2 }} contentStyle={{ background: c.surface, border: `1px solid ${c.line}`, borderRadius: 10, fontSize: 12, color: c.ink }} />
                  <Bar dataKey="Minutes" fill={c.primary} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
