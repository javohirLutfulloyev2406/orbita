import type {
  Activity, DailyReflection, Goal, GoalMilestone, Habit, HabitLog, InboxItem, JournalEntry, PlanItem, Task,
} from '@/types';
import { RestRepository } from './storage';

/**
 * Single place where storage implementations are chosen. Business data now
 * persists to the Spring Boot API (backend/) instead of localStorage — see
 * RestRepository in ./storage.ts. LocalRepository is still exported from
 * there and fully functional; nothing currently wires it up by default.
 */
export const repos = {
  tasks: new RestRepository<Task>('tasks'),
  planItems: new RestRepository<PlanItem>('plan-items'),
  goals: new RestRepository<Goal>('goals'),
  milestones: new RestRepository<GoalMilestone>('milestones'),
  habits: new RestRepository<Habit>('habits'),
  habitLogs: new RestRepository<HabitLog>('habit-logs'),
  journal: new RestRepository<JournalEntry>('journal'),
  reflections: new RestRepository<DailyReflection>('reflections'),
  activities: new RestRepository<Activity>('activities'),
  inbox: new RestRepository<InboxItem>('inbox'),
};
