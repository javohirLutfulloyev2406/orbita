import { useState, type FormEvent } from 'react';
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
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await actions.createTask({
      title, description: '', category: settings.defaultCategory, priority: 'MEDIUM',
      estimatedDuration: settings.defaultDuration, timeBlock: timeBlock ?? settings.defaultTimeBlock,
      goalId: null, weekStart: weekStart ?? null, dueDate: null,
    }, date ? { date } : undefined);
    setTitle('');
  };
  return (
    <form onSubmit={submit} className={cn('flex items-center gap-3 rounded-xl px-3 py-2 text-sm focus-within:bg-surface-2/70', className)}>
      <Plus className="size-[18px] shrink-0 text-muted" />
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={resolvedPlaceholder} aria-label={resolvedPlaceholder}
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted/80" />
      {title && <button type="submit" className="text-xs font-semibold text-primary">{t('common.actions.add')}</button>}
    </form>
  );
}
