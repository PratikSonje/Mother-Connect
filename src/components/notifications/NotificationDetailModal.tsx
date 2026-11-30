'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowUpRight,
  Bus,
  CheckCircle2,
  Clock,
  Handshake,
  Info,
  MailCheck,
  MailOpen,
  MapPin,
  School,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/dialog';
import {
  formatNotificationDisplayTime,
  formatNotificationFullDateTime,
} from '@/lib/utils';
import type { NotificationCategory, NotificationItem, NotificationType } from '@/types';

interface NotificationDetailModalProps {
  notification: NotificationItem | null;
  open: boolean;
  onClose: () => void;
  onMarkRead?: (id: string) => void;
  onMarkUnread?: (id: string) => void;
  onDelete?: (id: string) => void;
  readOnlyStatus?: boolean;
  actionHref?: string;
  actionLabel?: string;
  onCustomAction?: () => void;
}

const CATEGORY_LABELS: Record<NotificationCategory, string> = {
  alerts: 'Emergency & Safety Alert',
  pickup_drop: 'Bus & School Journey',
  school: 'School Announcement',
  system: 'System & Profile Notice',
};

function getVisualMeta(type: NotificationType) {
  switch (type) {
    case 'boarding':
      return {
        icon: Bus,
        color: 'bg-emerald-100 text-emerald-700',
        typeLabel: 'Bus Boarding',
      };
    case 'arrival':
      return {
        icon: School,
        color: 'bg-sky-100 text-sky-700',
        typeLabel: 'School Arrival',
      };
    case 'pickup_approved':
      return {
        icon: CheckCircle2,
        color: 'bg-emerald-100 text-emerald-700',
        typeLabel: 'Verification Update',
      };
    case 'emergency_submitted':
      return {
        icon: AlertTriangle,
        color: 'bg-[#FFD6E8] text-[#8B1A4A]',
        typeLabel: 'Emergency Pickup',
      };
    case 'handover':
      return {
        icon: Handshake,
        color: 'bg-purple-100 text-purple-700',
        typeLabel: 'Handover Completed',
      };
    default:
      return {
        icon: Info,
        color: 'bg-amber-100 text-amber-700',
        typeLabel: 'School Notice',
      };
  }
}

