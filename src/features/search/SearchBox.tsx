import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Inbox, ListChecks, Repeat, Search, Sparkles, Target, X } from 'lucide-react';
import { useData } from '@/store/DataProvider';
import { useForms } from '@/app/providers/formsContext';
import { useTranslation } from '@/i18n/useTranslation';
import { tNav, tTaskStatus } from '@/i18n/labels';
import { useFormat } from '@/hooks/useFormat';
import { cn } from '@/utils/cn';

interface Result { id: string; kind: string; title: string; sub: string; icon: React.ReactNode; go: () => void }

/** Searches all local data. Results only show titles and short matches. */
export function SearchBox({ autoFocus, onDone, className }: { autoFocus?: boolean; onDone?: () => void; className?: string }) {
  const { data } = useData();
  const { openTask } = useForms();
  const { t } = useTranslation();
  const fmt = useFormat();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); inputRef.current?.focus(); setOpen(true); }
    };
    const onDown = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, []);

  const results = useMemo<Result[]>(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const has = (...v: (string | undefined)[]) => v.some((x) => x?.toLowerCase().includes(s));
    const out: Result[] = [];
    data.tasks.filter((x) => has(x.title, x.description)).slice(0, 6).forEach((x) =>
      out.push({ id: x.id, kind: 'Task', title: x.title, sub: x.status === 'COMPLETED' ? tTaskStatus(t, 'COMPLETED') : t('insights.search.task'), icon: <ListChecks />, go: () => openTask({ task: x }) }));
    data.goals.filter((g) => has(g.title, g.description)).slice(0, 4).forEach((g) =>
      out.push({ id: g.id, kind: 'Goal', title: g.title, sub: g.type === 'YEARLY' ? t('insights.search.yearlyGoal') : g.type === 'MONTHLY' ? t('insights.search.monthlyGoal') : t('insights.search.weeklyGoal'), icon: <Target />, go: () => nav(`/goals?goal=${g.id}`) }));
    data.habits.filter((h) => has(h.title, h.description)).slice(0, 3).forEach((h) =>
      out.push({ id: h.id, kind: 'Habit', title: h.title, sub: t('insights.search.habit'), icon: <Repeat />, go: () => nav(`/habits?habit=${h.id}`) }));
    data.journal.filter((j) => has(j.title, j.content, j.tags.join(' '))).slice(0, 5).forEach((j) =>
      out.push({ id: j.id, kind: 'Journal', title: j.title, sub: `${j.type === 'MEMORY' ? t('insights.search.memory') : t('insights.search.journalEntry')} · ${fmt.relativeDay(j.date)}`, icon: <BookOpen />, go: () => nav(`/journal?entry=${j.id}`) }));
    data.activities.filter((a) => has(a.title, a.description)).slice(0, 3).forEach((a) =>
      out.push({ id: a.id, kind: 'Activity', title: a.title, sub: `${t('insights.search.activity')} · ${fmt.relativeDay(a.date)}`, icon: <Sparkles />, go: () => nav('/activities') }));
    data.inbox.filter((i) => has(i.title, i.description)).slice(0, 3).forEach((i) =>
      out.push({ id: i.id, kind: 'Inbox', title: i.title, sub: tNav(t, 'inbox'), icon: <Inbox />, go: () => nav('/inbox') }));
    return out;
  }, [q, data, nav, openTask, t, fmt]);

  const choose = (r: Result) => { r.go(); setQ(''); setOpen(false); onDone?.(); };

  return (
    <div ref={boxRef} className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input ref={inputRef} autoFocus={autoFocus} value={q} type="search" aria-label={t('insights.search.ariaLabel')}
        placeholder={t('insights.search.placeholder')}
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQ(e.target.value); setOpen(true); setActive(0); }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
          if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          if (e.key === 'Enter' && results[active]) choose(results[active]);
          if (e.key === 'Escape') { setOpen(false); inputRef.current?.blur(); onDone?.(); }
        }}
        className="h-10 w-full rounded-xl border border-line bg-surface pl-10 pr-16 text-sm outline-none placeholder:text-muted/80 focus:border-primary focus:ring-4 focus:ring-primary/15 [&::-webkit-search-cancel-button]:hidden" />
      {q ? (
        <button aria-label={t('insights.search.clearAriaLabel')} onClick={() => setQ('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink"><X className="size-4" /></button>
      ) : (
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line px-1.5 text-[10px] text-muted md:block">Ctrl K</kbd>
      )}
      {open && q.trim().length >= 2 && (
        <div className="anim-pop absolute left-0 right-0 top-12 z-40 max-h-[60vh] overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-pop">
          {results.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted">{t('insights.search.noResults', { query: q })}</p>
          ) : results.map((r, i) => (
            <button key={r.kind + r.id} type="button" onMouseEnter={() => setActive(i)} onClick={() => choose(r)}
              className={cn('flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left', i === active && 'bg-surface-2')}>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary dark:text-[rgb(196,180,255)] [&_svg]:size-4">{r.icon}</span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{r.title}</span>
                <span className="block text-xs text-muted">{r.sub}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
