'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  Bus,
  CheckCheck,
  CheckCircle2,
  Handshake,
  Info,
  School,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAppStore } from '@/store/useAppStore';
import type { NotificationCategory, NotificationType } from '@/types';

const FILTER_TABS: { key: 'all' | NotificationCategory; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'pickup_drop', label: 'Bus & School' },
  { key: 'alerts', label: 'Emergency Pickup' },
  { key: 'school', label: 'School Notices' },
  { key: 'system', label: 'System' },
];

export default function NotificationsPage() {
  const { currentUser, notifications, markNotificationRead, markAllNotificationsRead } =
    useAppStore();
  const [filter, setFilter] = React.useState<'all' | NotificationCategory>('all');

  const parentNotifications = notifications.filter(
    (n) =>
      (n.recipientRole === 'parent' || n.recipientRole === 'both') &&
      (n.userId === currentUser.id || n.userId === 'all' || !n.userId)
  );

  const filtered =
    filter === 'all'
      ? parentNotifications
      : parentNotifications.filter((n) => n.category === filter);

  const unreadCount = parentNotifications.filter((n) => !n.read).length;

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

        <Button
          variant="outline"
          size="sm"
          onClick={() => markAllNotificationsRead('parent')}
          disabled={unreadCount === 0}
        >
          <CheckCheck className="h-4 w-4 text-[#E91E7B]" />
          Mark all as read ({unreadCount})
        </Button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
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
                className={`p-4 transition-all ${
                  !item.read ? 'border-l-4 border-l-[#E91E7B] bg-white' : 'bg-white/80'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${meta.color}`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[#2D2D2D]">
                          {item.title}
                        </p>
                        {!item.read && <Badge variant="pink">Unread</Badge>}
                      </div>
                      {item.description && (
                        <p className="mt-0.5 text-xs text-[#6B7280]">
                          {item.description}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] font-medium text-gray-400">
                        {item.displayTime}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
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
                        Mark as read
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
