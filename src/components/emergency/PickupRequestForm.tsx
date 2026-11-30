'use client';

import * as React from 'react';
import Link from 'next/link';
import { CheckCircle2, Clock, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { QRDisplay } from './QRDisplay';
import { StatusTracker } from './StatusTracker';
import { formatDateKeyInZone, getClientTimeZone } from '@/lib/utils';
import { useAppStore } from '@/store/useAppStore';

export function PickupRequestForm() {
  const {
    currentUser,
    children: allChildren,
    caregivers: allCaregivers,
    pickupRequests: allRequests,
    createPickupRequest,
  } = useAppStore();
  const children = allChildren.filter((c) => c.parentId === currentUser.id);
  const caregivers = allCaregivers.filter((c) => c.parentId === currentUser.id);
  const pickupRequests = allRequests.filter((p) => p.parentId === currentUser.id);
  const activePickupRequests = pickupRequests.filter(
    (p) => p.status !== 'completed'
  );
  const approvedCaregivers = caregivers.filter((c) => c.status === 'approved');

  const [childId, setChildId] = React.useState(children[0]?.id || '');
  const [caregiverId, setCaregiverId] = React.useState(approvedCaregivers[0]?.id || '');
  const [reason, setReason] = React.useState('');
  const [date, setDate] = React.useState(() =>
    formatDateKeyInZone(new Date(), getClientTimeZone())
  );
  const [time, setTime] = React.useState('14:30');
  const [selectedRequestId, setSelectedRequestId] = React.useState<string | null>(
    activePickupRequests[0]?.id || null
  );
  const [submittedFlash, setSubmittedFlash] = React.useState(false);

  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'moms-connect-prototype-store-v4') {
        useAppStore.persist.rehydrate();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  React.useEffect(() => {
    if (!childId && children[0]) setChildId(children[0].id);
  }, [children, childId]);

  React.useEffect(() => {
    if (!caregiverId && approvedCaregivers[0]) {
      setCaregiverId(approvedCaregivers[0].id);
    }
  }, [approvedCaregivers, caregiverId]);

  // Clear active pass display once OTP is entered/completed so the card resets blank
  React.useEffect(() => {
    if (!selectedRequestId) return;
    const req = pickupRequests.find((r) => r.id === selectedRequestId);
    if (!req || req.status === 'completed') {
      setSelectedRequestId(null);
    }
  }, [pickupRequests, selectedRequestId]);

  const activeDisplayRequest =
    activePickupRequests.find((r) => r.id === selectedRequestId) ||
    activePickupRequests[0] ||
    null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!childId || !caregiverId) return;
    const created = await createPickupRequest({
      childId,
      caregiverId,
      reason,
      date,
      time,
    });
    if (created) {
      setSelectedRequestId(created.id);
      setSubmittedFlash(true);
      setTimeout(() => setSubmittedFlash(false), 4500);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#8B1A4A]">
            Emergency Pickup &amp; Caregiver OTP
          </h1>
          <p className="text-sm text-[#6B7280]">
            Post a pickup request to send a verification OTP directly to your approved
            caregiver. The School Admin uses that OTP to verify the caregiver at pickup.
          </p>
        </div>
        <Link href="/caregivers">
          <Button variant="outline" size="sm">
            Manage Approved Caregivers
          </Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Card */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#8B1A4A]">
              <ShieldAlert className="h-5 w-5 text-[#E91E7B]" />
              Post Pickup Request &amp; Dispatch OTP
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                  Select Child *
                </label>
                {children.length === 0 ? (
                  <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-700 border border-amber-200">
                    No children added yet.{' '}
                    <Link href="/children" className="font-semibold underline">
                      Add a child profile first
                    </Link>
                    .
                  </p>
                ) : (
                  <select
                    value={childId}
                    onChange={(e) => setChildId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm focus:border-[#E91E7B] focus:outline-none"
                    required
                  >
                    {children.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.grade} — {c.school})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                  Select Approved Caregiver (OTP Recipient) *
                </label>
                {approvedCaregivers.length === 0 ? (
                  <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-700 border border-amber-200">
                    No approved caregivers yet. Add a caregiver first so the School Admin can
                    verify their ID.
                  </p>
                ) : (
                  <select
                    value={caregiverId}
                    onChange={(e) => setCaregiverId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-gray-200 bg-white px-3 text-sm focus:border-[#E91E7B] focus:outline-none"
                    required
                  >
                    {approvedCaregivers.map((cg) => (
                      <option key={cg.id} value={cg.id}>
                        {cg.name} ({cg.relationship} • {cg.phone})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                  Reason (Optional)
                </label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Stuck in office meeting, unable to pick up today"
                  className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#E91E7B] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                    Pickup Date *
                  </label>
                  <Input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                    Pickup Time *
                  </label>
                  <Input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              {submittedFlash && (
                <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  Pickup OTP generated &amp; sent to caregiver! School Admin notified.
                </div>
              )}

              <Button
                type="submit"
                variant="gradient"
                size="lg"
                className="w-full min-h-[46px]"
                disabled={approvedCaregivers.length === 0 || children.length === 0}
              >
                Post Pickup Request &amp; Send OTP
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Verification & Tracker Card */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between text-[#8B1A4A]">
              <span className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#E91E7B]" />
                Caregiver OTP &amp; Gate Status
              </span>
              {activeDisplayRequest && (
                <Badge
                  variant={
                    activeDisplayRequest.status === 'completed'
                      ? 'success'
                      : 'warning'
                  }
                >
                  {activeDisplayRequest.status === 'completed'
                    ? 'Completed'
                    : 'Active Pass'}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {activeDisplayRequest ? (
              <>
                <QRDisplay request={activeDisplayRequest} />
                <StatusTracker status={activeDisplayRequest.status} />
              </>
            ) : (
              <p className="text-sm text-[#6B7280]">
                Submit a request to generate and send the Caregiver Pickup OTP.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Request History (Responsive cards on mobile, table on desktop) */}
      <Card>
        <CardHeader>
          <CardTitle>Pickup Request History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 md:hidden">
            {pickupRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-2xl border border-[#F5D0E0] bg-[#FFF7FA] p-4 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#2D2D2D]">{req.childName}</span>
                  {req.status === 'completed' ? (
                    <Badge variant="success">Completed</Badge>
                  ) : (
                    <Badge variant="warning">Active</Badge>
                  )}
                </div>
                <p className="text-[#6B7280]">
                  Caregiver: <strong>{req.caregiverName}</strong>
                </p>
                <div className="flex items-center justify-between pt-1">
                  <span className="font-mono font-bold text-[#8B1A4A]">
                    OTP: {req.otp}
                  </span>
                  {req.status === 'completed' ? (
                    <span className="text-[11px] font-medium text-emerald-700">
                      Handover Recorded
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedRequestId(req.id)}
                      className="font-semibold text-[#E91E7B] underline"
                    >
                      View Pass
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#F3D9E5] text-[#6B7280]">
                  <th className="py-2.5 pr-4 font-semibold">Date &amp; Time</th>
                  <th className="py-2.5 pr-4 font-semibold">Child</th>
                  <th className="py-2.5 pr-4 font-semibold">Caregiver</th>
                  <th className="py-2.5 pr-4 font-semibold">Caregiver OTP</th>
                  <th className="py-2.5 pr-4 font-semibold">Status</th>
                  <th className="py-2.5 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pickupRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-[#FFF7FA]">
                    <td className="py-3 pr-4 whitespace-nowrap">
                      {req.date} &bull; {req.time}
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[#2D2D2D]">
                      {req.childName}
                    </td>
                    <td className="py-3 pr-4">{req.caregiverName}</td>
                    <td className="py-3 pr-4 font-mono font-bold text-[#8B1A4A]">
                      {req.otp}
                    </td>
                    <td className="py-3 pr-4">
                      {req.status === 'completed' ? (
                        <Badge variant="success">
                          <CheckCircle2 className="h-3 w-3" /> Completed
                        </Badge>
                      ) : req.status === 'verified' ? (
                        <Badge variant="info">Verified at Gate</Badge>
                      ) : (
                        <Badge variant="warning">
                          <Clock className="h-3 w-3" /> School Notified
                        </Badge>
                      )}
                    </td>
                    <td className="py-3">
                      {req.status === 'completed' ? (
                        <span className="text-xs font-medium text-emerald-700">
                          Handover Recorded
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSelectedRequestId(req.id)}
                          className="text-xs font-semibold text-[#E91E7B] hover:underline"
                        >
                          View Pass / Status
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
