'use client';

import * as React from 'react';
import {
  ArchiveRestore,
  Bell,
  Bus,
  CheckCheck,
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Handshake,
  IdCard,
  KeyRound,
  Phone,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { NotificationDetailModal } from '@/components/notifications/NotificationDetailModal';
import { useAppStore } from '@/store/useAppStore';
import { formatNotificationDisplayTime, getInitials } from '@/lib/utils';
import type { NotificationItem } from '@/types';

type AdminTab =
  | 'otp_verify'
  | 'alerts'
  | 'parents'
  | 'students'
  | 'drivers'
  | 'caregivers'
  | 'handovers'
  | 'notify';

export default function SchoolAdminPage() {
  const {
    adminParents,
    children,
    deletedChildren,
    extraSchoolStudents,
    drivers,
    caregivers,
    pickupRequests,
    handoverRecords,
    notifications,
    sentAnnouncements,
    autoCleanedCount,
    addDriver,
    toggleDriverActive,
    removeDriver,
    updateChild,
    adminDeleteStudent,
    restoreDeletedStudent,
    purgeDeletedStudents,
    setCaregiverStatus,
    verifyPickupRequest,
    completePickupHandover,
    sendAdminNotification,
    markNotificationRead,
    markNotificationUnread,
    markAllNotificationsRead,
    deleteNotification,
    clearReadNotifications,
  } = useAppStore();

  const [activeTab, setActiveTab] = React.useState<AdminTab>('otp_verify');

  React.useEffect(() => {
    const validTabs: AdminTab[] = [
      'otp_verify',
      'alerts',
      'parents',
      'students',
      'drivers',
      'caregivers',
      'handovers',
      'notify',
    ];
    const applyQueryTab = () => {
      const tab = new URLSearchParams(window.location.search).get('tab') as AdminTab | null;
      if (tab && validTabs.includes(tab)) {
        setActiveTab(tab);
      }
    };
    applyQueryTab();
    const onTabEvent = (e: Event) => {
      const detail = (e as CustomEvent<AdminTab>).detail;
      if (detail && validTabs.includes(detail)) {
        setActiveTab(detail);
      }
    };
    window.addEventListener('moms-connect-admin-tab', onTabEvent);
    return () => window.removeEventListener('moms-connect-admin-tab', onTabEvent);
  }, []);

  // OTP Verification Lookup state
  const [otpInput, setOtpInput] = React.useState('');
  const [verifiedRequestId, setVerifiedRequestId] = React.useState<string | null>(
    null
  );
  const [otpError, setOtpError] = React.useState('');

  // Students filter
  const [studentSearch, setStudentSearch] = React.useState('');

  // Driver creation form
  const [drvName, setDrvName] = React.useState('');
  const [drvPhone, setDrvPhone] = React.useState('');
  const [drvBusNo, setDrvBusNo] = React.useState('');
  const [drvRoute, setDrvRoute] = React.useState('');
  const [drvUser, setDrvUser] = React.useState('');
  const [drvPass, setDrvPass] = React.useState('');
  const [drvMsg, setDrvMsg] = React.useState<{ ok: boolean; text: string } | null>(
    null
  );

  // Send Notification state
  const [recipientGroup, setRecipientGroup] = React.useState('all');
  const [notifSubject, setNotifSubject] = React.useState('');
  const [notifMessage, setNotifMessage] = React.useState('');
  const [notifSending, setNotifSending] = React.useState(false);
  const [notifFeedback, setNotifFeedback] = React.useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  // Admin Alert search/filter & Notification Detail modal
  const [alertFilter, setAlertFilter] = React.useState<'all' | 'unread' | 'emergency'>('all');
  const [alertSearch, setAlertSearch] = React.useState('');
  const [selectedNotif, setSelectedNotif] = React.useState<{
    item: NotificationItem;
    readOnlyStatus?: boolean;
  } | null>(null);

  const adminNotifications = notifications.filter(
    (n) => n.recipientRole === 'school_admin' || n.recipientRole === 'both'
  );
  const unreadAdminAlerts = adminNotifications.filter((n) => !n.read).length;
  const readAdminAlerts = adminNotifications.length - unreadAdminAlerts;
  const filteredAdminAlerts = adminNotifications.filter((n) => {
    if (alertFilter === 'unread' && n.read) return false;
    if (
      alertFilter === 'emergency' &&
      n.type !== 'emergency_submitted' &&
      n.type !== 'handover'
    ) {
      return false;
    }
    const q = alertSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      n.title.toLowerCase().includes(q) ||
      (n.description || '').toLowerCase().includes(q)
    );
  });

  const pendingCaregiversCount = caregivers.filter(
    (c) => c.status === 'pending'
  ).length;
  const activePickupsCount = pickupRequests.filter(
    (p) => p.status !== 'completed'
  ).length;

  // Combine parent children + extra school roster into one unified Student Directory
  const allStudents = React.useMemo(() => {
    const parentSide = children.map((c) => ({
      id: c.id,
      parentId: c.parentId,
      name: c.name,
      grade: c.grade,
      section: c.section,
      parentName: c.emergencyContactName,
      parentPhone: c.emergencyContact,
      busNo: c.busNo,
      busRoute: c.busRoute,
      pickupStop: c.pickupLocation.label,
      bloodGroup: c.bloodGroup,
      status: c.status,
    }));
    return [
      ...parentSide,
      ...extraSchoolStudents.map((s) => ({ ...s, parentId: 'all' })),
    ];
  }, [children, extraSchoolStudents]);

  const filteredStudents = allStudents.filter((s) => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.grade.toLowerCase().includes(q) ||
      s.busNo.toLowerCase().includes(q) ||
      s.parentName.toLowerCase().includes(q)
    );
  });

  const matchedRequest = verifiedRequestId
    ? pickupRequests.find((r) => r.id === verifiedRequestId) || null
    : null;
  const matchedCaregiver = matchedRequest
    ? caregivers.find((c) => c.id === matchedRequest.caregiverId) || null
    : null;

  const handleOtpLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError('');
    const code = otpInput.trim();
    if (!code) {
      setOtpError('Please enter the 4-digit OTP shared by the caregiver.');
      return;
    }
    const found = pickupRequests.find((r) => r.otp === code);
    if (!found) {
      setVerifiedRequestId(null);
      setOtpError(
        `No pickup request found with OTP "${code}". Verify the code with the caregiver.`
      );
      return;
    }
    setVerifiedRequestId(found.id);
    if (found.status === 'school_notified' || found.status === 'requested') {
      verifyPickupRequest(found.id);
    }
  };

  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    setDrvMsg(null);
    if (
      !drvName.trim() ||
      !drvPhone.trim() ||
      !drvBusNo.trim() ||
      !drvRoute.trim() ||
      !drvUser.trim() ||
      drvPass.length < 4
    ) {
      setDrvMsg({
        ok: false,
        text: 'Fill all driver fields (password must be at least 4 characters).',
      });
      return;
    }
    const res = await addDriver({
      name: drvName,
      phone: drvPhone,
      busNo: drvBusNo,
      busRoute: drvRoute,
      username: drvUser,
      password: drvPass,
    });
    if (!res.ok) {
      setDrvMsg({ ok: false, text: res.error });
      return;
    }
    setDrvMsg(null);
    setDrvName('');
    setDrvPhone('');
    setDrvBusNo('');
    setDrvRoute('');
    setDrvUser('');
    setDrvPass('');
  };

  const handleSendNotif = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifSubject.trim() || !notifMessage.trim()) return;
    setNotifSending(true);
    setNotifFeedback(null);

    let recipientLabel = 'All Registered Parents';
    let targetUserId = 'all';
    let targetType: 'all' | 'student' | 'route' = 'all';
    let childId: string | undefined;
    let routeName: string | undefined;

    if (recipientGroup.startsWith('student:')) {
      targetType = 'student';
      childId = recipientGroup.slice('student:'.length);
      const stu = allStudents.find((s) => s.id === childId);
      if (stu) {
        recipientLabel = `${stu.name} (${stu.parentName || 'Parent'})`;
        targetUserId = stu.parentId || 'all';
      }
    } else if (recipientGroup.startsWith('route:')) {
      targetType = 'route';
      routeName = recipientGroup.slice('route:'.length);
      recipientLabel = `${routeName} Bus Parents`;
    }

    const result = await sendAdminNotification({
      subject: notifSubject,
      message: notifMessage,
      recipientLabel,
      targetUserId,
      targetType,
      childId,
      routeName,
    });

    setNotifSending(false);
    if (!result.ok) {
      setNotifFeedback({ ok: false, text: result.error });
      return;
    }

    setNotifSubject('');
    setNotifMessage('');
    setNotifFeedback({
      ok: true,
      text: `Notification delivered to ${result.recipientCount} parent account${
        result.recipientCount === 1 ? '' : 's'
      } (${recipientLabel}).`,
    });
    setTimeout(() => setNotifFeedback(null), 4000);
  };

  const stats = [
    {
      label: 'Students in Portal',
      value: allStudents.length,
      icon: GraduationCap,
      color: 'text-[#E91E7B] bg-[#FFD6E8]',
    },
    {
      label: 'Active Bus Drivers',
      value: drivers.filter((d) => d.active).length,
      icon: Bus,
      color: 'text-emerald-700 bg-emerald-100',
    },
    {
      label: 'Pending Caregivers',
      value: pendingCaregiversCount,
      icon: Clock,
      color: 'text-amber-700 bg-amber-100',
    },
    {
      label: 'Active Pickup OTPs',
      value: activePickupsCount,
      icon: KeyRound,
      color: 'text-[#8B1A4A] bg-[#FDE8F1]',
    },
    {
      label: 'Unread Admin Alerts',
      value: unreadAdminAlerts,
      icon: Bell,
      color: 'text-rose-700 bg-rose-100',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#6B1038] via-[#8B1A4A] to-[#E91E7B] p-6 sm:p-8 text-white shadow-[0_16px_44px_rgba(139,26,74,0.22)]">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-xl" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
              <ShieldCheck className="h-3.5 w-3.5 text-pink-200" />
              Gate Verification &amp; Operations
            </span>
            <h1 className="mt-2 font-heading text-2xl sm:text-3xl font-bold">
              School Admin Dashboard
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-pink-100 max-w-2xl">
              Verify caregiver pickup OTPs to inspect registered IDs, manage enrolled
              students, and create login accounts for bus drivers.
            </p>
          </div>
          <div className="rounded-2xl bg-white/15 px-4 py-2.5 text-xs backdrop-blur-xs shrink-0">
            <p className="text-pink-100">Role</p>
            <p className="font-bold">School Administrator</p>
          </div>
        </div>
      </div>

      {/* Overview Pills */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-heading text-2xl font-bold text-[#2D2D2D]">
                    {s.value}
                  </p>
                  <p className="text-[11px] font-medium text-[#6B7280] leading-tight mt-0.5">
                    {s.label}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${s.color}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'otp_verify', label: `OTP Gate Verify (${activePickupsCount})` },
          { key: 'alerts', label: `Admin Alerts (${unreadAdminAlerts})` },
          { key: 'parents', label: `Parents (${adminParents.length})` },
          {
            key: 'students',
            label:
              deletedChildren.length > 0
                ? `Students (${allStudents.length} • ${deletedChildren.length} Deleted)`
                : `Students (${allStudents.length})`,
          },
          { key: 'drivers', label: `Drivers & Logins (${drivers.length})` },
          { key: 'caregivers', label: `Caregiver Approvals (${pendingCaregiversCount})` },
          { key: 'handovers', label: 'Handover Records' },
          { key: 'notify', label: 'Send Parent Notice' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as AdminTab)}
            className={`min-h-[40px] rounded-2xl px-4 py-2 text-xs font-semibold transition-all ${
              activeTab === tab.key
                ? 'bg-gradient-to-r from-[#8B1A4A] to-[#E91E7B] text-white shadow-sm'
                : 'bg-white text-[#2D2D2D] border border-[#F5D0E0] hover:bg-[#FFF0F5]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Caregiver OTP Gate Verification */}
      {activeTab === 'otp_verify' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#8B1A4A]">
                <KeyRound className="h-5 w-5 text-[#E91E7B]" />
                Verify Caregiver by OTP
              </CardTitle>
              <p className="text-xs text-[#6B7280]">
                Enter the 4-digit OTP shown by the caregiver at the school gate to
                retrieve their registered identity profile.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleOtpLookup} className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                    Caregiver Pickup OTP *
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      maxLength={6}
                      placeholder="e.g. 6194"
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      className="font-mono text-lg tracking-widest"
                    />
                    <Button type="submit" variant="gradient" className="shrink-0">
                      Verify OTP
                    </Button>
                  </div>
                </div>
                {otpError && (
                  <p className="rounded-xl bg-red-50 p-3 text-xs font-medium text-red-600 border border-red-200">
                    {otpError}
                  </p>
                )}
              </form>

              <div className="border-t border-gray-100 pt-3 space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Active Pickup Requests (Quick Fill OTP)
                </p>
                {pickupRequests.filter((r) => r.status !== 'completed').length === 0 ? (
                  <p className="text-xs text-[#6B7280]">
                    No pending pickup requests right now.
                  </p>
                ) : (
                  pickupRequests
                    .filter((r) => r.status !== 'completed')
                    .map((r) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between rounded-2xl border border-[#F5D0E0] bg-[#FFF7FA] p-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#2D2D2D]">{r.childName}</p>
                          <p className="text-[#6B7280]">{r.caregiverName}</p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setOtpInput(r.otp);
                            setVerifiedRequestId(r.id);
                            setOtpError('');
                            if (
                              r.status === 'school_notified' ||
                              r.status === 'requested'
                            ) {
                              verifyPickupRequest(r.id);
                            }
                          }}
                        >
                          Check OTP {r.otp}
                        </Button>
                      </div>
                    ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#8B1A4A]">
                <UserCheck className="h-5 w-5 text-[#E91E7B]" />
                Registered Caregiver Details
              </CardTitle>
            </CardHeader>
            <CardContent>
              {matchedRequest && matchedCaregiver ? (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#8B1A4A] to-[#E91E7B] text-lg font-bold text-white shadow-md">
                        {matchedCaregiver.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={matchedCaregiver.photo}
                            alt={matchedCaregiver.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          getInitials(matchedCaregiver.name)
                        )}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-heading text-lg font-bold text-[#2D2D2D]">
                            {matchedCaregiver.name}
                          </h3>
                          <Badge variant="success">OTP Verified</Badge>
                        </div>
                        <p className="text-xs font-semibold text-[#8B1A4A]">
                          {matchedCaregiver.relationship} &bull;{' '}
                          <span className="capitalize">
                            {matchedCaregiver.authType.replace('_', '-')}
                          </span>{' '}
                          Authorisation
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-white px-3 py-2 text-center border border-emerald-200">
                      <p className="text-[10px] font-semibold uppercase text-[#6B7280]">
                        OTP Matched
                      </p>
                      <p className="font-mono text-lg font-bold text-emerald-700">
                        {matchedRequest.otp}
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 rounded-2xl border border-[#F5D0E0] bg-[#FFF7FA] p-4 text-xs">
                    <p className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-[#E91E7B]" />
                      <span>
                        <strong>Mobile:</strong> {matchedCaregiver.phone}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <IdCard className="h-4 w-4 text-[#8B1A4A]" />
                      <span>
                        <strong>{matchedCaregiver.idProofType}:</strong>{' '}
                        <span className="font-mono">
                          {matchedCaregiver.idProofNumber}
                        </span>
                      </span>
                    </p>
                    <p>
                      <strong>Collecting Child:</strong> {matchedRequest.childName}
                    </p>
                    <p>
                      <strong>Authorised By Parent:</strong> {matchedRequest.parentName}
                    </p>
                    <p>
                      <strong>Scheduled Time:</strong> {matchedRequest.date} at{' '}
                      {matchedRequest.time}
                    </p>
                    <p>
                      <strong>School Approval:</strong>{' '}
                      <span className="capitalize font-semibold text-emerald-700">
                        {matchedCaregiver.status}
                      </span>
                    </p>
                    {matchedRequest.reason && (
                      <p className="sm:col-span-2 text-[#6B7280]">
                        <strong>Parent Note:</strong> {matchedRequest.reason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3">
                    {matchedRequest.status === 'completed' ? (
                      <Badge variant="success" className="px-4 py-2 text-xs">
                        <CheckCircle2 className="h-4 w-4" />
                        Handover Completed at {matchedRequest.handoverTime}
                      </Badge>
                    ) : (
                      <Button
                        variant="gradient"
                        size="lg"
                        onClick={() => {
                          completePickupHandover(matchedRequest.id);
                          setOtpInput('');
                          setVerifiedRequestId(null);
                        }}
                      >
                        <Handshake className="h-4 w-4" />
                        Confirm Identity &amp; Record Child Handover
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#F5D0E0] bg-[#FFF7FA] p-8 text-center text-xs text-[#6B7280]">
                  Enter a Caregiver Pickup OTP on the left to display the registered
                  caregiver&rsquo;s photo, ID proof, phone number, and child authorisation
                  details.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: Admin Alerts */}
      {activeTab === 'alerts' && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle>Live School Admin Alerts</CardTitle>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Triggered automatically when a parent requests emergency pickup,
                removes a student profile, or completes school handover.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => markAllNotificationsRead('school_admin')}
                disabled={unreadAdminAlerts === 0}
              >
                <CheckCheck className="h-4 w-4 text-[#E91E7B]" />
                Mark all read
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => clearReadNotifications('school_admin')}
                disabled={readAdminAlerts === 0}
                className="border-red-200 text-red-600 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                Clear Read ({readAdminAlerts})
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: 'all', label: `All (${adminNotifications.length})` },
                    { key: 'unread', label: `Unread (${unreadAdminAlerts})` },
                    { key: 'emergency', label: 'Emergency & Handovers' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => setAlertFilter(pill.key)}
                    className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                      alertFilter === pill.key
                        ? 'bg-[#8B1A4A] text-white shadow-xs'
                        : 'bg-white text-[#6B7280] border border-[#F3D9E5] hover:bg-[#FFF0F5] hover:text-[#8B1A4A]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search admin alerts..."
                  value={alertSearch}
                  onChange={(e) => setAlertSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {filteredAdminAlerts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#F3D9E5] bg-[#FFF7FA] p-6 text-center text-xs text-[#6B7280]">
                No matching admin alerts right now.
              </div>
            ) : (
              filteredAdminAlerts.map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border p-4 transition-colors ${
                    !item.read
                      ? 'border-l-4 border-l-[#E91E7B] border-[#F3D9E5] bg-[#FFF7FA]'
                      : 'border-gray-100 bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (!item.read) markNotificationRead(item.id);
                      setSelectedNotif({ item });
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-[#2D2D2D]">
                        {item.title}
                      </p>
                      {!item.read && <Badge variant="pink">New Alert</Badge>}
                    </div>
                    {item.description && (
                      <p className="mt-0.5 text-xs text-[#6B7280] line-clamp-2">
                        {item.description}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-gray-400">
                      {formatNotificationDisplayTime(item.timestamp, item.displayTime)}
                    </p>
                  </button>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (!item.read) markNotificationRead(item.id);
                        setSelectedNotif({ item });
                      }}
                    >
                      <Eye className="h-3.5 w-3.5 text-[#8B1A4A]" />
                      Details
                    </Button>
                    {item.type === 'emergency_submitted' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setActiveTab('otp_verify')}
                      >
                        Verify OTP
                      </Button>
                    )}
                    {!item.read && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => markNotificationRead(item.id)}
                      >
                        Mark read
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Delete alert: ${item.title}`}
                      onClick={() => deleteNotification(item.id)}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB: Registered Parents */}
      {activeTab === 'parents' && (
        <Card>
          <CardHeader>
            <CardTitle>Registered Parents &amp; Guardians</CardTitle>
            <p className="text-xs text-[#6B7280]">
              Automatically synced when parents sign into MOM&rsquo;S CONNECT.
            </p>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#F3D9E5] text-[#6B7280]">
                    <th className="py-2.5 pr-4 font-semibold">Parent Name</th>
                    <th className="py-2.5 pr-4 font-semibold">Email</th>
                    <th className="py-2.5 pr-4 font-semibold">Phone</th>
                    <th className="py-2.5 pr-4 font-semibold">Registered Children</th>
                    <th className="py-2.5 font-semibold">Account Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {adminParents.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-xs text-[#6B7280]">
                        No parent accounts recorded in the database yet. Parents appear here automatically as soon as they sign in.
                      </td>
                    </tr>
                  ) : (
                    adminParents.map((p) => (
                      <tr key={p.id} className="hover:bg-[#FFF7FA]">
                        <td className="py-3 pr-4 font-semibold text-[#2D2D2D]">
                          {p.parentName}
                        </td>
                        <td className="py-3 pr-4 text-[#6B7280]">{p.email}</td>
                        <td className="py-3 pr-4 text-[#6B7280]">{p.phone}</td>
                        <td className="py-3 pr-4">
                          {p.childrenNames.length > 0
                            ? p.childrenNames.join(', ')
                            : 'No child added yet'}
                        </td>
                        <td className="py-3">
                          <Badge variant="success">{p.status}</Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 3: Students Directory */}
      {activeTab === 'students' && (
        <div className="space-y-6">
          {autoCleanedCount > 0 && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              Auto-cleaned {autoCleanedCount} student/parent profile
              {autoCleanedCount === 1 ? '' : 's'} whose parent account was deleted.
            </div>
          )}

          <Card>
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle>Enrolled Students Directory</CardTitle>
                <p className="text-xs text-[#6B7280]">
                  All active students registered in the MOM&rsquo;S CONNECT portal with
                  parent contacts, pickup stops, and assigned buses.
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search student, grade, bus..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-[#F3D9E5] text-[#6B7280]">
                      <th className="py-2.5 pr-4 font-semibold">Student</th>
                      <th className="py-2.5 pr-4 font-semibold">Grade</th>
                      <th className="py-2.5 pr-4 font-semibold">Parent &amp; Phone</th>
                      <th className="py-2.5 pr-4 font-semibold">Assigned Bus</th>
                      <th className="py-2.5 pr-4 font-semibold">Pickup Stop</th>
                      <th className="py-2.5 pr-4 font-semibold">Live Status</th>
                      <th className="py-2.5 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-xs text-[#6B7280]">
                          No active students registered in the portal yet. Students added
                          by parents appear here automatically.
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((stu) => (
                        <tr key={stu.id} className="hover:bg-[#FFF7FA]">
                          <td className="py-3 pr-4 font-semibold text-[#2D2D2D]">
                            {stu.name}{' '}
                            <span className="text-[11px] font-normal text-[#8B1A4A]">
                              ({stu.bloodGroup})
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            {stu.grade} ({stu.section})
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-medium">{stu.parentName}</p>
                            <p className="text-[11px] text-[#6B7280]">{stu.parentPhone}</p>
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-medium text-[#2D2D2D]">
                              {stu.busNo} &bull; {stu.busRoute}
                            </p>
                            {drivers.length > 0 && children.some((c) => c.id === stu.id) && (
                              <select
                                aria-label={`Assign bus driver for ${stu.name}`}
                                value={
                                  drivers.find(
                                    (d) =>
                                      d.busNo.toLowerCase() === stu.busNo.toLowerCase()
                                  )?.id || ''
                                }
                                onChange={(e) => {
                                  const drv = drivers.find((d) => d.id === e.target.value);
                                  if (drv) {
                                    updateChild(stu.id, {
                                      busNo: drv.busNo,
                                      busRoute: drv.busRoute,
                                    });
                                  }
                                }}
                                className="mt-1 h-7 rounded-lg border border-[#F5D0E0] bg-white px-2 text-[11px] text-[#8B1A4A] focus:border-[#E91E7B] focus:outline-none"
                              >
                                <option value="">Assign registered bus...</option>
                                {drivers.map((d) => (
                                  <option key={d.id} value={d.id}>
                                    {d.busNo} • {d.busRoute} ({d.name})
                                  </option>
                                ))}
                              </select>
                            )}
                          </td>
                          <td className="py-3 pr-4 max-w-[220px] truncate text-[#6B7280]">
                            {stu.pickupStop}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge
                              variant={
                                stu.status === 'on_bus'
                                  ? 'success'
                                  : stu.status === 'at_school'
                                  ? 'info'
                                  : 'neutral'
                              }
                            >
                              {stu.status === 'on_bus'
                                ? 'On Bus'
                                : stu.status === 'at_school'
                                ? 'At School'
                                : 'At Home'}
                            </Badge>
                          </td>
                          <td className="py-3">
                            {children.some((c) => c.id === stu.id) && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => adminDeleteStudent(stu.id, false)}
                                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                                title="Move to Deleted Student Profiles"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Separate Section: Deleted / Removed Student Profiles */}
          <Card className="border-amber-200/80">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-[#8B1A4A]">
                  Deleted Student Profiles ({deletedChildren.length})
                </CardTitle>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Students whose profiles were removed by parents or admin. Pending
                  pickup passes are auto-deleted; accounts deleted in authentication
                  are auto-purged on sync.
                </p>
              </div>
              {deletedChildren.length > 0 && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => purgeDeletedStudents()}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Auto-Delete All ({deletedChildren.length})
                </Button>
              )}
            </CardHeader>
            <CardContent>
              {deletedChildren.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#F3D9E5] bg-[#FFF7FA] p-6 text-center text-xs text-[#6B7280]">
                  No deleted student profiles in archive.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#F3D9E5] text-[#6B7280]">
                        <th className="py-2.5 pr-4 font-semibold">Student</th>
                        <th className="py-2.5 pr-4 font-semibold">Parent &amp; Phone</th>
                        <th className="py-2.5 pr-4 font-semibold">Last Bus</th>
                        <th className="py-2.5 pr-4 font-semibold">Deleted Info</th>
                        <th className="py-2.5 font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {deletedChildren.map((dc) => (
                        <tr key={dc.id} className="hover:bg-amber-50/40">
                          <td className="py-3 pr-4 font-semibold text-[#2D2D2D]">
                            {dc.name}{' '}
                            <span className="text-[11px] font-normal text-[#6B7280]">
                              ({dc.grade} {dc.section})
                            </span>
                          </td>
                          <td className="py-3 pr-4">
                            <p className="font-medium">{dc.emergencyContactName}</p>
                            <p className="text-[11px] text-[#6B7280]">
                              {dc.emergencyContact}
                            </p>
                          </td>
                          <td className="py-3 pr-4 text-xs text-[#6B7280]">
                            {dc.busNo} &bull; {dc.busRoute}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge variant="warning">
                              {dc.deletedReason || 'Deleted Profile'}
                            </Badge>
                            {dc.deletedAt && (
                              <p className="mt-1 text-[11px] text-[#6B7280]">
                                {dc.deletedAt}
                              </p>
                            )}
                          </td>
                          <td className="py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => restoreDeletedStudent(dc.id)}
                              >
                                <ArchiveRestore className="h-3.5 w-3.5 text-emerald-700" />
                                Restore
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                onClick={() => purgeDeletedStudents(dc.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete Permanently
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: Driver Management & Credentials */}
      {activeTab === 'drivers' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-[#8B1A4A]">
                <Plus className="h-5 w-5 text-[#E91E7B]" />
                Add Driver &amp; Create Login
              </CardTitle>
              <p className="text-xs text-[#6B7280]">
                Create username &amp; password credentials so bus drivers can log into
                the separate Driver GPS Portal.
              </p>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateDriver} className="space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                    Driver Full Name *
                  </label>
                  <Input
                    placeholder="e.g. Suresh Yadav"
                    value={drvName}
                    onChange={(e) => setDrvName(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                    Mobile Number *
                  </label>
                  <Input
                    placeholder="+91 98112 33445"
                    value={drvPhone}
                    onChange={(e) => setDrvPhone(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                      Bus Number *
                    </label>
                    <Input
                      placeholder="MH-04 EF 7890"
                      value={drvBusNo}
                      onChange={(e) => setDrvBusNo(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                      Bus Route *
                    </label>
                    <Input
                      placeholder="Route 9"
                      value={drvRoute}
                      onChange={(e) => setDrvRoute(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                      Login Username *
                    </label>
                    <Input
                      placeholder="driver3"
                      value={drvUser}
                      onChange={(e) => setDrvUser(e.target.value)}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                      Login Password *
                    </label>
                    <Input
                      type="text"
                      placeholder="min 4 chars"
                      value={drvPass}
                      onChange={(e) => setDrvPass(e.target.value)}
                      required
                    />
                  </div>
                </div>

                {drvMsg && !drvMsg.ok && (
                  <p className="rounded-xl p-3 text-xs font-semibold border bg-red-50 text-red-600 border-red-200">
                    {drvMsg.text}
                  </p>
                )}

                <Button type="submit" variant="gradient" className="w-full">
                  <Plus className="h-4 w-4" />
                  Create Driver Account
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle>Registered Bus Drivers &amp; Credentials</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {drivers.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#F5D0E0] bg-[#FFF7FA] p-6 text-center text-xs text-[#6B7280]">
                  No bus drivers created yet. Use the form on the left to add a driver and generate their login username &amp; password.
                </div>
              ) : (
                drivers.map((drv) => (
                  <div
                    key={drv.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#F5D0E0] bg-[#FFF7FA] p-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-heading text-sm font-bold text-[#2D2D2D]">
                          {drv.name}
                        </p>
                        <Badge variant={drv.active ? 'success' : 'danger'}>
                          {drv.active ? 'Active' : 'Disabled'}
                        </Badge>
                      </div>
                      <p className="text-[#8B1A4A] font-semibold">
                        {drv.busNo} &bull; {drv.busRoute} &bull; {drv.phone}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[#6B7280]">
                        <span>
                          Username:{' '}
                          <code className="rounded bg-white px-1.5 py-0.5 font-mono font-bold text-[#2D2D2D] border border-gray-200">
                            {drv.username}
                          </code>
                        </span>
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          Password configured
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleDriverActive(drv.id)}
                      >
                        {drv.active ? 'Disable' : 'Enable'}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50"
                        onClick={() => removeDriver(drv.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 5: Caregiver Approval Queue */}
      {activeTab === 'caregivers' && (
        <Card>
          <CardHeader>
            <CardTitle>Caregiver Approval Queue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#F3D9E5] text-[#6B7280]">
                    <th className="py-2.5 pr-4 font-semibold">Parent</th>
                    <th className="py-2.5 pr-4 font-semibold">Caregiver Name</th>
                    <th className="py-2.5 pr-4 font-semibold">Relationship</th>
                    <th className="py-2.5 pr-4 font-semibold">ID Proof</th>
                    <th className="py-2.5 pr-4 font-semibold">Auth Type</th>
                    <th className="py-2.5 pr-4 font-semibold">Status</th>
                    <th className="py-2.5 font-semibold">Admin Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {caregivers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-xs text-[#6B7280]">
                        No caregiver registrations waiting for review yet.
                      </td>
                    </tr>
                  ) : (
                    caregivers.map((cg) => (
                      <tr key={cg.id} className="hover:bg-[#FFF7FA]">
                        <td className="py-3 pr-4">{cg.parentName || 'Registered Parent'}</td>
                      <td className="py-3 pr-4 font-semibold text-[#2D2D2D]">{cg.name}</td>
                      <td className="py-3 pr-4">{cg.relationship}</td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        {cg.idProofType}: {cg.idProofNumber}
                      </td>
                      <td className="py-3 pr-4 capitalize">{cg.authType.replace('_', '-')}</td>
                      <td className="py-3 pr-4">
                        {cg.status === 'approved' ? (
                          <Badge variant="success">Approved</Badge>
                        ) : cg.status === 'rejected' ? (
                          <Badge variant="danger">Rejected</Badge>
                        ) : (
                          <Badge variant="warning">Pending</Badge>
                        )}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="success"
                            disabled={cg.status === 'approved'}
                            onClick={() => setCaregiverStatus(cg.id, 'approved')}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={cg.status === 'rejected'}
                            onClick={() => setCaregiverStatus(cg.id, 'rejected')}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </div>
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 6: Handover Records */}
      {activeTab === 'handovers' && (
        <Card>
          <CardHeader>
            <CardTitle>Child Handover Audit Log</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#F3D9E5] text-[#6B7280]">
                    <th className="py-2.5 pr-4 font-semibold">Date</th>
                    <th className="py-2.5 pr-4 font-semibold">Child</th>
                    <th className="py-2.5 pr-4 font-semibold">Collected By</th>
                    <th className="py-2.5 pr-4 font-semibold">Verified By Staff</th>
                    <th className="py-2.5 pr-4 font-semibold">Time</th>
                    <th className="py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {handoverRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-xs text-[#6B7280]">
                        No handover records logged yet. Verified pickups appear here once completed.
                      </td>
                    </tr>
                  ) : (
                    handoverRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#FFF7FA]">
                      <td className="py-3 pr-4">{rec.date}</td>
                      <td className="py-3 pr-4 font-semibold">{rec.childName}</td>
                      <td className="py-3 pr-4">
                        {rec.collectedBy} ({rec.relationship})
                      </td>
                      <td className="py-3 pr-4">{rec.verifiedBy}</td>
                      <td className="py-3 pr-4">{rec.time}</td>
                      <td className="py-3">
                        <Badge variant="success">{rec.status}</Badge>
                      </td>
                    </tr>
                  )))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 7: Broadcast Notification */}
      {activeTab === 'notify' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6 min-w-0">
            <CardHeader>
              <CardTitle>Broadcast School Notification to Parents</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSendNotif} className="space-y-4">
                <div className="min-w-0">
                  <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                    Select Recipients
                  </label>
                  <select
                    value={recipientGroup}
                    onChange={(e) => setRecipientGroup(e.target.value)}
                    className="h-10 w-full max-w-full truncate rounded-xl border border-gray-200 bg-white px-3 text-xs sm:text-sm focus:border-[#E91E7B] focus:outline-none"
                  >
                    <option value="all">
                      {allStudents.length > 0
                        ? `All Registered Parents (${allStudents.length} student${allStudents.length === 1 ? '' : 's'})`
                        : 'All Registered Parents'}
                    </option>
                    {allStudents.length > 0 && (
                      <optgroup label="Registered Students">
                        {allStudents.map((stu) => (
                          <option key={stu.id} value={`student:${stu.id}`}>
                            {stu.name} — Grade {stu.grade}
                            {stu.section ? ` (${stu.section})` : ''} • Parent:{' '}
                            {stu.parentName || 'Registered Parent'} •{' '}
                            {stu.busNo || stu.busRoute}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {Array.from(
                      new Set(allStudents.map((s) => s.busRoute).filter(Boolean))
                    ).length > 0 && (
                      <optgroup label="By Bus Route">
                        {Array.from(
                          new Set(allStudents.map((s) => s.busRoute).filter(Boolean))
                        ).map((r) => (
                          <option key={r} value={`route:${r}`}>
                            {r} Bus Parents
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                  {allStudents.length === 0 && (
                    <p className="mt-1.5 text-[11px] text-[#6B7280]">
                      No students registered yet. Students added by parents will appear
                      here automatically.
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                    Subject *
                  </label>
                  <Input
                    placeholder="e.g. Early dispersal due to monsoon advisory"
                    value={notifSubject}
                    onChange={(e) => setNotifSubject(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                    Message *
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Write important safety or school announcement..."
                    value={notifMessage}
                    onChange={(e) => setNotifMessage(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#E91E7B] focus:outline-none"
                    required
                  />
                </div>

                {notifFeedback && (
                  <p
                    className={`rounded-xl p-3 text-xs font-semibold border ${
                      notifFeedback.ok
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-600 border-red-200'
                    }`}
                  >
                    {notifFeedback.text}
                  </p>
                )}

                <Button type="submit" variant="gradient" disabled={notifSending}>
                  <Send className="h-4 w-4" />
                  {notifSending ? 'Sending...' : 'Send Notification'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6 min-w-0">
            <CardHeader>
              <CardTitle>Sent School Announcements ({sentAnnouncements.length})</CardTitle>
              <p className="text-xs text-[#6B7280]">
                Delivery log of announcements sent to students, bus routes, and parents.
              </p>
            </CardHeader>
            <CardContent className="space-y-3 max-h-[460px] overflow-y-auto">
              {sentAnnouncements.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#F3D9E5] bg-[#FFF7FA] p-6 text-center text-xs text-[#6B7280]">
                  No school announcements sent yet. Use the form on the left to notify a
                  student&rsquo;s parent, a bus route, or all parents.
                </div>
              ) : (
                sentAnnouncements.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-2xl border border-[#F3D9E5] bg-[#FFF7FA] p-3.5"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedNotif({ item, readOnlyStatus: true })
                      }
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="text-xs font-bold text-[#2D2D2D]">{item.title}</p>
                      {item.description && (
                        <p className="mt-0.5 text-[11px] text-[#6B7280] line-clamp-2">
                          {item.description}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-gray-500">
                        <span>
                          {formatNotificationDisplayTime(item.timestamp, item.displayTime)}
                        </span>
                        {item.metadata?.recipientLabel && (
                          <Badge variant="info">{item.metadata.recipientLabel}</Badge>
                        )}
                      </div>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          setSelectedNotif({ item, readOnlyStatus: true })
                        }
                        aria-label={`Inspect sent notice: ${item.title}`}
                      >
                        <Eye className="h-3.5 w-3.5 text-[#8B1A4A]" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteNotification(item.id)}
                        aria-label={`Delete sent notice: ${item.title}`}
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <NotificationDetailModal
        notification={selectedNotif?.item || null}
        open={Boolean(selectedNotif)}
        onClose={() => setSelectedNotif(null)}
        readOnlyStatus={selectedNotif?.readOnlyStatus}
        onMarkRead={markNotificationRead}
        onMarkUnread={markNotificationUnread}
        onDelete={deleteNotification}
        onCustomAction={
          selectedNotif?.item.type === 'emergency_submitted'
            ? () => {
                setSelectedNotif(null);
                setActiveTab('otp_verify');
              }
            : undefined
        }
        actionLabel={
          selectedNotif?.item.type === 'emergency_submitted'
            ? 'Open OTP Gate Verify'
            : undefined
        }
      />
    </div>
  );
}
