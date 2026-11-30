import Link from 'next/link';
import { Bus, Home, MapPin, School } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { getInitials } from '@/lib/utils';
import type { Child } from '@/types';

export function ChildCard({ child }: { child: Child }) {
  const statusMap = {
    on_bus: { label: 'On School Bus', variant: 'success' as const, step: 1 },
    at_school: { label: 'Safely at School', variant: 'info' as const, step: 2 },
    at_home: { label: 'At Home', variant: 'neutral' as const, step: 0 },
  };

  const statusInfo = statusMap[child.status];

  return (
    <Card className="p-4 sm:p-5 hover:shadow-[0_12px_32px_rgba(139,26,74,0.12)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B1A4A] to-[#E91E7B] text-base font-bold text-white shadow-md">
            {getInitials(child.name)}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="font-heading text-base sm:text-lg font-bold text-[#2D2D2D]">
                {child.name}
              </h4>
              <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-[#6B7280]">
              {child.grade} ({child.section}) &bull; {child.school}
            </p>
            <p className="mt-0.5 text-xs font-medium text-[#8B1A4A]">
              {child.busRoute} ({child.busNo}) &bull; Stop: {child.pickupLocation.label.split(',')[0]}
            </p>
            {child.estimatedTime && (
              <p className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                Status Update: {child.estimatedTime}
              </p>
            )}
          </div>
        </div>

        <Link
          href="/tracking"
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#FFF0F5] to-[#FFE4EF] px-4 py-2 text-xs font-semibold text-[#8B1A4A] border border-[#F5C2D7] hover:from-[#FFD6E8] hover:to-[#FFC2DD] transition-all shrink-0"
        >
          <MapPin className="h-3.5 w-3.5 text-[#E91E7B]" />
          Live Bus Map
        </Link>
      </div>

      {/* Visual 3-Step Daily Journey Ribbon */}
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-[#FFF7FA] p-2.5 border border-[#F5D0E0]/70 text-[11px]">
        {[
          { icon: Home, label: 'Home Stop', active: statusInfo.step >= 0 },
          { icon: Bus, label: 'On Bus', active: statusInfo.step >= 1 },
          { icon: School, label: 'At School', active: statusInfo.step >= 2 },
        ].map((stage, i) => {
          const Icon = stage.icon;
          const isCurrent = statusInfo.step === i;
          return (
            <div
              key={stage.label}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-1.5 px-2 font-semibold transition-colors ${
                isCurrent
                  ? 'bg-[#8B1A4A] text-white shadow-xs'
                  : stage.active
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'text-gray-400'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{stage.label}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
