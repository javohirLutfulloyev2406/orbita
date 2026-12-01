import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { CategorySelect } from '@/components/shared/pickers';
import { useData } from '@/store/DataProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { useFormat } from '@/hooks/useFormat';
import type { ActivityFormOpts } from '@/app/providers/formsContext';
import { today } from '@/utils/date';

export function ActivityForm({ activity, date, prefill, onSaved, onClose }: ActivityFormOpts & { onClose: () => void }) {
  const { actions } = useData();
  const { toast } = useUI();
  const { t } = useTranslation();
  const fmt = useFormat();
  const [title, setTitle] = useState(activity?.title ?? prefill?.title ?? '');
  const [description, setDescription] = useState(activity?.description ?? prefill?.description ?? '');
  const [category, setCategory] = useState(activity?.category ?? prefill?.category ?? 'personal');
  const [d, setD] = useState(activity?.date ?? date ?? today());
  const [duration, setDuration] = useState<number | null>(activity?.duration ?? null);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError(t('reflect.activities.form.errors.titleRequired')); return; }
    const input = { title, description, category, date: d, duration };
    if (activity) await actions.updateActivity(activity.id, input); else await actions.createActivity(input);
    toast(activity ? t('reflect.activities.toast.saved') : t('reflect.activities.toast.recorded'));
    onSaved?.();
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={activity ? t('reflect.activities.form.editTitle') : t('reflect.activities.form.newTitle')}
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.actions.cancel')}</Button><Button type="submit" form="activity-form">{activity ? t('reflect.activities.form.saveActivity') : t('reflect.activities.form.recordActivity')}</Button></>}>
      <form id="activity-form" onSubmit={submit} className="space-y-4">
        <p className="text-[13px] text-muted">{t('reflect.activities.form.hint')}</p>
        <div>
          <Input data-autofocus aria-label={t('reflect.activities.form.titleAria')} placeholder={t('reflect.activities.form.titlePlaceholder')} value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} className="h-12 text-base font-medium" />
          {error && <p className="mt-1 text-xs text-danger">{error}</p>}
        </div>
        <Textarea aria-label={t('reflect.activities.form.detailsAria')} placeholder={t('reflect.activities.form.detailsPlaceholder')} value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[64px]" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t('reflect.activities.form.date')} htmlFor="a-date"><Input id="a-date" type="date" value={d} onChange={(e) => setD(e.target.value)} /></Field>
          <Field label={t('reflect.activities.form.category')} htmlFor="a-cat"><CategorySelect id="a-cat" value={category} onChange={setCategory} /></Field>
          <Field label={t('reflect.activities.form.duration')} htmlFor="a-dur">
            <Select id="a-dur" value={duration ?? ''} onChange={(e) => setDuration(e.target.value ? Number(e.target.value) : null)}>
              <option value="">{t('reflect.activities.form.notTracked')}</option>
              {[5, 10, 15, 20, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{fmt.duration(m)}</option>)}
            </Select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}
