import type {
  Caregiver as PrismaCaregiver,
  Child as PrismaChild,
  Driver as PrismaDriver,
  HandoverRecord as PrismaHandoverRecord,
  Notification as PrismaNotification,
  PickupRequest as PrismaPickupRequest,
  User as PrismaUser,
} from '@prisma/client';
import type {
  AdminParentSummary,
  Caregiver,
  CaregiverAuthType,
  CaregiverStatus,
  Child,
  ChildStatus,
  ChildTransportMode,
  DriverAccount,
  HandoverRecord,
  NotificationCategory,
  NotificationItem,
  NotificationMetadata,
  NotificationRecipient,
  NotificationType,
  PickupRequest,
  PickupStatus,
} from '@/types';

import { formatDateKeyInZone, formatTimeInZone } from '@/lib/utils';

export function formatNowTime(timeZone?: string): string {
  return formatTimeInZone(new Date(), timeZone);
}

export function formatTodayDate(timeZone?: string): string {
  return formatDateKeyInZone(new Date(), timeZone);
}

export function formatDateTimeStamp(timeZone?: string): string {
  return `${formatTodayDate(timeZone)} ${formatNowTime(timeZone)}`;
}

export function mapChild(c: PrismaChild): Child {
  return {
    id: c.id,
    parentId: c.parentId,
    name: c.name,
    dob: c.dob,
    gender: (c.gender as Child['gender']) || 'Female',
    bloodGroup: c.bloodGroup,
    school: c.school,
    grade: c.grade,
    section: c.section,
    busRoute: c.busRoute,
    busNo: c.busNo,
    transportMode: (c.transportMode as ChildTransportMode) || 'School Bus',
    status: (c.status as ChildStatus) || 'at_home',
    estimatedTime: c.estimatedTime,
    emergencyContactName: c.emergencyContactName,
    emergencyContact: c.emergencyContact,
    medicalNotes: c.medicalNotes ?? undefined,
    photo: c.photo ?? null,
    pickupLocation: {
      label: c.pickupLabel,
      lat: c.pickupLat,
      lng: c.pickupLng,
    },
    schoolLocation: {
      label: c.schoolLabel,
      lat: c.schoolLat,
      lng: c.schoolLng,
    },
    deletedAt: c.deletedAt ?? undefined,
    deletedReason: c.deletedReason ?? undefined,
  };
}

export function mapDriverSafe(d: PrismaDriver): DriverAccount {
  return {
    id: d.id,
    name: d.name,
    phone: d.phone,
    busNo: d.busNo,
    busRoute: d.busRoute,
    username: d.username,
    passwordHash: '',
    active: d.active,
    createdAt: d.createdAt,
  };
}

export function mapCaregiver(cg: PrismaCaregiver): Caregiver {
  return {
    id: cg.id,
    parentId: cg.parentId,
    parentName: cg.parentName,
    name: cg.name,
    relationship: cg.relationship,
    phone: cg.phone,
    email: cg.email ?? undefined,
    idProofType: cg.idProofType as Caregiver['idProofType'],
    idProofNumber: cg.idProofNumber,
    photo: cg.photo ?? null,
    authType: cg.authType as CaregiverAuthType,
    scheduleNote: cg.scheduleNote ?? undefined,
    notes: cg.notes ?? undefined,
    status: cg.status as CaregiverStatus,
    addedOn: cg.addedOn,
  };
}

export function mapPickupRequest(pr: PrismaPickupRequest): PickupRequest {
  return {
    id: pr.id,
    parentId: pr.parentId,
    parentName: pr.parentName,
    childId: pr.childId,
    childName: pr.childName,
    caregiverId: pr.caregiverId,
    caregiverName: pr.caregiverName,
    caregiverPhone: pr.caregiverPhone ?? undefined,
    reason: pr.reason ?? undefined,
    date: pr.date,
    time: pr.time,
    otp: pr.otp,
    qrPayload: pr.qrPayload,
    status: pr.status as PickupStatus,
    createdAt: pr.createdAt,
    verifiedBy: pr.verifiedBy ?? undefined,
    handoverTime: pr.handoverTime ?? undefined,
  };
}

export function mapHandoverRecord(hr: PrismaHandoverRecord): HandoverRecord {
  return {
    id: hr.id,
    date: hr.date,
    childName: hr.childName,
    collectedBy: hr.collectedBy,
    relationship: hr.relationship,
    verifiedBy: hr.verifiedBy,
    time: hr.time,
    status: 'Completed',
  };
}

export function mapNotification(n: PrismaNotification): NotificationItem {
  let metadata: NotificationMetadata | undefined;
  if (n.metadata) {
    try {
      metadata = JSON.parse(n.metadata) as NotificationMetadata;
    } catch {
      metadata = undefined;
    }
  }
  return {
    id: n.id,
    userId: n.userId,
    recipientRole: n.recipientRole as NotificationRecipient,
    type: n.type as NotificationType,
    category: n.category as NotificationCategory,
    title: n.title,
    description: n.description ?? undefined,
    timestamp: n.timestamp,
    displayTime: n.displayTime,
    read: n.read,
    link: n.link ?? undefined,
    metadata,
  };
}

export function mapAdminParentSummary(
  u: PrismaUser & { children: PrismaChild[] }
): AdminParentSummary {
  const activeChildren = u.children.filter((c) => !c.deletedAt);
  return {
    id: u.id,
    parentName: u.name,
    phone: u.phone || activeChildren[0]?.emergencyContact || u.children[0]?.emergencyContact || '—',
    email: u.email || '—',
    childrenNames: activeChildren.map((c) => c.name),
    status: 'Active',
  };
}
