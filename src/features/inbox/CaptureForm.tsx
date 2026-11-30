import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input, Segmented, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { INBOX_TYPES } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useUI } from '@/app/providers/UIProvider';
import type { InboxType } from '@/types';

export function CaptureForm({ onClose }: { onClose: () => void }) {
  const { actions } = useData();
  const { toast } = useUI();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<InboxType>('TASK_IDEA');
  const [more, setMore] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await actions.capture({ title, description, type });
    toast('Saved to Inbox');
    onClose();
  };

  return (
    <Modal open onClose={onClose} title="Quick capture" size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" form="capture-form" disabled={!title.trim()}>Save to Inbox</Button></>}>
      <form id="capture-form" onSubmit={submit} className="space-y-3">
        <Input data-autofocus aria-label="Capture" placeholder="Get it out of your head…" value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 text-base" />
        <div className="scroll-thin overflow-x-auto">
          <Segmented size="sm" value={type} onChange={setType} options={INBOX_TYPES.map((t) => ({ value: t.id, label: t.label }))} />
        </div>
        {more
          ? <Textarea aria-label="Details" placeholder="Details" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[64px]" />
          : <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setMore(true)}>Add details</button>}
        <p className="text-xs text-muted">Sort it later from the Inbox — turn it into a task, goal, journal entry or activity.</p>
      </form>
    </Modal>
  );
}
