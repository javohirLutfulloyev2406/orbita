import type { CategoryId, GoalStatus, InboxType, Mood, Priority, TaskStatus, TimeBlock } from '@/types';

/** Translates the enum-backed labels that used to live as static strings in
 * constants/index.ts (CATEGORIES[].label, PRIORITIES[].label, …). The
 * constants arrays keep their ids/colors/icons — only the display label
 * moves here, so existing id/color lookups (categoryMeta, moodMeta, …) don't
 * need to change, only the bit of JSX that actually prints `.label`. `t` is
 * whatever useTranslation() returned. */
type T = (path: string, vars?: Record<string, string | number>) => string;

export const tCategory = (t: T, id: CategoryId) => t(`common.categories.${id}`);
export const tPriority = (t: T, id: Priority) => t(`common.priorities.${id}`);
export const tTaskStatus = (t: T, id: TaskStatus) => t(`common.taskStatus.${id}`);
export const tGoalStatus = (t: T, id: GoalStatus) => t(`common.goalStatus.${id}`);
export const tMood = (t: T, id: Mood) => t(`common.moods.${id}`);
export const tInboxType = (t: T, id: InboxType) => t(`common.inboxTypes.${id}`);
export const tTimeBlockLabel = (t: T, id: TimeBlock) => t(`common.timeBlocks.${id}.label`);
export const tTimeBlockHint = (t: T, id: TimeBlock) => t(`common.timeBlocks.${id}.hint`);
export const tNav = (t: T, id: string) => t(`common.nav.${id}`);
