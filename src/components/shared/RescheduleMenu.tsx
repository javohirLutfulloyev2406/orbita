import { useState, type ReactNode } from 'react';
import { CalendarClock } from 'lucide-react';
import { Dropdown } from '@/components/ui/Dropdown';
import { Button } from '@/components/ui/Button';
import type { ISODate } from '@/types';
import { addDays, formatShort, startOfWeek, today } from '@/utils/date';
import { useSettings } from '@/store/SettingsProvider';

/** User-driven rescheduling: quick picks plus any date. Nothing is moved automatically. */
export function RescheduleMenu({ current, onPick, onUnschedule, trigger, label = 'Move to…' }: {
  current?: ISODate | null; onPick: (d: ISODate) => void; onUnschedule?: () => void;
  trigger?: (p: { onClick: () => void }) => ReactNode; label?: string;
}) {
  const { settings } = useSettings();
  const t = today();
  const [custom, setCustom] = useState('');
  const nextWeek = addDays(startOfWeek(t, settings.weekStartsOn), 7);
  const options = [
    { label: 'Today', date: t },
    { label: 'Tomorrow', date: addDays(t, 1) },
    { label: 'Next week', date: nextWeek },
  ].filter((o) => o.date !== current);
  return (
    <Dropdown label={label}
      trigger={(p) => trigger ? trigger(p) : <Button {...p} variant="ghost" size="icon-sm"><CalendarClock /></Button>}>
      {(close) => (
        <div className="w-56 p-1">
          <p className="px-2 pb-1 pt-1.5 text-xs font-medium text-muted">{label}</p>
          {options.map((o) => (
            <button key={o.label} type="button" onClick={() => { close(); onPick(o.date); }}
              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2">
              <span>{o.label}</span><span className="text-xs text-muted">{formatShort(o.date)}</span>
            </button>
          ))}
          <div className="mt-1 flex items-center gap-1.5 border-t border-line px-1 pt-2">
            <input type="date" aria-label="Pick a date" value={custom} onChange={(e) => setCustom(e.target.value)} className="input py-1.5 text-xs" />
            <Button size="sm" disabled={!custom} onClick={() => { close(); onPick(custom); setCustom(''); }}>Move</Button>
          </div>
          {onUnschedule && current && (
            <button type="button" onClick={() => { close(); onUnschedule(); }} className="mt-1 w-full rounded-lg px-2.5 py-2 text-left text-sm text-muted hover:bg-surface-2">
              Remove from this day
            </button>
          )}
        </div>
      )}
    </Dropdown>
  );
}
