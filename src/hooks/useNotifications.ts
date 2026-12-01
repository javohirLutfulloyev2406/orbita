import { useMemo, useState } from 'react';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { useToday } from './useToday';
import { addDays, partOfDay } from '@/utils/date';
import { logSet, mainFocusFor, overdue, plannedFor } from '@/utils/metrics';

export interface AppNotice { id: string; title: string; body: string; to?: string; action?: 'reflection' }

const KEY = 'orbita:dismissed';

/** In-app prompts derived from current data. No push infrastructure — computed on open. */
export function useNotifications() {
  const { data } = useData();
  const { settings } = useSettings();
  const { t, tPlural } = useTranslation();
  const todayStr = useToday();
  const [dismissed, setDismissed] = useState<string[]>(() => {
    try { return JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as string[]; } catch { return []; }
  });
  const prefs = settings.notificationPreferences;
  const stage = partOfDay(new Date(), settings.eveningStartsAt);

  const all = useMemo<AppNotice[]>(() => {
    const out: AppNotice[] = [];
    const od = overdue(data, todayStr);
    if (prefs.overdueReminders && od.length)
      out.push({ id: `overdue-${todayStr}-${od.length}`, title: tPlural('notifications.overdueTitle', od.length), body: t('notifications.overdueBody'), to: '/my-day' });
    if (prefs.morningPrompt && stage === 'morning' && !mainFocusFor(data, todayStr) && plannedFor(data, todayStr).length)
      out.push({ id: `focus-${todayStr}`, title: t('notifications.chooseFocusTitle'), body: t('notifications.chooseFocusBody'), to: '/my-day' });
    if (prefs.eveningReflection && stage === 'evening' && !data.reflections.some((r) => r.date === todayStr))
      out.push({ id: `reflect-${todayStr}`, title: t('notifications.reflectTitle'), body: t('notifications.reflectBody'), action: 'reflection' });
    if (stage === 'evening' && plannedFor(data, addDays(todayStr, 1)).length === 0)
      out.push({ id: `tomorrow-${todayStr}`, title: t('notifications.tomorrowTitle'), body: t('notifications.tomorrowBody'), to: '/planning/daily?date=' + addDays(todayStr, 1) });
    if (prefs.habitReminders) {
      const left = data.habits.filter((h) => h.isActive && !logSet(data.habitLogs, h.id).has(todayStr)).length;
      if (left && stage !== 'morning')
        out.push({ id: `habits-${todayStr}-${left}`, title: tPlural('notifications.habitsLeftTitle', left), body: t('notifications.habitsLeftBody'), to: '/habits' });
    }
    const inbox = data.inbox.filter((i) => !i.processed).length;
    if (inbox) out.push({ id: `inbox-${todayStr}-${inbox}`, title: tPlural('notifications.inboxTitle', inbox), body: t('notifications.inboxBody'), to: '/inbox' });
    return out;
  }, [data, todayStr, prefs, stage, t, tPlural]);

  const visible = all.filter((n) => !dismissed.includes(n.id));
  const dismiss = (id: string) => {
    const next = [...dismissed, id];
    setDismissed(next);
    sessionStorage.setItem(KEY, JSON.stringify(next));
  };
  const dismissAll = () => {
    const next = [...dismissed, ...visible.map((v) => v.id)];
    setDismissed(next);
    sessionStorage.setItem(KEY, JSON.stringify(next));
  };
  return { notices: visible, dismiss, dismissAll };
}
