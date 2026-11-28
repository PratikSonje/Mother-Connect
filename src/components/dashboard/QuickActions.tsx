import Link from 'next/link';
import { Bell, MapPin, ShieldAlert, UserPlus } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export function QuickActions() {
  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-r from-[#8B1A4A] to-[#E91E7B] px-5 py-4 text-white">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-pink-100">
          Instant Mother Controls
        </p>
        <h3 className="font-heading text-lg font-bold">Quick Safety Actions</h3>
      </div>

      <CardHeader className="sr-only">
        <CardTitle>Quick Actions</CardTitle>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 space-y-2.5">
        <Link
          href="/emergency-pickup"
          className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-gradient-to-r from-[#8B1A4A] to-[#E91E7B] px-4 py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 transition-all"
        >
          <ShieldAlert className="h-5 w-5 shrink-0" />
          <div>
            <p className="leading-tight">Request Emergency Pickup</p>
            <p className="text-[11px] font-normal text-pink-100">
              Send pickup OTP to a trusted caregiver
            </p>
          </div>
        </Link>

        <Link
          href="/caregivers?add=true"
          className="flex min-h-[44px] items-center gap-3 rounded-2xl border border-[#F5C2D7] bg-[#FFF7FA] px-4 py-2.5 text-sm font-semibold text-[#8B1A4A] hover:bg-[#FFF0F5] transition-colors"
        >
          <UserPlus className="h-4 w-4 text-[#E91E7B]" />
          Add Trusted Caregiver
        </Link>

        <Link
          href="/tracking"
          className="flex min-h-[44px] items-center gap-3 rounded-2xl border border-[#F5C2D7] bg-white px-4 py-2.5 text-sm font-semibold text-[#8B1A4A] hover:bg-[#FFF0F5] transition-colors"
        >
          <MapPin className="h-4 w-4 text-[#E91E7B]" />
          View Live School Bus
        </Link>

        <Link
          href="/notifications"
          className="flex min-h-[44px] items-center gap-3 rounded-2xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-[#2D2D2D] hover:bg-[#FFF0F5] transition-colors"
        >
          <Bell className="h-4 w-4 text-[#8B1A4A]" />
          Safety Alerts Inbox
        </Link>
      </CardContent>
    </Card>
  );
}
