import { useMemo, useState } from 'react';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useToday } from './useToday';
import { addDays, partOfDay } from '@/utils/date';
import { logSet, mainFocusFor, overdue, plannedFor } from '@/utils/metrics';

export interface AppNotice { id: string; title: string; body: string; to?: string; action?: 'reflection' }

const KEY = 'orbita:dismissed';

/** In-app prompts derived from current data. No push infrastructure — computed on open. */
export function useNotifications() {
  const { data } = useData();
  const { settings } = useSettings();
  const t = useToday();
  const [dismissed, setDismissed] = useState<string[]>(() => {
    try { return JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as string[]; } catch { return []; }
  });
  const prefs = settings.notificationPreferences;
  const stage = partOfDay(new Date(), settings.eveningStartsAt);

  const all = useMemo<AppNotice[]>(() => {
    const out: AppNotice[] = [];
    const od = overdue(data, t);
    if (prefs.overdueReminders && od.length) out.push({ id: `overdue-${t}-${od.length}`, title: `${od.length} earlier ${od.length === 1 ? 'task is' : 'tasks are'} still open`, body: 'Decide whether to move them to today, another day, or let them go.', to: '/my-day' });
    if (prefs.morningPrompt && stage === 'morning' && !mainFocusFor(data, t) && plannedFor(data, t).length)
      out.push({ id: `focus-${t}`, title: 'Choose today’s main focus', body: 'Pick the one task that would make today worthwhile.', to: '/my-day' });
    if (prefs.eveningReflection && stage === 'evening' && !data.reflections.some((r) => r.date === t))
      out.push({ id: `reflect-${t}`, title: 'Reflect on today', body: 'Two minutes: mood, energy, one lesson.', action: 'reflection' });
    if (stage === 'evening' && plannedFor(data, addDays(t, 1)).length === 0)
      out.push({ id: `tomorrow-${t}`, title: 'Tomorrow is still open', body: 'Plan a few tasks so you can start fast.', to: '/planning/daily?date=' + addDays(t, 1) });
    if (prefs.habitReminders) {
      const left = data.habits.filter((h) => h.isActive && !logSet(data.habitLogs, h.id).has(t)).length;
      if (left && stage !== 'morning') out.push({ id: `habits-${t}-${left}`, title: `${left} ${left === 1 ? 'habit' : 'habits'} left for today`, body: 'Log them when you’re done.', to: '/habits' });
    }
    const inbox = data.inbox.filter((i) => !i.processed).length;
    if (inbox) out.push({ id: `inbox-${t}-${inbox}`, title: `${inbox} ${inbox === 1 ? 'item' : 'items'} in your Inbox`, body: 'Turn captured ideas into tasks, goals or notes.', to: '/inbox' });
    return out;
  }, [data, t, prefs, stage]);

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
