import { useSearchParams } from 'react-router-dom';
import { ArrowRightLeft, ChevronLeft, ChevronRight, History, Inbox, Plus, Star } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { EmptyState } from '@/components/ui/Misc';
import { TaskItem } from '@/components/shared/TaskItem';
import { QuickAdd } from '@/components/shared/QuickAdd';
import { CategoryBadge } from '@/components/shared/pickers';
import { useData } from '@/store/DataProvider';
import { useForms } from '@/app/providers/formsContext';
import { useUI } from '@/app/providers/UIProvider';
import { useToday } from '@/hooks/useToday';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { tTimeBlockHint, tTimeBlockLabel } from '@/i18n/labels';
import { TIME_BLOCKS } from '@/constants';
import { addDays } from '@/utils/date';
import { dayProgress, plannedFor, unscheduled } from '@/utils/metrics';

export function DailyPlanningPage() {
  const t = useToday();
  const { t: tr, tPlural } = useTranslation();
  const fmt = useFormat();
  const [params, setParams] = useSearchParams();
  const date = params.get('date') ?? t;
  const setDate = (d: string) => setParams(d === t ? {} : { date: d }, { replace: true });
  const { data, actions } = useData();
  const forms = useForms();
  const { toast } = useUI();
  const items = plannedFor(data, date);
  const p = dayProgress(data, date);
  const backlog = unscheduled(data).filter((x) => x.status !== 'COMPLETED');
  const prev = addDays(date, -1);
  const carry = plannedFor(data, prev).filter((x) => x.task.status === 'PENDING' || x.task.status === 'IN_PROGRESS');
  const byId = new Map(data.tasks.map((x) => [x.id, x]));
  const movedAway = data.planItems.filter((pi) => pi.date === date && pi.state === 'MOVED');
  const isPast = date < t;

  return (
    <div className="grid gap-5 lg:grid-cols-12">
      <div className="space-y-5 lg:col-span-8">
        <Card className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon-sm" aria-label={tr('planning.daily.prevDay')} onClick={() => setDate(addDays(date, -1))}><ChevronLeft /></Button>
              <Button variant="ghost" size="icon-sm" aria-label={tr('planning.daily.nextDay')} onClick={() => setDate(addDays(date, 1))}><ChevronRight /></Button>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-semibold tracking-tight">{fmt.long(date)}</p>
              <p className="text-xs text-muted">{fmt.relativeDay(date, t)}{isPast ? ` · ${tr('planning.daily.reviewingPast')}` : ''}</p>
            </div>
            <input type="date" aria-label={tr('planning.daily.chooseDate')} className="input w-auto py-2" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
            {date !== t && <Button size="sm" variant="secondary" onClick={() => setDate(t)}>{tr('common.date.today')}</Button>}
          </div>
          <div className="mt-4 flex items-center gap-3">
            <ProgressBar value={p.percent} className="h-2 flex-1" label={tr('planning.daily.dayProgress')} />
            <span className="text-sm tabular-nums text-muted">{p.completed}/{p.total} · {p.percent}%</span>
          </div>
        </Card>

        <Card>
          <CardHeader title={tr('planning.daily.planTitle')} subtitle={tr('planning.daily.planSubtitle')} action={<Button size="sm" onClick={() => forms.openTask({ date })}><Plus />{tr('planning.daily.addTask')}</Button>} />
          <div className="space-y-4 p-3 pt-4">
            {TIME_BLOCKS.map((b) => {
              const list = items.filter((x) => x.task.timeBlock === b.id);
              const label = tTimeBlockLabel(tr, b.id);
              return (
                <section key={b.id}>
                  <p className="mb-1 px-3 text-xs font-medium text-muted">{label} <span className="text-muted/60">{tTimeBlockHint(tr, b.id)}</span></p>
                  {list.map((x) => <TaskItem key={x.plan.id} task={x.task} plan={x.plan} />)}
                  <QuickAdd date={date} timeBlock={b.id} placeholder={tr('planning.daily.addToBlock', { block: label.toLowerCase() })} />
                </section>
              );
            })}
          </div>
        </Card>

        {movedAway.length > 0 && (
          <Card>
            <CardHeader icon={<History />} title={tr('planning.daily.movedTitle')} subtitle={tr('planning.daily.movedSubtitle')} />
            <div className="p-2 pt-3">
              {movedAway.map((pi) => {
                const task = byId.get(pi.taskId);
                if (!task) return null;
                return (
                  <div key={pi.id} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted">
                    <ArrowRightLeft className="size-4 shrink-0" />
                    <span className="flex-1 truncate">{task.title}</span>
                    <span className="text-xs">{tr('planning.daily.movedTo', { day: pi.movedTo ? fmt.relativeDay(pi.movedTo, t) : '—' })}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>

      <div className="space-y-5 lg:col-span-4">
        {carry.length > 0 && (
          <Card>
            <CardHeader title={tr('planning.daily.carryTitle', { day: fmt.relativeDay(prev, t).toLowerCase() })} subtitle={tr('planning.daily.carrySubtitle')}
              action={<Button size="sm" variant="soft" onClick={async () => { await actions.moveTasks(carry.map((x) => x.task.id), date); toast(tPlural('planning.daily.movedCount', carry.length)); }}>{tr('planning.daily.moveAll')}</Button>} />
            <div className="p-2 pt-3">
              {carry.map((x) => (
                <div key={x.plan.id} className="flex items-center gap-2 rounded-xl px-3 py-2">
                  <span className="min-w-0 flex-1 truncate text-sm">{x.task.title}</span>
                  <Button size="sm" variant="ghost" onClick={() => actions.moveTask(x.task.id, date)}>{tr('planning.daily.moveHere')}</Button>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card>
          <CardHeader icon={<Inbox />} title={tr('planning.daily.unscheduledTitle')} subtitle={tr('planning.daily.unscheduledSubtitle')} />
          <div className="p-2 pt-3">
            {backlog.length === 0 ? (
              <EmptyState compact icon={<Inbox />} title={tr('planning.daily.emptyTitle')} body={tr('planning.daily.emptyBody')} />
            ) : backlog.map((task) => (
              <div key={task.id} className="flex items-center gap-2 rounded-xl px-3 py-2 hover:bg-surface-2/70">
                <button className="min-w-0 flex-1 text-left" onClick={() => forms.openTask({ task })}>
                  <p className="truncate text-sm font-medium">{task.title}</p>
                  <div className="mt-0.5 flex items-center gap-1.5"><CategoryBadge id={task.category} />{task.weekStart && <span className="text-[11px] text-muted">{tr('planning.daily.weeklyListTag')}</span>}</div>
                </button>
                <Button size="icon-sm" variant="ghost" aria-label={tr('planning.daily.setMainFocusAria')} title={tr('planning.daily.setMainFocusTitle')} onClick={() => actions.setMainFocus(date, task.id)}><Star /></Button>
                <Button size="sm" variant="soft" onClick={() => actions.schedule(task.id, date)}>{tr('common.actions.add')}</Button>
              </div>
            ))}
            <QuickAdd placeholder={tr('planning.daily.addUnscheduledPlaceholder')} />
          </div>
        </Card>
      </div>
    </div>
  );
}
