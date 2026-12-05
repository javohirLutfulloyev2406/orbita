export type TimeSessionStatus = 'RUNNING' | 'PAUSED' | 'COMPLETED';

export interface TimeSession {
  id: string;
  taskId: string;
  startedAt: string;
  endedAt: string | null;
  pausedAt: string | null;
  accumulatedSeconds: number;
  elapsedSeconds: number;
  status: TimeSessionStatus;
  createdAt: string;
  updatedAt: string;
  serverTime: string;
}

export interface TimeTaskSummary {
  taskId: string;
  seconds: number;
  todaySeconds: number;
  sessionCount: number;
}

export interface TimeSessionSummary {
  todaySeconds: number;
  weekSeconds: number;
  monthSeconds: number;
  taskTotals: TimeTaskSummary[];
  sessionCount: number;
  serverTime: string;
}

export interface TimeSessionDailyPoint {
  date: string;
  seconds: number;
}
