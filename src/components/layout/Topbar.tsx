import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Download, LogOut, Monitor, Moon, Search, Settings, Sun, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { LogoMark } from '@/components/shared/Logo';
import { SearchBox } from '@/features/search/SearchBox';
import { useSettings } from '@/store/SettingsProvider';
import { useAuth } from '@/store/AuthProvider';
import { useNotifications } from '@/hooks/useNotifications';
import { useForms } from '@/app/providers/formsContext';
import { exportToFile } from '@/features/settings/exportFile';
import { useUI } from '@/app/providers/UIProvider';
import { useTranslation } from '@/i18n/useTranslation';
import type { ThemeMode } from '@/types';

export function Topbar() {
  const { settings, update, isDark } = useSettings();
  const { user, logout } = useAuth();
  const { notices, dismiss, dismissAll } = useNotifications();
  const { openReflection } = useForms();
  const { toast } = useUI();
  const { t } = useTranslation();
  const nav = useNavigate();
  const [mobileSearch, setMobileSearch] = useState(false);
  const displayName = user?.displayName || user?.email || t('layout.topbar.profile.fallbackDisplayName');
  const initials = displayName.split(' ').map((s) => s[0]).join('').slice(0, 2).toUpperCase();
  const themes: { id: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { id: 'light', label: t('layout.topbar.theme.light'), icon: <Sun /> },
    { id: 'dark', label: t('layout.topbar.theme.dark'), icon: <Moon /> },
    { id: 'system', label: t('layout.topbar.theme.system'), icon: <Monitor /> },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line/60 bg-bg/85 backdrop-blur-md" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-2 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 lg:hidden">
          <LogoMark size={28} />
          <span className="text-sm font-bold tracking-[0.18em]">ORBITA</span>
        </div>
        <SearchBox className="hidden max-w-md flex-1 md:block" />
        <div className="flex-1 md:hidden" />
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" className="md:hidden" aria-label={t('layout.topbar.searchAriaLabel')} onClick={() => setMobileSearch(true)}><Search /></Button>

          <Dropdown label={t('layout.topbar.notifications.ariaLabel')} panelClassName="w-[min(360px,calc(100vw-2rem))]"
            trigger={(p) => (
              <Button {...p} variant="ghost" size="icon" className="relative">
                <Bell />
                {notices.length > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-primary ring-2 ring-bg" />}
              </Button>
            )}>
            {(close) => (
              <div>
                <div className="flex items-center justify-between px-3 py-2">
                  <p className="text-sm font-semibold">{t('layout.topbar.notifications.title')}</p>
                  {notices.length > 0 && <button className="text-xs text-muted hover:text-ink" onClick={dismissAll}>{t('layout.topbar.notifications.clearAll')}</button>}
                </div>
                {notices.length === 0 ? <p className="px-3 pb-4 pt-2 text-sm text-muted">{t('layout.topbar.notifications.allCaughtUp')}</p> : notices.map((n) => (
                  <div key={n.id} className="group flex items-start gap-2 rounded-lg px-3 py-2 hover:bg-surface-2">
                    <button className="flex-1 text-left" onClick={() => { close(); if (n.action === 'reflection') openReflection(); else if (n.to) nav(n.to); }}>
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-xs text-muted">{n.body}</p>
                    </button>
                    <button aria-label={t('layout.topbar.notifications.dismissAriaLabel')} className="text-muted opacity-0 hover:text-ink group-hover:opacity-100" onClick={() => dismiss(n.id)}><X className="size-3.5" /></button>
                  </div>
                ))}
              </div>
            )}
          </Dropdown>

          <Dropdown label={t('layout.topbar.themeAriaLabel')} trigger={(p) => <Button {...p} variant="ghost" size="icon">{isDark ? <Moon /> : <Sun />}</Button>}
            items={themes.map((th) => ({ label: th.label + (settings.theme === th.id ? '  ✓' : ''), icon: th.icon, onSelect: () => update({ theme: th.id }) }))} />

          <Button variant="ghost" size="icon" aria-label={t('layout.topbar.settingsAriaLabel')} className="hidden sm:inline-flex" onClick={() => nav('/settings')}><Settings /></Button>

          <Dropdown label={t('layout.topbar.profile.ariaLabel')} trigger={(p) => (
            <button {...p} className="ml-1 grid size-9 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-primary to-primary-deep text-xs font-semibold text-white">
              {user?.pictureUrl ? <img src={user.pictureUrl} alt="" className="size-full object-cover" referrerPolicy="no-referrer" /> : initials}
            </button>
          )}>
            {(close) => (
              <div className="w-56">
                <div className="px-3 py-2.5">
                  <p className="truncate text-sm font-semibold">{user?.displayName || t('layout.topbar.profile.fallbackAccountName')}</p>
                  <p className="truncate text-xs text-muted">{user?.email}</p>
                </div>
                <div className="my-1 h-px bg-line" />
                <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-surface-2 [&_svg]:size-4 [&_svg]:text-muted" onClick={() => { close(); nav('/settings'); }}><Settings />{t('layout.topbar.profile.editProfile')}</button>
                <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm hover:bg-surface-2 [&_svg]:size-4 [&_svg]:text-muted" onClick={async () => { close(); await exportToFile(); toast(t('layout.topbar.profile.exportToast')); }}><Download />{t('layout.topbar.profile.exportData')}</button>
                <div className="my-1 h-px bg-line" />
                <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-danger hover:bg-danger/10 [&_svg]:size-4" onClick={async () => { close(); await logout(); }}><LogOut />{t('layout.topbar.profile.logout')}</button>
              </div>
            )}
          </Dropdown>
        </div>
      </div>
      {mobileSearch && (
        <div className="anim-fade fixed inset-0 z-50 bg-bg/95 p-4 backdrop-blur md:hidden" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1rem)' }}>
          <div className="flex items-center gap-2">
            <SearchBox autoFocus className="flex-1" onDone={() => setMobileSearch(false)} />
            <Button variant="ghost" onClick={() => setMobileSearch(false)}>{t('layout.topbar.cancelSearch')}</Button>
          </div>
        </div>
      )}
    </header>
  );
}
