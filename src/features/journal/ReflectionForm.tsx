import { useEffect, useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { MOODS } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { tMood } from '@/i18n/labels';
import { useFormat } from '@/hooks/useFormat';
import type { DailyReflection, Mood } from '@/types';
import { dayProgress } from '@/utils/metrics';
import { today } from '@/utils/date';
import { cn } from '@/utils/cn';

const PROMPTS = [
  { key: 'biggestAchievement', labelKey: 'achievement' },
  { key: 'improvement', labelKey: 'improvement' },
  { key: 'lessonLearned', labelKey: 'lesson' },
  { key: 'tomorrowFocus', labelKey: 'tomorrow' },
] as const;

export function ReflectionForm({ date: initialDate, onClose }: { date?: string; onClose: () => void }) {
  const { data, actions } = useData();
  const { toast } = useUI();
  const { t } = useTranslation();
  const fmt = useFormat();
  const [date, setDate] = useState(initialDate ?? today());
  const existing = data.reflections.find((r) => r.date === date);
  const [mood, setMood] = useState<Mood>(existing?.mood ?? 'good');
  const [energy, setEnergy] = useState<DailyReflection['energyLevel']>(existing?.energyLevel ?? 3);
  const [answers, setAnswers] = useState({
    biggestAchievement: existing?.biggestAchievement ?? '', improvement: existing?.improvement ?? '',
    lessonLearned: existing?.lessonLearned ?? '', tomorrowFocus: existing?.tomorrowFocus ?? '',
  });
  // Switching date loads that day's reflection (if any).
  useEffect(() => {
    const r = data.reflections.find((x) => x.date === date);
    setMood(r?.mood ?? 'good'); setEnergy(r?.energyLevel ?? 3);
    setAnswers({ biggestAchievement: r?.biggestAchievement ?? '', improvement: r?.improvement ?? '', lessonLearned: r?.lessonLearned ?? '', tomorrowFocus: r?.tomorrowFocus ?? '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date]);

  const p = dayProgress(data, date);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await actions.saveReflection({ date, mood, energyLevel: energy, ...answers });
    toast(t('reflect.journal.toast.reflectionSaved'));
    onClose();
  };

  return (
    <Modal open onClose={onClose} title={t('reflect.journal.dailyReflection')} size="lg"
      footer={<><Button variant="secondary" onClick={onClose}>{t('common.actions.cancel')}</Button><Button type="submit" form="reflection-form">{t('reflect.journal.form.saveReflection')}</Button></>}>
      <form id="reflection-form" onSubmit={submit} className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-surface-2 p-4">
          <div>
            <p className="text-sm font-semibold">{fmt.long(date)}</p>
            <p className="text-xs text-muted">{p.total ? t('reflect.journal.reflectionProgress', { completed: p.completed, total: p.total }) : t('reflect.journal.noTasksPlanned')}</p>
          </div>
          <Input aria-label={t('reflect.journal.form.dateAria')} type="date" value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} className="w-auto" />
        </div>

        <Field label={t('reflect.journal.form.howWasYourDay')}>
          <div className="grid grid-cols-5 gap-2">
            {MOODS.map((m) => (
              <button key={m.id} type="button" aria-pressed={mood === m.id} onClick={() => setMood(m.id)}
                className={cn('flex flex-col items-center gap-1 rounded-xl border py-2.5 transition-colors',
                  mood === m.id ? 'border-primary bg-primary-soft/60' : 'border-line hover:bg-surface-2')}>
                <span className="text-2xl" aria-hidden>{m.emoji}</span>
                <span className="text-[11px] font-medium text-muted">{tMood(t, m.id)}</span>
              </button>
            ))}
          </div>
        </Field>

        <Field label={t('reflect.journal.form.energyLevel', { energy })}>
          <div className="flex gap-2">
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <button key={n} type="button" aria-label={t('reflect.journal.form.energyAria', { n })} aria-pressed={energy === n} onClick={() => setEnergy(n)}
                className={cn('h-9 flex-1 rounded-lg text-sm font-medium transition-colors', n <= energy ? 'bg-primary text-white' : 'bg-surface-2 text-muted hover:bg-line')}>
                {n}
              </button>
            ))}
          </div>
        </Field>

        {PROMPTS.map((q, i) => (
          <Field key={q.key} label={t(`reflect.journal.reflectionPrompts.${q.labelKey}`)} htmlFor={`r-${q.key}`}>
            <Textarea id={`r-${q.key}`} data-autofocus={i === 0 ? true : undefined} value={answers[q.key]} className="min-h-[64px]"
              onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.value }))} />
          </Field>
        ))}
      </form>
    </Modal>
  );
}
