import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { timeTrackingService } from '@/services/timeTrackingService';
import type { TimeSession, TimeSessionSummary } from '@/types/timeTracking';

interface TimeTrackingContextValue {
  active: TimeSession | null;
  summary: TimeSessionSummary | null;
  busy: boolean;
  nowMs: number;
  elapsedSeconds: number;
  refresh: () => Promise<void>;
  start: (taskId: string) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  stop: () => Promise<void>;
  history: (taskId: string) => Promise<TimeSession[]>;
}

const Context = createContext<TimeTrackingContextValue | null>(null);
const CHANNEL_NAME = 'orbita:time-tracking';

export function TimeTrackingProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<TimeSession | null>(null);
  const [summary, setSummary] = useState<TimeSessionSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const serverOffset = useRef(0);
  const inFlight = useRef(false);

  const syncFromServer = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const [nextActive, nextSummary] = await Promise.all([
        timeTrackingService.active(),
        timeTrackingService.summary(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'),
      ]);
      setActive(nextActive);
      setSummary(nextSummary);
      const serverTime = nextActive?.serverTime ?? nextSummary.serverTime;
      serverOffset.current = Date.parse(serverTime) - Date.now();
    } finally {
      inFlight.current = false;
    }
  }, []);

  const refresh = useCallback(async () => {
    await syncFromServer();
  }, [syncFromServer]);

  useEffect(() => {
    void syncFromServer().catch(() => undefined);
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
      // Periodic server reconciliation protects against clock drift and syncs all tabs/devices.
      void syncFromServer().catch(() => undefined);
    }, 15_000);
    const onVisible = () => { if (document.visibilityState === 'visible') void syncFromServer().catch(() => undefined); };
    document.addEventListener('visibilitychange', onVisible);
    const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
    if (channel) channel.onmessage = () => { void syncFromServer().catch(() => undefined); };
    const onStorage = (event: StorageEvent) => { if (event.key === CHANNEL_NAME) void syncFromServer().catch(() => undefined); };
    window.addEventListener('storage', onStorage);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('storage', onStorage);
      channel?.close();
    };
  }, [syncFromServer]);

  const mutate = useCallback(async (operation: () => Promise<TimeSession>) => {
    setBusy(true);
    try {
      const updated = await operation();
      setActive(updated.status === 'COMPLETED' ? null : updated);
      serverOffset.current = Date.parse(updated.serverTime) - Date.now();
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel(CHANNEL_NAME);
        channel.postMessage({ changed: true });
        channel.close();
      }
      try { localStorage.setItem(CHANNEL_NAME, String(Date.now())); } catch { /* storage may be disabled */ }
      await syncFromServer();
    } finally {
      setBusy(false);
    }
  }, [syncFromServer]);

  const start = useCallback((taskId: string) => mutate(() => timeTrackingService.start(taskId)), [mutate]);
  const pause = useCallback(async () => { if (active) await mutate(() => timeTrackingService.pause(active.id)); }, [active, mutate]);
  const resume = useCallback(async () => { if (active) await mutate(() => timeTrackingService.resume(active.id)); }, [active, mutate]);
  const stop = useCallback(async () => { if (active) await mutate(() => timeTrackingService.stop(active.id)); }, [active, mutate]);
  const history = useCallback((taskId: string) => timeTrackingService.forTask(taskId), []);

  const elapsedSeconds = active
    ? active.elapsedSeconds + (active.status === 'RUNNING' ? Math.max(0, Math.floor((nowMs + serverOffset.current - Date.parse(active.serverTime)) / 1000)) : 0)
    : 0;
  const value = useMemo(() => ({ active, summary, busy, nowMs, elapsedSeconds, refresh, start, pause, resume, stop, history }),
    [active, summary, busy, nowMs, elapsedSeconds, refresh, start, pause, resume, stop, history]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useTimeTracking() {
  const value = useContext(Context);
  if (!value) throw new Error('useTimeTracking must be used within TimeTrackingProvider');
  return value;
}
