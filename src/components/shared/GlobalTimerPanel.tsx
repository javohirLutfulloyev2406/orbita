import { useEffect, useMemo, useState } from 'react';
import { Clock3, Pause, Play, Square } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { TimeSessionHistoryList } from '@/components/shared/TimeSessionHistoryList';
import { useData } from '@/store/DataProvider';
import { useTimeTracking } from '@/store/TimeTrackingProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { formatClock, formatTrackedDuration } from '@/utils/timeTracking';

export function GlobalTimerPanel() {
  const { data } = useData();
  const timer = useTimeTracking();
  const { toast } = useUI();
  const { t } = useTranslation();
  const [taskId, setTaskId] = useState('');
  const [historyTask, setHistoryTask] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const taskMap = useMemo(() => new Map(data.tasks.map((task) => [task.id, task])), [data.tasks]);
  const activeTask = timer.active ? taskMap.get(timer.active.taskId) : undefined;
  const duration = (seconds: number) => formatTrackedDuration(seconds, t('common.date.hourUnit'), t('common.date.minuteUnit'));

  useEffect(() => {
    if (!historyOpen) setHistoryTask(timer.active?.taskId ?? taskId);
  }, [historyOpen, timer.active?.taskId, taskId]);

  const run = async (fn: () => Promise<void>) => {
    try { await fn(); }
    catch (error) { toast(error instanceof Error ? error.message : t('timeTracking.actionFailed')); }
  };

  // Idle: no live clock to show, so keep this to one unobtrusive row instead
  // of the full card below — a frozen "00:00:00" when nothing is running
  // reads as broken, not informative.
  if (!timer.active) {
    return (
      <section className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2" aria-label="Time tracking">
        <Clock3 className="size-4 shrink-0 text-muted" />
        <span className="text-sm text-muted">{t('timeTracking.todayAndWeek', { today: duration(timer.summary?.todaySeconds ?? 0), week: duration(timer.summary?.weekSeconds ?? 0) })}</span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Select aria-label={t('timeTracking.chooseTaskAria')} value={taskId} onChange={(event) => setTaskId(event.target.value)} className="min-w-36 !py-1.5 text-xs">
            <option value="">{t('timeTracking.chooseTaskPlaceholder')}</option>
            {data.tasks.filter((task) => task.status !== 'COMPLETED').map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
          </Select>
          <Button size="sm" disabled={!taskId || timer.busy} onClick={() => void run(() => timer.start(taskId))}><Play />{t('timeTracking.start')}</Button>
          <button type="button" className="rounded-lg px-2 py-1.5 text-xs font-medium text-primary hover:bg-primary-soft" onClick={() => setHistoryOpen((open) => !open)}>
            {historyOpen ? t('timeTracking.hideHistory') : t('timeTracking.showHistory')}
          </button>
        </div>
        {historyOpen && <div className="mt-1 basis-full border-t border-line pt-3">
          <Select aria-label={t('timeTracking.chooseTaskHistoryAria')} value={historyTask} onChange={(event) => setHistoryTask(event.target.value)} className="mb-3">
            <option value="">{t('timeTracking.chooseTaskHistoryPlaceholder')}</option>{data.tasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
          </Select>
          <TimeSessionHistoryList taskId={historyTask} />
        </div>}
      </section>
    );
  }

  // Active (running or paused): the fuller, attention-worthy card with a live clock.
  return (
    <section className="mb-5 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary-soft/70 to-surface p-4 shadow-card sm:flex sm:items-center sm:gap-4" aria-label="Time tracking">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-white"><Clock3 className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{activeTask?.title ?? t('timeTracking.activeTaskFallback')}</p>
          <p className="mt-0.5 text-xs text-muted">{timer.active.status === 'RUNNING' ? t('timeTracking.running') : t('timeTracking.paused')} · {t('timeTracking.totalSuffix', { duration: duration(timer.summary?.taskTotals.find((row) => row.taskId === timer.active?.taskId)?.seconds ?? 0) })}</p>
        </div>
        <output className="font-mono text-lg font-semibold tabular-nums sm:text-xl" aria-live="off">{formatClock(timer.elapsedSeconds)}</output>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-0">
        {timer.active.status === 'RUNNING' && <Button size="sm" variant="secondary" disabled={timer.busy} onClick={() => void run(timer.pause)}><Pause />{t('timeTracking.pause')}</Button>}
        {timer.active.status === 'PAUSED' && <Button size="sm" disabled={timer.busy} onClick={() => void run(timer.resume)}><Play />{t('timeTracking.resume')}</Button>}
        <Button size="sm" variant="ghost" disabled={timer.busy} onClick={() => void run(timer.stop)}><Square />{t('timeTracking.stop')}</Button>
        <button type="button" className="rounded-lg px-2 py-2 text-xs font-medium text-primary hover:bg-primary-soft" onClick={() => setHistoryOpen((open) => !open)}>
          {historyOpen ? t('timeTracking.hideHistory') : t('timeTracking.showHistory')}
        </button>
      </div>
      {historyOpen && <div className="mt-4 basis-full border-t border-line pt-3 sm:w-full">
        <TimeSessionHistoryList taskId={historyTask} />
      </div>}
    </section>
  );
}
