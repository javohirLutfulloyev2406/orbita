import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface MenuItem {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  danger?: boolean;
  hidden?: boolean;
}

export function Dropdown({ trigger, items, align = 'end', children, panelClassName, label }: {
  trigger: (props: { onClick: () => void; 'aria-expanded': boolean; 'aria-haspopup': 'menu'; 'aria-label'?: string }) => ReactNode;
  items?: (MenuItem | 'divider')[];
  align?: 'start' | 'end';
  children?: (close: () => void) => ReactNode;
  panelClassName?: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div ref={ref} className="relative">
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-expanded': open, 'aria-haspopup': 'menu', 'aria-label': label })}
      {open && (
        <div role="menu"
          className={cn('anim-pop absolute z-40 mt-1.5 min-w-[200px] overflow-hidden rounded-xl border border-line bg-surface p-1 shadow-pop',
            align === 'end' ? 'right-0' : 'left-0', panelClassName)}>
          {children
            ? children(close)
            : items?.map((it, i) =>
                it === 'divider' ? <div key={i} className="my-1 h-px bg-line" /> : it.hidden ? null : (
                  <button key={it.label} role="menuitem" type="button"
                    onClick={() => { close(); it.onSelect(); }}
                    className={cn('flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-surface-2 [&_svg]:size-4 [&_svg]:text-muted',
                      it.danger && 'text-danger [&_svg]:text-danger')}>
                    {it.icon}{it.label}
                  </button>
                ),
              )}
        </div>
      )}
    </div>
  );
}
