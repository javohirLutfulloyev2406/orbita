/** HH:MM:SS, for the live running-timer readout. */
export function formatClock(seconds: number): string {
  const h = Math.floor(seconds / 3600).toString().padStart(2, '0');
  const m = Math.floor((seconds % 3600) / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
}

/** "2 h 15 min" / "15 min", for totals (today/week/month/task) — distinct from
 * useFormat().duration(), which formats an *estimated* duration in minutes. */
export function formatTrackedDuration(seconds: number, hourUnit: string, minuteUnit: string): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h ? `${h} ${hourUnit} ${m} ${minuteUnit}` : `${m} ${minuteUnit}`;
}
