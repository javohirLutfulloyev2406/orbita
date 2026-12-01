import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Overlay';
import { Select } from '@/components/ui/Field';
import { Tabs } from '@/components/ui/Tabs';
import { Badge, CheckCircle, EmptyState } from '@/components/ui/Misc';
import { ProgressBar } from '@/components/ui/Progress';
import { GoalCard } from '@/components/shared/GoalCard';
import { PageHeader } from '@/components/shared/PageHeader';
import { CategoryBadge, PriorityBadge } from '@/components/shared/pickers';
import { CATEGORIES, GOAL_STATUSES } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useForms } from '@/app/providers/formsContext';
import { useUI } from '@/app/providers/UIProvider';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { tCategory, tGoalStatus } from '@/i18n/labels';
import type { CategoryId, Goal, GoalStatus, GoalType } from '@/types';
import { activePlanByTask, goalProgress } from '@/utils/metrics';
import { cn } from '@/utils/cn';

type TypeFilter = 'ALL' | GoalType;

function GoalDetail({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const { data, actions } = useData();
  const forms = useForms();
  const { confirm, toast } = useUI();
  const { t } = useTranslation();
  const f = useFormat();
  const p = goalProgress(goal, data.milestones);
  const ms = data.milestones.filter((m) => m.goalId === goal.id).sort((a, b) => a.targetDate.localeCompare(b.targetDate));
  const tasks = data.tasks.filter((x) => x.goalId === goal.id);
  const plans = activePlanByTask(data.planItems);
  const parent = goal.parentGoalId ? data.goals.find((g) => g.id === goal.parentGoalId) : undefined;
  const kids = data.goals.filter((g) => g.parentGoalId === goal.id);
  const done = tasks.filter((x) => x.status === 'COMPLETED').length;
  const typeLabel = goal.type === 'YEARLY' ? t('planning.goals.types.yearly') : goal.type === 'MONTHLY' ? t('planning.goals.types.monthly') : t('planning.goals.types.weekly');

  return (
    <Drawer open onClose={onClose} title={goal.title}
      footer={<>
        <Button variant="ghost" className="mr-auto text-danger" onClick={async () => {
          if (await confirm({ title: t('planning.goals.detail.deleteConfirmTitle'), body: t('planning.goals.detail.deleteConfirmBody'), confirmLabel: t('planning.goals.detail.deleteConfirmLabel'), danger: true })) {
            await actions.deleteGoal(goal.id); toast(t('planning.goals.detail.deletedToast')); onClose();
          }
        }}><Trash2 />{t('common.actions.delete')}</Button>
        <Button onClick={() => forms.openGoal({ goal })}><Pencil />{t('planning.goals.detail.editGoal')}</Button>
      </>}>
      <div className="space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>{typeLabel}</Badge>
            <CategoryBadge id={goal.category} /><PriorityBadge p={goal.priority} />
          </div>
          {goal.description && <p className="mt-3 text-sm leading-relaxed text-ink/80">{goal.description}</p>}
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><CalendarDays className="size-3.5" />{f.date(goal.startDate)} – {f.date(goal.targetDate)}</p>
          {parent && <p className="mt-1 text-xs text-muted">{t('planning.goals.detail.partOf')} <span className="font-medium text-ink">{parent.title}</span></p>}
        </div>

        <div className="rounded-2xl bg-surface-2/70 p-4">
          <div className="flex items-baseline justify-between"><span className="text-sm font-medium">{t('planning.goals.detail.progress')}</span><span className="text-2xl font-semibold tabular-nums">{p}%</span></div>
          <ProgressBar value={p} className="mt-2 h-2" tone={goal.status === 'COMPLETED' ? 'success' : 'primary'} />
          <p className="mt-2 text-xs text-muted">{ms.length ? t('planning.goals.detail.progressAuto') : t('planning.goals.detail.progressManual')}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {GOAL_STATUSES.map((s) => (
              <button key={s.id} onClick={() => actions.updateGoal(goal.id, { status: s.id })}
                className={cn('rounded-lg px-2.5 py-1 text-xs font-medium', goal.status === s.id ? 'bg-primary text-white' : 'bg-surface text-muted hover:text-ink')}>{tGoalStatus(t, s.id)}</button>
            ))}
          </div>
          {!ms.length && (
            <input type="range" min={0} max={100} step={5} value={goal.progress} aria-label={t('planning.goals.detail.progressAria')}
              onChange={(e) => actions.updateGoal(goal.id, { progress: Number(e.target.value) })} className="mt-3 w-full accent-[rgb(var(--primary))]" />
          )}
        </div>

        <section>
          <p className="mb-2 text-sm font-semibold">{t('planning.goals.detail.milestonesTitle')}</p>
          {ms.length === 0 ? <p className="text-sm text-muted">{t('planning.goals.detail.noMilestones')} <button className="text-primary hover:underline" onClick={() => forms.openGoal({ goal })}>{t('planning.goals.detail.addSome')}</button>.</p>
            : ms.map((m) => (
              <div key={m.id} className="flex items-center gap-3 py-1.5">
                <CheckCircle size="sm" checked={m.completed} onChange={() => actions.toggleMilestone(m.id)} label={m.title} />
                <span className={cn('flex-1 text-sm', m.completed && 'text-muted line-through')}>{m.title}</span>
                <span className="text-xs text-muted">{f.date(m.targetDate)}</span>
              </div>
            ))}
        </section>

        {kids.length > 0 && (
          <section>
            <p className="mb-2 text-sm font-semibold">{t('planning.goals.detail.supportingGoals')}</p>
            <div className="space-y-2">{kids.map((k) => <GoalCard key={k.id} goal={k} milestones={data.milestones} compact onOpen={() => forms.openGoal({ goal: k })} />)}</div>
          </section>
        )}

        <section>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">{t('planning.goals.detail.relatedTasks')} <span className="font-normal text-muted">{t('planning.goals.detail.doneCount', { done, total: tasks.length })}</span></p>
            <Button size="sm" variant="soft" onClick={() => forms.openTask({ prefill: { goalId: goal.id, category: goal.category } })}><Plus />{t('planning.goals.detail.addTask')}</Button>
          </div>
          {tasks.length === 0 ? <p className="text-sm text-muted">{t('planning.goals.detail.noTasks')}</p> : (
            <div className="-mx-3">
              {tasks.map((x) => {
                const plan = plans.get(x.id);
                return (
                  <div key={x.id} className="flex items-center gap-3 rounded-xl px-3 py-2 hover:bg-surface-2/70">
                    <CheckCircle size="sm" checked={x.status === 'COMPLETED'} onChange={() => actions.toggleTask(x.id)} label={x.title} />
                    <button className={cn('min-w-0 flex-1 truncate text-left text-sm', x.status === 'COMPLETED' && 'text-muted line-through')} onClick={() => forms.openTask({ task: x })}>{x.title}</button>
                    <span className="text-xs text-muted">{plan ? f.relativeDay(plan.date) : t('planning.goals.detail.noDate')}</span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </Drawer>
  );
}

export function GoalsPage() {
  const { data } = useData();
  const forms = useForms();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [type, setType] = useState<TypeFilter>('ALL');
  const [status, setStatus] = useState<GoalStatus | 'ACTIVE' | 'ALL'>('ACTIVE');
  const [category, setCategory] = useState<CategoryId | 'ALL'>('ALL');
  const openId = params.get('goal');
  const openGoal = data.goals.find((g) => g.id === openId);

  const list = useMemo(() => data.goals
    .filter((g) => type === 'ALL' || g.type === type)
    .filter((g) => status === 'ALL' || (status === 'ACTIVE' ? g.status !== 'COMPLETED' && g.status !== 'CANCELLED' : g.status === status))
    .filter((g) => category === 'ALL' || g.category === category)
    .sort((a, b) => ['YEARLY', 'MONTHLY', 'WEEKLY'].indexOf(a.type) - ['YEARLY', 'MONTHLY', 'WEEKLY'].indexOf(b.type) || a.targetDate.localeCompare(b.targetDate)),
  [data.goals, type, status, category]);
  const count = (tf: TypeFilter) => data.goals.filter((g) => tf === 'ALL' || g.type === tf).length;

  return (
    <div>
      <PageHeader title={t('common.nav.goals')} subtitle={t('planning.goals.list.subtitle')}
        actions={<Button onClick={() => forms.openGoal({ type: type === 'ALL' ? 'MONTHLY' : type })}><Plus />{t('planning.goals.list.newGoal')}</Button>} />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <Tabs value={type} onChange={setType} className="flex-1"
          tabs={[
            { value: 'ALL', label: t('planning.goals.list.filterAll'), count: count('ALL') },
            { value: 'YEARLY', label: t('planning.goals.types.yearly'), count: count('YEARLY') },
            { value: 'MONTHLY', label: t('planning.goals.types.monthly'), count: count('MONTHLY') },
            { value: 'WEEKLY', label: t('planning.goals.types.weekly'), count: count('WEEKLY') },
          ]} />
        <div className="flex gap-2">
          <Select aria-label={t('planning.goals.list.filterByStatusAria')} className="w-auto py-2" value={status} onChange={(e) => setStatus(e.target.value as GoalStatus | 'ACTIVE' | 'ALL')}>
            <option value="ACTIVE">{t('planning.goals.list.activeStatus')}</option><option value="ALL">{t('planning.goals.list.allStatuses')}</option>
            {GOAL_STATUSES.map((s) => <option key={s.id} value={s.id}>{tGoalStatus(t, s.id)}</option>)}
          </Select>
          <Select aria-label={t('planning.goals.list.filterByCategoryAria')} className="w-auto py-2" value={category} onChange={(e) => setCategory(e.target.value as CategoryId | 'ALL')}>
            <option value="ALL">{t('planning.goals.list.allAreas')}</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{tCategory(t, c.id)}</option>)}
          </Select>
        </div>
      </div>
      {list.length === 0 ? (
        <div className="card"><EmptyState icon={<Target />} title={t('planning.goals.list.emptyTitle')} body={t('planning.goals.list.emptyBody')} action={<Button onClick={() => forms.openGoal()}><Plus />{t('planning.goals.list.newGoal')}</Button>} /></div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((g) => <GoalCard key={g.id} goal={g} milestones={data.milestones} onOpen={() => setParams({ goal: g.id })} />)}
        </div>
      )}
      {openGoal && <GoalDetail goal={openGoal} onClose={() => setParams({})} />}
    </div>
  );
}
