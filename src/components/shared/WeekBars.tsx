import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useTranslation } from '@/i18n/useTranslation';

export interface DayBar { label: string; percent: number | null; completed: number; total: number; isToday?: boolean; future?: boolean }

export function WeekBars({ days, height = 180 }: { days: DayBar[]; height?: number }) {
  const c = useThemeColors();
  const { t, tPlural } = useTranslation();
  const chart = days.map((d) => ({ ...d, value: d.total ? d.percent ?? 0 : 0, track: 100 }));
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={chart} margin={{ top: 8, right: 4, left: -20, bottom: 0 }} barCategoryGap="28%">
        <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: c.muted, fontSize: 12 }} />
        <YAxis domain={[0, 100]} ticks={[0, 50, 100]} axisLine={false} tickLine={false} tick={{ fill: c.muted, fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
        <Tooltip cursor={{ fill: c.surface2 }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null;
            const d = payload[0].payload as DayBar;
            return (
              <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-pop">
                <p className="font-semibold">{d.label}</p>
                <p className="text-muted">{d.total ? tPlural('layout.weekBars.tasksSummary', d.total, { completed: d.completed, percent: d.percent ?? 0 }) : d.future ? t('layout.weekBars.notHereYet') : t('layout.weekBars.nothingPlanned')}</p>
              </div>
            );
          }} />
        <Bar dataKey="value" radius={[8, 8, 8, 8]} minPointSize={4}>
          {chart.map((d, i) => (
            <Cell key={i} fill={d.isToday ? c.primary : d.total ? c.primaryDeep : c.line} fillOpacity={d.isToday ? 1 : d.total ? 0.55 : 1} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
