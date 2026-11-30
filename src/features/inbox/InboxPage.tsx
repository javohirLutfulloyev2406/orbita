import { useState, type FormEvent } from 'react';
import { BookOpen, CheckSquare, Inbox as InboxIcon, MoreHorizontal, RotateCcw, Sparkles, Target, Trash2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dropdown } from '@/components/ui/Dropdown';
import { Segmented } from '@/components/ui/Field';
import { Badge, EmptyState } from '@/components/ui/Misc';
import { PageHeader } from '@/components/shared/PageHeader';
import { INBOX_TYPES } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useForms } from '@/app/providers/formsContext';
import { useUI } from '@/app/providers/UIProvider';
import type { InboxItem, InboxType } from '@/types';
import { relativeDayLabel } from '@/utils/date';

const AS_LABEL = { TASK: 'Task', GOAL: 'Goal', JOURNAL: 'Journal entry', ACTIVITY: 'Activity' } as const;

export function InboxPage() {
  const { data, actions } = useData();
  const forms = useForms();
  const { confirm, toast } = useUI();
  const [title, setTitle] = useState('');
  const [type, setType] = useState<InboxType>('TASK_IDEA');
  const open = data.inbox.filter((i) => !i.processed).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const done = data.inbox.filter((i) => i.processed).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await actions.capture({ title, description: '', type });
    setTitle('');
  };

  const convert = (i: InboxItem, to: 'TASK' | 'GOAL' | 'JOURNAL' | 'ACTIVITY') => {
    const onSaved = () => { void actions.markProcessed(i.id, to); };
    if (to === 'TASK') forms.openTask({ date: null, prefill: { title: i.title, description: i.description }, onSaved });
    if (to === 'GOAL') forms.openGoal({ prefill: { title: i.title, description: i.description }, onSaved });
    if (to === 'JOURNAL') forms.openJournal({ prefill: { title: i.title, content: i.description }, onSaved });
    if (to === 'ACTIVITY') forms.openActivity({ prefill: { title: i.title, description: i.description }, onSaved });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Inbox" subtitle="Capture first, decide later." />
      <Card className="p-4">
        <form onSubmit={add} className="flex gap-2">
          <div className="relative flex-1">
            <Zap className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-primary" />
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A task idea, a thought, something to remember…" aria-label="Capture"
              className="input h-11 pl-10" />
          </div>
          <Button type="submit" className="h-11" disabled={!title.trim()}>Capture</Button>
        </form>
        <div className="scroll-thin mt-3 overflow-x-auto">
          <Segmented size="sm" value={type} onChange={setType} options={INBOX_TYPES.map((t) => ({ value: t.id, label: t.label }))} />
        </div>
      </Card>

      <div className="mt-6">
        <p className="mb-2 text-sm font-semibold">To sort <span className="font-normal text-muted">{open.length}</span></p>
        {open.length === 0 ? (
          <div className="card"><EmptyState icon={<InboxIcon />} title="Inbox zero" body="Everything captured has a home. Use Alt + N anywhere to capture." /></div>
        ) : (
          <div className="space-y-2">
            {open.map((i) => (
              <div key={i.id} className="card p-4">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{i.title}</p>
                    {i.description && <p className="mt-0.5 text-sm text-muted">{i.description}</p>}
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-muted"><Badge>{INBOX_TYPES.find((t) => t.id === i.type)?.label}</Badge>{relativeDayLabel(i.createdAt.slice(0, 10))}</div>
                  </div>
                  <Dropdown label="Item actions" trigger={(p) => <Button {...p} variant="ghost" size="icon-sm"><MoreHorizontal /></Button>}
                    items={[
                      { label: 'Handled — no action needed', icon: <CheckSquare />, onSelect: async () => { await actions.markProcessed(i.id, null); toast('Marked as handled'); } },
                      { label: 'Delete', icon: <Trash2 />, danger: true, onSelect: async () => { if (await confirm({ title: 'Delete this item?', confirmLabel: 'Delete', danger: true })) await actions.deleteInbox(i.id); } },
                    ]} />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="mr-1 self-center text-xs text-muted">Turn into</span>
                  <Button size="sm" variant="secondary" onClick={() => convert(i, 'TASK')}><CheckSquare />Task</Button>
                  <Button size="sm" variant="secondary" onClick={() => convert(i, 'GOAL')}><Target />Goal</Button>
                  <Button size="sm" variant="secondary" onClick={() => convert(i, 'JOURNAL')}><BookOpen />Journal</Button>
                  <Button size="sm" variant="secondary" onClick={() => convert(i, 'ACTIVITY')}><Sparkles />Activity</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {done.length > 0 && (
        <div className="mt-8">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">Sorted <span className="font-normal text-muted">{done.length}</span></p>
            <Button size="sm" variant="ghost" onClick={async () => { await actions.clearProcessedInbox(); toast('Sorted items cleared'); }}>Clear sorted</Button>
          </div>
          <div className="card divide-y divide-line">
            {done.map((i) => (
              <div key={i.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0 flex-1 truncate text-muted line-through">{i.title}</span>
                <Badge>{i.processedAs ? AS_LABEL[i.processedAs] : 'Handled'}</Badge>
                <Button size="icon-sm" variant="ghost" aria-label="Move back to Inbox" title="Move back to Inbox" onClick={() => actions.restoreInbox(i.id)}><RotateCcw /></Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
