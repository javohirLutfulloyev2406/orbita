import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Target } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Misc';
import { categoryMeta } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useForms } from '@/app/providers/formsContext';
import { useToday } from '@/hooks/useToday';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { tCategory, tGoalStatus } from '@/i18n/labels';
import type { Goal } from '@/types';
import { parseISODate, yearOf } from '@/utils/date';
import { goalProgress } from '@/utils/metrics';
import { cn } from '@/utils/cn';

/** Month position (0–12) of a date within a given year, clamped. */
const pos = (d: string, year: number) => {
  const y = yearOf(d);
  if (y < year) return 0;
  if (y > year) return 12;
  const dt = parseISODate(d);
  return dt.getMonth() + (dt.getDate() - 1) / new Date(year, dt.getMonth() + 1, 0).getDate();
};

export function YearlyPlanningPage() {
  const t = useToday();
  const { t: tr, tPlural } = useTranslation();
  const fmt = useFormat();
  const { data, actions } = useData();
  const forms = useForms();
  const [year, setYear] = useState(yearOf(t));
  const goals = data.goals
    .filter((g) => g.type === 'YEARLY' && yearOf(g.startDate) <= year && yearOf(g.targetDate) >= year)
    .sort((a, b) => (a.status === 'CANCELLED' ? 1 : 0) - (b.status === 'CANCELLED' ? 1 : 0) || a.priority.localeCompare(b.priority));
  const nowPos = yearOf(t) === year ? pos(t, year) : null;
  const active = goals.filter((g) => g.status !== 'CANCELLED');
  const avg = active.length ? Math.round(active.reduce((s, g) => s + goalProgress(g, data.milestones), 0) / active.length) : 0;
  const areas = Array.from(new Set(active.map((g) => g.category)));
  const children = (g: Goal) => data.goals.filter((c) => c.parentGoalId === g.id);
  const monthNamesShort = fmt.monthNamesShort();

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" aria-label={tr('planning.yearly.prevYear')} onClick={() => setYear(year - 1)}><ChevronLeft /></Button>
              <p className="text-2xl font-semibold tabular-nums tracking-tight">{year}</p>
              <Button variant="ghost" size="icon-sm" aria-label={tr('planning.yearly.nextYear')} onClick={() => setYear(year + 1)}><ChevronRight /></Button>
            </div>
            <Button size="sm" onClick={() => forms.openGoal({ type: 'YEARLY', prefill: { startDate: `${year}-01-01`, targetDate: `${year}-12-31` } })}><Plus />{tr('planning.yearly.addYearlyGoal')}</Button>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-4">
            <div><p className="text-xs text-muted">{tr('planning.yearly.strategicGoals')}</p><p className="text-2xl font-semibold tabular-nums">{active.length}</p></div>
            <div><p className="text-xs text-muted">{tr('planning.yearly.averageProgress')}</p><p className="text-2xl font-semibold tabular-nums">{avg}%</p></div>
          </div>
        </Card>
        <Card className="p-5 lg:col-span-8">
          <p className="text-sm font-semibold">{tr('planning.yearly.lifePriorities')}</p>
          <p className="text-xs text-muted">{tr('planning.yearly.lifePrioritiesSubtitle')}</p>
          {areas.length === 0 ? <p className="mt-4 text-sm text-muted">{tr('planning.yearly.noAreas')}</p> : (
            <div className="mt-4 flex flex-wrap gap-2">
              {areas.map((a) => {
                const c = categoryMeta(a);
                const gs = active.filter((g) => g.category === a);
                return (
                  <div key={a} className="flex items-center gap-2.5 rounded-xl border border-line px-3 py-2">
                    <span className="size-2.5 rounded-full" style={{ background: c.color }} />
                    <span className="text-sm font-medium">{tCategory(tr, a)}</span>
                    <span className="text-xs text-muted">{tPlural('planning.yearly.goalCount', gs.length)}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader icon={<Target />} title={tr('planning.yearly.roadmapTitle')} subtitle={tr('planning.yearly.roadmapSubtitle')} />
        {goals.length === 0 ? (
          <EmptyState icon={<Target />} title={tr('planning.yearly.emptyTitle', { year })} body={tr('planning.yearly.emptyBody')} action={<Button onClick={() => forms.openGoal({ type: 'YEARLY' })}><Plus />{tr('planning.yearly.createYearlyGoal')}</Button>} />
        ) : (
          <div className="scroll-thin overflow-x-auto p-5">
            <div className="min-w-[760px]">
              <div className="grid grid-cols-[240px_1fr] gap-4 pb-2">
                <div />
                <div className="relative grid grid-cols-12 text-[11px] font-medium text-muted">
                  {monthNamesShort.map((m) => <div key={m} className="border-l border-line pl-1.5">{m}</div>)}
                </div>
              </div>
              <div className="space-y-3">
                {goals.map((g) => {
                  const c = categoryMeta(g.category);
                  const p = goalProgress(g, data.milestones);
                  const s = pos(g.startDate, year);
                  const e = Math.max(s + 0.3, pos(g.targetDate, year) + (yearOf(g.targetDate) === year ? 1 / 31 : 0));
                  const ms = data.milestones.filter((m) => m.goalId === g.id && yearOf(m.targetDate) === year);
                  const kids = children(g);
                  return (
                    <div key={g.id} className={cn('grid grid-cols-[240px_1fr] items-center gap-4 rounded-xl py-2', g.status === 'CANCELLED' && 'opacity-50')}>
                      <button onClick={() => forms.openGoal({ goal: g })} className="min-w-0 text-left">
                        <p className="flex items-center gap-2 text-sm font-semibold"><span className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} /><span className="truncate">{g.title}</span></p>
                        <p className="pl-[18px] text-xs text-muted">{p}% · {tGoalStatus(tr, g.status)} · {tr('planning.yearly.dueDate', { date: fmt.short(g.targetDate) })}</p>
                        {kids.length > 0 && <p className="truncate pl-[18px] text-xs text-muted">{tPlural('planning.yearly.childGoalsCount', kids.length)}</p>}
                      </button>
                      <div className="relative h-10">
                        <div className="absolute inset-0 grid grid-cols-12">{monthNamesShort.map((m) => <div key={m} className="border-l border-line/60" />)}</div>
                        {nowPos !== null && <div className="absolute inset-y-0 w-px bg-primary" style={{ left: `${(nowPos / 12) * 100}%` }} />}
                        <div className="absolute top-1/2 h-3 -translate-y-1/2 overflow-hidden rounded-full" style={{ left: `${(s / 12) * 100}%`, width: `${((e - s) / 12) * 100}%`, background: `${c.color}26` }}>
                          <div className="h-full rounded-full" style={{ width: `${p}%`, background: c.color }} />
                        </div>
                        {ms.map((m) => (
                          <button key={m.id} title={`${m.title} — ${fmt.short(m.targetDate)}${m.completed ? ` ${tr('planning.yearly.milestoneDoneSuffix')}` : ''}`} aria-label={tr('planning.yearly.milestoneAriaLabel', { title: m.title })}
                            onClick={() => actions.toggleMilestone(m.id)}
                            className="absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[3px] border-2 transition-transform hover:scale-125"
                            style={{ left: `${(pos(m.targetDate, year) / 12) * 100}%`, borderColor: c.color, background: m.completed ? c.color : 'rgb(var(--surface))' }} />
                        ))}
                        {kids.map((k) => (
                          <span key={k.id} title={k.title} className="absolute bottom-0 h-1 rounded-full opacity-70"
                            style={{ left: `${(pos(k.startDate, year) / 12) * 100}%`, width: `${Math.max(0.6, ((pos(k.targetDate, year) - pos(k.startDate, year)) / 12) * 100)}%`, background: c.color }} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <p className="mt-4 text-xs text-muted">{tr('planning.yearly.legend')}</p>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
