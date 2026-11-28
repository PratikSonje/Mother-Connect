'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Baby,
  Bell,
  Heart,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MapPin,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Logo } from './Logo';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

interface SidebarLink {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface SidebarProps {
  mode: 'parent' | 'admin';
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenQuickInfo?: (section: 'help' | 'settings') => void;
}

export function Sidebar({
  mode,
  mobileOpen,
  onCloseMobile,
  onOpenQuickInfo,
}: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, notifications, logoutDemo } = useAppStore();
  const unreadCount = notifications.filter(
    (n) =>
      !n.read &&
      (mode === 'admin'
        ? n.recipientRole === 'school_admin' || n.recipientRole === 'both'
        : (n.recipientRole === 'parent' || n.recipientRole === 'both') &&
          (n.userId === currentUser.id || n.userId === 'all' || !n.userId))
  ).length;

  const parentLinks: SidebarLink[] = [
    { href: '/dashboard', label: 'Family Home', icon: LayoutDashboard },
    { href: '/children', label: 'My Children', icon: Baby },
    { href: '/caregivers', label: 'Trusted Caregivers', icon: Users },
    { href: '/emergency-pickup', label: 'Emergency Pickup', icon: ShieldAlert },
    { href: '/tracking', label: 'Live Bus Map', icon: MapPin },
    {
      href: '/notifications',
      label: 'Safety Alerts',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  const adminLinks: SidebarLink[] = [
    {
      href: '/school-admin',
      label: 'School Verification Desk',
      icon: ShieldCheck,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  const links = mode === 'admin' ? adminLinks : parentLinks;

  const handleSignOut = () => {
    logoutDemo();
    onCloseMobile();
    router.push('/');
  };

  const navContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#6B1038] via-[#8B1A4A] to-[#9E2358] text-white shadow-2xl">
      <div className="flex items-center justify-between px-5 py-5 border-b border-white/15">
        <Logo
          href={mode === 'admin' ? '/school-admin' : '/dashboard'}
          showSubtext
          size="sm"
          light
        />
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-xl p-2 text-pink-100 hover:bg-white/10 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav
        className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-5"
        aria-label="Sidebar Navigation"
      >
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-pink-200/80">
          {mode === 'admin' ? 'School Admin Console' : 'Mother Safety Sanctuary'}
        </p>

        {links.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={cn(
                'flex min-h-[44px] items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all',
                active
                  ? 'bg-white text-[#8B1A4A] font-semibold shadow-md'
                  : 'text-pink-50/90 hover:bg-white/12 hover:text-white'
              )}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    active ? 'text-[#E91E7B]' : 'text-pink-200'
                  )}
                />
                {item.label}
              </span>
              {item.badge !== undefined && (
                <span
                  className={cn(
                    'rounded-full px-2 py-0.5 text-[11px] font-bold',
                    active
                      ? 'bg-[#E91E7B] text-white'
                      : 'bg-white text-[#8B1A4A]'
                  )}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}

        {mode === 'parent' && (
          <>
            <div className="my-4 border-t border-white/15" />
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-pink-200/80">
              Care &amp; Preferences
            </p>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenQuickInfo?.('help');
              }}
              className="flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium text-pink-50/90 hover:bg-white/12 hover:text-white"
            >
              <HelpCircle className="h-4 w-4 text-pink-200" />
              Help &amp; Support
            </button>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onOpenQuickInfo?.('settings');
              }}
              className="flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium text-pink-50/90 hover:bg-white/12 hover:text-white"
            >
              <Settings className="h-4 w-4 text-pink-200" />
              Profile &amp; Settings
            </button>
          </>
        )}
      </nav>

      <div className="border-t border-white/15 p-4 space-y-3">
        <div className="rounded-2xl bg-white/10 p-3 text-center backdrop-blur-xs">
          <p className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-pink-100">
            <Heart className="h-3.5 w-3.5 fill-pink-200 text-pink-200" />
            Because Every Child Matters
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[264px]">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-[280px] max-w-[85vw] shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
