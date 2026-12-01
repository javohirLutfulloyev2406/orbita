import { common } from '@/i18n/dictionaries/common';
import type { DateFormat, ISODate, Language } from '@/types';

const pad = (n: number) => String(n).padStart(2, '0');

export const toISODate = (d: Date): ISODate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseISODate = (s: ISODate): Date => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const today = (): ISODate => toISODate(new Date());
export const addDays = (s: ISODate, n: number): ISODate => {
  const d = parseISODate(s);
  d.setDate(d.getDate() + n);
  return toISODate(d);
};
export const addMonths = (s: ISODate, n: number): ISODate => {
  const d = parseISODate(s);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return toISODate(d);
};
export const diffDays = (a: ISODate, b: ISODate) =>
  Math.round((parseISODate(a).getTime() - parseISODate(b).getTime()) / 86_400_000);

export const startOfWeek = (s: ISODate, weekStartsOn: 0 | 1): ISODate => {
  const d = parseISODate(s);
  const delta = (d.getDay() - weekStartsOn + 7) % 7;
  return addDays(s, -delta);
};
export const weekDays = (weekStart: ISODate): ISODate[] => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
export const startOfMonth = (s: ISODate): ISODate => s.slice(0, 8) + '01';
export const endOfMonth = (s: ISODate): ISODate => {
  const d = parseISODate(s);
  return toISODate(new Date(d.getFullYear(), d.getMonth() + 1, 0));
};
export const monthKey = (s: ISODate) => s.slice(0, 7);
export const yearOf = (s: ISODate) => Number(s.slice(0, 4));
export const isBetween = (s: ISODate, from: ISODate, to: ISODate) => s >= from && s <= to;

/** 6x7 grid of dates covering the month, aligned to the week start. */
export const monthGrid = (anyDayInMonth: ISODate, weekStartsOn: 0 | 1): ISODate[] => {
  const first = startOfWeek(startOfMonth(anyDayInMonth), weekStartsOn);
  return Array.from({ length: 42 }, (_, i) => addDays(first, i));
};

// English arrays, kept exported for any caller that hasn't been migrated to
// the locale-aware functions below yet — behaves exactly as before.
export const MONTHS = common.en.date.months;
export const MONTHS_SHORT = common.en.date.monthsShort;

const dateStrings = (lang: Language) => common[lang]?.date ?? common.en.date;

export const weekdayShort = (s: ISODate, lang: Language = 'en') => dateStrings(lang).weekdayShort[parseISODate(s).getDay()];
export const weekdayLong = (s: ISODate, lang: Language = 'en') => dateStrings(lang).weekdayLong[parseISODate(s).getDay()];
export const weekdayHeaders = (weekStartsOn: 0 | 1, lang: Language = 'en') =>
  Array.from({ length: 7 }, (_, i) => dateStrings(lang).weekdayShort[(i + weekStartsOn) % 7]);
export const monthLabel = (s: ISODate, lang: Language = 'en') => `${dateStrings(lang).months[parseISODate(s).getMonth()]} ${yearOf(s)}`;
export const monthNames = (lang: Language = 'en') => dateStrings(lang).months;
export const monthNamesShort = (lang: Language = 'en') => dateStrings(lang).monthsShort;

export const formatDate = (s: ISODate, fmt: DateFormat): string => {
  const [y, m, d] = s.split('-');
  if (fmt === 'MM/DD/YYYY') return `${m}/${d}/${y}`;
  if (fmt === 'YYYY-MM-DD') return s;
  return `${d}.${m}.${y}`;
};
/** "Monday, 30 November" */
export const formatLong = (s: ISODate, lang: Language = 'en') => {
  const d = parseISODate(s);
  const strings = dateStrings(lang);
  return `${strings.weekdayLong[d.getDay()]}, ${d.getDate()} ${strings.months[d.getMonth()]}`;
};
export const formatShort = (s: ISODate, lang: Language = 'en') => {
  const d = parseISODate(s);
  return `${d.getDate()} ${dateStrings(lang).monthsShort[d.getMonth()]}`;
};
export const relativeDayLabel = (s: ISODate, ref: ISODate = today(), lang: Language = 'en') => {
  const diff = diffDays(s, ref);
  const strings = dateStrings(lang);
  if (diff === 0) return strings.today;
  if (diff === 1) return strings.tomorrow;
  if (diff === -1) return strings.yesterday;
  return formatShort(s, lang);
};
export const formatTime = (hhmm: string | null, fmt: '24h' | '12h', lang: Language = 'en') => {
  if (!hhmm) return '';
  if (fmt === '24h') return hhmm;
  const [h, m] = hhmm.split(':').map(Number);
  const strings = dateStrings(lang);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? strings.am : strings.pm}`;
};
export const formatDuration = (mins: number | null, lang: Language = 'en') => {
  if (!mins) return '';
  const strings = dateStrings(lang);
  if (mins < 60) return `${mins} ${strings.minuteUnit}`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} ${strings.hourUnit} ${m} ${strings.minuteUnit}` : `${h} ${strings.hourUnit}`;
};
export const partOfDay = (date = new Date(), eveningStartsAt = 18): 'morning' | 'day' | 'evening' => {
  const h = date.getHours();
  if (h < 12) return 'morning';
  if (h < eveningStartsAt) return 'day';
  return 'evening';
};
