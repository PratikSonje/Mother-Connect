'use client';

import { Baby, Bell, HeartHandshake, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';

export function StatsCards() {
  const { currentUser, children: allChildren, caregivers: allCaregivers, pickupRequests: allRequests, notifications } =
    useAppStore();

  const children = allChildren.filter((c) => c.parentId === currentUser.id);
  const caregivers = allCaregivers.filter((c) => c.parentId === currentUser.id);
  const pickupRequests = allRequests.filter((p) => p.parentId === currentUser.id);

  const approvedCaregivers = caregivers.filter((c) => c.status === 'approved').length;
  const activePickups = pickupRequests.filter((p) => p.status !== 'completed').length;
  const unreadAlerts = notifications.filter(
    (n) =>
      !n.read &&
      (n.recipientRole === 'parent' || n.recipientRole === 'both') &&
      n.userId === currentUser.id
  ).length;

  const pills = [
    {
      label: 'Children Protected',
      value: children.length,
      icon: Baby,
      bg: 'from-[#FFF0F5] to-white border-[#F5C2D7]',
      iconBg: 'bg-[#E91E7B] text-white',
    },
    {
      label: 'Verified Caregivers',
      value: approvedCaregivers,
      icon: ShieldCheck,
      bg: 'from-emerald-50/80 to-white border-emerald-200',
      iconBg: 'bg-emerald-600 text-white',
    },
    {
      label: 'Active Pickup Passes',
      value: activePickups,
      icon: HeartHandshake,
      bg: 'from-[#FDE8F1] to-white border-[#E5B8CC]',
      iconBg: 'bg-[#8B1A4A] text-white',
    },
    {
      label: 'Unread Safety Alerts',
      value: unreadAlerts,
      icon: Bell,
      bg: unreadAlerts > 0 ? 'from-rose-50 to-white border-rose-200' : 'from-gray-50 to-white border-gray-200',
      iconBg: unreadAlerts > 0 ? 'bg-rose-600 text-white' : 'bg-gray-500 text-white',
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {pills.map((item) => {
        const Icon = item.icon;
        return (
          <div
            key={item.label}
            className={`flex items-center gap-3 rounded-3xl border bg-gradient-to-br p-4 shadow-[0_6px_24px_rgba(139,26,74,0.06)] ${item.bg}`}
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm ${item.iconBg}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-heading text-2xl font-bold text-[#2D2D2D] leading-none">
                {item.value}
              </p>
              <p className="mt-1 text-[11px] sm:text-xs font-medium text-[#6B7280] leading-tight">
                {item.label}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
