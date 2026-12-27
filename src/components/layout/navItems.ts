// (c) 2026 Aditya Raj, AI Roadmap Tracker. All rights reserved. Permission required before reuse: see LICENSE, AGENTS.md and https://aadi-to-do.vercel.app/developed
// Ownership-Token: AR-QMYAIBHUZP
import {
  BarChart3,
  BookOpen,
  Calendar,
  Code2,
  FolderKanban,
  Home,
  Layers,
  Map as MapIcon,
  Settings,
} from 'lucide-react';

export const SIDEBAR_NAV_ITEMS = [
  { to: '/app', label: 'Dashboard', icon: Home, match: (p: string) => p === '/' || p === '/app' || p === '/dashboard' },
  {
    to: '/roadmap',
    label: 'Roadmap',
    icon: MapIcon,
    match: (p: string) => p.startsWith('/roadmap') || p.startsWith('/month/') || p.startsWith('/week/'),
  },
  { to: '/dsa', label: 'DSA Journal', icon: Code2, match: (p: string) => p.startsWith('/dsa') },
  { to: '/practice', label: 'Practice Library', icon: Layers, match: (p: string) => p.startsWith('/practice') },
  { to: '/projects', label: 'Projects', icon: FolderKanban, match: (p: string) => p.startsWith('/projects') },
  { to: '/log', label: 'Study Log', icon: Calendar, match: (p: string) => p.startsWith('/log') },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, match: (p: string) => p.startsWith('/analytics') },
  { to: '/resources', label: 'Resources', icon: BookOpen, match: (p: string) => p.startsWith('/resources') },
  { to: '/settings', label: 'Settings', icon: Settings, match: (p: string) => p.startsWith('/settings') },
] as const;
