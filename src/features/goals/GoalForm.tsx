import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Segmented, Select, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { CategorySelect, PriorityPicker } from '@/components/shared/pickers';
import { GOAL_STATUSES } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { tGoalStatus } from '@/i18n/labels';
import type { GoalFormOpts } from '@/app/providers/formsContext';
import type { MilestoneDraft } from '@/services/goalService';
import type { GoalStatus, GoalType } from '@/types';
import { addDays, endOfMonth, startOfMonth, startOfWeek, today, yearOf } from '@/utils/date';

function defaultRange(type: GoalType, weekStartsOn: 0 | 1): [string, string] {
  const t = today();
  if (type === 'YEARLY') return [`${yearOf(t)}-01-01`, `${yearOf(t)}-12-31`];
  if (type === 'MONTHLY') return [startOfMonth(t), endOfMonth(t)];
  const ws = startOfWeek(t, weekStartsOn);
  return [ws, addDays(ws, 6)];
}

export function GoalForm({ goal, type: initialType, parentGoalId, prefill, onSaved, onClose }: GoalFormOpts & { onClose: () => void }) {
  const { data, actions } = useData();
  const { settings } = useSettings();
  const { toast } = useUI();
  const { t } = useTranslation();
  const [type, setType] = useState<GoalType>(goal?.type ?? initialType ?? prefill?.type ?? 'MONTHLY');
  const [range, setRange] = useState<[string, string]>(
    goal ? [goal.startDate, goal.targetDate]
      : prefill?.startDate && prefill?.targetDate ? [prefill.startDate, prefill.targetDate]
      : defaultRange(type, settings.weekStartsOn),
  );
  const [title, setTitle] = useState(goal?.title ?? prefill?.title ?? '');
  const [description, setDescription] = useState(goal?.description ?? prefill?.description ?? '');
  const [category, setCategory] = useState(goal?.category ?? prefill?.category ?? settings.defaultCategory);
  const [priority, setPriority] = useState(goal?.priority ?? 'MEDIUM');
  const [status, setStatus] = useState<GoalStatus>(goal?.status ?? 'NOT_STARTED');
  const [progress, setProgress] = useState(goal?.progress ?? 0);
  const [parent, setParent] = useState(goal?.parentGoalId ?? parentGoalId ?? '');
  const [milestones, setMilestones] = useState<MilestoneDraft[]>(
    goal ? data.milestones.filter((m) => m.goalId === goal.id).sort((a, b) => a.targetDate.localeCompare(b.targetDate))
      .map((m) => ({ id: m.id, title: m.title, targetDate: m.targetDate, completed: m.completed })) : [],
  );
  const [error, setError] = useState('');

  const yearlyGoals = data.goals.filter((g) => g.type === 'YEARLY' && g.id !== goal?.id);
  const changeType = (tp: GoalType) => { setType(tp); if (!goal) setRange(defaultRange(tp, settings.weekStartsOn)); if (tp === 'YEARLY') setParent(''); };
  const hasMilestones = milestones.some((m) => m.title.trim());

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError(t('planning.goals.form.errorTitleRequired')); return; }
    if (range[1] < range[0]) { setError(t('planning.goals.form.errorDateOrder')); return; }
    const input = { title, description, category, type, priority, startDate: range[0], targetDate: range[1], progress, status, parentGoalId: type === 'YEARLY' ? null : parent || null };
    if (goal) await actions.updateGoal(goal.id, input, milestones);
    else await actions.createGoal(input, milestones);
    toast(goal ? t('planning.goals.form.savedToast') : t('planning.goals.form.createdToast'));
    onSaved?.();
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={goal ? t('planning.goals.form.editTitle') : t('planning.goals.form.newTitle')} size="lg"
      footer={<>
        <Button variant="secondary" onClick={onClose}>{t('common.actions.cancel')}</Button>
        <Button type="submit" form="goal-form">{goal ? t('planning.goals.form.saveGoal') : t('planning.goals.form.createGoal')}</Button>
      </>}>
      <form id="goal-form" onSubmit={submit} className="space-y-4">
        <Segmented value={type} onChange={changeType} className="w-full"
          options={[{ value: 'YEARLY', label: t('planning.goals.types.yearly') }, { value: 'MONTHLY', label: t('planning.goals.types.monthly') }, { value: 'WEEKLY', label: t('planning.goals.types.weekly') }]} />
        <div>
          <Input data-autofocus aria-label={t('planning.goals.form.titleAria')} placeholder={t('planning.goals.form.titlePlaceholder')} value={title}
            onChange={(e) => { setTitle(e.target.value); setError(''); }} className="h-12 text-base font-medium" />
          {error && <p className="mt-1 text-xs text-danger">{error}</p>}
        </div>
        <Textarea aria-label={t('planning.goals.form.descriptionAria')} placeholder={t('planning.goals.form.descriptionPlaceholder')} value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('planning.goals.form.category')} htmlFor="g-cat"><CategorySelect id="g-cat" value={category} onChange={setCategory} /></Field>
          <Field label={t('planning.goals.form.priority')}><PriorityPicker value={priority} onChange={setPriority} /></Field>
          <Field label={t('planning.goals.form.startDate')} htmlFor="g-start"><Input id="g-start" type="date" value={range[0]} onChange={(e) => setRange([e.target.value, range[1]])} /></Field>
          <Field label={t('planning.goals.form.targetDate')} htmlFor="g-end"><Input id="g-end" type="date" value={range[1]} onChange={(e) => setRange([range[0], e.target.value])} /></Field>
          <Field label={t('planning.goals.form.status')} htmlFor="g-status">
            <Select id="g-status" value={status} onChange={(e) => setStatus(e.target.value as GoalStatus)}>
              {GOAL_STATUSES.map((s) => <option key={s.id} value={s.id}>{tGoalStatus(t, s.id)}</option>)}
            </Select>
          </Field>
          {type !== 'YEARLY' && (
            <Field label={t('planning.goals.form.partOfYearly')} htmlFor="g-parent">
              <Select id="g-parent" value={parent} onChange={(e) => setParent(e.target.value)}>
                <option value="">{t('planning.goals.form.none')}</option>
                {yearlyGoals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
              </Select>
            </Field>
          )}
        </div>

        <Field label={hasMilestones ? t('planning.goals.form.progressCalculated') : t('planning.goals.form.progressManualLabel', { percent: progress })} htmlFor="g-progress">
          <input id="g-progress" type="range" min={0} max={100} step={5} value={progress} disabled={hasMilestones}
            onChange={(e) => setProgress(Number(e.target.value))} className="w-full accent-[rgb(var(--primary))] disabled:opacity-40" />
        </Field>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="label mb-0">{t('planning.goals.form.milestonesTitle')}</span>
            <Button size="sm" variant="soft" onClick={() => setMilestones((m) => [...m, { title: '', targetDate: range[1], completed: false }])}><Plus />{t('planning.goals.form.addMilestone')}</Button>
          </div>
          {milestones.length === 0 && <p className="rounded-xl bg-surface-2 px-3 py-2.5 text-xs text-muted">{t('planning.goals.form.milestonesEmpty')}</p>}
          <div className="space-y-2">
            {milestones.map((m, i) => (
              <div key={m.id ?? `new-${i}`} className="flex items-center gap-2">
                <input type="checkbox" aria-label={t('planning.goals.form.milestoneCompletedAria')} checked={m.completed} className="size-4 shrink-0 accent-[rgb(var(--success))]"
                  onChange={(e) => setMilestones((all) => all.map((x, j) => (j === i ? { ...x, completed: e.target.checked } : x)))} />
                <Input aria-label={t('planning.goals.form.milestoneTitleAria')} placeholder={t('planning.goals.form.milestonePlaceholder')} value={m.title} className="py-2"
                  onChange={(e) => setMilestones((all) => all.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                <Input aria-label={t('planning.goals.form.milestoneDateAria')} type="date" value={m.targetDate} className="w-[150px] shrink-0 py-2"
                  onChange={(e) => setMilestones((all) => all.map((x, j) => (j === i ? { ...x, targetDate: e.target.value } : x)))} />
                <Button size="icon-sm" variant="ghost" aria-label={t('planning.goals.form.removeMilestoneAria')} onClick={() => setMilestones((all) => all.filter((_, j) => j !== i))}><Trash2 /></Button>
              </div>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}
