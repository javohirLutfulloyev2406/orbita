import { cn } from '@/utils/cn';

export function ProgressBar({ value, className, tone = 'primary', label }: {
  value: number; className?: string; tone?: 'primary' | 'success' | 'warning'; label?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-surface-2', className)}>
      <div className={cn('h-full rounded-full transition-[width] duration-500 ease-out',
        tone === 'primary' && 'bg-gradient-to-r from-primary-deep to-primary',
        tone === 'success' && 'bg-success', tone === 'warning' && 'bg-warning')}
        style={{ width: `${v}%` }} />
    </div>
  );
}

/**
 * ORBITA's signature element: progress drawn as an orbit, with a small body
 * travelling along it to the current percentage.
 */
export function OrbitRing({ value, size = 132, stroke = 8, light = false, children }: {
  value: number; size?: number; stroke?: number; light?: boolean; children?: React.ReactNode;
}) {
  const v = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2 - 6;
  const c = 2 * Math.PI * r;
  const angle = (v / 100) * 2 * Math.PI - Math.PI / 2;
  const cx = size / 2 + r * Math.cos(angle);
  const cy = size / 2 + r * Math.sin(angle);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r + 6 + stroke / 2 - 1} fill="none"
          stroke={light ? 'rgba(255,255,255,0.10)' : 'rgb(var(--line))'} strokeWidth={1} strokeDasharray="2 5" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={light ? 'rgba(255,255,255,0.14)' : 'rgb(var(--surface-2))'} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={light ? '#fff' : 'rgb(var(--primary))'} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 600ms ease-out' }} />
        <circle cx={cx} cy={cy} r={stroke / 2 + 3} fill={light ? '#fff' : 'rgb(var(--primary))'}
          stroke={light ? 'rgb(var(--primary-deep))' : 'rgb(var(--surface))'} strokeWidth={3}
          style={{ transition: 'cx 600ms ease-out, cy 600ms ease-out' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}
