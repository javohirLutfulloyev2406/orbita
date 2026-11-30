import { useSettings } from '@/store/SettingsProvider';
import { formatDate, formatTime } from '@/utils/date';
import type { ISODate } from '@/types';

export function useFormat() {
  const { settings } = useSettings();
  return {
    date: (d: ISODate) => formatDate(d, settings.dateFormat),
    time: (t: string | null) => formatTime(t, settings.timeFormat),
  };
}
