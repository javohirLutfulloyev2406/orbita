import { createBrowserRouter, Navigate, Link } from 'react-router-dom';
import { AppLayout } from '@/components/layout/AppLayout';
import { useTranslation } from '@/i18n/useTranslation';
import { LoginPage } from '@/features/auth/LoginPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { MyDayPage } from '@/features/myday/MyDayPage';
import { PlanningLayout } from '@/features/planning/PlanningLayout';
import { DailyPlanningPage } from '@/features/planning/DailyPlanningPage';
import { WeeklyPlanningPage } from '@/features/planning/WeeklyPlanningPage';
import { MonthlyPlanningPage } from '@/features/planning/MonthlyPlanningPage';
import { YearlyPlanningPage } from '@/features/planning/YearlyPlanningPage';
import { GoalsPage } from '@/features/goals/GoalsPage';
import { HabitsPage } from '@/features/habits/HabitsPage';
import { JournalPage } from '@/features/journal/JournalPage';
import { ActivitiesPage } from '@/features/activities/ActivitiesPage';
import { AnalyticsPage } from '@/features/analytics/AnalyticsPage';
import { InboxPage } from '@/features/inbox/InboxPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { TasksPage } from '@/features/tasks/TasksPage';

function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="grid place-items-center py-24 text-center">
      <p className="text-lg font-semibold">{t('common.notFound.message')}</p>
      <Link to="/" className="mt-2 text-sm text-primary hover:underline">{t('common.notFound.backToDashboard')}</Link>
    </div>
  );
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <AppLayout />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/my-day', element: <MyDayPage /> },
      {
        path: '/planning',
        element: <PlanningLayout />,
        children: [
          { index: true, element: <Navigate to="daily" replace /> },
          { path: 'daily', element: <DailyPlanningPage /> },
          { path: 'weekly', element: <WeeklyPlanningPage /> },
          { path: 'monthly', element: <MonthlyPlanningPage /> },
          { path: 'yearly', element: <YearlyPlanningPage /> },
        ],
      },
      { path: '/goals', element: <GoalsPage /> },
      { path: '/habits', element: <HabitsPage /> },
      { path: '/journal', element: <JournalPage /> },
      { path: '/activities', element: <ActivitiesPage /> },
      { path: '/analytics', element: <AnalyticsPage /> },
      { path: '/inbox', element: <InboxPage /> },
      { path: '/tasks', element: <TasksPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
], {
  future: {
    v7_relativeSplatPath: true, v7_fetcherPersist: true, v7_normalizeFormMethod: true,
    v7_partialHydration: true, v7_skipActionErrorRevalidation: true,
  },
});
