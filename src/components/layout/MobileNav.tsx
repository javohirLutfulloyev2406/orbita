import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, BookOpen, CalendarRange, Home, Inbox, ListChecks, MoreHorizontal, Plus, Repeat, Settings, Sparkles, Sun, Target, X, Zap, PenLine, CheckSquare } from 'lucide-react';
import { useForms } from '@/app/providers/formsContext';
import { useData } from '@/store/DataProvider';
import { cn } from '@/utils/cn';

const MAIN = [
  { to: '/', label: 'Home', icon: Home, exact: true },
  { to: '/my-day', label: 'My Day', icon: Sun },
  { to: '/planning/daily', label: 'Planning', icon: CalendarRange, match: '/planning' },
  { to: '/journal', label: 'Journal', icon: BookOpen },
];
const MORE = [
  { to: '/goals', label: 'Goals', icon: Target },
  { to: '/habits', label: 'Habits', icon: Repeat },
  { to: '/tasks', label: 'All tasks', icon: ListChecks },
  { to: '/activities', label: 'Activities', icon: Sparkles },
  { to: '/inbox', label: 'Inbox', icon: Inbox },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
];

/** Designed for thumbs: 4 destinations, a "More" sheet, and a floating add button. */
export function MobileNav() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const { data } = useData();
  const forms = useForms();
  const [sheet, setSheet] = useState<'more' | 'add' | null>(null);
  const inboxCount = data.inbox.filter((i) => !i.processed).length;
  const moreActive = MORE.some((m) => pathname.startsWith(m.to));

  return (
    <>
      <button aria-label="Add" onClick={() => setSheet('add')}
        className="fixed bottom-[calc(76px+env(safe-area-inset-bottom,0px))] right-4 z-30 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary-deep text-white shadow-pop lg:hidden">
        <Plus className="size-6" />
      </button>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid h-16 max-w-md grid-cols-5">
          {MAIN.map((m) => {
            const active = m.exact ? pathname === m.to : pathname.startsWith(m.match ?? m.to);
            return (
              <NavLink key={m.to} to={m.to} className={cn('flex flex-col items-center justify-center gap-1 text-[11px] font-medium', active ? 'text-primary' : 'text-muted')}>
                <m.icon className={cn('size-[22px]', active && 'stroke-[2.4]')} />{m.label}
              </NavLink>
            );
          })}
          <button onClick={() => setSheet('more')} className={cn('relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium', moreActive ? 'text-primary' : 'text-muted')}>
            <MoreHorizontal className="size-[22px]" />More
            {inboxCount > 0 && <span className="absolute right-[30%] top-2 size-2 rounded-full bg-primary" />}
          </button>
        </div>
      </nav>

      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="anim-fade absolute inset-0 bg-navy/50" onClick={() => setSheet(null)} />
          <div className="anim-up safe-bottom absolute inset-x-0 bottom-0 rounded-t-3xl bg-surface p-5 pb-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-base font-semibold">{sheet === 'more' ? 'More' : 'Add something'}</p>
              <button aria-label="Close" onClick={() => setSheet(null)} className="grid size-8 place-items-center rounded-lg hover:bg-surface-2"><X className="size-4" /></button>
            </div>
            {sheet === 'more' ? (
              <div className="grid grid-cols-3 gap-2">
                {MORE.map((m) => (
                  <button key={m.to} onClick={() => { setSheet(null); nav(m.to); }}
                    className={cn('flex flex-col items-center gap-2 rounded-2xl bg-surface-2 px-2 py-4 text-xs font-medium', pathname.startsWith(m.to) && 'ring-2 ring-primary')}>
                    <m.icon className="size-5 text-primary" />{m.label}
                    {m.to === '/inbox' && inboxCount > 0 && <span className="-mt-1 text-[10px] text-muted">{inboxCount} new</span>}
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Task', icon: CheckSquare, fn: () => forms.openTask() },
                  { label: 'Quick capture', icon: Zap, fn: () => forms.openCapture() },
                  { label: 'Bonus activity', icon: Sparkles, fn: () => forms.openActivity() },
                  { label: 'Journal entry', icon: PenLine, fn: () => forms.openJournal() },
                  { label: 'Goal', icon: Target, fn: () => forms.openGoal() },
                  { label: 'Log habits', icon: Repeat, fn: () => nav('/habits') },
                ].map((a) => (
                  <button key={a.label} onClick={() => { setSheet(null); a.fn(); }} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3.5 text-left text-sm font-medium">
                    <a.icon className="size-5 text-primary" />{a.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
