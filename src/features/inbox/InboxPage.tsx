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
import { useTranslation } from '@/i18n/useTranslation';
import { tInboxType } from '@/i18n/labels';
import { useFormat } from '@/hooks/useFormat';
import type { InboxItem, InboxType } from '@/types';

export function InboxPage() {
  const { data, actions } = useData();
  const forms = useForms();
  const { confirm, toast } = useUI();
  const { t } = useTranslation();
  const fmt = useFormat();
  const AS_LABEL = { TASK: t('insights.inbox.asLabel.task'), GOAL: t('insights.inbox.asLabel.goal'), JOURNAL: t('insights.inbox.asLabel.journal'), ACTIVITY: t('insights.inbox.asLabel.activity') } as const;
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
      <PageHeader title={t('insights.inbox.title')} subtitle={t('insights.inbox.subtitle')} />
      <Card className="p-4">
        <form onSubmit={add} className="flex gap-2">
          <div className="relative flex-1">
            <Zap className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-primary" />
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t('insights.inbox.capturePlaceholder')} aria-label={t('insights.inbox.captureAriaLabel')}
              className="input h-11 pl-10" />
          </div>
          <Button type="submit" className="h-11" disabled={!title.trim()}>{t('insights.inbox.captureButton')}</Button>
        </form>
        <div className="scroll-thin mt-3 overflow-x-auto">
          <Segmented size="sm" value={type} onChange={setType} options={INBOX_TYPES.map((it) => ({ value: it.id, label: tInboxType(t, it.id) }))} />
        </div>
      </Card>

      <div className="mt-6">
        <p className="mb-2 text-sm font-semibold">{t('insights.inbox.toSort')} <span className="font-normal text-muted">{open.length}</span></p>
        {open.length === 0 ? (
          <div className="card"><EmptyState icon={<InboxIcon />} title={t('insights.inbox.emptyTitle')} body={t('insights.inbox.emptyBody')} /></div>
        ) : (
          <div className="space-y-2">
            {open.map((i) => (
              <div key={i.id} className="card p-4">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{i.title}</p>
                    {i.description && <p className="mt-0.5 text-sm text-muted">{i.description}</p>}
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-muted"><Badge>{tInboxType(t, i.type)}</Badge>{fmt.relativeDay(i.createdAt.slice(0, 10))}</div>
                  </div>
                  <Dropdown label={t('insights.inbox.itemActions')} trigger={(p) => <Button {...p} variant="ghost" size="icon-sm"><MoreHorizontal /></Button>}
                    items={[
                      { label: t('insights.inbox.markHandled'), icon: <CheckSquare />, onSelect: async () => { await actions.markProcessed(i.id, null); toast(t('insights.inbox.toastMarkedHandled')); } },
                      { label: t('common.actions.delete'), icon: <Trash2 />, danger: true, onSelect: async () => { if (await confirm({ title: t('insights.inbox.confirmDeleteTitle'), confirmLabel: t('common.actions.delete'), danger: true })) await actions.deleteInbox(i.id); } },
                    ]} />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="mr-1 self-center text-xs text-muted">{t('insights.inbox.turnInto')}</span>
                  <Button size="sm" variant="secondary" onClick={() => convert(i, 'TASK')}><CheckSquare />{t('insights.inbox.taskLabel')}</Button>
                  <Button size="sm" variant="secondary" onClick={() => convert(i, 'GOAL')}><Target />{t('insights.inbox.goalLabel')}</Button>
                  <Button size="sm" variant="secondary" onClick={() => convert(i, 'JOURNAL')}><BookOpen />{t('insights.inbox.journalLabel')}</Button>
                  <Button size="sm" variant="secondary" onClick={() => convert(i, 'ACTIVITY')}><Sparkles />{t('insights.inbox.activityLabel')}</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {done.length > 0 && (
        <div className="mt-8">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-semibold">{t('insights.inbox.sorted')} <span className="font-normal text-muted">{done.length}</span></p>
            <Button size="sm" variant="ghost" onClick={async () => { await actions.clearProcessedInbox(); toast(t('insights.inbox.toastSortedCleared')); }}>{t('insights.inbox.clearSorted')}</Button>
          </div>
          <div className="card divide-y divide-line">
            {done.map((i) => (
              <div key={i.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="min-w-0 flex-1 truncate text-muted line-through">{i.title}</span>
                <Badge>{i.processedAs ? AS_LABEL[i.processedAs] : t('insights.inbox.handledBadge')}</Badge>
                <Button size="icon-sm" variant="ghost" aria-label={t('insights.inbox.moveBack')} title={t('insights.inbox.moveBack')} onClick={() => actions.restoreInbox(i.id)}><RotateCcw /></Button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
