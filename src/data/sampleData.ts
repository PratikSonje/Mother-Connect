import type {
  AdminParentSummary,
  Caregiver,
  Child,
  DriverAccount,
  HandoverRecord,
  NotificationItem,
  ParentUser,
  PickupRequest,
  SchoolStudentRecord,
} from '@/types';

export const DEFAULT_PARENT_USER: ParentUser = {
  id: 'usr_parent',
  name: 'Parent',
  email: '',
  phone: '',
  role: 'parent',
  avatar: null,
};

export const DEFAULT_ADMIN_USER: ParentUser = {
  id: 'adm_school',
  name: 'School Admin',
  email: 'admin@school.edu.in',
  phone: '',
  role: 'school_admin',
  avatar: null,
};

export const INITIAL_DRIVERS: DriverAccount[] = [];
export const INITIAL_CHILDREN: Child[] = [];
export const INITIAL_SCHOOL_STUDENTS_EXTRA: SchoolStudentRecord[] = [];
export const INITIAL_CAREGIVERS: Caregiver[] = [];
export const INITIAL_PICKUP_REQUESTS: PickupRequest[] = [];
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [];
export const ADMIN_PARENTS_LIST: AdminParentSummary[] = [];
export const INITIAL_HANDOVER_RECORDS: HandoverRecord[] = [];
