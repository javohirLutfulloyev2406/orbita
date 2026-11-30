import { createContext, useContext } from 'react';
import type { TaskInput } from '@/services/taskService';
import type { GoalInput } from '@/services/goalService';
import type { ActivityInput } from '@/services/activityService';
import type { JournalInput } from '@/services/journalService';
import type { Activity, Goal, GoalType, Habit, ISODate, JournalEntry, JournalType, Task } from '@/types';

export interface TaskFormOpts { task?: Task; date?: ISODate | null; weekStart?: ISODate | null; focus?: boolean; prefill?: Partial<TaskInput>; onSaved?: () => void }
export interface GoalFormOpts { goal?: Goal; type?: GoalType; parentGoalId?: string | null; prefill?: Partial<GoalInput>; onSaved?: () => void }
export interface JournalFormOpts { entry?: JournalEntry; type?: JournalType; date?: ISODate; prefill?: Partial<JournalInput>; onSaved?: () => void }
export interface ActivityFormOpts { activity?: Activity; date?: ISODate; prefill?: Partial<ActivityInput>; onSaved?: () => void }

export interface FormsApi {
  openTask: (o?: TaskFormOpts) => void;
  openGoal: (o?: GoalFormOpts) => void;
  openHabit: (o?: { habit?: Habit }) => void;
  openJournal: (o?: JournalFormOpts) => void;
  openReflection: (o?: { date?: ISODate }) => void;
  openActivity: (o?: ActivityFormOpts) => void;
  openCapture: () => void;
}

export const FormsContext = createContext<FormsApi | null>(null);
export function useForms() {
  const c = useContext(FormsContext);
  if (!c) throw new Error('useForms must be used inside FormsProvider');
  return c;
}
