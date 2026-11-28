'use client';

import { QRCodeSVG } from 'qrcode.react';
import { Badge } from '@/components/ui/badge';
import { MessageSquareCode, ShieldCheck } from 'lucide-react';
import type { PickupRequest } from '@/types';

export function QRDisplay({ request }: { request: PickupRequest }) {
  return (
    <div className="overflow-hidden rounded-3xl border border-[#F5C2D7] bg-white shadow-sm">
      {/* Top Gate Pass Header */}
      <div className="bg-gradient-to-r from-[#8B1A4A] to-[#E91E7B] px-5 py-3 text-white flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider">
          Digital Pickup Gate Pass
        </span>
        <Badge variant="pink" className="bg-white text-[#8B1A4A] border-0">
          DEMO PASS
        </Badge>
      </div>

      <div className="p-5 text-center space-y-4 bg-gradient-to-b from-[#FFF0F5]/60 to-white">
        {/* Caregiver SMS OTP Notification Preview */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-left text-xs">
          <div className="flex items-center gap-1.5 font-bold text-emerald-800">
            <MessageSquareCode className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>OTP Sent to Caregiver&rsquo;s Mobile</span>
          </div>
          <p className="mt-1 text-emerald-900">
            To <strong>{request.caregiverName}</strong> ({request.caregiverPhone || 'Registered Phone'}):
            &ldquo;Use Pickup OTP <strong>{request.otp}</strong> at school gate to collect{' '}
            <strong>{request.childName}</strong>.&rdquo;
          </p>
        </div>

        {/* Large OTP Digits */}
        <div className="rounded-2xl bg-white px-4 py-3.5 border-2 border-dashed border-[#E91E7B]/40">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            Caregiver Verification OTP (Enter in School Admin)
          </p>
          <p className="mt-1 font-heading text-3xl sm:text-4xl font-bold tracking-[0.3em] text-[#8B1A4A]">
            {request.otp}
          </p>
        </div>

        {/* QR Pass */}
        <div className="mx-auto inline-flex flex-col items-center rounded-2xl bg-white p-4 shadow-xs border border-[#F3D9E5]">
          <QRCodeSVG
            value={request.qrPayload}
            size={140}
            level="M"
            fgColor="#8B1A4A"
            bgColor="#FFFFFF"
          />
          <span className="mt-2 text-[10px] font-semibold uppercase tracking-wider text-[#6B7280]">
            DEMO QR CODE
          </span>
        </div>

        <div className="flex items-start gap-2 rounded-2xl bg-[#FFF7FA] p-3 text-left text-xs text-[#6B7280] border border-[#F3D9E5]">
          <ShieldCheck className="h-4 w-4 text-[#E91E7B] shrink-0 mt-0.5" />
          <p>
            When <strong>{request.caregiverName}</strong> provides OTP{' '}
            <strong className="text-[#8B1A4A]">{request.otp}</strong> at the school
            gate, the School Admin enters this OTP to display their registered caregiver
            profile &amp; ID proof before handover.
          </p>
        </div>
      </div>
    </div>
  );
}
