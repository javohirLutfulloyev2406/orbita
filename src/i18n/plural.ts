import type { Language } from '@/types';

/** Russian has three plural forms (one/few/many) where English only has two
 * (one/other) — e.g. "1 задача", "2 задачи", "5 задач". Intl.PluralRules
 * implements the real CLDR rules for both, so we never hand-roll this. */
export type PluralForm = 'one' | 'few' | 'many' | 'other';

const rulesCache = new Map<Language, Intl.PluralRules>();

function rulesFor(lang: Language): Intl.PluralRules {
  let rules = rulesCache.get(lang);
  if (!rules) {
    rules = new Intl.PluralRules(lang === 'ru' ? 'ru' : 'en');
    rulesCache.set(lang, rules);
  }
  return rules;
}

/** Picks the right form for `count` in `lang`, falling back sensibly if a
 * form the plural rules asked for wasn't provided (e.g. 'many' in English). */
export function selectPlural(
  lang: Language,
  count: number,
  forms: Partial<Record<PluralForm, string>>,
): string {
  const category = rulesFor(lang).select(count) as PluralForm;
  return forms[category] ?? forms.other ?? forms.many ?? forms.few ?? forms.one ?? '';
}
