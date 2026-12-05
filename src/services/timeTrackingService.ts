import { request } from '@/services/storage';
import type { TimeSession, TimeSessionDailyPoint, TimeSessionSummary } from '@/types/timeTracking';

export const timeTrackingService = {
  active: () => request<TimeSession | null>('/time-sessions/active'),
  start: (taskId: string) => request<TimeSession>('/time-sessions/start', {
    method: 'POST', body: JSON.stringify({ taskId }),
  }),
  pause: (id: string) => request<TimeSession>(`/time-sessions/${id}/pause`, { method: 'POST' }),
  resume: (id: string) => request<TimeSession>(`/time-sessions/${id}/resume`, { method: 'POST' }),
  stop: (id: string) => request<TimeSession>(`/time-sessions/${id}/stop`, { method: 'POST' }),
  forTask: (taskId: string) => request<TimeSession[]>(`/time-sessions/task/${taskId}`),
  summary: (timeZone: string) => request<TimeSessionSummary>(`/time-sessions/summary?timeZone=${encodeURIComponent(timeZone)}`),
  daily: (days: number, timeZone: string) => request<TimeSessionDailyPoint[]>(`/time-sessions/daily?days=${days}&timeZone=${encodeURIComponent(timeZone)}`),
};
