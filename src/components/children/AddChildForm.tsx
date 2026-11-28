'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BLOOD_GROUPS } from '@/lib/constants';
import { LocationPickerField } from './LocationPickerField';
import { useAppStore } from '@/store/useAppStore';
import type { Child, GeoPoint } from '@/types';

const childSchema = z.object({
  name: z.string().min(2, 'Child full name is required'),
  dob: z.string().min(1, 'Date of birth is required'),
  gender: z.enum(['Female', 'Male', 'Other']),
  bloodGroup: z.string().min(1, 'Select blood group'),
  school: z.string().min(2, 'School name is required'),
  grade: z.string().min(1, 'Class / Grade is required'),
  section: z.string().min(1, 'Section is required'),
  transportMode: z.enum(['School Bus', 'Self-drop', 'Carpool']),
  busRoute: z.string().min(1, 'Bus route or drop note required'),
  busNo: z.string().min(1, 'Bus number or N/A required'),
  emergencyContactName: z.string().min(2, 'Emergency contact name is required'),
  emergencyContact: z.string().min(8, 'Valid emergency phone number required'),
  medicalNotes: z.string().optional(),
});

type ChildFormValues = z.infer<typeof childSchema>;

interface AddChildFormProps {
  initialData?: Child | null;
  onSubmitChild: (data: Omit<Child, 'id' | 'parentId'>) => void;
  onCancel: () => void;
}

export function AddChildForm({
  initialData,
  onSubmitChild,
  onCancel,
}: AddChildFormProps) {
  const [pickupLocation, setPickupLocation] = React.useState<GeoPoint>(
    initialData?.pickupLocation || {
      label: 'Not set — tap Use Current GPS, Search, or Pick on Map',
      lat: 20.5937,
      lng: 78.9629,
    }
  );

  const [schoolLocation, setSchoolLocation] = React.useState<GeoPoint>(
    initialData?.schoolLocation || {
      label: 'Not set — Search School or Pick on Map',
      lat: 20.5937,
      lng: 78.9629,
    }
  );

  const { drivers } = useAppStore();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<ChildFormValues>({
    resolver: zodResolver(childSchema),
    defaultValues: initialData
      ? {
          name: initialData.name,
          dob: initialData.dob,
          gender: initialData.gender,
          bloodGroup: initialData.bloodGroup,
          school: initialData.school,
          grade: initialData.grade,
          section: initialData.section,
          transportMode: initialData.transportMode,
          busRoute: initialData.busRoute,
          busNo: initialData.busNo,
          emergencyContactName: initialData.emergencyContactName,
          emergencyContact: initialData.emergencyContact,
          medicalNotes: initialData.medicalNotes || '',
        }
      : {
          name: '',
          dob: '',
          gender: 'Female',
          bloodGroup: 'A+',
          school: '',
          grade: '',
          section: '',
          transportMode: 'School Bus',
          busRoute: '',
          busNo: '',
          emergencyContactName: '',
          emergencyContact: '',
          medicalNotes: '',
        },
  });

  const onSubmit = (values: ChildFormValues) => {
    onSubmitChild({
      ...values,
      status: initialData?.status || 'at_home',
      estimatedTime: initialData?.estimatedTime || 'Awaiting Bus Pickup',
      pickupLocation,
      schoolLocation,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Child&rsquo;s Full Name *
          </label>
          <Input placeholder="e.g. Aarvi Naik" {...register('name')} />
          {errors.name && (
            <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Date of Birth *
          </label>
          <Input type="date" {...register('dob')} />
          {errors.dob && (
            <p className="mt-1 text-xs text-red-600">{errors.dob.message}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
              Gender *
            </label>
            <select
              {...register('gender')}
              className="h-10 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-sm focus:border-[#E91E7B] focus:outline-none"
            >
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
              Blood Group *
            </label>
            <select
              {...register('bloodGroup')}
              className="h-10 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-sm focus:border-[#E91E7B] focus:outline-none"
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>
                  {bg}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            School Name *
          </label>
          <Input placeholder="e.g. Sunshine School" {...register('school')} />
          {errors.school && (
            <p className="mt-1 text-xs text-red-600">{errors.school.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Class / Grade *
          </label>
          <Input placeholder="e.g. Grade 3" {...register('grade')} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Section *
          </label>
          <Input placeholder="e.g. A" {...register('section')} />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Transport Mode *
          </label>
          <div className="flex flex-wrap gap-3">
            {(['School Bus', 'Self-drop', 'Carpool'] as const).map((mode) => (
              <label
                key={mode}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium cursor-pointer hover:bg-[#FFF0F5]"
              >
                <input
                  type="radio"
                  value={mode}
                  {...register('transportMode')}
                  className="accent-[#8B1A4A]"
                />
                {mode}
              </label>
            ))}
          </div>
        </div>

        {drivers.length > 0 && (
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
              Select School Bus &amp; Driver (Optional Quick Fill)
            </label>
            <select
              defaultValue=""
              onChange={(e) => {
                const drv = drivers.find((d) => d.id === e.target.value);
                if (drv) {
                  setValue('busRoute', drv.busRoute, { shouldValidate: true });
                  setValue('busNo', drv.busNo, { shouldValidate: true });
                }
              }}
              className="h-10 w-full rounded-lg border border-[#F5D0E0] bg-[#FFF7FA] px-3 text-sm text-[#8B1A4A] focus:border-[#E91E7B] focus:outline-none"
            >
              <option value="">Choose a school-registered bus...</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  Bus {d.busNo} • Route {d.busRoute} (Driver: {d.name})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Bus Route *
          </label>
          <Input placeholder="e.g. Route 7" {...register('busRoute')} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Bus Registration No. *
          </label>
          <Input placeholder="e.g. MH-04 AB 1234" {...register('busNo')} />
        </div>

        {/* Dynamic Pickup Location (Current GPS / Search / Map Pin) */}
        <div className="sm:col-span-2">
          <LocationPickerField
            title="Home / Bus Pickup Location (Current GPS or Custom Pin)"
            value={pickupLocation}
            onChange={setPickupLocation}
            placeholder="Search home locality, society, or landmark in India..."
          />
        </div>

        {/* Dynamic School Location */}
        <div className="sm:col-span-2">
          <LocationPickerField
            title="School Drop Location"
            value={schoolLocation}
            onChange={setSchoolLocation}
            placeholder="Search school name or area (e.g. Podar School Mumbai)..."
            showNearbySchools
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Emergency Contact Name *
          </label>
          <Input {...register('emergencyContactName')} />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Emergency Contact Phone *
          </label>
          <Input {...register('emergencyContact')} />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Allergies / Medical Notes (Optional)
          </label>
          <textarea
            rows={2}
            placeholder="Any allergies, medication, or special instructions"
            {...register('medicalNotes')}
            className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-[#E91E7B] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="gradient">
          {initialData ? 'Update Child Profile' : 'Add Child'}
        </Button>
      </div>
    </form>
  );
}
