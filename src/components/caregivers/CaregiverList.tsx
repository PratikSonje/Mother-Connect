'use client';

import * as React from 'react';
import {
  CheckCircle2,
  Clock,
  Edit2,
  IdCard,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Modal } from '@/components/ui/dialog';
import { AddCaregiverForm } from './AddCaregiverForm';
import { useAppStore } from '@/store/useAppStore';
import { getInitials } from '@/lib/utils';
import type { Caregiver } from '@/types';

export function CaregiverList({ initialAddOpen = false }: { initialAddOpen?: boolean }) {
  const { currentUser, caregivers: allCaregivers, addCaregiver, updateCaregiver, removeCaregiver } =
    useAppStore();
  const caregivers = allCaregivers.filter((c) => c.parentId === currentUser.id);
  const [modalOpen, setModalOpen] = React.useState(initialAddOpen);
  const [editing, setEditing] = React.useState<Caregiver | null>(null);

  const handleOpenAdd = () => {
    setEditing(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (cg: Caregiver) => {
    setEditing(cg);
    setModalOpen(true);
  };

  const handleSave = (
    data: Omit<Caregiver, 'id' | 'parentId' | 'status' | 'addedOn'>
  ) => {
    if (editing) {
      updateCaregiver(editing.id, data);
    } else {
      addCaregiver(data);
    }
    setModalOpen(false);
    setEditing(null);
  };

  const statusBadge = (status: Caregiver['status']) => {
    if (status === 'approved') {
      return (
        <Badge variant="success">
          <CheckCircle2 className="h-3 w-3" /> School Verified
        </Badge>
      );
    }
    if (status === 'rejected') {
      return (
        <Badge variant="danger">
          <XCircle className="h-3 w-3" /> Rejected
        </Badge>
      );
    }
    return (
      <Badge variant="warning">
        <Clock className="h-3 w-3" /> Pending Verification
      </Badge>
    );
  };

  const authTypeLabel = (type: Caregiver['authType']) => {
    if (type === 'permanent') return 'Permanent';
    if (type === 'scheduled') return 'Scheduled';
    return 'One-Time';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#8B1A4A]">
            Trusted Caregivers
          </h1>
          <p className="text-sm text-[#6B7280]">
            Add grandparents, relatives, or trusted adults authorised for school pickup.
          </p>
        </div>
        <Button variant="gradient" onClick={handleOpenAdd} className="min-h-[44px]">
          <Plus className="h-4 w-4" />
          Add Caregiver
        </Button>
      </div>

      <div className="flex items-start gap-3 rounded-3xl border border-[#F5C2D7] bg-gradient-to-r from-[#FFF0F5] to-white p-4 text-xs text-[#8B1A4A]">
        <ShieldCheck className="h-5 w-5 shrink-0 text-[#E91E7B] mt-0.5" />
        <div>
          <p className="font-semibold">
            How Caregiver OTP Verification Works
          </p>
          <p className="mt-0.5 text-[#6B7280]">
            Once approved by your School Admin, caregivers can receive a{' '}
            <strong>Pickup OTP</strong>. When they arrive at the school gate and share
            that OTP, the admin enters it to pull up their registered ID proof &amp; photo
            before releasing your child.
          </p>
        </div>
      </div>

      {caregivers.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="font-heading text-base font-bold text-[#8B1A4A]">
            No Caregivers Registered Yet
          </p>
          <p className="text-xs text-[#6B7280] max-w-md mx-auto">
            Add grandparents, relatives, or trusted adults with their ID proof so the
            School Admin can verify and approve them for emergency pickups.
          </p>
          <Button variant="gradient" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4" />
            Add Your First Caregiver
          </Button>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {caregivers.map((cg) => (
          <Card key={cg.id} className="overflow-hidden hover:shadow-[0_12px_32px_rgba(139,26,74,0.12)]">
            <div className="h-1.5 bg-gradient-to-r from-[#8B1A4A] to-[#E91E7B]" />
            <div className="p-5 space-y-4">
              <div className="flex items-start gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#8B1A4A] to-[#E91E7B] text-base font-bold text-white shadow-md">
                  {cg.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cg.photo}
                      alt={cg.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    getInitials(cg.name)
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-base font-bold text-[#2D2D2D]">
                      {cg.name}
                    </h2>
                    {statusBadge(cg.status)}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#8B1A4A]">
                      {cg.relationship}
                    </span>
                    <Badge variant="pink">{authTypeLabel(cg.authType)}</Badge>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#FFF7FA] p-3.5 text-xs text-[#6B7280] space-y-1.5 border border-[#F3D9E5]">
                <p className="flex items-center gap-2 text-[#2D2D2D] font-medium">
                  <Phone className="h-3.5 w-3.5 text-[#E91E7B]" />
                  {cg.phone}
                </p>
                <p className="flex items-center gap-2">
                  <IdCard className="h-3.5 w-3.5 text-[#8B1A4A]" />
                  {cg.idProofType}: <span className="font-mono">{cg.idProofNumber}</span>
                </p>
                {cg.scheduleNote && <p>Schedule: {cg.scheduleNote}</p>}
                {cg.notes && <p className="italic">{cg.notes}</p>}
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEdit(cg)}
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="border border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={() => removeCaregiver(cg.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </Button>
              </div>
            </div>
          </Card>
        ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit ${editing.name}` : 'Add Trusted Caregiver'}
        description="Submit caregiver details for school verification."
        maxWidthClass="max-w-2xl"
      >
        <AddCaregiverForm
          initialData={editing}
          onSubmitCaregiver={handleSave}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>
    </div>
  );
}
