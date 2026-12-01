import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Archive, ArchiveRestore, Flame, MoreHorizontal, Pencil, Plus, Repeat, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { EmptyState } from '@/components/ui/Misc';
import { ProgressBar } from '@/components/ui/Progress';
import { PageHeader } from '@/components/shared/PageHeader';
import { CategoryBadge } from '@/components/shared/pickers';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useForms } from '@/app/providers/formsContext';
import { useUI } from '@/app/providers/UIProvider';
import { useToday } from '@/hooks/useToday';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { tNav } from '@/i18n/labels';
import type { Habit } from '@/types';
import { addDays, parseISODate, startOfWeek, weekDays } from '@/utils/date';
import { habitConsistency, habitStreak, habitWeekCount, logSet } from '@/utils/metrics';
import { cn } from '@/utils/cn';

const WEEKS = 18;

function Heatmap({ habit }: { habit: Habit }) {
  const { data, actions } = useData();
  const { settings } = useSettings();
  const { t: translate } = useTranslation();
  const fmt = useFormat();
  const t = useToday();
  const s = logSet(data.habitLogs, habit.id);
  const first = addDays(startOfWeek(t, settings.weekStartsOn), -7 * (WEEKS - 1));
  const cols = Array.from({ length: WEEKS }, (_, w) => weekDays(addDays(first, w * 7)));
  return (
    <div className="scroll-thin overflow-x-auto">
      <div className="flex gap-[3px]">
        <div className="mr-1 flex flex-col gap-[3px] text-[9px] leading-[13px] text-muted">
          {fmt.weekdayHeaders().map((d, i) => <span key={d} className={i % 2 ? '' : 'invisible'}>{d}</span>)}
        </div>
        {cols.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-[3px]">
            {week.map((d) => {
              const future = d > t;
              const done = s.has(d);
              const status = done ? translate('reflect.habits.heatmap.done') : translate('reflect.habits.heatmap.notLogged');
              return (
                <button key={d} disabled={future} onClick={() => actions.toggleHabit(habit.id, d)}
                  title={`${fmt.weekdayShort(d)} ${fmt.short(d)}${done ? ` — ${status}` : ''}`} aria-label={`${fmt.short(d)} ${status}`}
                  className={cn('size-[13px] rounded-[3px] transition-colors',
                    future ? 'bg-transparent' : done ? 'bg-primary hover:bg-primary-deep' : 'bg-surface-2 hover:bg-line',
                    d === t && 'ring-1 ring-primary ring-offset-1 ring-offset-surface')} />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function HabitCard({ habit, highlight }: { habit: Habit; highlight: boolean }) {
  const { data, actions } = useData();
  const { settings } = useSettings();
  const forms = useForms();
  const { confirm, toast } = useUI();
  const { t: translate, tPlural } = useTranslation();
  const fmt = useFormat();
  const t = useToday();
  const s = logSet(data.habitLogs, habit.id);
  const ws = startOfWeek(t, settings.weekStartsOn);
  const week = habitWeekCount(habit, data.habitLogs, ws);
  const target = habit.frequency === 'DAILY' ? 7 : habit.targetPerWeek;
  const streak = habitStreak(habit, data.habitLogs, t, settings.weekStartsOn);
  const consistency = habitConsistency(habit, data.habitLogs, t, 4, settings.weekStartsOn);
  const days = weekDays(ws);

  return (
    <div id={`habit-${habit.id}`} className={cn('card p-5', highlight && 'ring-2 ring-primary', !habit.isActive && 'opacity-70')}>
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-surface-2 text-2xl">{habit.icon}</span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{habit.title}</p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <CategoryBadge id={habit.category} />
            <span>{habit.frequency === 'DAILY' ? translate('reflect.habits.frequency.daily') : tPlural('reflect.habits.frequency.weekly', habit.targetPerWeek)}</span>
          </div>
        </div>
        <Dropdown label={translate('reflect.habits.actionsLabel')} trigger={(p) => <Button {...p} variant="ghost" size="icon-sm"><MoreHorizontal /></Button>}
          items={[
            { label: translate('common.actions.edit'), icon: <Pencil />, onSelect: () => forms.openHabit({ habit }) },
            { label: habit.isActive ? translate('reflect.habits.archive') : translate('reflect.habits.restore'), icon: habit.isActive ? <Archive /> : <ArchiveRestore />, onSelect: async () => { await actions.setHabitActive(habit.id, !habit.isActive); toast(habit.isActive ? translate('reflect.habits.toast.archived') : translate('reflect.habits.toast.restored')); } },
            'divider',
            { label: translate('common.actions.delete'), icon: <Trash2 />, danger: true, onSelect: async () => {
              if (await confirm({ title: translate('reflect.habits.deleteConfirm.title', { title: habit.title }), body: translate('reflect.habits.deleteConfirm.body'), confirmLabel: translate('reflect.habits.deleteConfirm.confirmLabel'), danger: true })) {
                await actions.deleteHabit(habit.id); toast(translate('reflect.habits.toast.deleted'));
              }
            } },
          ]} />
      </div>

      {habit.description && <p className="mt-3 text-sm text-muted">{habit.description}</p>}

      {habit.isActive && (
        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {days.map((d) => {
            const done = s.has(d);
            const future = d > t;
            return (
              <button key={d} disabled={future} onClick={() => actions.toggleHabit(habit.id, d)} aria-pressed={done}
                aria-label={`${fmt.weekdayShort(d)} ${done ? translate('reflect.habits.heatmap.done') : translate('reflect.habits.heatmap.notLogged')}`}
                className={cn('flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium transition-colors',
                  done ? 'bg-primary text-white' : future ? 'bg-surface-2/50 text-muted/50' : 'bg-surface-2 text-muted hover:bg-line',
                  d === t && !done && 'ring-2 ring-primary/40')}>
                {fmt.weekdayShort(d).slice(0, 2)}
                <span className="text-sm tabular-nums">{parseISODate(d).getDate()}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-surface-2/60 py-2">
          <p className="text-lg font-semibold tabular-nums">{week}<span className="text-sm text-muted">/{target}</span></p>
          <p className="text-[11px] text-muted">{translate('reflect.habits.stats.thisWeek')}</p>
        </div>
        <div className="rounded-xl bg-surface-2/60 py-2">
          <p className="flex items-center justify-center gap-1 text-lg font-semibold tabular-nums">{streak.value > 0 && <Flame className="size-4 text-warning" />}{streak.value}</p>
          <p className="text-[11px] text-muted">{tPlural(habit.frequency === 'DAILY' ? 'reflect.habits.streak.day' : 'reflect.habits.streak.week', streak.value)}</p>
        </div>
        <div className="rounded-xl bg-surface-2/60 py-2">
          <p className="text-lg font-semibold tabular-nums">{consistency}%</p>
          <p className="text-[11px] text-muted">{translate('reflect.habits.stats.last4Weeks')}</p>
        </div>
      </div>
      <ProgressBar value={(week / target) * 100} className="mt-3" tone={week >= target ? 'success' : 'primary'} label={translate('reflect.habits.weeklyTarget')} />
      <p className="mt-2 text-xs text-muted">
        {week >= target
          ? translate('reflect.habits.messages.targetReached')
          : habit.frequency === 'WEEKLY'
            ? tPlural('reflect.habits.messages.remaining', target - week)
            : translate('reflect.habits.messages.dailyEncouragement')}
      </p>

      <div className="mt-4 border-t border-line pt-4">
        <p className="mb-2 text-xs font-medium text-muted">{tPlural('reflect.habits.history', WEEKS)}</p>
        <Heatmap habit={habit} />
      </div>
    </div>
  );
}

export function HabitsPage() {
  const { data } = useData();
  const forms = useForms();
  const { t, tPlural } = useTranslation();
  const [params] = useSearchParams();
  const [showArchived, setShowArchived] = useState(false);
  const focusId = params.get('habit');
  const active = data.habits.filter((h) => h.isActive);
  const archived = data.habits.filter((h) => !h.isActive);
  useEffect(() => { if (focusId) document.getElementById(`habit-${focusId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [focusId]);

  return (
    <div>
      <PageHeader title={tNav(t, 'habits')} subtitle={t('reflect.habits.subtitle')}
        actions={<Button onClick={() => forms.openHabit()}><Plus />{t('reflect.habits.newHabit')}</Button>} />
      {active.length === 0 ? (
        <div className="card"><EmptyState icon={<Repeat />} title={t('reflect.habits.emptyTitle')} body={t('reflect.habits.emptyBody')} action={<Button onClick={() => forms.openHabit()}><Plus />{t('reflect.habits.createHabit')}</Button>} /></div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{active.map((h) => <HabitCard key={h.id} habit={h} highlight={h.id === focusId} />)}</div>
      )}
      {archived.length > 0 && (
        <div className="mt-8">
          <button onClick={() => setShowArchived((s) => !s)} className="text-sm font-medium text-muted hover:text-ink">
            {tPlural(showArchived ? 'reflect.habits.archivedToggle.hide' : 'reflect.habits.archivedToggle.show', archived.length)}
          </button>
          {showArchived && <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{archived.map((h) => <HabitCard key={h.id} habit={h} highlight={false} />)}</div>}
        </div>
      )}
    </div>
  );
}
