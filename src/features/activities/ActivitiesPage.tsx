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
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { tNav, tCategory } from '@/i18n/labels';
import type { CategoryId } from '@/types';
import { addDays, isBetween, startOfWeek } from '@/utils/date';

export function ActivitiesPage() {
  const { data } = useData();
  const { settings } = useSettings();
  const forms = useForms();
  const { t: translate, tPlural } = useTranslation();
  const fmt = useFormat();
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
      <PageHeader title={tNav(translate, 'activities')} subtitle={translate('reflect.activities.subtitle')}
        actions={<Button onClick={() => forms.openActivity()}><Plus />{translate('reflect.activities.record')}</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="card p-4"><Stat label={translate('reflect.activities.thisWeek')} value={thisWeek.length} sub={tPlural('reflect.activities.count', thisWeek.length)} /></div>
        <div className="card p-4"><Stat label={translate('reflect.activities.timeLogged')} value={minutes ? fmt.duration(minutes) : '—'} /></div>
        <div className="card col-span-2 p-4 sm:col-span-1"><Stat label={translate('reflect.activities.allTime')} value={data.activities.length} sub={translate('reflect.activities.recorded')} /></div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Input aria-label={translate('reflect.activities.search.aria')} placeholder={translate('reflect.activities.search.placeholder')} value={q} onChange={(e) => setQ(e.target.value)} className="w-full py-2 sm:w-64" />
        <Select aria-label={translate('reflect.activities.filters.categoryAria')} className="w-auto py-2" value={category} onChange={(e) => setCategory(e.target.value as CategoryId | 'ALL')}>
          <option value="ALL">{translate('reflect.activities.filters.allCategories')}</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{tCategory(translate, c.id)}</option>)}
        </Select>
        <Select aria-label={translate('reflect.activities.filters.periodAria')} className="w-auto py-2" value={range} onChange={(e) => setRange(e.target.value as '7' | '30' | 'ALL')}>
          <option value="7">{translate('reflect.activities.filters.last7')}</option><option value="30">{translate('reflect.activities.filters.last30')}</option><option value="ALL">{translate('reflect.activities.filters.allTime')}</option>
        </Select>
      </div>
      {groups.length === 0 ? (
        <div className="card"><EmptyState icon={<Sparkles />} title={translate('reflect.activities.emptyTitle')} body={translate('reflect.activities.emptyBody')} action={<Button onClick={() => forms.openActivity()}><Plus />{translate('reflect.activities.record')}</Button>} /></div>
      ) : (
        <div className="space-y-4">
          {groups.map(([date, list]) => (
            <div key={date} className="card p-2">
              <div className="flex items-center justify-between px-3 pb-1 pt-2">
                <p className="text-sm font-semibold">{fmt.relativeDay(date, t)}<span className="ml-2 font-normal text-muted">{fmt.long(date)}</span></p>
                <Button size="sm" variant="ghost" onClick={() => forms.openActivity({ date })}><Plus />{translate('common.actions.add')}</Button>
              </div>
              {list.map((a) => <ActivityItem key={a.id} activity={a} />)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
