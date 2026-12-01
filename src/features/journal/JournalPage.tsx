import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Heart, Moon, Pencil, PenLine, Search, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Overlay';
import { Input, Segmented, Select } from '@/components/ui/Field';
import { Badge, EmptyState } from '@/components/ui/Misc';
import { MonthCalendar } from '@/components/ui/MonthCalendar';
import { PageHeader } from '@/components/shared/PageHeader';
import { CategoryBadge } from '@/components/shared/pickers';
import { CATEGORIES, moodMeta } from '@/constants';
import { useData } from '@/store/DataProvider';
import { useSettings } from '@/store/SettingsProvider';
import { useForms } from '@/app/providers/formsContext';
import { useUI } from '@/app/providers/UIProvider';
import { useToday } from '@/hooks/useToday';
import { useFormat } from '@/hooks/useFormat';
import { useTranslation } from '@/i18n/useTranslation';
import { tNav, tMood, tCategory } from '@/i18n/labels';
import type { CategoryId, DailyReflection, JournalEntry } from '@/types';
import { monthKey } from '@/utils/date';
import { cn } from '@/utils/cn';

type Kind = 'ALL' | 'DAILY' | 'REFLECTION' | 'MEMORY';
type Item = { kind: 'entry'; date: string; entry: JournalEntry } | { kind: 'reflection'; date: string; r: DailyReflection };

