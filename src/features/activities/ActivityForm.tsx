import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Select, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { CategorySelect } from '@/components/shared/pickers';
import { useData } from '@/store/DataProvider';
import { useUI } from '@/app/providers/UIProvider';
import type { ActivityFormOpts } from '@/app/providers/formsContext';
import { today } from '@/utils/date';

export function ActivityForm({ activity, date, prefill, onSaved, onClose }: ActivityFormOpts & { onClose: () => void }) {
  const { actions } = useData();
  const { toast } = useUI();
  const [title, setTitle] = useState(activity?.title ?? prefill?.title ?? '');
  const [description, setDescription] = useState(activity?.description ?? prefill?.description ?? '');
  const [category, setCategory] = useState(activity?.category ?? prefill?.category ?? 'personal');
  const [d, setD] = useState(activity?.date ?? date ?? today());
  const [duration, setDuration] = useState<number | null>(activity?.duration ?? null);
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError('Describe what you did.'); return; }
    const input = { title, description, category, date: d, duration };
    if (activity) await actions.updateActivity(activity.id, input); else await actions.createActivity(input);
    toast(activity ? 'Activity saved' : 'Activity recorded');
    onSaved?.();
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={activity ? 'Edit activity' : 'Record a bonus activity'}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="activity-form">{activity ? 'Save activity' : 'Record activity'}</Button></>}>
      <form id="activity-form" onSubmit={submit} className="space-y-4">
        <p className="text-[13px] text-muted">Useful things you did that weren’t on the plan. They’re kept separately and don’t change your planned-task progress.</p>
        <div>
          <Input data-autofocus aria-label="What did you do?" placeholder="e.g. Helped a colleague with a bug" value={title} onChange={(e) => { setTitle(e.target.value); setError(''); }} className="h-12 text-base font-medium" />
          {error && <p className="mt-1 text-xs text-danger">{error}</p>}
        </div>
        <Textarea aria-label="Details" placeholder="Details (optional)" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[64px]" />
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Date" htmlFor="a-date"><Input id="a-date" type="date" value={d} onChange={(e) => setD(e.target.value)} /></Field>
          <Field label="Category" htmlFor="a-cat"><CategorySelect id="a-cat" value={category} onChange={setCategory} /></Field>
          <Field label="Duration" htmlFor="a-dur">
            <Select id="a-dur" value={duration ?? ''} onChange={(e) => setDuration(e.target.value ? Number(e.target.value) : null)}>
              <option value="">Not tracked</option>
              {[5, 10, 15, 20, 30, 45, 60, 90, 120].map((m) => <option key={m} value={m}>{m < 60 ? `${m} min` : `${m / 60} h`}</option>)}
            </Select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}
