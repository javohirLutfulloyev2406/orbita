import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileNav } from './MobileNav';
import { useForms } from '@/app/providers/formsContext';
import { useData } from '@/store/DataProvider';
import { FormsProvider } from '@/app/providers/FormsProvider';

export function AppLayout() {
  return <FormsProvider><Shell /></FormsProvider>;
}

function Shell() {
  const { pathname } = useLocation();
  const { openCapture } = useForms();
  const { ready } = useData();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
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
          {ready ? <Outlet /> : <div className="grid h-64 place-items-center text-sm text-muted">Loading your space…</div>}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
