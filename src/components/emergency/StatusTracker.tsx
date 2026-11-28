import { CheckCircle2, Clock, Handshake, School, Send, UserCheck } from 'lucide-react';
import type { PickupStatus } from '@/types';

export function StatusTracker({ status }: { status: PickupStatus }) {
  const steps = [
    {
      key: 'requested',
      label: 'Request Sent',
      desc: 'Submitted by parent',
      icon: Send,
    },
    {
      key: 'school_notified',
      label: 'School Notified',
      desc: 'Gate desk alerted',
      icon: School,
    },
    {
      key: 'verified',
      label: 'Caregiver Verified',
      desc: 'ID & DEMO OTP matched',
      icon: UserCheck,
    },
    {
      key: 'completed',
      label: 'Child Handed Over',
      desc: 'Safe collection recorded',
      icon: Handshake,
    },
  ] as const;

  const order: Record<PickupStatus, number> = {
    requested: 0,
    school_notified: 1,
    verified: 2,
    completed: 3,
  };

  const currentIndex = order[status];

  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#6B7280]">
        Live Handover Status Tracker
      </p>
      <div className="space-y-2.5">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const done = idx <= currentIndex;
          const active = idx === currentIndex && status !== 'completed';
          return (
            <div
              key={step.key}
              className={`flex items-center justify-between rounded-xl border p-3 transition-colors ${
                done
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : 'border-gray-200 bg-gray-50/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${
                    done
                      ? 'bg-emerald-600 text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#2D2D2D]">{step.label}</p>
                  <p className="text-[11px] text-[#6B7280]">{step.desc}</p>
                </div>
              </div>
              {done ? (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {active ? 'Active' : 'Done'}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                  <Clock className="h-3.5 w-3.5" />
                  Pending
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
