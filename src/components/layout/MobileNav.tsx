import { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, BookOpen, CalendarRange, Home, Inbox, ListChecks, MoreHorizontal, Plus, Repeat, Settings, Sparkles, Sun, Target, X, Zap, PenLine, CheckSquare } from 'lucide-react';
import { useForms } from '@/app/providers/formsContext';
import { useData } from '@/store/DataProvider';
import { useTranslation } from '@/i18n/useTranslation';
import { tNav } from '@/i18n/labels';
import { cn } from '@/utils/cn';

const MAIN = [
  { to: '/', id: 'dashboard', icon: Home, exact: true },
  { to: '/my-day', id: 'myDay', icon: Sun },
  { to: '/planning/daily', id: 'planning', icon: CalendarRange, match: '/planning' },
  { to: '/journal', id: 'journal', icon: BookOpen },
];
const MORE = [
  { to: '/goals', id: 'goals', icon: Target },
  { to: '/habits', id: 'habits', icon: Repeat },
  { to: '/tasks', id: 'allTasks', icon: ListChecks },
  { to: '/activities', id: 'activities', icon: Sparkles },
  { to: '/inbox', id: 'inbox', icon: Inbox },
  { to: '/analytics', id: 'analytics', icon: BarChart3 },
  { to: '/settings', id: 'settings', icon: Settings },
];

/** Designed for thumbs: 4 destinations, a "More" sheet, and a floating add button. */
export function MobileNav() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const { data } = useData();
  const forms = useForms();
  const { t, tPlural } = useTranslation();
  const [sheet, setSheet] = useState<'more' | 'add' | null>(null);
  const inboxCount = data.inbox.filter((i) => !i.processed).length;
  const moreActive = MORE.some((m) => pathname.startsWith(m.to));

  const addActions = [
    { key: 'task', label: t('layout.mobileNav.quickActions.task'), icon: CheckSquare, fn: () => forms.openTask() },
    { key: 'quickCapture', label: t('layout.mobileNav.quickActions.quickCapture'), icon: Zap, fn: () => forms.openCapture() },
    { key: 'bonusActivity', label: t('layout.mobileNav.quickActions.bonusActivity'), icon: Sparkles, fn: () => forms.openActivity() },
    { key: 'journalEntry', label: t('layout.mobileNav.quickActions.journalEntry'), icon: PenLine, fn: () => forms.openJournal() },
    { key: 'goal', label: t('layout.mobileNav.quickActions.goal'), icon: Target, fn: () => forms.openGoal() },
    { key: 'logHabits', label: t('layout.mobileNav.quickActions.logHabits'), icon: Repeat, fn: () => nav('/habits') },
  ];

  return (
    <>
      <button aria-label={t('layout.mobileNav.addAriaLabel')} onClick={() => setSheet('add')}
        className="fixed bottom-[calc(76px+env(safe-area-inset-bottom,0px))] right-4 z-30 grid size-14 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary-deep text-white shadow-pop lg:hidden">
        <Plus className="size-6" />
      </button>
      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md lg:hidden">
        <div className="mx-auto grid h-16 max-w-md grid-cols-5">
          {MAIN.map((m) => {
            const active = m.exact ? pathname === m.to : pathname.startsWith(m.match ?? m.to);
            return (
              <NavLink key={m.to} to={m.to} className={cn('flex flex-col items-center justify-center gap-1 text-[11px] font-medium', active ? 'text-primary' : 'text-muted')}>
                <m.icon className={cn('size-[22px]', active && 'stroke-[2.4]')} />{tNav(t, m.id)}
              </NavLink>
            );
          })}
          <button onClick={() => setSheet('more')} className={cn('relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium', moreActive ? 'text-primary' : 'text-muted')}>
            <MoreHorizontal className="size-[22px]" />{t('layout.mobileNav.more')}
            {inboxCount > 0 && <span className="absolute right-[30%] top-2 size-2 rounded-full bg-primary" />}
          </button>
        </div>
      </nav>

      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="anim-fade absolute inset-0 bg-navy/50" onClick={() => setSheet(null)} />
          <div className="anim-up safe-bottom absolute inset-x-0 bottom-0 rounded-t-3xl bg-surface p-5 pb-6">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-base font-semibold">{sheet === 'more' ? t('layout.mobileNav.more') : t('layout.mobileNav.addSomething')}</p>
              <button aria-label={t('layout.mobileNav.closeAriaLabel')} onClick={() => setSheet(null)} className="grid size-8 place-items-center rounded-lg hover:bg-surface-2"><X className="size-4" /></button>
            </div>
            {sheet === 'more' ? (
              <div className="grid grid-cols-3 gap-2">
                {MORE.map((m) => (
                  <button key={m.to} onClick={() => { setSheet(null); nav(m.to); }}
                    className={cn('flex flex-col items-center gap-2 rounded-2xl bg-surface-2 px-2 py-4 text-xs font-medium', pathname.startsWith(m.to) && 'ring-2 ring-primary')}>
                    <m.icon className="size-5 text-primary" />{tNav(t, m.id)}
                    {m.to === '/inbox' && inboxCount > 0 && <span className="-mt-1 text-[10px] text-muted">{tPlural('layout.mobileNav.newBadge', inboxCount)}</span>}
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                {addActions.map((a) => (
                  <button key={a.key} onClick={() => { setSheet(null); a.fn(); }} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-4 py-3.5 text-left text-sm font-medium">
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
