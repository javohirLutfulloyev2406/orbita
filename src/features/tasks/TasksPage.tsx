import { useMemo, useState } from 'react';
import { ListChecks, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/Misc';
import { Tabs } from '@/components/ui/Tabs';
import { TaskItem } from '@/components/shared/TaskItem';
import { PageHeader } from '@/components/shared/PageHeader';
import { CATEGORIES, PRIORITIES, PRIORITY_RANK } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useForms } from '@/app/providers/formsContext';
import { useToday } from '@/hooks/useToday';
import { useTranslation } from '@/i18n/useTranslation';
import { tCategory, tNav, tPriority } from '@/i18n/labels';
import type { CategoryId, PlanItem, Priority, Task } from '@/types';
import { addDays } from '@/utils/date';
import { activePlanByTask } from '@/utils/metrics';

type View = 'OPEN' | 'COMPLETED' | 'ALL';
type GroupId = 'EARLIER' | 'TODAY' | 'TOMORROW' | 'UPCOMING' | 'NO_DATE';
interface Row { task: Task; plan?: PlanItem }

export function TasksPage() {
  const { data } = useData();
  const forms = useForms();
  const t = useToday();
  const { t: tr } = useTranslation();
  const [view, setView] = useState<View>('OPEN');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<CategoryId | 'ALL'>('ALL');
  const [priority, setPriority] = useState<Priority | 'ALL'>('ALL');
  const plans = useMemo(() => activePlanByTask(data.planItems), [data.planItems]);

  const rows = useMemo<Row[]>(() => {
    const s = q.trim().toLowerCase();
    return data.tasks
      .filter((x) => x.status !== 'ARCHIVED')
      .filter((x) => view === 'ALL' || (view === 'COMPLETED' ? x.status === 'COMPLETED' : x.status !== 'COMPLETED' && x.status !== 'CANCELLED' && x.status !== 'DEFERRED'))
      .filter((x) => category === 'ALL' || x.category === category)
      .filter((x) => priority === 'ALL' || x.priority === priority)
      .filter((x) => !s || x.title.toLowerCase().includes(s) || x.description.toLowerCase().includes(s))
      .map((task) => ({ task, plan: plans.get(task.id) }));
  }, [data.tasks, plans, view, q, category, priority]);

  const groups = useMemo(() => {
    const tomorrow = addDays(t, 1);
    const buckets: [GroupId, Row[]][] = [['EARLIER', []], ['TODAY', []], ['TOMORROW', []], ['UPCOMING', []], ['NO_DATE', []]];
    const idx = (r: Row) => !r.plan ? 4 : r.plan.date < t ? 0 : r.plan.date === t ? 1 : r.plan.date === tomorrow ? 2 : 3;
    rows.forEach((r) => buckets[idx(r)][1].push(r));
    buckets.forEach(([, list]) => list.sort((a, b) => (a.plan?.date ?? '').localeCompare(b.plan?.date ?? '') || PRIORITY_RANK[a.task.priority] - PRIORITY_RANK[b.task.priority]));
    if (view !== 'OPEN') buckets[0][1].reverse();
    return buckets.filter(([, l]) => l.length);
  }, [rows, t, view]);

  return (
    <div>
      <PageHeader title={tNav(tr, 'allTasks')} subtitle={tr('pages.tasks.subtitle')} actions={<Button onClick={() => forms.openTask({ date: null })}><Plus />{tr('pages.tasks.newTask')}</Button>} />
      <Tabs value={view} onChange={setView} className="mb-4"
        tabs={[{ value: 'OPEN', label: tr('pages.tasks.viewOpen') }, { value: 'COMPLETED', label: tr('pages.tasks.viewCompleted') }, { value: 'ALL', label: tr('pages.tasks.viewAll') }]} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input aria-label={tr('pages.tasks.searchPlaceholder')} placeholder={tr('pages.tasks.searchPlaceholder')} value={q} onChange={(e) => setQ(e.target.value)} className="w-full py-2 sm:w-64" />
        <Select aria-label={tr('pages.tasks.categoryLabel')} className="w-auto py-2" value={category} onChange={(e) => setCategory(e.target.value as CategoryId | 'ALL')}>
          <option value="ALL">{tr('pages.tasks.allCategories')}</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{tCategory(tr, c.id)}</option>)}
        </Select>
        <Select aria-label={tr('pages.tasks.priorityLabel')} className="w-auto py-2" value={priority} onChange={(e) => setPriority(e.target.value as Priority | 'ALL')}>
          <option value="ALL">{tr('pages.tasks.anyPriority')}</option>{PRIORITIES.map((p) => <option key={p.id} value={p.id}>{tPriority(tr, p.id)}</option>)}
        </Select>
      </div>
      {groups.length === 0 ? (
        <div className="card"><EmptyState icon={<ListChecks />} title={tr('pages.tasks.emptyTitle')} body={tr('pages.tasks.emptyBody')} action={<Button onClick={() => forms.openTask()}><Plus />{tr('pages.tasks.newTask')}</Button>} /></div>
      ) : (
        <div className="space-y-4">
          {groups.map(([id, list]) => (
            <div key={id} className="card p-2">
              <p className="px-3 pb-1 pt-2 text-sm font-semibold">{tr(`pages.tasks.group.${id}`)} <span className="font-normal text-muted">{list.length}</span></p>
              {list.map((r) => <TaskItem key={r.task.id} task={r.task} plan={r.plan} showDate={id === 'EARLIER' || id === 'UPCOMING'} />)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
