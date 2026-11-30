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
  const changeType = (t: GoalType) => { setType(t); if (!goal) setRange(defaultRange(t, settings.weekStartsOn)); if (t === 'YEARLY') setParent(''); };
  const hasMilestones = milestones.some((m) => m.title.trim());

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError('Give the goal a title.'); return; }
    if (range[1] < range[0]) { setError('The target date is before the start date.'); return; }
    const input = { title, description, category, type, priority, startDate: range[0], targetDate: range[1], progress, status, parentGoalId: type === 'YEARLY' ? null : parent || null };
    if (goal) await actions.updateGoal(goal.id, input, milestones);
    else await actions.createGoal(input, milestones);
    toast(goal ? 'Goal saved' : 'Goal created');
    onSaved?.();
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={goal ? 'Edit goal' : 'New goal'} size="lg"
      footer={<>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button type="submit" form="goal-form">{goal ? 'Save goal' : 'Create goal'}</Button>
      </>}>
      <form id="goal-form" onSubmit={submit} className="space-y-4">
        <Segmented value={type} onChange={changeType} className="w-full"
          options={[{ value: 'YEARLY', label: 'Yearly' }, { value: 'MONTHLY', label: 'Monthly' }, { value: 'WEEKLY', label: 'Weekly' }]} />
        <div>
          <Input data-autofocus aria-label="Goal title" placeholder="What do you want to achieve?" value={title}
            onChange={(e) => { setTitle(e.target.value); setError(''); }} className="h-12 text-base font-medium" />
          {error && <p className="mt-1 text-xs text-danger">{error}</p>}
        </div>
        <Textarea aria-label="Description" placeholder="Why does this matter? What does success look like?" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" htmlFor="g-cat"><CategorySelect id="g-cat" value={category} onChange={setCategory} /></Field>
          <Field label="Priority"><PriorityPicker value={priority} onChange={setPriority} /></Field>
          <Field label="Start date" htmlFor="g-start"><Input id="g-start" type="date" value={range[0]} onChange={(e) => setRange([e.target.value, range[1]])} /></Field>
          <Field label="Target date" htmlFor="g-end"><Input id="g-end" type="date" value={range[1]} onChange={(e) => setRange([range[0], e.target.value])} /></Field>
          <Field label="Status" htmlFor="g-status">
            <Select id="g-status" value={status} onChange={(e) => setStatus(e.target.value as GoalStatus)}>
              {GOAL_STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </Select>
          </Field>
          {type !== 'YEARLY' && (
            <Field label="Part of yearly goal" htmlFor="g-parent">
              <Select id="g-parent" value={parent} onChange={(e) => setParent(e.target.value)}>
                <option value="">None</option>
                {yearlyGoals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
              </Select>
            </Field>
          )}
        </div>

        <Field label={`Progress — ${hasMilestones ? 'calculated from milestones' : `${progress}%`}`} htmlFor="g-progress">
          <input id="g-progress" type="range" min={0} max={100} step={5} value={progress} disabled={hasMilestones}
            onChange={(e) => setProgress(Number(e.target.value))} className="w-full accent-[rgb(var(--primary))] disabled:opacity-40" />
        </Field>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="label mb-0">Milestones</span>
            <Button size="sm" variant="soft" onClick={() => setMilestones((m) => [...m, { title: '', targetDate: range[1], completed: false }])}><Plus />Add milestone</Button>
          </div>
          {milestones.length === 0 && <p className="rounded-xl bg-surface-2 px-3 py-2.5 text-xs text-muted">Break the goal into checkpoints. Progress then follows the milestones you complete.</p>}
          <div className="space-y-2">
            {milestones.map((m, i) => (
              <div key={m.id ?? `new-${i}`} className="flex items-center gap-2">
                <input type="checkbox" aria-label="Milestone completed" checked={m.completed} className="size-4 shrink-0 accent-[rgb(var(--success))]"
                  onChange={(e) => setMilestones((all) => all.map((x, j) => (j === i ? { ...x, completed: e.target.checked } : x)))} />
                <Input aria-label="Milestone title" placeholder="Milestone" value={m.title} className="py-2"
                  onChange={(e) => setMilestones((all) => all.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
                <Input aria-label="Milestone date" type="date" value={m.targetDate} className="w-[150px] shrink-0 py-2"
                  onChange={(e) => setMilestones((all) => all.map((x, j) => (j === i ? { ...x, targetDate: e.target.value } : x)))} />
                <Button size="icon-sm" variant="ghost" aria-label="Remove milestone" onClick={() => setMilestones((all) => all.filter((_, j) => j !== i))}><Trash2 /></Button>
              </div>
            ))}
          </div>
        </div>
      </form>
    </Modal>
  );
}
