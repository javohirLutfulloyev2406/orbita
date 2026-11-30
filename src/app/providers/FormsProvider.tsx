import { useMemo, useState, type ReactNode } from 'react';
import { TaskForm } from '@/features/tasks/TaskForm';
import { GoalForm } from '@/features/goals/GoalForm';
import { HabitForm } from '@/features/habits/HabitForm';
import { JournalForm } from '@/features/journal/JournalForm';
import { ReflectionForm } from '@/features/journal/ReflectionForm';
import { ActivityForm } from '@/features/activities/ActivityForm';
import { CaptureForm } from '@/features/inbox/CaptureForm';
import type { Habit, ISODate } from '@/types';
import { FormsContext, type ActivityFormOpts, type FormsApi, type GoalFormOpts, type JournalFormOpts, type TaskFormOpts } from './formsContext';

type Open =
  | { kind: 'task'; o: TaskFormOpts } | { kind: 'goal'; o: GoalFormOpts } | { kind: 'habit'; o: { habit?: Habit } }
  | { kind: 'journal'; o: JournalFormOpts } | { kind: 'reflection'; o: { date?: ISODate } }
  | { kind: 'activity'; o: ActivityFormOpts } | { kind: 'capture' } | null;

/** Hosts every create/edit form once, so any button anywhere can open one. */
export function FormsProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open>(null);
  const [key, setKey] = useState(0);
  const api = useMemo<FormsApi>(() => {
    const show = (v: Open) => { setKey((k) => k + 1); setOpen(v); };
    return {
      openTask: (o = {}) => show({ kind: 'task', o }),
      openGoal: (o = {}) => show({ kind: 'goal', o }),
      openHabit: (o = {}) => show({ kind: 'habit', o }),
      openJournal: (o = {}) => show({ kind: 'journal', o }),
      openReflection: (o = {}) => show({ kind: 'reflection', o }),
      openActivity: (o = {}) => show({ kind: 'activity', o }),
      openCapture: () => show({ kind: 'capture' }),
    };
  }, []);
  const close = () => setOpen(null);
  return (
    <FormsContext.Provider value={api}>
      {children}
      {open?.kind === 'task' && <TaskForm key={key} {...open.o} onClose={close} />}
      {open?.kind === 'goal' && <GoalForm key={key} {...open.o} onClose={close} />}
      {open?.kind === 'habit' && <HabitForm key={key} {...open.o} onClose={close} />}
      {open?.kind === 'journal' && <JournalForm key={key} {...open.o} onClose={close} />}
      {open?.kind === 'reflection' && <ReflectionForm key={key} {...open.o} onClose={close} />}
      {open?.kind === 'activity' && <ActivityForm key={key} {...open.o} onClose={close} />}
      {open?.kind === 'capture' && <CaptureForm key={key} onClose={close} />}
    </FormsContext.Provider>
  );
}
