import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/utils/cn';

export function Badge({ children, className, color }: { children: ReactNode; className?: string; color?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium', !color && 'bg-surface-2 text-muted', className)}
      style={color ? { backgroundColor: `${color}1F`, color } : undefined}>
      {children}
    </span>
  );
}

export function CheckCircle({ checked, onChange, label, size = 'md', disabled }: {
  checked: boolean; onChange: () => void; label: string; size?: 'sm' | 'md'; disabled?: boolean;
}) {
  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} disabled={disabled}
      onClick={(e) => { e.stopPropagation(); onChange(); }}
      className={cn('grid shrink-0 place-items-center rounded-full border-2 transition-colors',
        size === 'md' ? 'size-[22px]' : 'size-[18px]',
        checked ? 'border-success bg-success text-white' : 'border-line hover:border-primary bg-surface')}>
      {checked && <Check className="anim-check size-3.5" strokeWidth={3} />}
    </button>
  );
}

export function EmptyState({ icon, title, body, action, compact }: {
  icon: ReactNode; title: string; body?: string; action?: ReactNode; compact?: boolean;
}) {
  return (
    <div className={cn('flex flex-col items-center text-center', compact ? 'px-4 py-6' : 'px-6 py-12')}>
      <div className="mb-3 grid size-11 place-items-center rounded-2xl bg-primary-soft text-primary dark:text-[rgb(196,180,255)] [&_svg]:size-5">{icon}</div>
      <p className="text-sm font-semibold">{title}</p>
      {body && <p className="mt-1 max-w-xs text-[13px] text-muted">{body}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-0.5 text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
}
