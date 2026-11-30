import type {
  Activity, DailyReflection, Goal, GoalMilestone, Habit, HabitLog, InboxItem, JournalEntry, PlanItem, Task,
} from '@/types';
import { LocalRepository } from './storage';

/** Single place where storage implementations are chosen. Swap for REST repositories later. */
export const repos = {
  tasks: new LocalRepository<Task>('tasks'),
  planItems: new LocalRepository<PlanItem>('planItems'),
  goals: new LocalRepository<Goal>('goals'),
  milestones: new LocalRepository<GoalMilestone>('milestones'),
  habits: new LocalRepository<Habit>('habits'),
  habitLogs: new LocalRepository<HabitLog>('habitLogs'),
  journal: new LocalRepository<JournalEntry>('journal'),
  reflections: new LocalRepository<DailyReflection>('reflections'),
  activities: new LocalRepository<Activity>('activities'),
  inbox: new LocalRepository<InboxItem>('inbox'),
};
