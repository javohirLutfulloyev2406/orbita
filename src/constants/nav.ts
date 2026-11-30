import { BarChart3, BookOpen, CalendarRange, Inbox, LayoutDashboard, ListChecks, Repeat, Settings, Sparkles, Sun, Target, type LucideIcon } from 'lucide-react';

export interface NavItem { to: string; label: string; icon: LucideIcon; match?: string }
export interface NavGroup { label: string | null; items: NavItem[] }

/** Navigation grouped by ORBITA's four pillars: plan, act, track, reflect. */
export const NAV: NavGroup[] = [
  { label: null, items: [{ to: '/', label: 'Dashboard', icon: LayoutDashboard }] },
  { label: 'Plan', items: [
    { to: '/planning/daily', label: 'Planning', icon: CalendarRange, match: '/planning' },
    { to: '/goals', label: 'Goals', icon: Target },
    { to: '/tasks', label: 'All tasks', icon: ListChecks },
  ] },
  { label: 'Act', items: [
    { to: '/my-day', label: 'My Day', icon: Sun },
    { to: '/activities', label: 'Activities', icon: Sparkles },
    { to: '/inbox', label: 'Inbox', icon: Inbox },
  ] },
  { label: 'Track', items: [
    { to: '/habits', label: 'Habits', icon: Repeat },
    { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  ] },
  { label: 'Reflect', items: [{ to: '/journal', label: 'Journal', icon: BookOpen }] },
];
export const SETTINGS_NAV: NavItem = { to: '/settings', label: 'Settings', icon: Settings };
