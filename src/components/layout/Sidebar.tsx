import { NavLink, useLocation } from 'react-router-dom';
import { Lock, Zap } from 'lucide-react';
import { NAV, SETTINGS_NAV, type NavItem } from '@/constants/nav';
import { LogoMark } from '@/components/shared/Logo';
import { useData } from '@/store/DataProvider';
import { useForms } from '@/app/providers/formsContext';
import { useTranslation } from '@/i18n/useTranslation';
import { tNav } from '@/i18n/labels';
import { cn } from '@/utils/cn';

function Item({ item, badge }: { item: NavItem; badge?: number }) {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const active = item.match ? pathname.startsWith(item.match) : item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
  const Icon = item.icon;
  return (
    <NavLink to={item.to}
      className={cn('relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors',
        active ? 'bg-white/[0.09] text-white' : 'text-white/60 hover:bg-white/[0.05] hover:text-white')}>
      {active && <span className="absolute -left-3 top-1.5 h-[calc(100%-12px)] w-1 rounded-r-full bg-[#9B7BFF]" />}
      <Icon className="size-[18px]" />
      <span className="flex-1">{tNav(t, item.id)}</span>
      {!!badge && <span className="rounded-full bg-[#7653E8] px-1.5 text-[11px] font-semibold text-white">{badge}</span>}
    </NavLink>
  );
}

export function Sidebar() {
  const { data } = useData();
  const { openCapture } = useForms();
  const { t } = useTranslation();
  const inboxCount = data.inbox.filter((i) => !i.processed).length;
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col bg-[#17172B] px-4 py-5 text-white lg:flex dark:bg-[#0B0B17]">
      <div className="mb-7 flex items-center gap-2.5 px-2">
        <LogoMark />
        <div>
          <p className="text-[15px] font-bold tracking-[0.18em]">ORBITA</p>
          <p className="text-[11px] text-white/45">{t('layout.sidebar.tagline')}</p>
        </div>
      </div>
      <nav className="scroll-thin -mx-1 flex-1 space-y-5 overflow-y-auto px-1">
        {NAV.map((g, i) => (
          <div key={i}>
            {g.id && <p className="mb-1.5 px-3 text-[11px] font-medium text-white/35">{tNav(t, g.id)}</p>}
            <div className="space-y-0.5">
              {g.items.map((it) => <Item key={it.to} item={it} badge={it.to === '/inbox' ? inboxCount : undefined} />)}
            </div>
          </div>
        ))}
      </nav>
      <div className="mt-4 space-y-3">
        <button type="button" onClick={openCapture}
          className="flex w-full items-center gap-2.5 rounded-xl bg-gradient-to-r from-[#7653E8] to-[#5B3FD0] px-3 py-2.5 text-sm font-medium shadow-lg shadow-[#7653E8]/25 hover:brightness-110">
          <Zap className="size-4" />{t('layout.sidebar.quickCapture')}
          <kbd className="ml-auto rounded bg-white/15 px-1.5 text-[10px] font-medium text-white/80">Alt N</kbd>
        </button>
        <Item item={SETTINGS_NAV} />
        <p className="flex items-center gap-1.5 px-3 text-[11px] text-white/35"><Lock className="size-3" />{t('layout.sidebar.dataLocal')}</p>
      </div>
    </aside>
  );
}
