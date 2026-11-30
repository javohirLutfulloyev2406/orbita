import { useMemo, useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { EmptyState, Stat } from '@/components/ui/Misc';
import { ActivityItem } from '@/components/shared/ActivityItem';
import { PageHeader } from '@/components/shared/PageHeader';
import { CATEGORIES } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useForms } from '@/app/providers/formsContext';
import { useToday } from '@/hooks/useToday';
import type { CategoryId } from '@/types';
import { addDays, formatDuration, formatLong, isBetween, relativeDayLabel, startOfWeek } from '@/utils/date';

export function ActivitiesPage() {
  const { data } = useData();
  const { settings } = useSettings();
  const forms = useForms();
  const t = useToday();
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<CategoryId | 'ALL'>('ALL');
  const [range, setRange] = useState<'7' | '30' | 'ALL'>('30');
  const ws = startOfWeek(t, settings.weekStartsOn);
  const thisWeek = data.activities.filter((a) => isBetween(a.date, ws, addDays(ws, 6)));
  const minutes = thisWeek.reduce((s, a) => s + (a.duration ?? 0), 0);

  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const fromDate = range === 'ALL' ? '' : addDays(t, -Number(range) + 1);
    const list = data.activities
      .filter((a) => category === 'ALL' || a.category === category)
      .filter((a) => !fromDate || a.date >= fromDate)
      .filter((a) => !s || a.title.toLowerCase().includes(s) || a.description.toLowerCase().includes(s))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
    const m = new Map<string, typeof list>();
    list.forEach((a) => m.set(a.date, [...(m.get(a.date) ?? []), a]));
    return Array.from(m.entries());
  }, [data.activities, q, category, range, t]);

  return (
    <div>
      <PageHeader title="Activities" subtitle="What you actually did beyond the plan. Kept separate from planned-task progress."
        actions={<Button onClick={() => forms.openActivity()}><Plus />Record activity</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="card p-4"><Stat label="This week" value={thisWeek.length} sub={thisWeek.length === 1 ? 'activity' : 'activities'} /></div>
        <div className="card p-4"><Stat label="Time logged this week" value={minutes ? formatDuration(minutes) : '—'} /></div>
        <div className="card col-span-2 p-4 sm:col-span-1"><Stat label="All time" value={data.activities.length} sub="recorded" /></div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Input aria-label="Search activities" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} className="w-full py-2 sm:w-64" />
        <Select aria-label="Category" className="w-auto py-2" value={category} onChange={(e) => setCategory(e.target.value as CategoryId | 'ALL')}>
          <option value="ALL">All categories</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </Select>
        <Select aria-label="Period" className="w-auto py-2" value={range} onChange={(e) => setRange(e.target.value as '7' | '30' | 'ALL')}>
          <option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="ALL">All time</option>
        </Select>
      </div>
      {groups.length === 0 ? (
        <div className="card"><EmptyState icon={<Sparkles />} title="No activities here" body="Helped someone, learned something, solved an unexpected problem? Record it." action={<Button onClick={() => forms.openActivity()}><Plus />Record activity</Button>} /></div>
      ) : (
        <div className="space-y-4">
          {groups.map(([date, list]) => (
            <div key={date} className="card p-2">
              <div className="flex items-center justify-between px-3 pb-1 pt-2">
                <p className="text-sm font-semibold">{relativeDayLabel(date, t)}<span className="ml-2 font-normal text-muted">{formatLong(date)}</span></p>
                <Button size="sm" variant="ghost" onClick={() => forms.openActivity({ date })}><Plus />Add</Button>
              </div>
              {list.map((a) => <ActivityItem key={a.id} activity={a} />)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
