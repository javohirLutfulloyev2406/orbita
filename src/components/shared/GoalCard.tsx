import { CalendarDays } from 'lucide-react';
import { ProgressBar } from '@/components/ui/Progress';
import { Badge } from '@/components/ui/Misc';
import { categoryMeta, goalStatusLabel } from '@/constants';
import type { Goal, GoalMilestone } from '@/types';
import { goalProgress } from '@/utils/metrics';
import { formatShort } from '@/utils/date';
import { cn } from '@/utils/cn';

export function GoalCard({ goal, milestones, onOpen, compact }: { goal: Goal; milestones: GoalMilestone[]; onOpen?: () => void; compact?: boolean }) {
  const p = goalProgress(goal, milestones);
  const cat = categoryMeta(goal.category);
  const ms = milestones.filter((m) => m.goalId === goal.id);
  return (
    <button type="button" onClick={onOpen}
      className={cn('w-full rounded-xl border border-line/70 bg-surface text-left transition-colors hover:border-primary/40', compact ? 'p-3' : 'p-4')}>
      <div className="flex items-start gap-3">
        <span className="mt-1 size-2.5 shrink-0 rounded-full" style={{ background: cat.color }} aria-hidden />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold leading-snug">{goal.title}</p>
            <span className="text-sm font-semibold tabular-nums text-primary dark:text-[rgb(196,180,255)]">{p}%</span>
          </div>
          <ProgressBar value={p} className="mt-2" tone={goal.status === 'COMPLETED' ? 'success' : 'primary'} label={`${goal.title} progress`} />
          {!compact && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-muted">
              <Badge color={cat.color}>{cat.label}</Badge>
              {goal.status !== 'IN_PROGRESS' && <Badge>{goalStatusLabel(goal.status)}</Badge>}
              <span className="inline-flex items-center gap-1"><CalendarDays className="size-3" />{formatShort(goal.targetDate)}</span>
              {ms.length > 0 && <span>{ms.filter((m) => m.completed).length}/{ms.length} milestones</span>}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}
