import { useSettings } from '@/store/SettingsProvider';
import {
  formatDate, formatDuration, formatLong, formatShort, formatTime,
  monthLabel, monthNames, monthNamesShort, relativeDayLabel, weekdayHeaders, weekdayLong, weekdayShort,
} from '@/utils/date';
import type { ISODate } from '@/types';

/** Every date/time string a component needs, already bound to the user's
 * dateFormat/timeFormat *and* language — prefer this over importing from
 * utils/date directly so translations are never missed. */
export function useFormat() {
  const { settings } = useSettings();
  const lang = settings.language;
  return {
    date: (d: ISODate) => formatDate(d, settings.dateFormat),
    time: (t: string | null) => formatTime(t, settings.timeFormat, lang),
    long: (d: ISODate) => formatLong(d, lang),
    short: (d: ISODate) => formatShort(d, lang),
    relativeDay: (d: ISODate, ref?: ISODate) => relativeDayLabel(d, ref, lang),
    weekdayShort: (d: ISODate) => weekdayShort(d, lang),
    weekdayLong: (d: ISODate) => weekdayLong(d, lang),
    weekdayHeaders: () => weekdayHeaders(settings.weekStartsOn, lang),
    monthLabel: (d: ISODate) => monthLabel(d, lang),
    monthNames: () => monthNames(lang),
    monthNamesShort: () => monthNamesShort(lang),
    duration: (mins: number | null) => formatDuration(mins, lang),
  };
}
