import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Segmented, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { CategorySelect } from '@/components/shared/pickers';
import { HABIT_ICONS } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useTranslation } from '@/i18n/useTranslation';
import type { Habit, HabitFrequency } from '@/types';
import { cn } from '@/utils/cn';

export function HabitForm({ habit, onClose }: { habit?: Habit; onClose: () => void }) {
  const { actions } = useData();
  const { toast } = useUI();
  const { t, tPlural } = useTranslation();
  const [title, setTitle] = useState(habit?.title ?? '');
  const [description, setDescription] = useState(habit?.description ?? '');
  const [category, setCategory] = useState(habit?.category ?? 'health');
  const [icon, setIcon] = useState(habit?.icon ?? HABIT_ICONS[0]);
  const [frequency, setFrequency] = useState<HabitFrequency>(habit?.frequency ?? 'DAILY');
  const [target, setTarget] = useState(habit && habit.frequency === 'WEEKLY' ? habit.targetPerWeek : 3);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError(t('reflect.habits.form.errors.nameRequired')); return; }
    const input = { title: title.trim(), description, category, icon, frequency, targetPerWeek: frequency === 'DAILY' ? 7 : target, isActive: habit?.isActive ?? true };
    if (habit) await actions.updateHabit(habit.id, input); else await actions.createHabit(input);
    toast(habit ? t('reflect.habits.toast.saved') : t('reflect.habits.toast.created'));
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={habit ? t('reflect.habits.form.editTitle') : t('reflect.habits.form.newTitle')}
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.actions.cancel')}</Button><Button type="submit" form="habit-form">{habit ? t('reflect.habits.form.saveHabit') : t('reflect.habits.form.createHabit')}</Button></>}>
      <form id="habit-form" onSubmit={submit} className="space-y-4">
        <div>
          <Input data-autofocus aria-label={t('reflect.habits.form.nameAria')} placeholder={t('reflect.habits.form.namePlaceholder')} value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} className="h-12 text-base font-medium" />
          {error && <p className="mt-1 text-xs text-danger">{error}</p>}
        </div>
        <Field label={t('reflect.habits.form.icon')}>
          <div className="flex flex-wrap gap-1.5">
            {HABIT_ICONS.map((i) => (
              <button key={i} type="button" aria-label={t('reflect.habits.form.iconAria', { icon: i })} aria-pressed={icon === i} onClick={() => setIcon(i)}
                className={cn('grid size-10 place-items-center rounded-xl text-lg transition-colors', icon === i ? 'bg-primary-soft ring-2 ring-primary' : 'bg-surface-2 hover:bg-line')}>{i}</button>
            ))}
          </div>
        </Field>
        <Field label={t('reflect.habits.form.howOften')}>
          <Segmented value={frequency} onChange={setFrequency} className="w-full" options={[{ value: 'DAILY', label: t('reflect.habits.form.everyDay') }, { value: 'WEEKLY', label: t('reflect.habits.form.timesPerWeek') }]} />
        </Field>
        {frequency === 'WEEKLY' && (
          <Field label={tPlural('reflect.habits.form.target', target)}>
            <Segmented value={target} onChange={setTarget} className="w-full" options={[1, 2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))} />
          </Field>
        )}
        <Field label={t('reflect.habits.form.category')} htmlFor="h-cat"><CategorySelect id="h-cat" value={category} onChange={setCategory} /></Field>
        <Textarea aria-label={t('reflect.habits.form.description')} placeholder={t('reflect.habits.form.descriptionPlaceholder')} value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[64px]" />
      </form>
    </Modal>
  );
}
