import { useEffect, useMemo, useState } from 'react';
import { Clock3, Pause, Play, Square } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useData } from '@/store/DataProvider';
import { useTimeTracking } from '@/store/TimeTrackingProvider';
import { useUI } from '@/app/providers/UIProvider';
import type { TimeSession } from '@/types/timeTracking';

function clock(seconds: number) {
  const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
  const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function duration(seconds: number) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h ? `${h} h ${m} min` : `${m} min`;
}

export function GlobalTimerPanel() {
  const { data } = useData();
  const timer = useTimeTracking();
  const { toast } = useUI();
  const [taskId, setTaskId] = useState('');
  const [history, setHistory] = useState<TimeSession[]>([]);
  const [historyTask, setHistoryTask] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);
  const taskMap = useMemo(() => new Map(data.tasks.map((task) => [task.id, task])), [data.tasks]);
  const activeTask = timer.active ? taskMap.get(timer.active.taskId) : undefined;

  useEffect(() => {
    if (!historyOpen || !historyTask) return;
    let mounted = true;
    void timer.history(historyTask).then((rows) => { if (mounted) setHistory(rows); })
      .catch((error: unknown) => toast(error instanceof Error ? error.message : 'Could not load time history.'));
    return () => { mounted = false; };
  }, [historyOpen, historyTask, timer.history, toast]);

  const run = async (fn: () => Promise<void>) => {
    try { await fn(); }
    catch (error) { toast(error instanceof Error ? error.message : 'Timer action failed.'); }
  };

  return (
    <section className="mb-5 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary-soft/70 to-surface p-4 shadow-card sm:flex sm:items-center sm:gap-4" aria-label="Time tracking">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-white"><Clock3 className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{activeTask?.title ?? (timer.active ? 'Active task' : 'Track time')}</p>
          {timer.active ? <p className="mt-0.5 text-xs text-muted">{timer.active.status === 'RUNNING' ? 'Running' : 'Paused'} · {duration(timer.summary?.taskTotals.find((row) => row.taskId === timer.active?.taskId)?.seconds ?? 0)} total</p>
            : <p className="mt-0.5 text-xs text-muted">Today {duration(timer.summary?.todaySeconds ?? 0)} · This week {duration(timer.summary?.weekSeconds ?? 0)}</p>}
        </div>
        <output className="font-mono text-lg font-semibold tabular-nums sm:text-xl" aria-live="off">{clock(timer.elapsedSeconds)}</output>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 sm:mt-0">
        {!timer.active && <>
          <select aria-label="Choose task to start tracking" value={taskId} onChange={(event) => setTaskId(event.target.value)} className="min-w-36 rounded-xl border border-line bg-surface px-3 py-2 text-sm">
            <option value="">Choose a task</option>
            {data.tasks.filter((task) => task.status !== 'COMPLETED').map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
          </select>
          <Button size="sm" disabled={!taskId || timer.busy} onClick={() => void run(() => timer.start(taskId))}><Play />Start</Button>
        </>}
        {timer.active?.status === 'RUNNING' && <Button size="sm" variant="secondary" disabled={timer.busy} onClick={() => void run(timer.pause)}><Pause />Pause</Button>}
        {timer.active?.status === 'PAUSED' && <Button size="sm" disabled={timer.busy} onClick={() => void run(timer.resume)}><Play />Resume</Button>}
        {timer.active && <Button size="sm" variant="ghost" disabled={timer.busy} onClick={() => void run(timer.stop)}><Square />Stop</Button>}
        <button type="button" className="rounded-lg px-2 py-2 text-xs font-medium text-primary hover:bg-primary-soft" onClick={() => { setHistoryTask(timer.active?.taskId ?? taskId); setHistoryOpen((open) => !open); }}>
          {historyOpen ? 'Hide history' : 'Task history'}
        </button>
      </div>
      {historyOpen && <div className="mt-4 basis-full border-t border-line pt-3 sm:w-full">
        {!timer.active && <select aria-label="Choose task history" value={historyTask} onChange={(event) => setHistoryTask(event.target.value)} className="mb-3 rounded-xl border border-line bg-surface px-3 py-2 text-sm">
          <option value="">Choose task history</option>{data.tasks.map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
        </select>}
        {!historyTask ? <p className="text-sm text-muted">Choose a task to see its sessions.</p> : history.length === 0 ? <p className="text-sm text-muted">No saved sessions for this task yet.</p> : (
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {history.map((session) => <li key={session.id} className="rounded-xl bg-surface/80 px-3 py-2 text-xs">
              <span className="font-medium">{new Date(session.startedAt).toLocaleDateString()}</span>
              <span className="ml-2 text-muted">{new Date(session.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              <span className="ml-2 font-semibold tabular-nums">{duration(session.elapsedSeconds)}</span>
              {session.status !== 'COMPLETED' && <span className="ml-2 text-primary">{session.status.toLowerCase()}</span>}
            </li>)}
          </ul>
        )}
      </div>}
    </section>
  );
}
