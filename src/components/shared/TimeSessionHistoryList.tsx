import { useEffect, useState } from 'react';
import { useTimeTracking } from '@/store/TimeTrackingProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { formatTrackedDuration } from '@/utils/timeTracking';
import type { TimeSession } from '@/types/timeTracking';

/** Past sessions for one task — date, start/end time, active duration (pauses
 * already excluded server-side) and status. Shared by GlobalTimerPanel and the
 * Task Detail form so the two don't maintain separate rendering logic. */
export function TimeSessionHistoryList({ taskId }: { taskId: string }) {
  const timer = useTimeTracking();
  const { toast } = useUI();
  const { t } = useTranslation();
  const [history, setHistory] = useState<TimeSession[]>([]);
  const duration = (seconds: number) => formatTrackedDuration(seconds, t('common.date.hourUnit'), t('common.date.minuteUnit'));

  useEffect(() => {
    if (!taskId) { setHistory([]); return; }
    let mounted = true;
    void timer.history(taskId).then((rows) => { if (mounted) setHistory(rows); })
      .catch((error: unknown) => toast(error instanceof Error ? error.message : t('timeTracking.historyLoadError')));
    return () => { mounted = false; };
  }, [taskId, timer.history, toast, t]);

  if (!taskId) return <p className="text-sm text-muted">{t('timeTracking.chooseTaskHistoryPrompt')}</p>;
  if (history.length === 0) return <p className="text-sm text-muted">{t('timeTracking.noSessions')}</p>;

  return (
    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {history.map((session) => (
        <li key={session.id} className="rounded-xl bg-surface/80 px-3 py-2 text-xs">
          <span className="font-medium">{new Date(session.startedAt).toLocaleDateString()}</span>
          <span className="ml-2 text-muted">{new Date(session.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            {session.endedAt && <> – {new Date(session.endedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</>}</span>
          <span className="ml-2 font-semibold tabular-nums">{duration(session.elapsedSeconds)}</span>
          {session.status !== 'COMPLETED' && <span className="ml-2 text-primary">{session.status === 'RUNNING' ? t('timeTracking.running') : t('timeTracking.paused')}</span>}
        </li>
      ))}
    </ul>
  );
}