export function NotificationDetailModal({
  notification,
  open,
  onClose,
  onMarkRead,
  onMarkUnread,
  onDelete,
  readOnlyStatus = false,
  actionHref,
  actionLabel,
  onCustomAction,
}: NotificationDetailModalProps) {
  if (!notification) return null;

  const meta = getVisualMeta(notification.type);
  const Icon = meta.icon;
  const info = notification.metadata;
  const relativeTime = formatNotificationDisplayTime(
    notification.timestamp,
    notification.displayTime
  );
  const fullTime = formatNotificationFullDateTime(
    notification.timestamp,
    notification.displayTime
  );

  const linkHref = actionHref ?? notification.link;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Notification Details"
      description={`${CATEGORY_LABELS[notification.category]} • ${meta.typeLabel}`}
    >
      <div className="space-y-4">
        {/* Header Summary */}
        <div className="flex items-start gap-3.5 rounded-2xl border border-[#F5D0E0] bg-[#FFF7FA] p-4">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${meta.color}`}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={notification.read ? 'neutral' : 'pink'}>
                {notification.read ? 'Read' : 'Unread'}
              </Badge>
              <Badge variant="info">{meta.typeLabel}</Badge>
            </div>
            <h3 className="font-heading text-sm sm:text-base font-bold text-[#2D2D2D] leading-snug break-words">
              {notification.title}
            </h3>
          </div>
        </div>

        {/* Full Message */}
        {notification.description && (
          <div className="rounded-2xl border border-gray-100 bg-white p-3.5 sm:p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280] mb-1">
              Full Message
            </p>
            <p className="text-xs sm:text-sm text-[#2D2D2D] leading-relaxed whitespace-pre-wrap break-words">
              {notification.description}
            </p>
          </div>
        )}

        {/* Structured Context & Metadata */}
        <div className="grid gap-2.5 sm:grid-cols-2 rounded-2xl border border-[#F3D9E5] bg-[#FFF7FA]/70 p-4 text-xs">
          <div className="flex items-start gap-2">
            <Clock className="h-4 w-4 text-[#E91E7B] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#6B7280]">Recorded Time</p>
              <p className="font-medium text-[#2D2D2D]">{relativeTime}</p>
              {fullTime && (
                <p className="text-[11px] text-[#6B7280]">{fullTime}</p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-2">
            <User className="h-4 w-4 text-[#8B1A4A] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#6B7280]">Source / Sender</p>
              <p className="font-medium text-[#2D2D2D]">
                {info?.senderName ||
                  (notification.type === 'school_notice'
                    ? 'School Administrator'
                    : notification.type === 'boarding' || notification.type === 'arrival'
                    ? 'Bus Driver / Live GPS'
                    : "MOM'S CONNECT Safety System")}
              </p>
            </div>
          </div>

          {(info?.recipientLabel || info?.childName) && (
            <div className="flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#6B7280]">
                  {info?.childName ? 'Student / Recipient' : 'Recipients'}
                </p>
                <p className="font-medium text-[#2D2D2D]">
                  {info?.recipientLabel || info?.childName}
                </p>
                {typeof info?.recipientCount === 'number' && info.recipientCount > 1 && (
                  <p className="text-[11px] text-[#6B7280]">
                    Delivered to {info.recipientCount} parent accounts
                  </p>
                )}
              </div>
            </div>
          )}

          {(info?.busNo || info?.busRoute) && (
            <div className="flex items-start gap-2">
              <Bus className="h-4 w-4 text-[#E91E7B] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#6B7280]">School Bus &amp; Route</p>
                <p className="font-medium text-[#2D2D2D]">
                  {[info.busNo, info.busRoute].filter(Boolean).join(' • ')}
                </p>
              </div>
            </div>
          )}

          {info?.schoolName && (
            <div className="flex items-start gap-2">
              <School className="h-4 w-4 text-[#8B1A4A] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#6B7280]">School</p>
                <p className="font-medium text-[#2D2D2D]">{info.schoolName}</p>
              </div>
            </div>
          )}

          {info?.locationLabel && (
            <div className="flex items-start gap-2 sm:col-span-2 min-w-0">
              <MapPin className="h-4 w-4 text-[#E91E7B] shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="font-semibold text-[#6B7280]">Pickup / Event Location</p>
                <p className="font-medium text-[#2D2D2D] break-words">
                  {info.locationLabel}
                </p>
              </div>
            </div>
          )}

          <div className="sm:col-span-2 border-t border-[#F3D9E5] pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#6B7280]">
            <span>
              Reference ID:{' '}
              <code className="font-mono font-semibold text-[#8B1A4A]">
                {notification.id}
              </code>
            </span>
            <span>Category: {CATEGORY_LABELS[notification.category]}</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {!readOnlyStatus && !notification.read && onMarkRead && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onMarkRead(notification.id)}
              >
                <MailOpen className="h-3.5 w-3.5 text-[#E91E7B]" />
                Mark as Read
              </Button>
            )}
            {!readOnlyStatus && notification.read && onMarkUnread && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onMarkUnread(notification.id)}
              >
                <MailCheck className="h-3.5 w-3.5 text-[#8B1A4A]" />
                Mark as Unread
              </Button>
            )}
            {onDelete && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-red-200 text-red-600 hover:bg-red-50"
                onClick={() => {
                  onDelete(notification.id);
                  onClose();
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Notification
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onCustomAction ? (
              <Button type="button" variant="gradient" size="sm" onClick={onCustomAction}>
                {actionLabel || 'Open Section'}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            ) : linkHref ? (
              <Link href={linkHref} onClick={onClose}>
                <Button type="button" variant="gradient" size="sm">
                  {actionLabel || 'Open Related View'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </Modal>
  );
}
