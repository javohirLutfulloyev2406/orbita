import { Check, Flame } from 'lucide-react';
import type { Habit, HabitLog, ISODate } from '@/types';
import { habitStreak, habitWeekCount, logSet } from '@/utils/metrics';
import { startOfWeek } from '@/utils/date';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { cn } from '@/utils/cn';

/** Quick check-in row. Language stays neutral — no "missed" or "broken streak" messages. */
export function HabitRow({ habit, logs, date, compact }: { habit: Habit; logs: HabitLog[]; date: ISODate; compact?: boolean }) {
  const { actions } = useData();
  const { settings } = useSettings();
  const { t, tPlural } = useTranslation();
  const done = logSet(logs, habit.id).has(date);
  const week = habitWeekCount(habit, logs, startOfWeek(date, settings.weekStartsOn));
  const streak = habitStreak(habit, logs, date, settings.weekStartsOn);
  const goalTotal = habit.frequency === 'DAILY' ? 7 : habit.targetPerWeek;
  const goalLine = t('layout.habitRow.weekProgress', { done: week, total: goalTotal });
  const streakLabel = streak.unit.startsWith('week')
    ? tPlural('layout.habitRow.streakWeeks', streak.value)
    : tPlural('layout.habitRow.streakDays', streak.value);
  return (
    <div className={cn('flex items-center gap-3', compact ? 'py-1.5' : 'rounded-xl px-3 py-2.5 hover:bg-surface-2/70')}>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-lg" aria-hidden>{habit.icon}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{habit.title}</p>
        <p className="flex items-center gap-2 text-xs text-muted">
          <span>{goalLine}</span>
          {streak.value > 0 && <span className="inline-flex items-center gap-0.5 text-warning"><Flame className="size-3" />{streakLabel}</span>}
        </p>
      </div>
      <button type="button" aria-pressed={done} aria-label={done ? t('layout.habitRow.undoAriaLabel', { title: habit.title }) : t('layout.habitRow.logAriaLabel', { title: habit.title })}
        onClick={() => actions.toggleHabit(habit.id, date)}
        className={cn('grid size-9 shrink-0 place-items-center rounded-full border-2 transition-colors',
          done ? 'border-success bg-success text-white' : 'border-line text-muted hover:border-primary hover:text-primary')}>
        <Check className={cn('size-4', done && 'anim-check')} strokeWidth={3} />
      </button>
    </div>
  );
}
