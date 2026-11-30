import { DEFAULT_SETTINGS, SETTINGS_KEY } from '@/constants';
import type { UserSettings } from '@/types';

export const settingsService = {
  get(): UserSettings {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      const parsed = raw ? (JSON.parse(raw) as Partial<UserSettings>) : {};
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        notificationPreferences: { ...DEFAULT_SETTINGS.notificationPreferences, ...(parsed.notificationPreferences ?? {}) },
      };
    } catch {
      return DEFAULT_SETTINGS;
    }
  },
  save(settings: UserSettings) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return settings;
  },
};
