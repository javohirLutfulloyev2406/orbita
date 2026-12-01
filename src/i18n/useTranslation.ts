import { useCallback, useMemo } from 'react';
import { useSettings } from '@/store/SettingsProvider';
import type { Language } from '@/types';
import { dictionaries } from './dictionaries';
import { selectPlural, type PluralForm } from './plural';

type Vars = Record<string, string | number>;

function lookup(path: string, lang: Language): unknown {
  const root = dictionaries[lang] ?? dictionaries.en;
  const value = path.split('.').reduce<unknown>((node, key) => {
    if (node && typeof node === 'object' && key in node) return (node as Record<string, unknown>)[key];
    return undefined;
  }, root);
  if (value !== undefined) return value;
  if (lang !== 'en') {
    // Fall back to English rather than show a raw key — a missing RU string
    // shouldn't ever blank out a label.
    return path.split('.').reduce<unknown>((node, key) => {
      if (node && typeof node === 'object' && key in node) return (node as Record<string, unknown>)[key];
      return undefined;
    }, dictionaries.en);
  }
  return undefined;
}

function interpolate(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => (key in vars ? String(vars[key]) : match));
}

/** `t('common.actions.save')` — dotted-path lookup into the merged
 * dictionaries, keyed off the user's language setting. Falls back to the key
 * itself (so a typo is visible, not blank) if English has no entry either. */
export function useTranslation() {
  const { settings } = useSettings();
  const lang = settings.language;

  const t = useCallback(
    (path: string, vars?: Vars): string => {
      const value = lookup(path, lang);
      if (typeof value === 'string') return interpolate(value, vars);
      return path;
    },
    [lang],
  );

  /** `tPlural('myday.openTasks', count)` — the target key must resolve to an
   * object of plural forms, e.g. `{ one: '{{count}} task', other: '{{count}} tasks' }`. */
  const tPlural = useCallback(
    (path: string, count: number, vars?: Vars): string => {
      const value = lookup(path, lang);
      if (value && typeof value === 'object') {
        const forms = value as Partial<Record<PluralForm, string>>;
        return interpolate(selectPlural(lang, count, forms), { count, ...vars });
      }
      return path;
    },
    [lang],
  );

  return useMemo(() => ({ t, tPlural, lang }), [t, tPlural, lang]);
}
