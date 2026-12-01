import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Input, Segmented, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { INBOX_TYPES } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { tInboxType } from '@/i18n/labels';
import type { InboxType } from '@/types';

export function CaptureForm({ onClose }: { onClose: () => void }) {
  const { actions } = useData();
  const { toast } = useUI();
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<InboxType>('TASK_IDEA');
  const [more, setMore] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await actions.capture({ title, description, type });
    toast(t('insights.inbox.toastSaved'));
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={t('insights.inbox.quickCaptureTitle')} size="sm"
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.actions.cancel')}</Button><Button type="submit" form="capture-form" disabled={!title.trim()}>{t('insights.inbox.saveToInbox')}</Button></>}>
      <form id="capture-form" onSubmit={submit} className="space-y-3">
        <Input data-autofocus aria-label={t('insights.inbox.captureAriaLabel')} placeholder={t('insights.inbox.quickCapturePlaceholder')} value={title} onChange={(e) => setTitle(e.target.value)} className="h-12 text-base" />
        <div className="scroll-thin overflow-x-auto">
          <Segmented size="sm" value={type} onChange={setType} options={INBOX_TYPES.map((it) => ({ value: it.id, label: tInboxType(t, it.id) }))} />
        </div>
        {more
          ? <Textarea aria-label={t('insights.inbox.detailsLabel')} placeholder={t('insights.inbox.detailsLabel')} value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[64px]" />
          : <button type="button" className="text-xs font-medium text-primary hover:underline" onClick={() => setMore(true)}>{t('insights.inbox.addDetails')}</button>}
        <p className="text-xs text-muted">{t('insights.inbox.sortLaterHint')}</p>
      </form>
    </Modal>
  );
}
