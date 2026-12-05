import { CalendarClock, Clock, Clock3, MoreHorizontal, Pause, Pencil, Play, Square, Star, Target, Trash2, Undo2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CheckCircle } from '@/components/ui/Misc';
import { Dropdown } from '@/components/ui/Dropdown';
import { CategoryBadge, PriorityBadge } from './pickers';
import { RescheduleMenu } from './RescheduleMenu';
import { useData } from '@/store/DataProvider';
import { useForms } from '@/app/providers/formsContext';
import { useUI } from '@/app/providers/UIProvider';
import { useFormat } from '@/hooks/useFormat';
import { useTimeTracking } from '@/store/TimeTrackingProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { tTaskStatus } from '@/i18n/labels';
import type { PlanItem, Task } from '@/types';
import { formatClock, formatTrackedDuration } from '@/utils/timeTracking';
import { cn } from '@/utils/cn';

export function TaskItem({ task, plan, showDate, compact, draggable }: {
  task: Task; plan?: PlanItem; showDate?: boolean; compact?: boolean; draggable?: boolean;
}) {
  const { data, actions } = useData();
  const { openTask } = useForms();
  const { confirm, toast } = useUI();
  const f = useFormat();
  const timer = useTimeTracking();
  const { t } = useTranslation();
  const done = task.status === 'COMPLETED';
  const inProgress = task.status === 'IN_PROGRESS';
  const goal = task.goalId ? data.goals.find((g) => g.id === task.goalId) : undefined;
  const isTracking = timer.active?.taskId === task.id;
  const trackedTotal = timer.summary?.taskTotals.find((row) => row.taskId === task.id)?.seconds ?? 0;
  const trackedDuration = (seconds: number) => formatTrackedDuration(seconds, t('common.date.hourUnit'), t('common.date.minuteUnit'));

  const toggleTimer = async () => {
    try {
      if (isTracking) await (timer.active?.status === 'RUNNING' ? timer.pause() : timer.resume());
      else await timer.start(task.id);
    } catch (error) { toast(error instanceof Error ? error.message : t('timeTracking.actionFailed')); }
  };
  const stopTimer = async () => {
    try { await timer.stop(); } catch (error) { toast(error instanceof Error ? error.message : t('timeTracking.actionFailed')); }
  };

  const remove = async () => {
    if (await confirm({
      title: t('layout.taskItem.deleteConfirmTitle'),
      body: t('layout.taskItem.deleteConfirmBody', { title: task.title }),
      confirmLabel: t('layout.taskItem.deleteConfirmLabel'),
      danger: true,
    })) {
      await actions.deleteTask(task.id);
      toast(t('layout.taskItem.deletedToast'));
    }
  };
  const move = async (d: string) => { await actions.moveTask(task.id, d); toast(t('layout.taskItem.movedToast', { day: f.relativeDay(d).toLowerCase() })); };

  return (
    <div
      draggable={draggable}
      onDragStart={(e) => { e.dataTransfer.setData('text/orbita-task', task.id); e.dataTransfer.effectAllowed = 'move'; }}
      className={cn('group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-2/70',
        draggable && 'cursor-grab active:cursor-grabbing', inProgress && 'bg-primary-soft/40')}>
      <div className="pt-0.5"><CheckCircle checked={done} onChange={() => actions.toggleTask(task.id)} label={done ? t('layout.taskItem.reopen', { title: task.title }) : t('layout.taskItem.complete', { title: task.title })} /></div>
      <button type="button" onClick={() => openTask({ task })} className="min-w-0 flex-1 text-left">
        <div className="flex items-center gap-1.5">
          {plan?.isMainFocus && <Star className="size-3.5 shrink-0 fill-primary text-primary" aria-label={t('layout.taskItem.mainFocusAriaLabel')} />}
          <span className={cn('truncate text-sm font-medium', done && 'text-muted line-through decoration-muted/60')}>{task.title}</span>
        </div>
        {!compact && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
            <CategoryBadge id={task.category} />
            {task.priority !== 'LOW' && <PriorityBadge p={task.priority} />}
            {inProgress && <span className="font-medium text-primary">{tTaskStatus(t, 'IN_PROGRESS')}</span>}
            {plan?.startTime && <span className="tabular-nums">{f.time(plan.startTime)}</span>}
            {task.estimatedDuration ? <span className="inline-flex items-center gap-1"><Clock className="size-3" />{f.duration(task.estimatedDuration)}</span> : null}
            {showDate && plan && <span className="inline-flex items-center gap-1"><CalendarClock className="size-3" />{f.relativeDay(plan.date)}</span>}
            {plan?.movedFrom && <span title={t('layout.taskItem.movedFromTitle', { date: plan.movedFrom })}>{t('layout.taskItem.movedFrom', { date: f.relativeDay(plan.movedFrom) })}</span>}
            {goal && <span className="inline-flex max-w-[180px] items-center gap-1 truncate"><Target className="size-3" />{goal.title}</span>}
            {isTracking ? (
              <span className="inline-flex items-center gap-1 font-mono tabular-nums text-primary"><Clock3 className="size-3" />{formatClock(timer.elapsedSeconds)}</span>
            ) : trackedTotal > 0 ? (
              <span className="inline-flex items-center gap-1"><Clock3 className="size-3" />{trackedDuration(trackedTotal)}</span>
            ) : null}
          </div>
        )}
      </button>
      <div className="flex items-center opacity-100 transition-opacity sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100">
        {!done && (isTracking ? (
          <>
            <Button variant="ghost" size="icon-sm" aria-label={timer.active?.status === 'RUNNING' ? t('timeTracking.pause') : t('timeTracking.resume')} disabled={timer.busy} onClick={() => void toggleTimer()}>
              {timer.active?.status === 'RUNNING' ? <Pause /> : <Play />}
            </Button>
            <Button variant="ghost" size="icon-sm" aria-label={t('timeTracking.stop')} disabled={timer.busy} onClick={() => void stopTimer()}><Square /></Button>
          </>
        ) : (
          <Button variant="ghost" size="icon-sm" aria-label={t('timeTracking.startTimerAria', { title: task.title })} disabled={timer.busy} onClick={() => void toggleTimer()}><Play /></Button>
        ))}
        {!done && <RescheduleMenu current={plan?.date} onPick={move} onUnschedule={plan ? () => actions.unschedule(task.id) : undefined} />}
        <Dropdown label={t('layout.taskItem.actionsAriaLabel')} trigger={(p) => <Button {...p} variant="ghost" size="icon-sm"><MoreHorizontal /></Button>}
          items={[
            { label: t('common.actions.edit'), icon: <Pencil />, onSelect: () => openTask({ task }) },
            { label: inProgress ? t('layout.taskItem.actions.pause') : t('layout.taskItem.actions.start'), icon: inProgress ? <Pause /> : <Play />, hidden: done, onSelect: () => actions.setTaskStatus(task.id, inProgress ? 'PENDING' : 'IN_PROGRESS') },
            { label: t('layout.taskItem.actions.makeMainFocus'), icon: <Star />, hidden: !plan || plan.isMainFocus || done, onSelect: () => plan && actions.setMainFocus(plan.date, task.id) },
            { label: t('layout.taskItem.actions.removeMainFocus'), icon: <Star />, hidden: !plan?.isMainFocus, onSelect: () => plan && actions.setMainFocus(plan.date, null) },
            { label: t('layout.taskItem.actions.reopen'), icon: <Undo2 />, hidden: !done, onSelect: () => actions.setTaskStatus(task.id, 'PENDING') },
            'divider',
            { label: t('common.actions.delete'), icon: <Trash2 />, danger: true, onSelect: remove },
          ]} />
      </div>
    </div>
  );
}
