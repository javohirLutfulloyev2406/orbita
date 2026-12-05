import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Pause, Play, Square, Star } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, Input, Segmented, Select, Textarea } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Overlay';
import { CategorySelect, PriorityPicker } from '@/components/shared/pickers';
import { TimeSessionHistoryList } from '@/components/shared/TimeSessionHistoryList';
import { TASK_STATUS_LABEL, TIME_BLOCKS } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useTimeTracking } from '@/store/TimeTrackingProvider';
import { useUI } from '@/app/providers/UIProvider';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { tTaskStatus, tTimeBlockLabel } from '@/i18n/labels';
import type { TaskFormOpts } from '@/app/providers/formsContext';
import type { TaskStatus, TimeBlock } from '@/types';
import { activePlanByTask } from '@/utils/metrics';
import { startOfWeek, today } from '@/utils/date';
import { formatClock, formatTrackedDuration } from '@/utils/timeTracking';
import { cn } from '@/utils/cn';

const DURATIONS = [10, 15, 30, 45, 60, 90, 120, 180];

export function TaskForm({ task, date, weekStart, focus, prefill, onSaved, onClose }: TaskFormOpts & { onClose: () => void }) {
  const { data, actions } = useData();
  const { settings } = useSettings();
  const { toast } = useUI();
  const { t } = useTranslation();
  const fmt = useFormat();
  const timer = useTimeTracking();
  const plan = task ? activePlanByTask(data.planItems).get(task.id) : undefined;
  const isTracking = !!task && timer.active?.taskId === task.id;
  const trackedTotal = task ? timer.summary?.taskTotals.find((row) => row.taskId === task.id)?.seconds ?? 0 : 0;
  const trackedDuration = (seconds: number) => formatTrackedDuration(seconds, t('common.date.hourUnit'), t('common.date.minuteUnit'));

  const toggleTimer = async () => {
    if (!task) return;
    try {
      if (isTracking) await (timer.active?.status === 'RUNNING' ? timer.pause() : timer.resume());
      else await timer.start(task.id);
    } catch (error) { toast(error instanceof Error ? error.message : t('timeTracking.actionFailed')); }
  };
  const stopTimer = async () => {
    try { await timer.stop(); } catch (error) { toast(error instanceof Error ? error.message : t('timeTracking.actionFailed')); }
  };

  const [title, setTitle] = useState(task?.title ?? prefill?.title ?? '');
  const [description, setDescription] = useState(task?.description ?? prefill?.description ?? '');
  const [category, setCategory] = useState(task?.category ?? prefill?.category ?? settings.defaultCategory);
  const [priority, setPriority] = useState(task?.priority ?? prefill?.priority ?? 'MEDIUM');
  const [timeBlock, setTimeBlock] = useState<TimeBlock>(task?.timeBlock ?? prefill?.timeBlock ?? settings.defaultTimeBlock);
  const [duration, setDuration] = useState<number | null>(task ? task.estimatedDuration : prefill?.estimatedDuration ?? settings.defaultDuration);
  const [planDate, setPlanDate] = useState<string>(task ? plan?.date ?? '' : date === undefined ? today() : date ?? '');
  const [startTime, setStartTime] = useState(plan?.startTime ?? '');
  const [isFocus, setIsFocus] = useState(task ? !!plan?.isMainFocus : !!focus);
  const [goalId, setGoalId] = useState(task?.goalId ?? prefill?.goalId ?? '');
  const [status, setStatus] = useState<TaskStatus>(task?.status ?? 'PENDING');
  const [keepWeek, setKeepWeek] = useState<boolean>(!!(task?.weekStart ?? weekStart));
  const [error, setError] = useState('');
  // Set once the Task row itself is created. If scheduling then fails, the
  // form stays open and the user can retry — without this, retrying would
  // call createTask again and leave a duplicate Task behind, since the first
  // one already landed server-side. Scheduling itself re-checks for an
  // existing plan item before creating one, so it's already retry-safe.
  const [createdTaskId, setCreatedTaskId] = useState<string | null>(null);
  // Synchronous guard against a double-click/double-Enter firing submit twice
  // before the first call's await resolves — a ref because React state
  // updates aren't visible to a second call still in the same event-loop turn.
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  const ws = task?.weekStart ?? weekStart ?? startOfWeek(today(), settings.weekStartsOn);
  const goals = useMemo(() => data.goals.filter((g) => g.status !== 'CANCELLED' && g.status !== 'COMPLETED'), [data.goals]);
  const existingFocus = planDate
    ? data.planItems.find((p) => p.date === planDate && p.state === 'ACTIVE' && p.isMainFocus && p.taskId !== task?.id)
    : undefined;
  const existingFocusTitle = existingFocus ? data.tasks.find((t) => t.id === existingFocus.taskId)?.title : undefined;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) { setError(t('pages.tasks.form.titleRequired')); return; }
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const input = {
        title, description, category, priority, timeBlock, estimatedDuration: duration,
        goalId: goalId || null, dueDate: task?.dueDate ?? null,
        weekStart: !planDate && keepWeek ? ws : planDate ? task?.weekStart ?? weekStart ?? null : null,
      };
      const opts = { startTime: startTime || null, isMainFocus: isFocus };
      if (!task) {
        let id = createdTaskId;
        if (!id) {
          const created = await actions.createTask(input);
          id = created.id;
          setCreatedTaskId(id);
        } else {
          // Retrying after the task was already created but scheduling then
          // failed: push whatever the user may have edited in the meantime
          // (title, category, etc.) instead of silently discarding it — only
          // the scheduling step below is known to still need doing, but the
          // task's own fields must stay in sync with what's on screen.
          await actions.updateTask(id, input);
        }
        if (planDate) await actions.schedule(id, planDate, opts);
        toast(planDate ? t('pages.tasks.form.taskAddedTo', { date: fmt.short(planDate) }) : t('pages.tasks.form.taskAdded'));
      } else {
        await actions.updateTask(task.id, input);
        if (status !== task.status) await actions.setTaskStatus(task.id, status);
        if (planDate) await actions.schedule(task.id, planDate, opts);
        else if (plan) await actions.unschedule(task.id);
        toast(t('pages.tasks.form.taskSaved'));
      }
      onSaved?.();
      onClose();
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={task ? t('pages.tasks.form.editTitle') : t('pages.tasks.form.newTitle')}
      footer={<>
        <Button variant="secondary" onClick={onClose}>{t('common.actions.cancel')}</Button>
        <Button type="submit" form="task-form" disabled={submitting}>{task ? t('pages.tasks.form.saveTask') : t('pages.tasks.form.addTask')}</Button>
      </>}>
      <form id="task-form" onSubmit={submit} className="space-y-4">
        <div>
          <Input data-autofocus aria-label={t('pages.tasks.form.titleAriaLabel')} placeholder={t('pages.tasks.form.titlePlaceholder')} value={title}
            onChange={(e) => { setTitle(e.target.value); setError(''); }} className="h-12 text-base font-medium" />
          {error && <p className="mt-1 text-xs text-danger">{error}</p>}
        </div>
        <Textarea aria-label={t('pages.tasks.form.descriptionAriaLabel')} placeholder={t('pages.tasks.form.descriptionPlaceholder')} value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-[64px]" />

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('pages.tasks.categoryLabel')} htmlFor="t-cat"><CategorySelect id="t-cat" value={category} onChange={setCategory} /></Field>
          <Field label={t('pages.tasks.priorityLabel')}><PriorityPicker value={priority} onChange={setPriority} /></Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label={t('pages.tasks.form.plannedFor')} htmlFor="t-date" className="sm:col-span-1">
            <Input id="t-date" type="date" value={planDate} onChange={(e) => setPlanDate(e.target.value)} />
          </Field>
          <Field label={t('pages.tasks.form.startTime')} htmlFor="t-time">
            <Input id="t-time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} disabled={!planDate} />
          </Field>
          <Field label={t('pages.tasks.form.estimatedTime')} htmlFor="t-dur">
            <Select id="t-dur" value={duration ?? ''} onChange={(e) => setDuration(e.target.value ? Number(e.target.value) : null)}>
              <option value="">{t('pages.tasks.form.noEstimate')}</option>
              {DURATIONS.map((d) => <option key={d} value={d}>{d < 60 ? `${d} ${t('common.date.minuteUnit')}` : `${d / 60} ${t('common.date.hourUnit')}`}</option>)}
            </Select>
          </Field>
        </div>
        {!planDate && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-[rgb(var(--primary))]" checked={keepWeek} onChange={(e) => setKeepWeek(e.target.checked)} />
            {t('pages.tasks.form.keepOnWeeklyList', { date: fmt.short(ws) })}
          </label>
        )}

        <Field label={t('pages.tasks.form.timeOfDay')}>
          <Segmented value={timeBlock} onChange={setTimeBlock} className="w-full" options={TIME_BLOCKS.map((b) => ({ value: b.id, label: tTimeBlockLabel(t, b.id) }))} />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('pages.tasks.form.supportsGoal')} htmlFor="t-goal">
            <Select id="t-goal" value={goalId} onChange={(e) => setGoalId(e.target.value)}>
              <option value="">{t('pages.tasks.form.noGoal')}</option>
              {goals.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
            </Select>
          </Field>
          {task && (
            <Field label={t('pages.tasks.form.statusLabel')} htmlFor="t-status">
              <Select id="t-status" value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
                {(Object.keys(TASK_STATUS_LABEL) as TaskStatus[]).map((s) => <option key={s} value={s}>{tTaskStatus(t, s)}</option>)}
              </Select>
            </Field>
          )}
        </div>

        {task && (
          <div className="rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">{t('timeTracking.trackTime')}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {isTracking
                    ? (timer.active?.status === 'RUNNING' ? t('timeTracking.running') : t('timeTracking.paused'))
                    : t('timeTracking.totalSuffix', { duration: trackedDuration(trackedTotal) })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isTracking && <output className="font-mono text-base font-semibold tabular-nums" aria-live="off">{formatClock(timer.elapsedSeconds)}</output>}
                {task.status !== 'COMPLETED' && (isTracking ? (
                  <>
                    <Button type="button" size="sm" variant="secondary" disabled={timer.busy} onClick={() => void toggleTimer()}>
                      {timer.active?.status === 'RUNNING' ? <><Pause />{t('timeTracking.pause')}</> : <><Play />{t('timeTracking.resume')}</>}
                    </Button>
                    <Button type="button" size="sm" variant="ghost" disabled={timer.busy} onClick={() => void stopTimer()}><Square />{t('timeTracking.stop')}</Button>
                  </>
                ) : (
                  <Button type="button" size="sm" disabled={timer.busy} onClick={() => void toggleTimer()}><Play />{t('timeTracking.start')}</Button>
                ))}
              </div>
            </div>
            <div className="mt-3 border-t border-line pt-3">
              <TimeSessionHistoryList taskId={task.id} />
            </div>
          </div>
        )}

        <button type="button" disabled={!planDate} onClick={() => setIsFocus((v) => !v)}
          className={cn('flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-colors disabled:opacity-50',
            isFocus ? 'border-primary bg-primary-soft/60' : 'border-line hover:bg-surface-2')}>
          <Star className={cn('size-5', isFocus ? 'fill-primary text-primary' : 'text-muted')} />
          <span className="flex-1">
            <span className="block text-sm font-medium">{t('pages.tasks.form.makeMainFocus')}</span>
            <span className="block text-xs text-muted">
              {!planDate ? t('pages.tasks.form.focusHintNoDate')
                : existingFocusTitle && isFocus ? t('pages.tasks.form.focusHintReplaces', { title: existingFocusTitle })
                : t('pages.tasks.form.focusHintDefault')}
            </span>
          </span>
        </button>
      </form>
    </Modal>
  );
}
