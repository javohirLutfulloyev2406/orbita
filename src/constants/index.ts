import type { CategoryId, GoalStatus, InboxType, Mood, Priority, TaskStatus, TimeBlock, UserSettings } from '@/types';

export interface CategoryMeta { id: CategoryId; label: string; color: string }

/** Life areas as categories inside one unified system. */
export const CATEGORIES: CategoryMeta[] = [
  { id: 'work', label: 'Work', color: '#7653E8' },
  { id: 'study', label: 'Study', color: '#3B82F6' },
  { id: 'development', label: 'Development', color: '#A855F7' },
  { id: 'health', label: 'Health', color: '#25B981' },
  { id: 'finance', label: 'Finance', color: '#E0A020' },
  { id: 'family', label: 'Family', color: '#EF6A8A' },
  { id: 'social', label: 'Social', color: '#06B6D4' },
  { id: 'personal', label: 'Personal', color: '#8B8AA6' },
  { id: 'interests', label: 'Interests', color: '#F97316' },
  { id: 'other', label: 'Other', color: '#94A3B8' },
];
export const categoryMeta = (id: CategoryId): CategoryMeta =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];

export const PRIORITIES: { id: Priority; label: string }[] = [
  { id: 'HIGH', label: 'High' },
  { id: 'MEDIUM', label: 'Medium' },
  { id: 'LOW', label: 'Low' },
];
export const PRIORITY_RANK: Record<Priority, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };

export const TIME_BLOCKS: { id: TimeBlock; label: string; hint: string }[] = [
  { id: 'MORNING', label: 'Morning', hint: 'Before 12:00' },
  { id: 'AFTERNOON', label: 'Afternoon', hint: '12:00–18:00' },
  { id: 'EVENING', label: 'Evening', hint: 'After 18:00' },
  { id: 'ANYTIME', label: 'Anytime', hint: 'Flexible' },
];
export const timeBlockLabel = (t: TimeBlock) => TIME_BLOCKS.find((b) => b.id === t)?.label ?? t;

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  PENDING: 'To do', IN_PROGRESS: 'In progress', COMPLETED: 'Completed',
  CANCELLED: 'Cancelled', DEFERRED: 'Deferred', ARCHIVED: 'Archived',
};

export const GOAL_STATUSES: { id: GoalStatus; label: string }[] = [
  { id: 'NOT_STARTED', label: 'Not started' },
  { id: 'IN_PROGRESS', label: 'In progress' },
  { id: 'COMPLETED', label: 'Completed' },
  { id: 'ON_HOLD', label: 'On hold' },
  { id: 'CANCELLED', label: 'Cancelled' },
];
export const goalStatusLabel = (s: GoalStatus) => GOAL_STATUSES.find((g) => g.id === s)?.label ?? s;

export const MOODS: { id: Mood; emoji: string; label: string }[] = [
  { id: 'great', emoji: '😄', label: 'Great' },
  { id: 'good', emoji: '🙂', label: 'Good' },
  { id: 'okay', emoji: '😐', label: 'Okay' },
  { id: 'low', emoji: '😕', label: 'Low' },
  { id: 'rough', emoji: '😣', label: 'Rough' },
];
export const moodMeta = (m: Mood) => MOODS.find((x) => x.id === m) ?? MOODS[2];

export const INBOX_TYPES: { id: InboxType; label: string }[] = [
  { id: 'TASK_IDEA', label: 'Task idea' },
  { id: 'THOUGHT', label: 'Thought' },
  { id: 'IDEA', label: 'Idea' },
  { id: 'REMINDER', label: 'To remember' },
  { id: 'PROJECT', label: 'Future project' },
];

export const HABIT_ICONS = ['🏃', '📖', '💧', '🗣️', '⏰', '🧘', '🥗', '😴', '✍️', '💪', '🎸', '🧠', '🚶', '💰', '📵', '🌱'];

export const DEFAULT_SETTINGS: UserSettings = {
  displayName: '',
  theme: 'system',
  language: 'en',
  weekStartsOn: 1,
  dateFormat: 'DD.MM.YYYY',
  timeFormat: '24h',
  notificationPreferences: { morningPrompt: true, eveningReflection: true, overdueReminders: true, habitReminders: true },
  defaultTimeBlock: 'ANYTIME',
  defaultCategory: 'personal',
  defaultDuration: 30,
  eveningStartsAt: 18,
};

export const STORAGE_PREFIX = 'orbita:v1:';
export const SETTINGS_KEY = 'orbita:settings';
export const SEEDED_KEY = 'orbita:seeded';
export const SCHEMA_VERSION = 1;
