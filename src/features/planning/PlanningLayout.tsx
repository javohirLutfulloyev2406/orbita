import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '@/utils/cn';
import { useTranslation } from '@/i18n/useTranslation';

export function PlanningLayout() {
  const { t } = useTranslation();
  const TABS = [
    { to: '/planning/daily', label: t('planning.layout.tabDay') },
    { to: '/planning/weekly', label: t('planning.layout.tabWeek') },
    { to: '/planning/monthly', label: t('planning.layout.tabMonth') },
    { to: '/planning/yearly', label: t('planning.layout.tabYear') },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{t('planning.layout.title')}</h1>
          <p className="mt-1 text-sm text-muted">{t('planning.layout.subtitle')}</p>
        </div>
        <nav className="inline-flex rounded-xl bg-surface-2 p-1" aria-label={t('planning.layout.navAria')}>
          {TABS.map((tab) => (
            <NavLink key={tab.to} to={tab.to}
              className={({ isActive }) => cn('rounded-lg px-4 py-1.5 text-sm font-medium transition-colors', isActive ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}>
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet />
    </div>
  );
}
