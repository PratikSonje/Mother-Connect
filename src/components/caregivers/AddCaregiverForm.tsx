'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CAREGIVER_RELATIONSHIPS, ID_PROOF_TYPES } from '@/lib/constants';
import type { Caregiver } from '@/types';

const caregiverSchema = z.object({
  name: z.string().min(2, 'Full name is required'),
  relationship: z.string().min(1, 'Relationship is required'),
  phone: z.string().min(8, 'Valid mobile number is required'),
  email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  idProofType: z.enum(['Aadhaar', 'PAN', 'Driving Licence', 'Passport']),
  idProofNumber: z.string().min(4, 'ID proof number is required'),
  authType: z.enum(['permanent', 'scheduled', 'one_time']),
  scheduleNote: z.string().optional(),
  notes: z.string().optional(),
  confirmedTrusted: z.boolean().refine((val) => val === true, {
    message: 'Please confirm this person is trusted and authorised',
  }),
});

type CaregiverFormValues = z.infer<typeof caregiverSchema>;

interface AddCaregiverFormProps {
  initialData?: Caregiver | null;
  onSubmitCaregiver: (
    data: Omit<Caregiver, 'id' | 'parentId' | 'status' | 'addedOn'>
  ) => void;
  onCancel: () => void;
}

export function AddCaregiverForm({
  initialData,
  onSubmitCaregiver,
  onCancel,
}: AddCaregiverFormProps) {
  const [photoPreview, setPhotoPreview] = React.useState<string | null>(
    initialData?.photo || null
  );

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<CaregiverFormValues>({
    resolver: zodResolver(caregiverSchema),
    defaultValues: initialData
      ? {
          name: initialData.name,
          relationship: initialData.relationship,
          phone: initialData.phone,
          email: initialData.email || '',
          idProofType: initialData.idProofType,
          idProofNumber: initialData.idProofNumber,
          authType: initialData.authType,
          scheduleNote: initialData.scheduleNote || '',
          notes: initialData.notes || '',
          confirmedTrusted: true,
        }
      : {
          relationship: 'Grandmother',
          idProofType: 'Aadhaar',
          authType: 'permanent',
          confirmedTrusted: false,
        },
  });

  const authType = watch('authType');

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const img = new Image();
      img.onload = () => {
        const maxSize = 320;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setPhotoPreview(canvas.toDataURL('image/jpeg', 0.8));
        } else {
          setPhotoPreview(reader.result as string);
        }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const onSubmit = (values: CaregiverFormValues) => {
    const { confirmedTrusted: _confirmed, ...rest } = values;
    onSubmitCaregiver({
      ...rest,
      photo: photoPreview,
    });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="flex items-center gap-4 rounded-xl bg-[#FFF7FA] p-3 border border-[#F3D9E5]">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#FFD6E8] text-[#8B1A4A]">
          {photoPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photoPreview}
              alt="Caregiver preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <Camera className="h-6 w-6" />
          )}
        </div>
        <div className="flex-1">
          <label className="block text-xs font-semibold text-[#8B1A4A]">
            Upload Caregiver Photograph (Optional)
          </label>
          <input
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="mt-1 block w-full text-xs text-gray-500 file:mr-3 file:rounded-lg file:border-0 file:bg-[#8B1A4A] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white hover:file:bg-[#6B1038]"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Full Name *
          </label>
          <Input placeholder="e.g. Mrs. Kavita Sharma" {...register('name')} />
          {errors.name && (
            <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Relationship to Child *
          </label>
          <select
            {...register('relationship')}
            className="h-10 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-sm focus:border-[#E91E7B] focus:outline-none"
          >
            {CAREGIVER_RELATIONSHIPS.map((rel) => (
              <option key={rel} value={rel}>
                {rel}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Contact Number *
          </label>
          <Input placeholder="+91 98745 43210" {...register('phone')} />
          {errors.phone && (
            <p className="mt-1 text-xs text-red-600">{errors.phone.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Email (Optional)
          </label>
          <Input placeholder="caregiver@example.in" {...register('email')} />
          {errors.email && (
            <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            ID Proof Type *
          </label>
          <select
            {...register('idProofType')}
            className="h-10 w-full rounded-lg border border-gray-200 bg-white px-2.5 text-sm focus:border-[#E91E7B] focus:outline-none"
          >
            {ID_PROOF_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            ID Proof Number *
          </label>
          <Input placeholder="e.g. XXXX-XXXX-1234" {...register('idProofNumber')} />
          {errors.idProofNumber && (
            <p className="mt-1 text-xs text-red-600">
              {errors.idProofNumber.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-semibold text-[#2D2D2D]">
          Authorisation Type *
        </label>
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            {
              value: 'permanent',
              title: 'Permanent',
              desc: 'Collect child anytime',
            },
            {
              value: 'scheduled',
              title: 'Scheduled',
              desc: 'Specific days / hours',
            },
            {
              value: 'one_time',
              title: 'One-Time',
              desc: 'Expires after 1 pickup',
            },
          ].map((opt) => (
            <label
              key={opt.value}
              className={`flex cursor-pointer flex-col rounded-xl border p-3 transition-colors ${
                authType === opt.value
                  ? 'border-[#8B1A4A] bg-[#FFF0F5]'
                  : 'border-gray-200 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <input
                  type="radio"
                  value={opt.value}
                  {...register('authType')}
                  className="accent-[#8B1A4A]"
                />
                <span className="text-xs font-bold text-[#8B1A4A]">
                  {opt.title}
                </span>
              </div>
              <span className="mt-1 text-[11px] text-[#6B7280]">{opt.desc}</span>
            </label>
          ))}
        </div>
      </div>

      {authType === 'scheduled' && (
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
            Schedule Details
          </label>
          <Input
            placeholder="e.g. Mon, Wed, Fri (2:00 PM – 4:00 PM)"
            {...register('scheduleNote')}
          />
        </div>
      )}

      <div>
        <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
          Notes for School Gate Staff (Optional)
        </label>
        <textarea
          rows={2}
          placeholder="Any helpful identification or relationship details"
          {...register('notes')}
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-[#E91E7B] focus:outline-none"
        />
      </div>

      <label className="flex items-start gap-2.5 rounded-xl bg-[#FFF0F5] p-3 text-xs text-[#2D2D2D] border border-[#F5C2D7] cursor-pointer">
        <input
          type="checkbox"
          {...register('confirmedTrusted')}
          className="mt-0.5 h-4 w-4 accent-[#8B1A4A]"
        />
        <span>
          I confirm this person is trusted and authorised to collect my child when
          designated.
        </span>
      </label>
      {errors.confirmedTrusted && (
        <p className="text-xs text-red-600">{errors.confirmedTrusted.message}</p>
      )}

      <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="gradient">
          {initialData ? 'Save Changes' : 'Submit for School Approval'}
        </Button>
      </div>
    </form>
  );
}
