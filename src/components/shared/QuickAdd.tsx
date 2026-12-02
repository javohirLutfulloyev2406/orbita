import { useRef, useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useTranslation } from '@/i18n/useTranslation';
import type { ISODate, TimeBlock } from '@/types';
import { cn } from '@/utils/cn';

/** Type and press Enter — the fastest way to add a task. Opens nothing. */
export function QuickAdd({ date, weekStart, timeBlock, placeholder, className }: {
  date?: ISODate; weekStart?: ISODate; timeBlock?: TimeBlock; placeholder?: string; className?: string;
}) {
  const { actions } = useData();
  const { settings } = useSettings();
  const { t } = useTranslation();
  const resolvedPlaceholder = placeholder ?? t('layout.quickAdd.placeholder');
  const [title, setTitle] = useState('');
  // Same retry-safety as TaskForm: once the Task row exists, a retry after a
  // scheduling failure must not create a second one.
  const [createdTaskId, setCreatedTaskId] = useState<string | null>(null);
  // Same synchronous double-submit guard as TaskForm — see there for why a
  // ref, not just state, is needed.
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      let id = createdTaskId;
      const taskInput = {
        title, description: '', category: settings.defaultCategory, priority: 'MEDIUM',
        estimatedDuration: settings.defaultDuration, timeBlock: timeBlock ?? settings.defaultTimeBlock,
        goalId: null, weekStart: weekStart ?? null, dueDate: null,
      } as const;
      if (!id) {
        const created = await actions.createTask(taskInput);
        id = created.id;
        setCreatedTaskId(id);
      } else {
        // Retrying after a scheduling failure: push any edit made to the
        // title since the task was created (the only field QuickAdd exposes),
        // instead of silently keeping the task's original text.
        await actions.updateTask(id, taskInput);
      }
      if (date) await actions.schedule(id, date);
      setTitle('');
      setCreatedTaskId(null);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };
  return (
    <form onSubmit={submit} className={cn('flex items-center gap-3 rounded-xl px-3 py-2 text-sm focus-within:bg-surface-2/70', className)}>
      <Plus className="size-[18px] shrink-0 text-muted" />
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={resolvedPlaceholder} aria-label={resolvedPlaceholder}
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted/80" />
      {title && <button type="submit" disabled={submitting} className="text-xs font-semibold text-primary disabled:opacity-50">{t('common.actions.add')}</button>}
    </form>
  );
}
