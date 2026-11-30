'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowRight, Calendar, Eye, Heart, ShieldCheck, Trash2, Users } from 'lucide-react';
import { StatsCards } from '@/components/dashboard/StatsCards';
import { ChildCard } from '@/components/dashboard/ChildCard';
import { QuickActions } from '@/components/dashboard/QuickActions';
import { NotificationDetailModal } from '@/components/notifications/NotificationDetailModal';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAppStore } from '@/store/useAppStore';
import { APP_HERO_QUOTE } from '@/lib/constants';
import { formatNotificationDisplayTime, getInitials } from '@/lib/utils';

export default function DashboardPage() {
  const {
    currentUser,
    children: allChildren,
    caregivers: allCaregivers,
    notifications,
    pickupRequests: allPickups,
    markNotificationRead,
    markNotificationUnread,
    deleteNotification,
  } = useAppStore();

  const children = allChildren.filter((c) => c.parentId === currentUser.id);
  const caregivers = allCaregivers.filter((c) => c.parentId === currentUser.id);
  const pickupRequests = allPickups.filter((p) => p.parentId === currentUser.id);

  const [todayLabel, setTodayLabel] = React.useState('Today');
  const [selectedNotifId, setSelectedNotifId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const formatted = new Date().toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    setTodayLabel(formatted);
  }, []);

  const firstName = currentUser.name.split(' ')[0] || 'Mom';
  const latestAlerts = notifications
    .filter(
      (n) =>
        (n.recipientRole === 'parent' || n.recipientRole === 'both') &&
        (n.userId === currentUser.id || n.userId === 'all' || !n.userId)
    )
    .slice(0, 4);
  const selectedNotif =
    notifications.find((n) => n.id === selectedNotifId) || null;
  const activePickup = pickupRequests.find((p) => p.status !== 'completed');
  const approvedCaregivers = caregivers.filter((c) => c.status === 'approved');

  return (
    <div className="space-y-6">
      {/* Warm Maternal Hero Banner */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#6B1038] via-[#8B1A4A] to-[#E91E7B] p-6 sm:p-8 text-white shadow-[0_16px_44px_rgba(139,26,74,0.22)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-white/10 blur-xl" />
        <div className="pointer-events-none absolute -bottom-10 left-1/3 h-36 w-36 rounded-full bg-pink-300/20 blur-xl" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
              <Heart className="h-3.5 w-3.5 fill-pink-200 text-pink-200" />
              Mother&rsquo;s Safety Sanctuary
            </span>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold">
              Hello, {firstName}! 👋
            </h1>
            <p className="text-xs sm:text-sm text-pink-100 max-w-xl leading-relaxed">
              &ldquo;{APP_HERO_QUOTE}&rdquo;
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
            <div className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-4 py-2 text-xs font-semibold backdrop-blur-xs">
              <Calendar className="h-4 w-4 text-pink-200" />
              <span>{todayLabel}</span>
            </div>
            <div className="flex items-center gap-2 rounded-2xl bg-white/10 px-3 py-1.5 text-xs">
              <Users className="h-3.5 w-3.5 text-pink-200" />
              <span>{approvedCaregivers.length} Verified Caregivers Ready</span>
            </div>
          </div>
        </div>
      </div>

      {/* Soft Pill Stats */}
      <StatsCards />

      {/* Main Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-[#8B1A4A]">
                Your Children&rsquo;s Live Status
              </h2>
              <Link
                href="/children"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#E91E7B] hover:underline"
              >
                Manage Profiles <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="space-y-3">
              {children.length === 0 ? (
                <Card className="p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#8B1A4A]">
                    No children added yet
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    Add your child&rsquo;s school and pickup location in My Children to begin.
                  </p>
                  <Link
                    href="/children"
                    className="inline-block text-xs font-semibold text-[#E91E7B] underline"
                  >
                    + Add Child Profile
                  </Link>
                </Card>
              ) : (
                children.map((child) => <ChildCard key={child.id} child={child} />)
              )}
            </div>
          </section>

          {/* Trusted Caregiver Circle */}
          <Card className="p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-heading text-base font-bold text-[#8B1A4A]">
                  Your Trusted Caregiver Circle
                </h3>
                <p className="text-xs text-[#6B7280]">
                  Approved family members who can receive a school pickup OTP
                </p>
              </div>
              <Link
                href="/caregivers"
                className="text-xs font-semibold text-[#E91E7B] hover:underline"
              >
                Manage →
              </Link>
            </div>
            {caregivers.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#F3D9E5] bg-[#FFF7FA] p-4 text-xs text-[#6B7280]">
                No caregivers registered yet.{' '}
                <Link href="/caregivers?add=true" className="font-semibold text-[#E91E7B] underline">
                  Add a trusted caregiver
                </Link>
                .
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-3">
                {caregivers.slice(0, 3).map((cg) => (
                  <div
                    key={cg.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#F5D0E0] bg-[#FFF7FA] p-3"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8B1A4A] to-[#E91E7B] text-xs font-bold text-white">
                      {getInitials(cg.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#2D2D2D]">
                        {cg.name}
                      </p>
                      <p className="text-[11px] text-[#6B7280]">{cg.relationship}</p>
                      <span
                        className={`mt-0.5 inline-block text-[10px] font-semibold ${
                          cg.status === 'approved'
                            ? 'text-emerald-700'
                            : 'text-amber-600'
                        }`}
                      >
                        {cg.status === 'approved' ? '✓ School Verified' : '⏳ Pending'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Recent Notifications */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Recent Safety Alerts &amp; Updates</CardTitle>
              <Link
                href="/notifications"
                className="text-xs font-semibold text-[#E91E7B] hover:underline"
              >
                View All
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {latestAlerts.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#F3D9E5] bg-[#FFF7FA] p-4 text-xs text-[#6B7280]">
                  No alerts yet. Real-time notifications appear automatically when your child
                  boards the bus, reaches school, or an emergency pickup handover occurs.
                </p>
              ) : (
                latestAlerts.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-gray-100 bg-[#FFF7FA] p-3.5 transition-colors hover:border-[#F5C2D7]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!item.read) markNotificationRead(item.id);
                        setSelectedNotifId(item.id);
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-sm font-medium text-[#2D2D2D] break-words">
                        {item.title}
                      </p>
                      {item.description && (
                        <p className="mt-0.5 text-xs text-[#6B7280] line-clamp-2 break-words">
                          {item.description}
                        </p>
                      )}
                      <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#E91E7B]">
                        <Eye className="h-3 w-3" /> View Details
                      </span>
                    </button>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span className="text-[11px] text-[#6B7280]">
                        {formatNotificationDisplayTime(item.timestamp, item.displayTime)}
                      </span>
                      <div className="flex items-center gap-1">
                        {!item.read && <Badge variant="pink">New</Badge>}
                        <button
                          type="button"
                          onClick={() => deleteNotification(item.id)}
                          aria-label={`Delete alert: ${item.title}`}
                          className="rounded-lg p-1 text-gray-400 hover:bg-red-50 hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6 lg:col-span-4">
          <QuickActions />

          {activePickup && (
            <Card className="overflow-hidden border-[#E91E7B]/40 bg-gradient-to-br from-white to-[#FFF0F5]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base text-[#8B1A4A]">
                    Active Caregiver Gate Pass
                  </CardTitle>
                  <Badge variant="warning">In Progress</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <p className="text-[#2D2D2D]">
                  <strong>Child:</strong> {activePickup.childName}
                </p>
                <p className="text-[#2D2D2D]">
                  <strong>Caregiver:</strong> {activePickup.caregiverName}
                </p>
                <p className="text-[#2D2D2D]">
                  <strong>Scheduled:</strong> {activePickup.date} at {activePickup.time}
                </p>
                <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-2.5 border border-[#F3D9E5]">
                  <span className="font-semibold text-[#6B7280]">Caregiver OTP</span>
                  <span className="font-heading text-lg font-bold tracking-widest text-[#8B1A4A]">
                    {activePickup.otp}
                  </span>
                </div>
                <Link
                  href="/emergency-pickup"
                  className="mt-1 inline-flex items-center gap-1.5 font-semibold text-[#E91E7B] hover:underline"
                >
                  <ShieldCheck className="h-4 w-4" />
                  View Gate Pass &amp; Status →
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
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
