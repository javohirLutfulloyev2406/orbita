import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '@/utils/cn';

const TABS = [
  { to: '/planning/daily', label: 'Day' },
  { to: '/planning/weekly', label: 'Week' },
  { to: '/planning/monthly', label: 'Month' },
  { to: '/planning/yearly', label: 'Year' },
];

export function PlanningLayout() {
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">Planning</h1>
          <p className="mt-1 text-sm text-muted">From yearly direction to today’s next step.</p>
        </div>
        <nav className="inline-flex rounded-xl bg-surface-2 p-1" aria-label="Planning views">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to}
              className={({ isActive }) => cn('rounded-lg px-4 py-1.5 text-sm font-medium transition-colors', isActive ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink')}>
              {t.label}
            </NavLink>
          ))}
        </nav>
      </div>
      <Outlet />
    </div>
  );
}
