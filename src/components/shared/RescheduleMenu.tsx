import { useState, type ReactNode } from 'react';
import { CalendarClock } from 'lucide-react';
import { Dropdown } from '@/components/ui/Dropdown';
import { Button } from '@/components/ui/Button';
import type { ISODate } from '@/types';
import { addDays, startOfWeek, today } from '@/utils/date';
import { useSettings } from '@/store/SettingsProvider';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';

/** User-driven rescheduling: quick picks plus any date. Nothing is moved automatically. */
export function RescheduleMenu({ current, onPick, onUnschedule, trigger, label }: {
  current?: ISODate | null; onPick: (d: ISODate) => void; onUnschedule?: () => void;
  trigger?: (p: { onClick: () => void }) => ReactNode; label?: string;
}) {
  const { settings } = useSettings();
  const fmt = useFormat();
  const { t } = useTranslation();
  const resolvedLabel = label ?? t('layout.rescheduleMenu.moveTo');
  const tod = today();
  const [custom, setCustom] = useState('');
  const nextWeek = addDays(startOfWeek(tod, settings.weekStartsOn), 7);
  const options = [
    { label: t('common.date.today'), date: tod },
    { label: t('common.date.tomorrow'), date: addDays(tod, 1) },
    { label: t('layout.rescheduleMenu.nextWeek'), date: nextWeek },
  ].filter((o) => o.date !== current);
  return (
    <Dropdown label={resolvedLabel}
      trigger={(p) => trigger ? trigger(p) : <Button {...p} variant="ghost" size="icon-sm"><CalendarClock /></Button>}>
      {(close) => (
        <div className="w-56 p-1">
          <p className="px-2 pb-1 pt-1.5 text-xs font-medium text-muted">{resolvedLabel}</p>
          {options.map((o) => (
            <button key={o.label} type="button" onClick={() => { close(); onPick(o.date); }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2">
              <span>{o.label}</span><span className="text-xs text-muted">{fmt.short(o.date)}</span>
            </button>
          ))}
          <div className="mt-1 flex items-center gap-1.5 border-t border-line px-1 pt-2">
            <input type="date" aria-label={t('layout.rescheduleMenu.pickDateAriaLabel')} value={custom} onChange={(e) => setCustom(e.target.value)} className="input py-1.5 text-xs" />
            <Button size="sm" disabled={!custom} onClick={() => { close(); onPick(custom); setCustom(''); }}>{t('layout.rescheduleMenu.move')}</Button>
          </div>
          {onUnschedule && current && (
            <button type="button" onClick={() => { close(); onUnschedule(); }} className="mt-1 w-full rounded-lg px-2.5 py-2 text-left text-sm text-muted hover:bg-surface-2">
              {t('layout.rescheduleMenu.removeFromDay')}
            </button>
          )}
        </div>
      )}
    </Dropdown>
  );
}
