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
import type { CategoryId, PlanItem, Priority, Task } from '@/types';
import { addDays } from '@/utils/date';
import { activePlanByTask } from '@/utils/metrics';

type View = 'OPEN' | 'COMPLETED' | 'ALL';
interface Row { task: Task; plan?: PlanItem }

export function TasksPage() {
  const { data } = useData();
  const forms = useForms();
  const t = useToday();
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
    const buckets: [string, Row[]][] = [['Earlier', []], ['Today', []], ['Tomorrow', []], ['Upcoming', []], ['No date', []]];
    const idx = (r: Row) => !r.plan ? 4 : r.plan.date < t ? 0 : r.plan.date === t ? 1 : r.plan.date === tomorrow ? 2 : 3;
    rows.forEach((r) => buckets[idx(r)][1].push(r));
    buckets.forEach(([, list]) => list.sort((a, b) => (a.plan?.date ?? '').localeCompare(b.plan?.date ?? '') || PRIORITY_RANK[a.task.priority] - PRIORITY_RANK[b.task.priority]));
    if (view !== 'OPEN') buckets[0][1].reverse();
    return buckets.filter(([, l]) => l.length);
  }, [rows, t, view]);

  return (
    <div>
      <PageHeader title="All tasks" subtitle="Every task, whether planned for a day or not." actions={<Button onClick={() => forms.openTask({ date: null })}><Plus />New task</Button>} />
      <Tabs value={view} onChange={setView} className="mb-4"
        tabs={[{ value: 'OPEN', label: 'Open' }, { value: 'COMPLETED', label: 'Completed' }, { value: 'ALL', label: 'All' }]} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Input aria-label="Search tasks" placeholder="Search tasks" value={q} onChange={(e) => setQ(e.target.value)} className="w-full py-2 sm:w-64" />
        <Select aria-label="Category" className="w-auto py-2" value={category} onChange={(e) => setCategory(e.target.value as CategoryId | 'ALL')}>
          <option value="ALL">All categories</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
        </Select>
        <Select aria-label="Priority" className="w-auto py-2" value={priority} onChange={(e) => setPriority(e.target.value as Priority | 'ALL')}>
          <option value="ALL">Any priority</option>{PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
        </Select>
      </div>
      {groups.length === 0 ? (
        <div className="card"><EmptyState icon={<ListChecks />} title="No tasks here" body="Adjust the filters or add a task." action={<Button onClick={() => forms.openTask()}><Plus />New task</Button>} /></div>
      ) : (
        <div className="space-y-4">
          {groups.map(([label, list]) => (
            <div key={label} className="card p-2">
              <p className="px-3 pb-1 pt-2 text-sm font-semibold">{label} <span className="font-normal text-muted">{list.length}</span></p>
              {list.map((r) => <TaskItem key={r.task.id} task={r.task} plan={r.plan} showDate={label === 'Earlier' || label === 'Upcoming'} />)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
