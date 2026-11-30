'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, Clock, Eye, Menu, Sparkles, Trash2 } from 'lucide-react';
import { Logo } from './Logo';
import { ClerkUserMenu } from './ClerkUserMenu';
import { DemoUserMenu } from './DemoUserMenu';
import { NotificationDetailModal } from '@/components/notifications/NotificationDetailModal';
import { isClerkConfigured } from '@/lib/clerk-config';
import { formatNotificationDisplayTime } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import type { NotificationItem } from '@/types';

interface TopbarProps {
  mode: 'parent' | 'admin';
  onOpenMenu: () => void;
  title?: string;
}

export function Topbar({ mode, onOpenMenu, title }: TopbarProps) {
  const router = useRouter();
  const clerkActive = isClerkConfigured();
  const {
    currentUser,
    notifications,
    hydrateFromServer,
    markNotificationRead,
    markNotificationUnread,
    markAllNotificationsRead,
    deleteNotification,
  } = useAppStore();

  const [notifOpen, setNotifOpen] = React.useState(false);
  const [selectedNotifId, setSelectedNotifId] = React.useState<string | null>(null);
  const notifRef = React.useRef<HTMLDivElement>(null);

  const selectedNotif: NotificationItem | null = React.useMemo(
    () => notifications.find((n) => n.id === selectedNotifId) || null,
    [notifications, selectedNotifId]
  );

  React.useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const relevantNotifications = React.useMemo(
    () =>
      notifications.filter((n) =>
        mode === 'admin'
          ? n.recipientRole === 'school_admin' || n.recipientRole === 'both'
          : (n.recipientRole === 'parent' || n.recipientRole === 'both') &&
            (n.userId === currentUser.id || n.userId === 'all' || !n.userId)
      ),
    [notifications, mode, currentUser.id]
  );

  const unreadCount = relevantNotifications.filter((n) => !n.read).length;

  const openAdminTab = (tab: 'alerts' | 'otp_verify') => {
    setNotifOpen(false);
    window.dispatchEvent(new CustomEvent('moms-connect-admin-tab', { detail: tab }));
    router.push(`/school-admin?tab=${tab}`);
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[#F5D0E0]/70 bg-white/80 px-4 sm:px-6 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex h-10 w-10 items-center justify-center rounded-xl text-[#8B1A4A] hover:bg-[#FFF0F5] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="lg:hidden">
          <Logo href={mode === 'admin' ? '/school-admin' : '/dashboard'} size="sm" />
        </div>

        {title && (
          <div className="hidden lg:flex items-center gap-2 rounded-full bg-[#FFF0F5] px-3.5 py-1.5 border border-[#F5C2D7]">
            <Sparkles className="h-3.5 w-3.5 text-[#E91E7B]" />
            <span className="text-xs font-semibold text-[#8B1A4A]">{title}</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => {
              const next = !notifOpen;
              setNotifOpen(next);
              if (next) {
                hydrateFromServer(mode === 'admin' ? 'admin' : 'parent');
              }
            }}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#F5D0E0] bg-white text-[#8B1A4A] hover:bg-[#FFF0F5] transition-colors"
            aria-label="View notifications"
            aria-expanded={notifOpen}
            aria-haspopup="dialog"
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E91E7B] px-1 text-[10px] font-bold text-white shadow-sm">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              role="dialog"
              aria-label="Notifications and events"
              className="fixed inset-x-3 top-[4.25rem] sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 rounded-2xl border border-[#F5D0E0] bg-white shadow-2xl z-50 overflow-hidden"
            >
              <div className="flex items-center justify-between border-b border-[#F5D0E0]/70 bg-[#FFF7FA] px-4 py-3">
                <div>
                  <p className="text-xs font-bold text-[#8B1A4A]">
                    {mode === 'admin' ? 'Admin Events & Alerts' : 'Recent Safety Events'}
                  </p>
                  <p className="text-[11px] text-[#6B7280]">
                    {unreadCount > 0
                      ? `${unreadCount} unread alert${unreadCount > 1 ? 's' : ''}`
                      : 'All caught up'}
                  </p>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      markAllNotificationsRead(
                        mode === 'admin' ? 'school_admin' : 'parent'
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#E91E7B] hover:bg-[#FFF0F5]"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                {relevantNotifications.length === 0 ? (
                  <div className="px-4 py-8 text-center text-xs text-[#6B7280]">
                    No events recorded yet.
                  </div>
                ) : (
                  relevantNotifications.slice(0, 8).map((item) => (
                    <div
                      key={item.id}
                      className={`group flex items-start gap-2 px-4 py-3 transition-colors hover:bg-[#FFF7FA] ${
                        !item.read ? 'bg-[#FFF9FB]' : 'bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (!item.read) markNotificationRead(item.id);
                          setNotifOpen(false);
                          setSelectedNotifId(item.id);
                        }}
                        className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                      >
                        <span
                          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                            item.read ? 'bg-gray-200' : 'bg-[#E91E7B]'
                          }`}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#2D2D2D] leading-snug">
                            {item.title}
                          </p>
                          {item.description && (
                            <p className="mt-0.5 text-[11px] text-[#6B7280] line-clamp-2">
                              {item.description}
                            </p>
                          )}
                          <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-gray-400">
                            <Clock className="h-3 w-3" />
                            {formatNotificationDisplayTime(
                              item.timestamp,
                              item.displayTime
                            )}
                            <span className="ml-1 inline-flex items-center gap-0.5 text-[#E91E7B] font-medium">
                              <Eye className="h-2.5 w-2.5" /> Details
                            </span>
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteNotification(item.id);
                        }}
                        aria-label={`Delete notification: ${item.title}`}
                        className="mt-0.5 shrink-0 rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-[#F5D0E0]/70 bg-[#FFF7FA] px-4 py-2.5">
                {mode === 'admin' ? (
                  <button
                    type="button"
                    onClick={() => openAdminTab('alerts')}
                    className="w-full text-center text-xs font-semibold text-[#8B1A4A] hover:text-[#E91E7B]"
                  >
                    Open Admin Alerts Tab →
                  </button>
                ) : (
                  <Link
                    href="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block w-full text-center text-xs font-semibold text-[#8B1A4A] hover:text-[#E91E7B]"
                  >
                    View All Safety Alerts →
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        {clerkActive ? <ClerkUserMenu mode={mode} /> : <DemoUserMenu />}
      </div>

      <NotificationDetailModal
        notification={selectedNotif}
        open={Boolean(selectedNotif)}
        onClose={() => setSelectedNotifId(null)}
        onMarkRead={markNotificationRead}
        onMarkUnread={markNotificationUnread}
        onDelete={deleteNotification}
        onCustomAction={
          mode === 'admin' && selectedNotif
            ? () => {
                const targetTab =
                  selectedNotif.type === 'emergency_submitted'
                    ? 'otp_verify'
                    : 'alerts';
                setSelectedNotifId(null);
                openAdminTab(targetTab);
              }
            : undefined
        }
        actionLabel={
          mode === 'admin'
            ? selectedNotif?.type === 'emergency_submitted'
              ? 'Open OTP Verification'
              : 'Open Admin Alerts'
            : undefined
        }
      />
    </header>
  );
}