function EntryReader({ entry, onClose }: { entry: JournalEntry; onClose: () => void }) {
  const { actions } = useData();
  const forms = useForms();
  const { confirm, toast } = useUI();
  const { t } = useTranslation();
  const fmt = useFormat();
  return (
    <Drawer open onClose={onClose} title={entry.type === 'MEMORY' ? t('reflect.journal.lifeMemory') : t('reflect.journal.journalEntry')}
      footer={<>
        <Button variant="ghost" className="mr-auto text-danger" onClick={async () => {
          if (await confirm({ title: t('reflect.journal.deleteEntryConfirm.title'), body: t('reflect.journal.deleteEntryConfirm.body'), confirmLabel: t('reflect.journal.deleteEntryConfirm.confirmLabel'), danger: true })) { await actions.deleteEntry(entry.id); toast(t('reflect.journal.toast.entryDeleted')); onClose(); }
        }}><Trash2 />{t('common.actions.delete')}</Button>
        <Button onClick={() => forms.openJournal({ entry })}><Pencil />{t('common.actions.edit')}</Button>
      </>}>
      <article>
        <p className="text-sm text-muted">{fmt.long(entry.date)}</p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">{entry.title}</h2>
        <div className="mt-2 flex flex-wrap gap-1.5"><CategoryBadge id={entry.category} />{entry.tags.map((x) => <Badge key={x}>#{x}</Badge>)}</div>
        {entry.image && <img src={entry.image} alt="" className="mt-5 w-full rounded-2xl object-cover" />}
        <div className="mt-5 whitespace-pre-wrap text-[15px] leading-7 text-ink/90">{entry.content || <span className="text-muted">{t('reflect.journal.noText')}</span>}</div>
      </article>
    </Drawer>
  );
}

function ReflectionReader({ r, onClose }: { r: DailyReflection; onClose: () => void }) {
  const { actions } = useData();
  const forms = useForms();
  const { confirm, toast } = useUI();
  const { t } = useTranslation();
  const fmt = useFormat();
  const m = moodMeta(r.mood);
  const rows = [
    [t('reflect.journal.reflectionFields.achievement'), r.biggestAchievement], [t('reflect.journal.reflectionFields.improvement'), r.improvement],
    [t('reflect.journal.reflectionFields.lesson'), r.lessonLearned], [t('reflect.journal.reflectionFields.tomorrow'), r.tomorrowFocus],
  ];
  return (
    <Drawer open onClose={onClose} title={t('reflect.journal.dailyReflection')}
      footer={<>
        <Button variant="ghost" className="mr-auto text-danger" onClick={async () => {
          if (await confirm({ title: t('reflect.journal.deleteReflectionConfirm.title'), confirmLabel: t('common.actions.delete'), danger: true })) { await actions.deleteReflection(r.id); toast(t('reflect.journal.toast.reflectionDeleted')); onClose(); }
        }}><Trash2 />{t('common.actions.delete')}</Button>
        <Button onClick={() => { onClose(); forms.openReflection({ date: r.date }); }}><Pencil />{t('common.actions.edit')}</Button>
      </>}>
      <p className="text-sm text-muted">{fmt.long(r.date)}</p>
      <div className="mt-3 flex items-center gap-4 rounded-2xl bg-surface-2/70 p-4">
        <span className="text-4xl">{m.emoji}</span>
        <div><p className="font-semibold">{tMood(t, r.mood)}</p><p className="text-sm text-muted">{t('reflect.journal.energyOf5', { level: r.energyLevel })}</p></div>
      </div>
      <dl className="mt-5 space-y-4">
        {rows.map(([k, v]) => (
          <div key={k}><dt className="text-xs font-medium text-muted">{k}</dt><dd className="mt-0.5 text-[15px] leading-relaxed">{v || <span className="text-muted">—</span>}</dd></div>
        ))}
      </dl>
    </Drawer>
  );
}

export function JournalPage() {
  const { data } = useData();
  const { settings } = useSettings();
  const forms = useForms();
  const { t: translate } = useTranslation();
  const fmt = useFormat();
  const t = useToday();
  const [params, setParams] = useSearchParams();
  const [kind, setKind] = useState<Kind>('ALL');
  const [q, setQ] = useState('');
  const [category, setCategory] = useState<CategoryId | 'ALL'>('ALL');
  const [tag, setTag] = useState<string | null>(null);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [calMonth, setCalMonth] = useState(t);
  const entryId = params.get('entry');
  const reflectionId = params.get('reflection');
  const openEntry = data.journal.find((e) => e.id === entryId);
  const openReflection = data.reflections.find((r) => r.id === reflectionId);

  const tags = useMemo(() => Array.from(new Set(data.journal.flatMap((e) => e.tags))).sort(), [data.journal]);
  const datesWithItems = useMemo(() => new Set([...data.journal.map((e) => e.date), ...data.reflections.map((r) => r.date)]), [data.journal, data.reflections]);

  const items = useMemo<Item[]>(() => {
    const s = q.trim().toLowerCase();
    const inRange = (d: string) => (!from || d >= from) && (!to || d <= to);
    const entries: Item[] = data.journal
      .filter((e) => kind === 'ALL' || e.type === kind)
      .filter((e) => category === 'ALL' || e.category === category)
      .filter((e) => !tag || e.tags.includes(tag))
      .filter((e) => inRange(e.date))
      .filter((e) => !s || e.title.toLowerCase().includes(s) || e.content.toLowerCase().includes(s) || e.tags.some((x) => x.includes(s)))
      .map((entry) => ({ kind: 'entry', date: entry.date, entry }));
    const refl: Item[] = (kind === 'ALL' || kind === 'REFLECTION') && category === 'ALL' && !tag
      ? data.reflections.filter((r) => inRange(r.date))
        .filter((r) => !s || [r.biggestAchievement, r.improvement, r.lessonLearned, r.tomorrowFocus].some((x) => x.toLowerCase().includes(s)))
        .map((r) => ({ kind: 'reflection', date: r.date, r }))
      : [];
    return [...entries, ...refl].sort((a, b) => b.date.localeCompare(a.date));
  }, [data.journal, data.reflections, kind, q, category, tag, from, to]);

  const groups = useMemo(() => {
    const m = new Map<string, Item[]>();
    items.forEach((i) => { const k = monthKey(i.date); m.set(k, [...(m.get(k) ?? []), i]); });
    return Array.from(m.entries());
  }, [items]);
  const filtered = q || category !== 'ALL' || tag || from || to;
  const clear = () => { setQ(''); setCategory('ALL'); setTag(null); setFrom(''); setTo(''); };

  return (
    <div>
      <PageHeader title={tNav(translate, 'journal')} subtitle={translate('reflect.journal.subtitle')}
        actions={<>
          <Button variant="secondary" onClick={() => forms.openReflection()}><Moon />{translate('reflect.journal.actions.reflection')}</Button>
          <Button variant="secondary" onClick={() => forms.openJournal({ type: 'MEMORY' })}><Heart />{translate('reflect.journal.actions.memory')}</Button>
          <Button onClick={() => forms.openJournal()}><PenLine />{translate('reflect.journal.actions.write')}</Button>
        </>} />

      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="space-y-4 lg:col-span-4 xl:col-span-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input aria-label={translate('reflect.journal.search.aria')} placeholder={translate('reflect.journal.search.placeholder')} value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
          </div>
          <div className="scroll-thin overflow-x-auto">
            <Segmented size="sm" value={kind} onChange={setKind} className="w-full"
              options={[{ value: 'ALL', label: translate('reflect.journal.filters.all') }, { value: 'DAILY', label: translate('reflect.journal.filters.journal') }, { value: 'REFLECTION', label: translate('reflect.journal.filters.reflections') }, { value: 'MEMORY', label: translate('reflect.journal.filters.memories') }]} />
          </div>
          <div className="card p-4">
            <MonthCalendar compact month={calMonth} onMonthChange={setCalMonth} weekStartsOn={settings.weekStartsOn} today={t}
              selected={from && from === to ? from : null}
              onSelect={(d) => { if (from === d && to === d) { setFrom(''); setTo(''); } else { setFrom(d); setTo(d); } }}
              renderDay={(d) => datesWithItems.has(d) ? <span className="absolute bottom-1 size-1 rounded-full bg-primary" /> : null} />
          </div>
          <div className="card space-y-3 p-4">
            <div className="grid grid-cols-2 gap-2">
              <label className="text-xs text-muted">{translate('reflect.journal.filters.from')}<Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="mt-1 py-1.5 text-xs" /></label>
              <label className="text-xs text-muted">{translate('reflect.journal.filters.to')}<Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="mt-1 py-1.5 text-xs" /></label>
            </div>
            <Select aria-label={translate('reflect.journal.filters.categoryAria')} value={category} onChange={(e) => setCategory(e.target.value as CategoryId | 'ALL')} className="py-2">
              <option value="ALL">{translate('reflect.journal.filters.allCategories')}</option>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{tCategory(translate, c.id)}</option>)}
            </Select>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {tags.map((x) => (
                  <button key={x} onClick={() => setTag(tag === x ? null : x)}
                    className={cn('rounded-md px-2 py-0.5 text-xs font-medium', tag === x ? 'bg-primary text-white' : 'bg-surface-2 text-muted hover:text-ink')}>#{x}</button>
                ))}
              </div>
            )}
            {filtered && <Button size="sm" variant="ghost" onClick={clear}><X />{translate('reflect.journal.filters.clear')}</Button>}
          </div>
        </aside>

        <div className="lg:col-span-8 xl:col-span-9">
          {items.length === 0 ? (
            <div className="card"><EmptyState icon={<BookOpen />} title={filtered ? translate('reflect.journal.emptyFiltered.title') : translate('reflect.journal.emptyBlank.title')}
              body={filtered ? translate('reflect.journal.emptyFiltered.body') : translate('reflect.journal.emptyBlank.body')}
              action={filtered ? <Button variant="secondary" onClick={clear}>{translate('reflect.journal.filters.clear')}</Button> : <Button onClick={() => forms.openJournal()}><PenLine />{translate('reflect.journal.writeFirstEntry')}</Button>} /></div>
          ) : (
            <div className="space-y-8">
              {groups.map(([mk, list]) => (
                <section key={mk}>
                  <h2 className="mb-3 text-sm font-semibold text-muted">{fmt.monthLabel(`${mk}-01`)}</h2>
                  <ol className="relative space-y-3 border-l border-line pl-5">
                    {list.map((i) => (
                      <li key={i.kind === 'entry' ? i.entry.id : i.r.id} className="relative">
                        <span className={cn('absolute -left-[26px] top-5 size-2.5 rounded-full ring-4 ring-bg',
                          i.kind === 'reflection' ? 'bg-primary-deep' : i.entry.type === 'MEMORY' ? 'bg-[#EF6A8A]' : 'bg-primary')} />
                        {i.kind === 'entry' ? (
                          <button onClick={() => setParams({ entry: i.entry.id })} className="card flex w-full gap-4 p-4 text-left transition-colors hover:border-primary/40">
                            <div className="min-w-0 flex-1">
                              <p className="text-xs text-muted">{fmt.long(i.date)} · {i.entry.type === 'MEMORY' ? translate('reflect.journal.kindLabels.memory') : translate('reflect.journal.kindLabels.journal')}</p>
                              <p className="mt-1 font-semibold">{i.entry.title}</p>
                              <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted">{i.entry.content}</p>
                              {i.entry.tags.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{i.entry.tags.map((x) => <Badge key={x}>#{x}</Badge>)}</div>}
                            </div>
                            {i.entry.image && <img src={i.entry.image} alt="" className="size-20 shrink-0 rounded-xl object-cover" />}
                          </button>
                        ) : (
                          <button onClick={() => setParams({ reflection: i.r.id })} className="card flex w-full items-start gap-4 p-4 text-left transition-colors hover:border-primary/40">
                            <span className="text-3xl">{moodMeta(i.r.mood).emoji}</span>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs text-muted">{fmt.long(i.date)} · {translate('reflect.journal.reflectionLine', { energy: i.r.energyLevel })}</p>
                              <p className="mt-1 line-clamp-2 text-sm">{i.r.biggestAchievement || i.r.lessonLearned || translate('reflect.journal.reflectionFallback')}</p>
                            </div>
                          </button>
                        )}
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
      {openEntry && <EntryReader entry={openEntry} onClose={() => setParams({})} />}
      {openReflection && <ReflectionReader r={openReflection} onClose={() => setParams({})} />}
    </div>
  );
}
