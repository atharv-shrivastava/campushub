import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  Megaphone,
  ShieldAlert,
  Sparkles,
  Store,
  Tag,
  TrendingUp,
  UserCircle,
  Users,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CampusLogo } from './CampusIllustrations';
import { NotificationDrawer } from './NotificationDrawer';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDENT_NAV: NavItem[] = [
  { to: '/student/home', label: 'Home', icon: Home },
  { to: '/student/academics', label: 'Academics', icon: BookOpen },
  { to: '/student/campus', label: 'Campus', icon: CalendarDays },
  { to: '/student/discover', label: 'Discover', icon: Compass },
  { to: '/student/profile', label: 'Profile', icon: UserCircle },
];

const CLUB_NAV: NavItem[] = [
  { to: '/club/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/club/events', label: 'Events', icon: CalendarDays },
  { to: '/club/posts', label: 'Posts', icon: Megaphone },
  { to: '/club/members', label: 'Members', icon: Users },
  { to: '/club/profile', label: 'Profile', icon: UserCircle },
];

const BUSINESS_NAV: NavItem[] = [
  { to: '/business/overview', label: 'Overview', icon: LayoutDashboard },
  { to: '/business/listing', label: 'Listing', icon: Store },
  { to: '/business/promotions', label: 'Promotions', icon: Tag },
  { to: '/business/insights', label: 'Insights', icon: TrendingUp },
  { to: '/business/profile', label: 'Profile', icon: UserCircle },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/admin/moderation', label: 'Moderation', icon: ShieldAlert },
  { to: '/admin/verification', label: 'Verify', icon: CheckCircle2 },
  { to: '/admin/colleges', label: 'Colleges', icon: Building2 },
];

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const { user, unreadCount, logout } = useAuth();
  const [notifOpen, setNotifOpen] = useState(false);
  const navigate = useNavigate();

  if (!user) return null;

  const navItems =
    user.role === 'STUDENT'
      ? STUDENT_NAV
      : user.role === 'CLUB'
        ? CLUB_NAV
        : user.role === 'BUSINESS'
          ? BUSINESS_NAV
          : ADMIN_NAV;

  const roleTheme =
    user.role === 'STUDENT'
      ? {
          accent: '#0E9F87',
          pillBg: 'bg-[#CCFBF1] text-[#065F4F]',
          activeNav: 'bg-[#0E9F87] text-white shadow-sm',
          label: user.studentProfile?.college?.shortName
            ? `${user.studentProfile.college.shortName} · ${user.studentProfile.branchCode} Sem ${user.studentProfile.semester}`
            : 'Student Workspace',
        }
      : user.role === 'CLUB'
        ? {
            accent: '#F05D43',
            pillBg: 'bg-[#FFE4DE] text-[#9A2B17]',
            activeNav: 'bg-[#F05D43] text-white shadow-sm',
            label: user.ownedClubs?.[0]?.name || 'Club Workspace',
          }
        : user.role === 'BUSINESS'
          ? {
              accent: '#4F46E5',
              pillBg: 'bg-[#E0E7FF] text-[#312E81]',
              activeNav: 'bg-[#4F46E5] text-white shadow-sm',
              label: user.businessProfile?.businessName || 'Business Studio',
            }
          : {
              accent: '#162238',
              pillBg: 'bg-[#162238] text-white',
              activeNav: 'bg-[#162238] text-white shadow-sm',
              label: 'Platform Governance',
            };

  return (
    <div className="min-h-screen bg-[#FCF9F4] pb-20 md:pb-8">
      {/* Top Color Accent Strip matching PRD Cover */}
      <div className="grid h-1.5 w-full grid-cols-4">
        <div className="bg-[#0E9F87]" />
        <div className="bg-[#F05D43]" />
        <div className="bg-[#F59E0B]" />
        <div className="bg-[#4F46E5]" />
      </div>

      {/* Editorial Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[#E6DEC9] bg-[#FCF9F4]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(navItems[0].to)}
              className="text-left focus:outline-none"
              aria-label="CampusHub Home"
            >
              <CampusLogo />
            </button>
            <span className={`hidden sm:inline-flex editorial-pill ${roleTheme.pillBg}`}>
              {roleTheme.label}
            </span>
          </div>

          {/* Desktop Navigation Pills */}
          <nav className="hidden items-center gap-1.5 rounded-2xl border border-[#E6DEC9] bg-white p-1.5 md:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                      isActive ? roleTheme.activeNav : 'text-[#51607A] hover:bg-[#F4EDE2] hover:text-[#162238]'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            {user.role === 'STUDENT' && (
              <button
                onClick={() => navigate('/student/profile')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#F59E0B]/40 bg-[#FEF3C7] px-3 py-1.5 text-xs font-extrabold text-[#92400E] transition hover:bg-[#FDE68A]"
                title="Contribution Karma"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#D97706]" />
                <span>{user.karmaPoints} Karma</span>
              </button>
            )}

            <button
              onClick={() => setNotifOpen(true)}
              className="relative rounded-xl border border-[#E6DEC9] bg-white p-2 text-[#162238] transition hover:bg-[#F4EDE2]"
              aria-label="Open notifications"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F05D43] px-1 text-[10px] font-extrabold text-white">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E6DEC9] bg-white px-3 py-2 text-xs font-bold text-[#51607A] transition hover:border-[#F05D43] hover:text-[#C83D24]"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Switch / Exit</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{children}</main>

      {/* Mobile-First Accessible Bottom Navigation (Section 8.3) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-[#E6DEC9] bg-white/95 px-2 py-1.5 backdrop-blur-sm md:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex min-w-[58px] flex-col items-center gap-0.5 rounded-xl px-2 py-1.5 text-[11px] font-bold transition ${
                    isActive ? roleTheme.activeNav : 'text-[#51607A]'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <NotificationDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
}
