'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  Bus,
  CheckCheck,
  CheckCircle2,
  Eye,
  Handshake,
  Info,
  School,
  Search,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NotificationDetailModal } from '@/components/notifications/NotificationDetailModal';
import { formatNotificationDisplayTime } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';
import type { NotificationCategory, NotificationItem, NotificationType } from '@/types';

const FILTER_TABS: { key: 'all' | NotificationCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pickup_drop', label: 'Bus & School' },
  { key: 'alerts', label: 'Emergency Pickup' },
  { key: 'school', label: 'School Notices' },
  { key: 'system', label: 'System' },
];

export default function NotificationsPage() {
  const {
    currentUser,
    notifications,
    markNotificationRead,
    markNotificationUnread,
    markAllNotificationsRead,
    deleteNotification,
    clearReadNotifications,
  } = useAppStore();
  const [filter, setFilter] = React.useState<'all' | NotificationCategory>('all');
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState('');
  const [selectedNotifId, setSelectedNotifId] = React.useState<string | null>(null);

  const parentNotifications = notifications.filter(
    (n) =>
      (n.recipientRole === 'parent' || n.recipientRole === 'both') &&
      (n.userId === currentUser.id || n.userId === 'all' || !n.userId)
  );

  const filtered = parentNotifications.filter((n) => {
    if (filter !== 'all' && n.category !== filter) return false;
    if (unreadOnly && n.read) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      n.title.toLowerCase().includes(q) ||
      (n.description || '').toLowerCase().includes(q)
    );
  });

  const unreadCount = parentNotifications.filter((n) => !n.read).length;
  const readCount = parentNotifications.length - unreadCount;
  const selectedNotif: NotificationItem | null =
    parentNotifications.find((n) => n.id === selectedNotifId) || null;

  const getTypeIcon = (type: NotificationType) => {
    switch (type) {
      case 'boarding':
        return {
          icon: Bus,
          color: 'bg-emerald-100 text-emerald-700',
        };
      case 'arrival':
        return {
          icon: School,
          color: 'bg-sky-100 text-sky-700',
        };
      case 'pickup_approved':
        return {
          icon: CheckCircle2,
          color: 'bg-emerald-100 text-emerald-700',
        };
      case 'emergency_submitted':
        return {
          icon: AlertTriangle,
          color: 'bg-[#FFD6E8] text-[#8B1A4A]',
        };
      case 'handover':
        return {
          icon: Handshake,
          color: 'bg-purple-100 text-purple-700',
        };
      default:
        return {
          icon: Info,
          color: 'bg-amber-100 text-amber-700',
        };
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#8B1A4A]">
            Parent Notifications &amp; Alerts
          </h1>
          <p className="text-sm text-[#6B7280]">
            Live event-driven alerts triggered when your child boards the bus, reaches
            school, or completes caregiver pickup.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAllNotificationsRead('parent')}
            disabled={unreadCount === 0}
          >
            <CheckCheck className="h-4 w-4 text-[#E91E7B]" />
            Mark all read ({unreadCount})
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => clearReadNotifications('parent')}
            disabled={readCount === 0}
            className="text-red-600 border-red-200 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            Clear Read ({readCount})
          </Button>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                filter === tab.key
                  ? 'bg-[#8B1A4A] text-white shadow-sm'
                  : 'bg-white text-[#6B7280] border border-[#F3D9E5] hover:bg-[#FFF0F5] hover:text-[#8B1A4A]'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setUnreadOnly((prev) => !prev)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              unreadOnly
                ? 'bg-[#E91E7B] text-white shadow-sm'
                : 'bg-white text-[#6B7280] border border-[#F3D9E5] hover:bg-[#FFF0F5] hover:text-[#8B1A4A]'
            }`}
          >
            Unread only
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search alerts..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Notification List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <Card className="p-8 text-center space-y-3">
            <Bell className="mx-auto h-9 w-9 text-[#E91E7B]/50" />
            <div>
              <p className="text-sm font-semibold text-[#2D2D2D]">
                No notifications yet
              </p>
              <p className="mt-1 text-xs text-[#6B7280] max-w-md mx-auto">
                Notifications are strictly event-driven. Start a bus trip on{' '}
                <Link href="/tracking" className="font-semibold text-[#E91E7B] underline">
                  Live Tracking
                </Link>{' '}
                (or the Driver App) to receive real boarding &amp; school-arrival alerts!
              </p>
            </div>
          </Card>
        ) : (
          filtered.map((item) => {
            const meta = getTypeIcon(item.type);
            const Icon = meta.icon;
            return (
              <Card
                key={item.id}
                className={`p-4 transition-all hover:shadow-sm ${
                  !item.read ? 'border-l-4 border-l-[#E91E7B] bg-white' : 'bg-white/80'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (!item.read) markNotificationRead(item.id);
                      setSelectedNotifId(item.id);
                    }}
                    className="flex items-start gap-3.5 text-left min-w-0 flex-1"
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${meta.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#2D2D2D] break-words">
                          {item.title}
                        </p>
                        {!item.read && <Badge variant="pink">Unread</Badge>}
                      </div>
                      {item.description && (
                        <p className="mt-0.5 text-xs text-[#6B7280] line-clamp-2 break-words">
                          {item.description}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] font-medium text-gray-400">
                        {formatNotificationDisplayTime(item.timestamp, item.displayTime)}
                      </p>
                    </div>
                  </button>

                  <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto justify-end sm:self-center shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (!item.read) markNotificationRead(item.id);
                        setSelectedNotifId(item.id);
                      }}
                    >
                      <Eye className="h-3.5 w-3.5 text-[#8B1A4A]" />
                      Details
                    </Button>
                    {item.link && (
                      <Link href={item.link}>
                        <Button variant="outline" size="sm">
                          View
                        </Button>
                      </Link>
                    )}
                    {!item.read && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => markNotificationRead(item.id)}
                      >
                        Mark read
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete notification: ${item.title}`}
                      onClick={() => deleteNotification(item.id)}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>

      <NotificationDetailModal
        notification={selectedNotif}
        open={Boolean(selectedNotif)}
        onClose={() => setSelectedNotifId(null)}
        onMarkRead={markNotificationRead}
        onMarkUnread={markNotificationUnread}
        onDelete={deleteNotification}
      />
    </div>
  );
}
