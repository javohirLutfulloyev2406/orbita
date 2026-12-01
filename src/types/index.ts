/** ISO calendar date in local time, e.g. "2026-11-30" */
export type ISODate = string;
/** ISO timestamp, e.g. "2026-11-30T08:15:00.000Z" */
export type ISODateTime = string;

export type CategoryId =
  | 'work' | 'study' | 'personal' | 'health' | 'finance'
  | 'family' | 'development' | 'social' | 'interests' | 'other';

export type Priority = 'HIGH' | 'MEDIUM' | 'LOW';
export type TimeBlock = 'MORNING' | 'AFTERNOON' | 'EVENING' | 'ANYTIME';

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'DEFERRED' | 'ARCHIVED';

/** Base entity — every persisted record has these. */
export interface Entity {
  id: string;
  createdAt: ISODateTime;
}

/** A task is *what* needs doing. Where/when it sits in a day is a PlanItem. */
export interface Task extends Entity {
  title: string;
  description: string;
  category: CategoryId;
  priority: Priority;
  status: TaskStatus;
  dueDate: ISODate | null;
  /** minutes */
  estimatedDuration: number | null;
  timeBlock: TimeBlock;
  /** Mirror of the active PlanItem's isMainFocus flag (PlanItem is the source of truth). */
  isMainFocus: boolean;
  goalId: string | null;
  /** Week (start date) this task belongs to as a weekly task, if any. */
  weekStart: ISODate | null;
  completedAt: ISODateTime | null;
  updatedAt: ISODateTime;
}

export type PlanItemState = 'ACTIVE' | 'MOVED';

/** Placement of a task on a specific day. Moving a task creates a new PlanItem and marks the old one MOVED — history is kept. */
export interface PlanItem extends Entity {
  taskId: string;
  date: ISODate;
  startTime: string | null; // "HH:mm"
  endTime: string | null;
  order: number;
  isMainFocus: boolean;
  state: PlanItemState;
  movedTo: ISODate | null;
  movedFrom: ISODate | null;
}

export type GoalType = 'YEARLY' | 'MONTHLY' | 'WEEKLY';
export type GoalStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'ON_HOLD' | 'CANCELLED';

export interface Goal extends Entity {
  title: string;
  description: string;
  category: CategoryId;
  type: GoalType;
  priority: Priority;
  startDate: ISODate;
  targetDate: ISODate;
  /** Manual progress 0–100. Used when the goal has no milestones. */
  progress: number;
  status: GoalStatus;
  /** Monthly/weekly goals can roll up into a yearly goal. */
  parentGoalId: string | null;
  updatedAt: ISODateTime;
}

export interface GoalMilestone extends Entity {
  goalId: string;
  title: string;
  targetDate: ISODate;
  completed: boolean;
}

export type HabitFrequency = 'DAILY' | 'WEEKLY';

export interface Habit extends Entity {
  title: string;
  description: string;
  category: CategoryId;
  frequency: HabitFrequency;
  /** 7 for daily habits; 1–6 for weekly habits. */
  targetPerWeek: number;
  icon: string; // emoji
  isActive: boolean;
}

export interface HabitLog extends Entity {
  habitId: string;
  date: ISODate;
  completed: boolean;
  completedAt: ISODateTime | null;
}

export type JournalType = 'DAILY' | 'MEMORY';

export interface JournalEntry extends Entity {
  title: string;
  content: string;
  type: JournalType;
  date: ISODate;
  tags: string[];
  category: CategoryId;
  /** Life memories only; compressed data URL kept locally. */
  image: string | null;
  updatedAt: ISODateTime;
}

export type Mood = 'great' | 'good' | 'okay' | 'low' | 'rough';

export interface DailyReflection extends Entity {
  date: ISODate;
  mood: Mood;
  energyLevel: 1 | 2 | 3 | 4 | 5;
  biggestAchievement: string;
  improvement: string;
  lessonLearned: string;
  tomorrowFocus: string;
  updatedAt: ISODateTime;
}

export interface Activity extends Entity {
  title: string;
  description: string;
  category: CategoryId;
  date: ISODate;
  /** minutes, optional */
  duration: number | null;
}

export type InboxType = 'TASK_IDEA' | 'THOUGHT' | 'IDEA' | 'REMINDER' | 'PROJECT';
export type InboxTarget = 'TASK' | 'GOAL' | 'JOURNAL' | 'ACTIVITY';

export interface InboxItem extends Entity {
  title: string;
  description: string;
  type: InboxType;
  processed: boolean;
  processedAs: InboxTarget | null;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type DateFormat = 'DD.MM.YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

export interface NotificationPreferences {
  morningPrompt: boolean;
  eveningReflection: boolean;
  overdueReminders: boolean;
  habitReminders: boolean;
}

export type Language = 'en' | 'ru';

export interface UserSettings {
  displayName: string;
  theme: ThemeMode;
  language: Language;
  weekStartsOn: 0 | 1; // 0 = Sunday, 1 = Monday
  dateFormat: DateFormat;
  timeFormat: '24h' | '12h';
  notificationPreferences: NotificationPreferences;
  defaultTimeBlock: TimeBlock;
  defaultCategory: CategoryId;
  defaultDuration: number;
  eveningStartsAt: number; // hour, e.g. 18
}

export interface OrbitaData {
  tasks: Task[];
  planItems: PlanItem[];
  goals: Goal[];
  milestones: GoalMilestone[];
  habits: Habit[];
  habitLogs: HabitLog[];
  journal: JournalEntry[];
  reflections: DailyReflection[];
  activities: Activity[];
  inbox: InboxItem[];
}

export interface ExportBundle {
  app: 'ORBITA';
  schemaVersion: number;
  exportedAt: ISODateTime;
  data: OrbitaData;
  settings: UserSettings;
}
