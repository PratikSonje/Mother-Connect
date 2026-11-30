'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Baby,
  Bell,
  Home,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

export function MobileNav() {
  const pathname = usePathname();
  const { currentUser, notifications } = useAppStore();
  const unreadCount = notifications.filter(
    (n) =>
      !n.read &&
      (n.recipientRole === 'parent' || n.recipientRole === 'both') &&
      (n.userId === currentUser.id || n.userId === 'all' || !n.userId)
  ).length;

  const items = [
    { href: '/dashboard', label: 'Home', icon: Home },
    { href: '/children', label: 'Children', icon: Baby },
    { href: '/tracking', label: 'Bus Map', icon: MapPin },
    { href: '/emergency-pickup', label: 'Pickup', icon: ShieldAlert },
    {
      href: '/notifications',
      label: 'Alerts',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  return (
    <div className="fixed bottom-0 inset-x-0 z-30 px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-1 pointer-events-none lg:hidden">
      <nav
        className="pointer-events-auto mx-auto flex h-16 max-w-md items-center justify-around rounded-2xl border border-[#F5C2D7] bg-white/90 px-2 shadow-[0_10px_30px_rgba(139,26,74,0.16)] backdrop-blur-xl"
        aria-label="Mobile Bottom Navigation"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex min-h-[44px] min-w-[54px] flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-medium transition-all',
                active
                  ? 'bg-[#FFF0F5] text-[#8B1A4A] font-semibold'
                  : 'text-[#6B7280] hover:text-[#8B1A4A]'
              )}
            >
              <Icon
                className={cn(
                  'h-5 w-5',
                  active ? 'text-[#E91E7B]' : 'text-[#6B7280]'
                )}
              />
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="absolute right-1.5 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E91E7B] px-1 text-[9px] font-bold text-white">
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
