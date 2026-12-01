import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ISODate } from '@/types';
import { addMonths, monthGrid, monthKey, parseISODate } from '@/utils/date';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { cn } from '@/utils/cn';
import { Button } from './Button';

export function MonthCalendar({ month, onMonthChange, weekStartsOn, today, selected, onSelect, renderDay, compact, headerExtra }: {
  month: ISODate; onMonthChange: (m: ISODate) => void; weekStartsOn: 0 | 1; today: ISODate;
  selected?: ISODate | null; onSelect?: (d: ISODate) => void; renderDay?: (d: ISODate) => ReactNode;
  compact?: boolean; headerExtra?: ReactNode;
}) {
  const fmt = useFormat();
  const { t } = useTranslation();
  const days = monthGrid(month, weekStartsOn);
  const mk = monthKey(month);
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-semibold tracking-tight">{fmt.monthLabel(month)}</h3>
        <div className="flex items-center gap-1">
          {headerExtra}
          <Button variant="ghost" size="icon-sm" aria-label={t('layout.monthCalendar.prevMonthAriaLabel')} onClick={() => onMonthChange(addMonths(month, -1))}><ChevronLeft /></Button>
          <Button variant="ghost" size="sm" onClick={() => onMonthChange(today)}>{t('common.date.today')}</Button>
          <Button variant="ghost" size="icon-sm" aria-label={t('layout.monthCalendar.nextMonthAriaLabel')} onClick={() => onMonthChange(addMonths(month, 1))}><ChevronRight /></Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-muted">
        {fmt.weekdayHeaders().map((d) => <div key={d} className="py-1">{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const inMonth = monthKey(d) === mk;
          return (
            <button key={d} type="button" onClick={() => onSelect?.(d)}
              className={cn('group relative flex flex-col rounded-xl border text-left transition-colors',
                compact ? 'h-10 items-center justify-center' : 'min-h-[76px] p-1.5 sm:min-h-[92px]',
                selected === d ? 'border-primary bg-primary-soft/60' : 'border-transparent hover:bg-surface-2',
                !inMonth && 'opacity-40')}>
              <span className={cn('grid size-6 place-items-center rounded-full text-xs tabular-nums',
                d === today ? 'bg-primary font-semibold text-white' : 'text-ink/80')}>
                {parseISODate(d).getDate()}
              </span>
              {renderDay?.(d)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
