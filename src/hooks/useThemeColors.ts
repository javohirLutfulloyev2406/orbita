import { useMemo } from 'react';
import { useSettings } from '@/store/SettingsProvider';

const read = (name: string) => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `rgb(${v.split(' ').join(',')})` : '#7653E8';
};

/** SVG chart libraries can't resolve CSS variables in attributes, so resolve them per theme. */
export function useThemeColors() {
  const { isDark } = useSettings();
  return useMemo(() => ({
    primary: read('--primary'), primaryDeep: read('--primary-deep'), soft: read('--primary-soft'),
    line: read('--line'), muted: read('--muted'), ink: read('--ink'), surface: read('--surface'),
    surface2: read('--surface-2'), success: read('--success'), warning: read('--warning'),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [isDark]);
}
