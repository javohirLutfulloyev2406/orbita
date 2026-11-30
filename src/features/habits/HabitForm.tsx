import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Segmented, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { CategorySelect } from '@/components/shared/pickers';
import { HABIT_ICONS } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useUI } from '@/app/providers/UIProvider';
import type { Habit, HabitFrequency } from '@/types';
import { cn } from '@/utils/cn';

export function HabitForm({ habit, onClose }: { habit?: Habit; onClose: () => void }) {
  const { actions } = useData();
  const { toast } = useUI();
  const [title, setTitle] = useState(habit?.title ?? '');
  const [description, setDescription] = useState(habit?.description ?? '');
  const [category, setCategory] = useState(habit?.category ?? 'health');
  const [icon, setIcon] = useState(habit?.icon ?? HABIT_ICONS[0]);
  const [frequency, setFrequency] = useState<HabitFrequency>(habit?.frequency ?? 'DAILY');
  const [target, setTarget] = useState(habit && habit.frequency === 'WEEKLY' ? habit.targetPerWeek : 3);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError('Give the habit a name.'); return; }
    const input = { title: title.trim(), description, category, icon, frequency, targetPerWeek: frequency === 'DAILY' ? 7 : target, isActive: habit?.isActive ?? true };
    if (habit) await actions.updateHabit(habit.id, input); else await actions.createHabit(input);
    toast(habit ? 'Habit saved' : 'Habit created');
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={habit ? 'Edit habit' : 'New habit'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="habit-form">{habit ? 'Save habit' : 'Create habit'}</Button></>}>
      <form id="habit-form" onSubmit={submit} className="space-y-4">
        <div>
          <Input data-autofocus aria-label="Habit name" placeholder="e.g. Read 20 pages" value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} className="h-12 text-base font-medium" />
          {error && <p className="mt-1 text-xs text-danger">{error}</p>}
        </div>
        <Field label="Icon">
          <div className="flex flex-wrap gap-1.5">
            {HABIT_ICONS.map((i) => (
              <button key={i} type="button" aria-label={`Icon ${i}`} aria-pressed={icon === i} onClick={() => setIcon(i)}
                className={cn('grid size-10 place-items-center rounded-xl text-lg transition-colors', icon === i ? 'bg-primary-soft ring-2 ring-primary' : 'bg-surface-2 hover:bg-line')}>{i}</button>
            ))}
          </div>
        </Field>
        <Field label="How often">
          <Segmented value={frequency} onChange={setFrequency} className="w-full" options={[{ value: 'DAILY', label: 'Every day' }, { value: 'WEEKLY', label: 'Times per week' }]} />
        </Field>
        {frequency === 'WEEKLY' && (
          <Field label={`Target: ${target} ${target === 1 ? 'time' : 'times'} per week`}>
            <Segmented value={target} onChange={setTarget} className="w-full" options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))} />
          </Field>
        )}
        <Field label="Category" htmlFor="h-cat"><CategorySelect id="h-cat" value={category} onChange={setCategory} /></Field>
        <Textarea aria-label="Description" placeholder="What counts as done? (optional)" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[64px]" />
      </form>
    </Modal>
  );
}
