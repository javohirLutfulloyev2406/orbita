import { CalendarClock, Clock, MoreHorizontal, Pause, Pencil, Play, Star, Target, Trash2, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CheckCircle } from '@/components/ui/Misc';
import { Dropdown } from '@/components/ui/Dropdown';
import { CategoryBadge, PriorityBadge } from './pickers';
import { RescheduleMenu } from './RescheduleMenu';
import { useData } from '@/store/DataProvider';
import { useForms } from '@/app/providers/formsContext';
import { useUI } from '@/app/providers/UIProvider';
import { useFormat } from '@/hooks/useFormat';
import type { PlanItem, Task } from '@/types';
import { formatDuration, relativeDayLabel } from '@/utils/date';
import { cn } from '@/utils/cn';

export function TaskItem({ task, plan, showDate, compact, draggable }: {
  task: Task; plan?: PlanItem; showDate?: boolean; compact?: boolean; draggable?: boolean;
}) {
  const { data, actions } = useData();
  const { openTask } = useForms();
  const { confirm, toast } = useUI();
  const f = useFormat();
  const done = task.status === 'COMPLETED';
  const inProgress = task.status === 'IN_PROGRESS';
  const goal = task.goalId ? data.goals.find((g) => g.id === task.goalId) : undefined;

  const remove = async () => {
    if (await confirm({ title: 'Delete this task?', body: `“${task.title}” and its planning history will be removed.`, confirmLabel: 'Delete task', danger: true })) {
      await actions.deleteTask(task.id);
      toast('Task deleted');
    }
  };
  const move = async (d: string) => { await actions.moveTask(task.id, d); toast(`Moved to ${relativeDayLabel(d).toLowerCase()}`); };

  return (
    <div
      draggable={draggable}
      onDragStart={(e) => { e.dataTransfer.setData('text/orbita-task', task.id); e.dataTransfer.effectAllowed = 'move'; }}
      className={cn('group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-2/70',
        draggable && 'cursor-grab active:cursor-grabbing', inProgress && 'bg-primary-soft/40')}>
      <div className="pt-0.5"><CheckCircle checked={done} onChange={() => actions.toggleTask(task.id)} label={done ? `Reopen ${task.title}` : `Complete ${task.title}`} /></div>
      <button type="button" onClick={() => openTask({ task })} className="min-w-0 flex-1 text-left">
        <div className="flex items-center gap-1.5">
          {plan?.isMainFocus && <Star className="size-3.5 shrink-0 fill-primary text-primary" aria-label="Main focus" />}
          <span className={cn('truncate text-sm font-medium', done && 'text-muted line-through decoration-muted/60')}>{task.title}</span>
        </div>
        {!compact && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <CategoryBadge id={task.category} />
            {task.priority !== 'LOW' && <PriorityBadge p={task.priority} />}
            {inProgress && <span className="font-medium text-primary">In progress</span>}
            {plan?.startTime && <span className="tabular-nums">{f.time(plan.startTime)}</span>}
            {task.estimatedDuration ? <span className="inline-flex items-center gap-1"><Clock className="size-3" />{formatDuration(task.estimatedDuration)}</span> : null}
            {showDate && plan && <span className="inline-flex items-center gap-1"><CalendarClock className="size-3" />{relativeDayLabel(plan.date)}</span>}
            {plan?.movedFrom && <span title={`Originally planned for ${plan.movedFrom}`}>· moved from {relativeDayLabel(plan.movedFrom)}</span>}
            {goal && <span className="inline-flex max-w-[180px] items-center gap-1 truncate"><Target className="size-3" />{goal.title}</span>}
          </div>
        )}
      </button>
      <div className="flex items-center opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        {!done && <RescheduleMenu current={plan?.date} onPick={move} onUnschedule={plan ? () => actions.unschedule(task.id) : undefined} />}
        <Dropdown label="Task actions" trigger={(p) => <Button {...p} variant="ghost" size="icon-sm"><MoreHorizontal /></Button>}
          items={[
            { label: 'Edit', icon: <Pencil />, onSelect: () => openTask({ task }) },
            { label: inProgress ? 'Pause' : 'Start', icon: inProgress ? <Pause /> : <Play />, hidden: done, onSelect: () => actions.setTaskStatus(task.id, inProgress ? 'PENDING' : 'IN_PROGRESS') },
            { label: 'Make main focus', icon: <Star />, hidden: !plan || plan.isMainFocus || done, onSelect: () => plan && actions.setMainFocus(plan.date, task.id) },
            { label: 'Remove main focus', icon: <Star />, hidden: !plan?.isMainFocus, onSelect: () => plan && actions.setMainFocus(plan.date, null) },
            { label: 'Reopen', icon: <Undo2 />, hidden: !done, onSelect: () => actions.setTaskStatus(task.id, 'PENDING') },
            'divider',
            { label: 'Delete', icon: <Trash2 />, danger: true, onSelect: remove },
          ]} />
      </div>
    </div>
  );
}
