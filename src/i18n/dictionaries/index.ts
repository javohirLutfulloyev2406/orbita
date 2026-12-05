import { auth } from './auth';
import { common } from './common';
import { insights } from './insights';
import { layout } from './layout';
import { notifications } from './notifications';
import { pages } from './pages';
import { planning } from './planning';
import { reflect } from './reflect';
import { timeTracking } from './timeTracking';

/** Each feature adds its own namespace here as it's translated. Keeping every
 * namespace's en/ru side by side in one file (rather than importing dozens of
 * single-language objects) makes it impossible to add one language for a key
 * and forget the other. */
export const dictionaries = {
  en: {
    common: common.en,
    notifications: notifications.en,
    auth: auth.en,
    layout: layout.en,
    pages: pages.en,
    planning: planning.en,
    reflect: reflect.en,
    insights: insights.en,
    timeTracking: timeTracking.en,
  },
  ru: {
    common: common.ru,
    notifications: notifications.ru,
    auth: auth.ru,
    layout: layout.ru,
    pages: pages.ru,
    planning: planning.ru,
    reflect: reflect.ru,
    insights: insights.ru,
    timeTracking: timeTracking.ru,
  },
};

export type Dictionaries = typeof dictionaries;
