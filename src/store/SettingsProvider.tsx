import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { settingsService } from '@/services/settingsService';
import type { UserSettings } from '@/types';

interface SettingsCtx {
  settings: UserSettings;
  update: (patch: Partial<UserSettings>) => void;
  replace: (s: UserSettings) => void;
  isDark: boolean;
}
const Ctx = createContext<SettingsCtx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => settingsService.get());
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const fn = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);

  const isDark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark);
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark ? '#0F0F1E' : '#17172B');
  }, [isDark]);

  const update = useCallback((patch: Partial<UserSettings>) => {
    setSettings((prev) => settingsService.save({ ...prev, ...patch }));
  }, []);
  const replace = useCallback((s: UserSettings) => setSettings(settingsService.save(s)), []);

  const value = useMemo(() => ({ settings, update, replace, isDark }), [settings, update, replace, isDark]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useSettings() {
  const c = useContext(Ctx);
  if (!c) throw new Error('useSettings must be used inside SettingsProvider');
  return c;
}
