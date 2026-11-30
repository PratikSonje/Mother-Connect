export type UserRole = 'parent' | 'school_admin' | 'driver';

export type ChildTransportMode = 'School Bus' | 'Self-drop' | 'Carpool';
export type ChildStatus = 'at_home' | 'on_bus' | 'at_school';

export type CaregiverAuthType = 'permanent' | 'scheduled' | 'one_time';
export type CaregiverStatus = 'approved' | 'pending' | 'rejected';

export type PickupStatus =
  | 'requested'
  | 'school_notified'
  | 'verified'
  | 'completed';

export type NotificationCategory =
  | 'alerts'
  | 'pickup_drop'
  | 'school'
  | 'system';

export type NotificationType =
  | 'boarding'
  | 'arrival'
  | 'pickup_approved'
  | 'emergency_submitted'
  | 'school_notice'
  | 'handover';

export type NotificationRecipient = 'parent' | 'school_admin' | 'both';

export interface GeoPoint {
  label: string;
  lat: number;
  lng: number;
}

export interface ParentUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string | null;
}

export interface DriverAccount {
  id: string;
  name: string;
  phone: string;
  busNo: string;
  busRoute: string;
  username: string;
  passwordHash: string;
  active: boolean;
  createdAt: string;
}

export interface Child {
  id: string;
  parentId: string;
  name: string;
  dob: string;
  gender: 'Female' | 'Male' | 'Other';
  bloodGroup: string;
  school: string;
  grade: string;
  section: string;
  busRoute: string;
  busNo: string;
  transportMode: ChildTransportMode;
  status: ChildStatus;
  estimatedTime: string;
  emergencyContactName: string;
  emergencyContact: string;
  medicalNotes?: string;
  photo?: string | null;
  pickupLocation: GeoPoint;
  schoolLocation: GeoPoint;
  deletedAt?: string;
  deletedReason?: string;
}

export interface Caregiver {
  id: string;
  parentId: string;
  parentName?: string;
  name: string;
  relationship: string;
  phone: string;
  email?: string;
  idProofType: 'Aadhaar' | 'PAN' | 'Driving Licence' | 'Passport';
  idProofNumber: string;
  photo?: string | null;
  authType: CaregiverAuthType;
  scheduleNote?: string;
  notes?: string;
  status: CaregiverStatus;
  addedOn: string;
}

export interface PickupRequest {
  id: string;
  parentId: string;
  parentName: string;
  childId: string;
  childName: string;
  caregiverId: string;
  caregiverName: string;
  caregiverPhone?: string;
  reason?: string;
  date: string;
  time: string;
  otp: string;
  qrPayload: string;
  status: PickupStatus;
  createdAt: string;
  verifiedBy?: string;
  handoverTime?: string;
}

export interface NotificationMetadata {
  senderName?: string;
  recipientLabel?: string;
  childId?: string;
  childName?: string;
  busNo?: string;
  busRoute?: string;
  schoolName?: string;
  locationLabel?: string;
  caregiverName?: string;
  otp?: string;
  staffName?: string;
  targetScope?: 'all' | 'student' | 'route' | 'system';
  recipientCount?: number;
}

export interface NotificationItem {
  id: string;
  userId: string;
  recipientRole: NotificationRecipient;
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  description?: string;
  timestamp: string;
  displayTime: string;
  read: boolean;
  link?: string;
  metadata?: NotificationMetadata;
}

export interface BusTelemetry {
  busNo: string;
  childId?: string;
  driverName: string;
  driverPhone: string;
  lat: number;
  lng: number;
  speedKmh: number;
  heading?: number;
  phase: 'to_pickup' | 'boarded_to_school' | 'arrived_school' | 'idle';
  source: 'device_gps' | 'driver_road_broadcast';
  updatedAt: string;
}

export interface AdminParentSummary {
  id: string;
  parentName: string;
  phone: string;
  email: string;
  childrenNames: string[];
  status: 'Active' | 'Pending';
}

export interface SchoolStudentRecord {
  id: string;
  name: string;
  grade: string;
  section: string;
  parentName: string;
  parentPhone: string;
  busNo: string;
  busRoute: string;
  pickupStop: string;
  bloodGroup: string;
  status: ChildStatus;
}

export interface HandoverRecord {
  id: string;
  date: string;
  childName: string;
  collectedBy: string;
  relationship: string;
  verifiedBy: string;
  time: string;
  status: 'Completed';
}
