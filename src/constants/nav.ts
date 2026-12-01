import { BarChart3, BookOpen, CalendarRange, Inbox, LayoutDashboard, ListChecks, Repeat, Settings, Sparkles, Sun, Target, type LucideIcon } from 'lucide-react';

/** `label` is the English fallback; UI should prefer t(`common.nav.${id}`). */
export interface NavItem { to: string; id: string; label: string; icon: LucideIcon; match?: string }
export interface NavGroup { id: string | null; label: string | null; items: NavItem[] }

/** Navigation grouped by ORBITA's four pillars: plan, act, track, reflect. */
export const NAV: NavGroup[] = [
  { id: null, label: null, items: [{ to: '/', id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard }] },
  { id: 'plan', label: 'Plan', items: [
    { to: '/planning/daily', id: 'planning', label: 'Planning', icon: CalendarRange, match: '/planning' },
    { to: '/goals', id: 'goals', label: 'Goals', icon: Target },
    { to: '/tasks', id: 'allTasks', label: 'All tasks', icon: ListChecks },
  ] },
  { id: 'act', label: 'Act', items: [
    { to: '/my-day', id: 'myDay', label: 'My Day', icon: Sun },
    { to: '/activities', id: 'activities', label: 'Activities', icon: Sparkles },
    { to: '/inbox', id: 'inbox', label: 'Inbox', icon: Inbox },
  ] },
  { id: 'track', label: 'Track', items: [
    { to: '/habits', id: 'habits', label: 'Habits', icon: Repeat },
    { to: '/analytics', id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ] },
  { id: 'reflect', label: 'Reflect', items: [{ to: '/journal', id: 'journal', label: 'Journal', icon: BookOpen }] },
];
export const SETTINGS_NAV: NavItem = { to: '/settings', id: 'settings', label: 'Settings', icon: Settings };
