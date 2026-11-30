'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Bus,
  Calendar,
  Droplets,
  Edit2,
  MapPin,
  Phone,
  Plus,
  School,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Modal } from '@/components/ui/dialog';
import { AddChildForm } from './AddChildForm';
import { useAppStore } from '@/store/useAppStore';
import { formatReadableDate, getInitials } from '@/lib/utils';
import type { Child } from '@/types';

export function ChildList() {
  const { currentUser, children: allChildren, addChild, updateChild, deleteChild } =
    useAppStore();
  const children = allChildren.filter((c) => c.parentId === currentUser.id);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingChild, setEditingChild] = React.useState<Child | null>(null);
  const [confirmDeleteChild, setConfirmDeleteChild] = React.useState<Child | null>(null);

  const handleOpenAdd = () => {
    setEditingChild(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (child: Child) => {
    setEditingChild(child);
    setModalOpen(true);
  };

  const handleSave = (data: Omit<Child, 'id' | 'parentId'>) => {
    if (editingChild) {
      updateChild(editingChild.id, data);
    } else {
      addChild(data);
    }
    setModalOpen(false);
    setEditingChild(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-[#8B1A4A]">
            My Children
          </h1>
          <p className="text-sm text-[#6B7280]">
            Manage your children&rsquo;s school, GPS pickup point, transport, and medical profiles.
          </p>
        </div>
        <Button variant="gradient" onClick={handleOpenAdd}>
          <Plus className="h-4 w-4" />
          Add Child
        </Button>
      </div>

      {children.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="font-heading text-base font-bold text-[#8B1A4A]">
            No Children Added Yet
          </p>
          <p className="text-xs text-[#6B7280] max-w-md mx-auto">
            Add your child&rsquo;s profile, school, bus details, and GPS pickup point to
            start live tracking and caregiver verification.
          </p>
          <Button variant="gradient" onClick={handleOpenAdd}>
            <Plus className="h-4 w-4" />
            Add Your First Child
          </Button>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {children.map((child) => (
          <Card key={child.id} className="overflow-hidden hover:shadow-card-hover transition-all">
            <div className="h-2 bg-gradient-to-r from-[#8B1A4A] to-[#E91E7B]" />
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8B1A4A] to-[#E91E7B] text-base font-bold text-white shadow-sm">
                    {getInitials(child.name)}
                  </div>
                  <div>
                    <h2 className="font-heading text-lg font-bold text-[#2D2D2D]">
                      {child.name}
                    </h2>
                    <p className="text-xs font-medium text-[#6B7280]">
                      {child.grade} &bull; Section {child.section} &bull; {child.gender}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <Badge
                        variant={
                          child.status === 'on_bus'
                            ? 'success'
                            : child.status === 'at_school'
                            ? 'info'
                            : 'neutral'
                        }
                      >
                        {child.status === 'on_bus'
                          ? 'On Bus'
                          : child.status === 'at_school'
                          ? 'At School'
                          : 'At Home'}
                      </Badge>
                      <Badge variant="pink">
                        <Droplets className="h-3 w-3" /> {child.bloodGroup}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(child)}
                    className="rounded-lg p-2 text-gray-500 hover:bg-[#FFF0F5] hover:text-[#8B1A4A]"
                    aria-label={`Edit ${child.name}`}
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteChild(child)}
                    className="rounded-lg p-2 text-gray-500 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Delete ${child.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-5 grid gap-2.5 rounded-xl bg-[#FFF7FA] p-4 text-xs text-[#2D2D2D] border border-[#F3D9E5]">
                <div className="flex items-center gap-2">
                  <School className="h-4 w-4 text-[#8B1A4A] shrink-0" />
                  <span>
                    <strong>School:</strong> {child.school}
                  </span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-[#E91E7B] shrink-0 mt-0.5" />
                  <span>
                    <strong>Pickup Point:</strong> {child.pickupLocation.label}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#8B1A4A] shrink-0" />
                  <span>
                    <strong>DOB:</strong> {formatReadableDate(child.dob)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Bus className="h-4 w-4 text-[#E91E7B] shrink-0" />
                  <span>
                    <strong>Transport:</strong> {child.transportMode} &bull;{' '}
                    {child.busRoute} ({child.busNo})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#8B1A4A] shrink-0" />
                  <span>
                    <strong>Emergency:</strong> {child.emergencyContactName} ({child.emergencyContact})
                  </span>
                </div>
                {child.medicalNotes && (
                  <p className="mt-1 border-t border-[#F3D9E5] pt-2 text-[#6B7280]">
                    <strong>Medical Notes:</strong> {child.medicalNotes}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Link href={`/tracking?child=${child.id}`} className="flex-1">
                  <Button variant="outline" size="sm" className="w-full">
                    <MapPin className="h-3.5 w-3.5 text-[#E91E7B]" />
                    Track Bus Live
                  </Button>
                </Link>
                <Link href="/emergency-pickup" className="flex-1">
                  <Button variant="default" size="sm" className="w-full">
                    Emergency Pickup
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingChild ? `Edit ${editingChild.name}` : 'Add New Child'}
        description="Set your current GPS pickup location or search any Indian city & school."
        maxWidthClass="max-w-2xl"
      >
        <AddChildForm
          initialData={editingChild}
          onSubmitChild={handleSave}
          onCancel={() => setModalOpen(false)}
        />
      </Modal>

      <Modal
        open={Boolean(confirmDeleteChild)}
        onClose={() => setConfirmDeleteChild(null)}
        title={`Remove ${confirmDeleteChild?.name || 'Child Profile'}?`}
        description="Active pickup passes for this child will be automatically cleared, and the student will be removed from active bus manifests."
      >
        <div className="space-y-4">
          <p className="text-xs text-[#6B7280] leading-relaxed">
            You can archive the student into School Admin&rsquo;s{' '}
            <strong>Deleted Student Profiles</strong> section or auto-delete it
            permanently right away.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmDeleteChild(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="border-amber-200 text-amber-800 hover:bg-amber-50"
              onClick={() => {
                if (confirmDeleteChild) {
                  deleteChild(confirmDeleteChild.id, false);
                  setConfirmDeleteChild(null);
                }
              }}
            >
              Remove Profile
            </Button>
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={() => {
                if (confirmDeleteChild) {
                  deleteChild(confirmDeleteChild.id, true);
                  setConfirmDeleteChild(null);
                }
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Auto-Delete Permanently
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
