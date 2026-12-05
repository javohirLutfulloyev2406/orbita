import { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileNav } from './MobileNav';
import { useForms } from '@/app/providers/formsContext';
import { useData, DataProvider } from '@/store/DataProvider';
import { useAuth } from '@/store/AuthProvider';
import { useSettings } from '@/store/SettingsProvider';
import { FormsProvider } from '@/app/providers/FormsProvider';
import { LocalDataImportBanner } from '@/features/onboarding/LocalDataImportBanner';
import { LogoMark } from '@/components/shared/Logo';
import { GlobalTimerPanel } from '@/components/shared/GlobalTimerPanel';
import { TimeTrackingProvider } from '@/store/TimeTrackingProvider';
import { useTranslation } from '@/i18n/useTranslation';

export function AppLayout() {
  const { status } = useAuth();

  if (status === 'loading') {
    return <div className="grid min-h-dvh place-items-center bg-bg"><LogoMark size={40} /></div>;
  }
  if (status === 'unauthenticated') return <Navigate to="/login" replace />;

  return (
    <DataProvider>
      <TimeTrackingProvider>
        <FormsProvider><Shell /></FormsProvider>
      </TimeTrackingProvider>
    </DataProvider>
  );
}

function Shell() {
  const { pathname } = useLocation();
  const { openCapture } = useForms();
  const { ready } = useData();
  const { user } = useAuth();
  const { settings, update } = useSettings();
  const { t } = useTranslation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    if (!settings.displayName && user?.displayName) update({ displayName: user.displayName });
  }, [settings.displayName, user?.displayName, update]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.key.toLowerCase() === 'n') { e.preventDefault(); openCapture(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openCapture]);

  return (
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 pb-32 pt-6 sm:px-6 lg:px-8 lg:pb-12">
          {ready ? <><LocalDataImportBanner /><GlobalTimerPanel /><Outlet /></>
            : <div className="grid h-64 place-items-center text-sm text-muted">{t('layout.shell.loading')}</div>}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
