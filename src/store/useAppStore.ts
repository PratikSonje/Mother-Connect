'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { nanoid } from 'nanoid';
import {
  ADMIN_PARENTS_LIST,
  DEFAULT_ADMIN_USER,
  DEFAULT_PARENT_USER,
  INITIAL_CAREGIVERS,
  INITIAL_CHILDREN,
  INITIAL_DRIVERS,
  INITIAL_HANDOVER_RECORDS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PICKUP_REQUESTS,
  INITIAL_SCHOOL_STUDENTS_EXTRA,
} from '@/data/sampleData';
import {
  formatDateKeyInZone,
  formatTimeInZone,
  generateDemoOtp,
  getClientTimeZone,
  hashSecret,
  sanitizeInput,
} from '@/lib/utils';
import type {
  AdminParentSummary,
  Caregiver,
  CaregiverStatus,
  Child,
  DriverAccount,
  HandoverRecord,
  NotificationItem,
  NotificationRecipient,
  ParentUser,
  PickupRequest,
  SchoolStudentRecord,
  UserRole,
} from '@/types';

function formatNowTime(): string {
  return formatTimeInZone(new Date(), getClientTimeZone());
}

async function postPortalAction<T = Record<string, unknown>>(
  action: string,
  payload?: Record<string, unknown>
): Promise<(T & { dbConfigured?: boolean; ok?: boolean; error?: string }) | null> {
  try {
    const res = await fetch('/api/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        payload,
        timeZone: getClientTimeZone(),
      }),
    });
    const data = await res.json();
    return data;
  } catch {
    return null;
  }
}

const hydrateInFlight: Record<string, Promise<void> | null> = {};
const lastHydrateAt: Record<string, number> = {};

interface AppState {
  demoAuthenticated: boolean;
  demoRole: UserRole;
  currentUser: ParentUser;
  loggedInDriver: DriverAccount | null;
  children: Child[];
  deletedChildren: Child[];
  extraSchoolStudents: SchoolStudentRecord[];
  drivers: DriverAccount[];
  caregivers: Caregiver[];
  pickupRequests: PickupRequest[];
  notifications: NotificationItem[];
  sentAnnouncements: NotificationItem[];
  dismissedNotificationIds: string[];
  autoCleanedCount: number;
  handoverRecords: HandoverRecord[];
  adminParents: AdminParentSummary[];
  activeToast: NotificationItem | null;

  // DB Hydration
  hydrateFromServer: (portal: 'parent' | 'admin' | 'driver') => Promise<void>;

  // Auth Actions
  syncClerkUser: (user: {
    id: string;
    name: string;
    email: string;
    phone?: string;
    role: UserRole;
  }) => void;
  loginDemo: (
    role: 'parent' | 'school_admin',
    customName?: string,
    customEmail?: string
  ) => void;
  loginDriver: (
    username: string,
    password: string
  ) => Promise<{ ok: true; driver: DriverAccount } | { ok: false; error: string }>;
  logoutDemo: () => void;
  updateProfile: (updates: Partial<ParentUser>) => void;

  // Driver Management (Admin)
  addDriver: (input: {
    name: string;
    phone: string;
    busNo: string;
    busRoute: string;
    username: string;
    password: string;
  }) => Promise<{ ok: true; driver: DriverAccount } | { ok: false; error: string }>;
  toggleDriverActive: (id: string) => void;
  removeDriver: (id: string) => void;

  // Child CRUD
  addChild: (child: Omit<Child, 'id' | 'parentId'>) => Child;
  updateChild: (id: string, updates: Partial<Child>) => void;
  deleteChild: (id: string, autoDelete?: boolean) => void;
  adminDeleteStudent: (id: string, permanent?: boolean) => Promise<void>;
  restoreDeletedStudent: (id: string) => Promise<void>;
  purgeDeletedStudents: (id?: string) => Promise<void>;

  // Event-driven Bus & School Lifecycle Triggers
  markChildBoardedBus: (childId: string, locationLabel?: string) => void;
  markChildReachedSchool: (childId: string) => void;
  resetChildJourney: (childId: string) => void;

  // Caregiver CRUD + Admin Approval
  addCaregiver: (
    caregiver: Omit<Caregiver, 'id' | 'parentId' | 'status' | 'addedOn'>
  ) => Caregiver;
  updateCaregiver: (id: string, updates: Partial<Caregiver>) => void;
  removeCaregiver: (id: string) => void;
  setCaregiverStatus: (id: string, status: CaregiverStatus) => void;

  // Emergency Pickup + OTP Verification + Handover
  createPickupRequest: (input: {
    childId: string;
    caregiverId: string;
    reason?: string;
    date: string;
    time: string;
  }) => Promise<PickupRequest | null>;
  verifyPickupRequest: (id: string, staffName?: string) => void;
  completePickupHandover: (id: string, staffName?: string) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  markNotificationUnread: (id: string) => void;
  markAllNotificationsRead: (role?: NotificationRecipient) => void;
  deleteNotification: (id: string) => void;
  clearReadNotifications: (role: 'parent' | 'school_admin') => void;
  sendAdminNotification: (input: {
    subject: string;
    message: string;
    recipientLabel: string;
    targetUserId?: string;
    targetType?: 'all' | 'student' | 'route';
    childId?: string;
    routeName?: string;
  }) => Promise<{ ok: true; recipientCount: number } | { ok: false; error: string }>;
  dismissToast: () => void;

  // Clear all data
  resetDemoData: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      demoAuthenticated: false,
      demoRole: 'parent',
      currentUser: DEFAULT_PARENT_USER,
      loggedInDriver: null,
      children: INITIAL_CHILDREN,
      deletedChildren: [],
      extraSchoolStudents: INITIAL_SCHOOL_STUDENTS_EXTRA,
      drivers: INITIAL_DRIVERS,
      caregivers: INITIAL_CAREGIVERS,
      pickupRequests: INITIAL_PICKUP_REQUESTS,
      notifications: INITIAL_NOTIFICATIONS,
      sentAnnouncements: [],
      dismissedNotificationIds: [],
      autoCleanedCount: 0,
      handoverRecords: INITIAL_HANDOVER_RECORDS,
      adminParents: ADMIN_PARENTS_LIST,
      activeToast: null,

      hydrateFromServer: async (portal) => {
        const now = Date.now();
        if (hydrateInFlight[portal]) {
          return hydrateInFlight[portal] as Promise<void>;
        }
        if (lastHydrateAt[portal] && now - lastHydrateAt[portal] < 2500) {
          return;
        }

        const run = (async () => {
          try {
            const res = await fetch(`/api/portal?portal=${portal}`, {
              cache: 'no-store',
            });
            if (res.status === 401 && (portal === 'admin' || portal === 'driver')) {
              if (get().demoAuthenticated) {
                get().logoutDemo();
              }
              return;
            }
            if (!res.ok) return;
            const data = await res.json();
            if (!data?.dbConfigured) return;

            lastHydrateAt[portal] = Date.now();
            if (portal === 'admin') {
              set({
                adminParents: data.adminParents || [],
                children: data.children || [],
                deletedChildren: data.deletedChildren || [],
                caregivers: data.caregivers || [],
                drivers: data.drivers || [],
                pickupRequests: data.pickupRequests || [],
                handoverRecords: data.handoverRecords || [],
                notifications: data.notifications || [],
                sentAnnouncements: data.sentAnnouncements || [],
                autoCleanedCount: Number(data.autoCleanedCount || 0),
              });
            } else if (portal === 'driver') {
              set({
                loggedInDriver: data.loggedInDriver || get().loggedInDriver,
                children: data.children || [],
              });
            } else {
              const dismissed = new Set(get().dismissedNotificationIds || []);
              const serverNotifs = (data.notifications || []) as NotificationItem[];
              set((state) => ({
                currentUser: data.currentUser || state.currentUser,
                children: data.children || [],
                caregivers: data.caregivers || [],
                pickupRequests: data.pickupRequests || [],
                notifications: serverNotifs.filter((n) => !dismissed.has(n.id)),
                drivers: data.drivers || state.drivers,
              }));
            }
          } catch {
            // Keep existing local state if network fails
          } finally {
            hydrateInFlight[portal] = null;
          }
        })();

        hydrateInFlight[portal] = run;
        return run;
      },

      syncClerkUser: (clerkInfo) => {
        const cur = get().currentUser;
        if (
          cur.id === clerkInfo.id &&
          cur.name === clerkInfo.name &&
          cur.email === clerkInfo.email &&
          cur.role === clerkInfo.role
        ) {
          return;
        }
        set({
          currentUser: {
            id: clerkInfo.id,
            name: clerkInfo.name,
            email: clerkInfo.email,
            phone: clerkInfo.phone || cur.phone || '',
            role: clerkInfo.role,
          },
        });
      },

      loginDemo: (role, customName, customEmail) => {
        const base =
          role === 'school_admin' ? DEFAULT_ADMIN_USER : DEFAULT_PARENT_USER;
        set({
          demoAuthenticated: true,
          demoRole: role,
          loggedInDriver: null,
          currentUser: {
            ...base,
            name: customName ? sanitizeInput(customName) : base.name,
            email: customEmail ? sanitizeInput(customEmail) : base.email,
            role,
          },
        });
      },

      loginDriver: async (username, password) => {
        const cleanUser = sanitizeInput(username).toLowerCase();

        try {
          const res = await fetch('/api/driver-auth', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: cleanUser, password }),
          });
          const data = await res.json();
          if (!data?.useLocalFallback) {
            if (!res.ok || !data?.ok) {
              return {
                ok: false,
                error:
                  data?.error ||
                  'Invalid driver username or password. Ask your School Admin to create your driver login.',
              };
            }
            const driver = data.driver as DriverAccount;
            set({
              demoAuthenticated: true,
              demoRole: 'driver',
              loggedInDriver: driver,
              currentUser: {
                id: driver.id,
                name: driver.name,
                email: `${driver.username}@driver.momsconnect.in`,
                phone: driver.phone,
                role: 'driver',
              },
            });
            await get().hydrateFromServer('driver');
            return { ok: true, driver };
          }
        } catch {
          // fallback below if network/DB not configured
        }

        const hashed = await hashSecret(password);
        const found = get().drivers.find(
          (d) =>
            d.username.toLowerCase() === cleanUser && d.passwordHash === hashed
        );
        if (!found) {
          return {
            ok: false,
            error:
              'Invalid driver username or password. Ask your School Admin to create your driver login.',
          };
        }
        if (!found.active) {
          return {
            ok: false,
            error: 'This driver account is currently disabled by the School Admin.',
          };
        }
        set({
          demoAuthenticated: true,
          demoRole: 'driver',
          loggedInDriver: found,
          currentUser: {
            id: found.id,
            name: found.name,
            email: `${found.username}@driver.momsconnect.in`,
            phone: found.phone,
            role: 'driver',
          },
        });
        return { ok: true, driver: found };
      },

      logoutDemo: () => {
        fetch('/api/admin-auth', { method: 'DELETE' }).catch(() => {});
        fetch('/api/driver-auth', { method: 'DELETE' }).catch(() => {});
        set({
          demoAuthenticated: false,
          demoRole: 'parent',
          loggedInDriver: null,
          currentUser: DEFAULT_PARENT_USER,
        });
      },

      updateProfile: (updates) => {
        set((state) => ({
          currentUser: { ...state.currentUser, ...updates },
        }));
        postPortalAction('update_profile', {
          name: updates.name,
          phone: updates.phone,
        });
      },

      addDriver: async (input) => {
        const res = await postPortalAction<{ driver: DriverAccount }>(
          'add_driver',
          input
        );
        if (res && res.dbConfigured !== false) {
          if (!res.ok || !res.driver) {
            return {
              ok: false,
              error: res.error || 'Could not create driver account.',
            };
          }
          set((state) => ({
            drivers: [res.driver, ...state.drivers],
          }));
          return { ok: true, driver: res.driver };
        }

        const cleanUsername = sanitizeInput(input.username).toLowerCase();
        if (
          get().drivers.some(
            (d) => d.username.toLowerCase() === cleanUsername
          )
        ) {
          return {
            ok: false,
            error: `Username "${cleanUsername}" is already taken.`,
          };
        }
        const passwordHash = await hashSecret(input.password);
        const newDriver: DriverAccount = {
          id: `drv_${nanoid(6)}`,
          name: sanitizeInput(input.name),
          phone: sanitizeInput(input.phone),
          busNo: sanitizeInput(input.busNo).toUpperCase(),
          busRoute: sanitizeInput(input.busRoute),
          username: cleanUsername,
          passwordHash,
          active: true,
          createdAt: formatDateKeyInZone(new Date(), getClientTimeZone()),
        };
        set((state) => ({
          drivers: [newDriver, ...state.drivers],
        }));
        return { ok: true, driver: newDriver };
      },

      toggleDriverActive: (id) => {
        set((state) => ({
          drivers: state.drivers.map((d) =>
            d.id === id ? { ...d, active: !d.active } : d
          ),
        }));
        postPortalAction('toggle_driver_active', { id });
      },

      removeDriver: (id) => {
        set((state) => ({
          drivers: state.drivers.filter((d) => d.id !== id),
        }));
        postPortalAction('remove_driver', { id });
      },

      addChild: (childInput) => {
        const newChild: Child = {
          ...childInput,
          id: `child_${nanoid(6)}`,
          parentId: get().currentUser.id,
          name: sanitizeInput(childInput.name),
          school: sanitizeInput(childInput.school),
          grade: sanitizeInput(childInput.grade),
          section: sanitizeInput(childInput.section),
          busRoute: sanitizeInput(childInput.busRoute),
          busNo: sanitizeInput(childInput.busNo),
        };
        set((state) => ({
          children: [...state.children, newChild],
        }));
        postPortalAction<{ child: Child }>('add_child', { ...newChild }).then(
          (res) => {
            if (res?.ok && res.child) {
              set((state) => ({
                children: state.children.map((c) =>
                  c.id === newChild.id ? res.child : c
                ),
              }));
            }
          }
        );
        return newChild;
      },

      updateChild: (id, updates) => {
        set((state) => ({
          children: state.children.map((c) =>
            c.id === id ? { ...c, ...updates } : c
          ),
        }));
        const keys = Object.keys(updates);
        const isBusAssignOnly =
          keys.length > 0 && keys.every((k) => k === 'busNo' || k === 'busRoute');
        if (isBusAssignOnly && get().demoRole !== 'parent') {
          postPortalAction('assign_child_bus', {
            childId: id,
            busNo: updates.busNo,
            busRoute: updates.busRoute,
          });
        } else {
          postPortalAction('update_child', { id, updates });
        }
      },

      deleteChild: (id, autoDelete = false) => {
        const target = get().children.find((c) => c.id === id);
        set((state) => ({
          children: state.children.filter((c) => c.id !== id),
          deletedChildren:
            !autoDelete && target
              ? [
                  {
                    ...target,
                    deletedAt: `${formatDateKeyInZone(new Date(), getClientTimeZone())} ${formatNowTime()}`,
                    deletedReason: 'Removed by Parent',
                  },
                  ...state.deletedChildren,
                ]
              : state.deletedChildren,
          pickupRequests: state.pickupRequests.filter(
            (pr) => !(pr.childId === id && pr.status !== 'completed')
          ),
        }));
        postPortalAction('delete_child', { id, autoDelete });
      },

      adminDeleteStudent: async (id, permanent = false) => {
        const target = get().children.find((c) => c.id === id);
        set((state) => ({
          children: state.children.filter((c) => c.id !== id),
          deletedChildren:
            !permanent && target
              ? [
                  {
                    ...target,
                    deletedAt: `${formatDateKeyInZone(new Date(), getClientTimeZone())} ${formatNowTime()}`,
                    deletedReason: 'Removed by School Admin',
                  },
                  ...state.deletedChildren,
                ]
              : state.deletedChildren,
          pickupRequests: state.pickupRequests.filter(
            (pr) => !(pr.childId === id && pr.status !== 'completed')
          ),
        }));
        await postPortalAction('admin_delete_student', { id, permanent });
      },

      restoreDeletedStudent: async (id) => {
        const target = get().deletedChildren.find((c) => c.id === id);
        set((state) => ({
          deletedChildren: state.deletedChildren.filter((c) => c.id !== id),
          children: target
            ? [
                ...state.children,
                { ...target, deletedAt: undefined, deletedReason: undefined },
              ]
            : state.children,
        }));
        await postPortalAction('restore_student', { id });
      },

      purgeDeletedStudents: async (id) => {
        set((state) => ({
          deletedChildren: id
            ? state.deletedChildren.filter((c) => c.id !== id)
            : [],
        }));
        await postPortalAction('purge_deleted_students', id ? { id } : {});
      },

      markChildBoardedBus: (childId, locationLabel) => {
        const child = get().children.find((c) => c.id === childId);
        if (!child || child.status === 'on_bus') return;
        const nowTime = formatNowTime();
        const pickupName = locationLabel || child.pickupLocation.label;
        const notif: NotificationItem = {
          id: `notif_${nanoid(6)}`,
          userId: child.parentId,
          recipientRole: 'parent',
          type: 'boarding',
          category: 'pickup_drop',
          title: `${child.name} has boarded the school bus (${child.busNo}).`,
          description: `Boarded at ${pickupName} at ${nowTime}. Heading towards ${child.school}.`,
          timestamp: new Date().toISOString(),
          displayTime: `Today, ${nowTime}`,
          read: false,
          link: '/tracking',
        };

        set((state) => ({
          children: state.children.map((c) =>
            c.id === childId
              ? { ...c, status: 'on_bus', estimatedTime: 'En Route to School' }
              : c
          ),
          notifications: [notif, ...state.notifications],
          activeToast: notif,
        }));
        postPortalAction('mark_child_boarded', { childId, locationLabel });
      },

      markChildReachedSchool: (childId) => {
        const child = get().children.find((c) => c.id === childId);
        if (!child || child.status === 'at_school') return;
        const nowTime = formatNowTime();
        const notif: NotificationItem = {
          id: `notif_${nanoid(6)}`,
          userId: child.parentId,
          recipientRole: 'parent',
          type: 'arrival',
          category: 'pickup_drop',
          title: `${child.name} has reached ${child.school}.`,
          description: `Safely dropped off by Bus ${child.busNo} at ${nowTime}.`,
          timestamp: new Date().toISOString(),
          displayTime: `Today, ${nowTime}`,
          read: false,
          link: '/dashboard',
        };

        set((state) => ({
          children: state.children.map((c) =>
            c.id === childId
              ? { ...c, status: 'at_school', estimatedTime: `Reached ${nowTime}` }
              : c
          ),
          notifications: [notif, ...state.notifications],
          activeToast: notif,
        }));
        postPortalAction('mark_child_reached_school', { childId });
      },

      resetChildJourney: (childId) => {
        set((state) => ({
          children: state.children.map((c) =>
            c.id === childId
              ? { ...c, status: 'at_home', estimatedTime: 'Awaiting Bus Pickup' }
              : c
          ),
        }));
        postPortalAction('reset_child_journey', { childId });
      },

      addCaregiver: (caregiverInput) => {
        const today = formatDateKeyInZone(new Date(), getClientTimeZone());
        const nowTime = formatNowTime();
        const newCaregiver: Caregiver = {
          ...caregiverInput,
          id: `cg_${nanoid(6)}`,
          parentId: get().currentUser.id,
          parentName: get().currentUser.name,
          name: sanitizeInput(caregiverInput.name),
          phone: sanitizeInput(caregiverInput.phone),
          idProofNumber: sanitizeInput(caregiverInput.idProofNumber),
          status: 'pending',
          addedOn: today,
        };

        const adminNotif: NotificationItem = {
          id: `notif_${nanoid(6)}`,
          userId: 'adm_school',
          recipientRole: 'school_admin',
          type: 'school_notice',
          category: 'alerts',
          title: `New caregiver "${newCaregiver.name}" awaiting verification.`,
          description: `Submitted by ${get().currentUser.name} (${newCaregiver.idProofType}).`,
          timestamp: new Date().toISOString(),
          displayTime: `Today, ${nowTime}`,
          read: false,
          link: '/school-admin',
        };

        const parentNotif: NotificationItem = {
          id: `notif_${nanoid(6)}`,
          userId: get().currentUser.id,
          recipientRole: 'parent',
          type: 'school_notice',
          category: 'system',
          title: `Caregiver "${newCaregiver.name}" submitted for school approval.`,
          description: 'School admin will verify ID proof before enabling pickup.',
          timestamp: new Date().toISOString(),
          displayTime: `Today, ${nowTime}`,
          read: false,
          link: '/caregivers',
        };

        set((state) => ({
          caregivers: [newCaregiver, ...state.caregivers],
          notifications: [adminNotif, parentNotif, ...state.notifications],
          activeToast: parentNotif,
        }));
        postPortalAction('add_caregiver', { ...newCaregiver });
        return newCaregiver;
      },

      updateCaregiver: (id, updates) => {
        set((state) => ({
          caregivers: state.caregivers.map((cg) =>
            cg.id === id ? { ...cg, ...updates } : cg
          ),
        }));
        postPortalAction('update_caregiver', { id, updates });
      },

      removeCaregiver: (id) => {
        set((state) => ({
          caregivers: state.caregivers.filter((cg) => cg.id !== id),
        }));
        postPortalAction('remove_caregiver', { id });
      },

      setCaregiverStatus: (id, status) => {
        const target = get().caregivers.find((c) => c.id === id);
        const nowTime = formatNowTime();
        const notif: NotificationItem | null = target
          ? {
              id: `notif_${nanoid(6)}`,
              userId: target.parentId,
              recipientRole: 'parent',
              type: status === 'approved' ? 'pickup_approved' : 'school_notice',
              category: 'alerts',
              title:
                status === 'approved'
                  ? `Caregiver ${target.name} approved by school.`
                  : status === 'rejected'
                  ? `Caregiver ${target.name} verification declined.`
                  : `Caregiver ${target.name} set to Pending.`,
              description:
                status === 'approved'
                  ? 'You can now select them for emergency school pickup.'
                  : 'Contact school admin for ID proof verification details.',
              timestamp: new Date().toISOString(),
              displayTime: `Today, ${nowTime}`,
              read: false,
              link: '/caregivers',
            }
          : null;

        set((state) => ({
          caregivers: state.caregivers.map((cg) =>
            cg.id === id ? { ...cg, status } : cg
          ),
          notifications: notif
            ? [notif, ...state.notifications]
            : state.notifications,
          activeToast: notif || state.activeToast,
        }));
        postPortalAction('set_caregiver_status', { id, status });
      },

      createPickupRequest: async ({ childId, caregiverId, reason, date, time }) => {
        const child = get().children.find((c) => c.id === childId);
        const caregiver = get().caregivers.find((c) => c.id === caregiverId);
        if (!child || !caregiver) return null;

        const id = `pr_${nanoid(6)}`;
        const res = await postPortalAction<{
          pickupRequest: PickupRequest;
          notification: NotificationItem;
        }>('create_pickup_request', {
          id,
          childId,
          caregiverId,
          reason,
          date,
          time,
        });

        if (res && res.dbConfigured !== false && res.ok && res.pickupRequest) {
          set((state) => ({
            pickupRequests: [res.pickupRequest, ...state.pickupRequests],
            notifications: res.notification
              ? [res.notification, ...state.notifications]
              : state.notifications,
            activeToast: res.notification || state.activeToast,
          }));
          return res.pickupRequest;
        }

        const otp = generateDemoOtp();
        const nowTime = formatNowTime();
        const qrPayload = `MOMSCONNECT|${id.toUpperCase()}|${child.name
          .toUpperCase()
          .replace(/\s+/g, '-')}|${caregiver.name
          .toUpperCase()
          .replace(/\s+/g, '-')}|OTP:${otp}`;

        const newRequest: PickupRequest = {
          id,
          parentId: get().currentUser.id,
          parentName: get().currentUser.name,
          childId: child.id,
          childName: child.name,
          caregiverId: caregiver.id,
          caregiverName: caregiver.name,
          caregiverPhone: caregiver.phone,
          reason: reason ? sanitizeInput(reason) : undefined,
          date,
          time,
          otp,
          qrPayload,
          status: 'school_notified',
          createdAt: new Date().toISOString(),
        };

        const adminAlert: NotificationItem = {
          id: `notif_${nanoid(6)}`,
          userId: 'adm_school',
          recipientRole: 'school_admin',
          type: 'emergency_submitted',
          category: 'alerts',
          title: `Emergency Pickup Request: ${child.name} by ${caregiver.name}.`,
          description: `OTP ${otp} sent to caregiver (${caregiver.phone}). Enter OTP in Admin Verification to view registered caregiver details.`,
          timestamp: new Date().toISOString(),
          displayTime: `Today, ${nowTime}`,
          read: false,
          link: '/school-admin',
        };

        const parentNotif: NotificationItem = {
          id: `notif_${nanoid(6)}`,
          userId: get().currentUser.id,
          recipientRole: 'parent',
          type: 'emergency_submitted',
          category: 'alerts',
          title: `Pickup OTP sent to ${caregiver.name} for ${child.name}.`,
          description: `Caregiver (${caregiver.phone}) received OTP ${otp}. School gate will verify OTP on arrival.`,
          timestamp: new Date().toISOString(),
          displayTime: `Today, ${nowTime}`,
          read: false,
          link: '/emergency-pickup',
        };

        set((state) => ({
          pickupRequests: [newRequest, ...state.pickupRequests],
          notifications: [adminAlert, parentNotif, ...state.notifications],
          activeToast: parentNotif,
        }));

        return newRequest;
      },

      verifyPickupRequest: (id, staffName = 'School Admin') => {
        const req = get().pickupRequests.find((r) => r.id === id);
        if (!req) return;
        const nowTime = formatNowTime();
        const parentNotif: NotificationItem = {
          id: `notif_${nanoid(6)}`,
          userId: req.parentId,
          recipientRole: 'parent',
          type: 'pickup_approved',
          category: 'alerts',
          title: `Caregiver ${req.caregiverName} OTP verified at school gate.`,
          description: `Verified by ${staffName} using OTP ${req.otp}. Handover in progress.`,
          timestamp: new Date().toISOString(),
          displayTime: `Today, ${nowTime}`,
          read: false,
          link: '/emergency-pickup',
        };

        set((state) => ({
          pickupRequests: state.pickupRequests.map((r) =>
            r.id === id ? { ...r, status: 'verified', verifiedBy: staffName } : r
          ),
          notifications: [parentNotif, ...state.notifications],
          activeToast: parentNotif,
        }));
        postPortalAction('verify_pickup_request', { id, staffName });
      },

      completePickupHandover: (id, staffName = 'School Admin') => {
        const req = get().pickupRequests.find((r) => r.id === id);
        if (!req || req.status === 'completed') return;
        const caregiver = get().caregivers.find((c) => c.id === req.caregiverId);
        const nowTime = formatNowTime();

        const record: HandoverRecord = {
          id: `hr_${nanoid(6)}`,
          date: req.date,
          childName: req.childName,
          collectedBy: req.caregiverName,
          relationship: caregiver?.relationship || 'Authorised Caregiver',
          verifiedBy: staffName,
          time: nowTime,
          status: 'Completed',
        };

        const adminPickupNotif: NotificationItem = {
          id: `notif_${nanoid(6)}`,
          userId: 'adm_school',
          recipientRole: 'school_admin',
          type: 'handover',
          category: 'pickup_drop',
          title: `Emergency pickup completed: ${req.childName} picked up from school.`,
          description: `Collected by ${req.caregiverName} at ${nowTime} (Verified by ${staffName}, OTP ${req.otp}).`,
          timestamp: new Date().toISOString(),
          displayTime: `Today, ${nowTime}`,
          read: false,
          link: '/school-admin',
        };

        const parentHandoverNotif: NotificationItem = {
          id: `notif_${nanoid(6)}`,
          userId: req.parentId,
          recipientRole: 'parent',
          type: 'handover',
          category: 'pickup_drop',
          title: `${req.childName} has been picked up from school by ${req.caregiverName}.`,
          description: `Verified by ${staffName} at ${nowTime}. Safe handover recorded.`,
          timestamp: new Date().toISOString(),
          displayTime: `Today, ${nowTime}`,
          read: false,
          link: '/emergency-pickup',
        };

        set((state) => ({
          pickupRequests: state.pickupRequests.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status: 'completed',
                  verifiedBy: staffName,
                  handoverTime: nowTime,
                }
              : r
          ),
          children: state.children.map((c) =>
            c.id === req.childId
              ? { ...c, status: 'at_home', estimatedTime: `Picked up ${nowTime}` }
              : c
          ),
          handoverRecords: [record, ...state.handoverRecords],
          notifications: [
            adminPickupNotif,
            parentHandoverNotif,
            ...state.notifications,
          ],
          activeToast: adminPickupNotif,
        }));
        postPortalAction('complete_pickup_handover', { id, staffName });
      },

      markNotificationRead: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: true } : n
          ),
        }));
        postPortalAction('mark_notification_read', { id });
      },

      markNotificationUnread: (id) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, read: false } : n
          ),
        }));
        postPortalAction('mark_notification_unread', { id });
      },

      markAllNotificationsRead: (role) => {
        set((state) => ({
          notifications: state.notifications.map((n) =>
            !role || n.recipientRole === role || n.recipientRole === 'both'
              ? { ...n, read: true }
              : n
          ),
        }));
        postPortalAction('mark_all_notifications_read', { role });
      },

      deleteNotification: (id) => {
        const target = get().notifications.find((n) => n.id === id);
        set((state) => ({
          notifications: state.notifications.filter((n) => n.id !== id),
          sentAnnouncements: state.sentAnnouncements.filter((n) => n.id !== id),
          dismissedNotificationIds:
            target?.userId === 'all'
              ? Array.from(new Set([...state.dismissedNotificationIds, id]))
              : state.dismissedNotificationIds,
        }));
        postPortalAction('delete_notification', { id });
      },

      clearReadNotifications: (role) => {
        const toDismiss = get()
          .notifications.filter(
            (n) =>
              n.read &&
              n.userId === 'all' &&
              (n.recipientRole === role || n.recipientRole === 'both')
          )
          .map((n) => n.id);
        set((state) => ({
          notifications: state.notifications.filter(
            (n) =>
              !(
                n.read &&
                (n.recipientRole === role || n.recipientRole === 'both')
              )
          ),
          dismissedNotificationIds: Array.from(
            new Set([...state.dismissedNotificationIds, ...toDismiss])
          ),
        }));
        postPortalAction('clear_read_notifications', { role });
      },

      sendAdminNotification: async ({
        subject,
        message,
        recipientLabel,
        targetUserId,
        targetType = 'all',
        childId,
        routeName,
      }) => {
        const cleanSubject = sanitizeInput(subject);
        const cleanMessage = sanitizeInput(message);
        const res = await postPortalAction<{
          notification?: NotificationItem;
          recipientCount?: number;
        }>('send_admin_notification', {
          subject: cleanSubject,
          message: cleanMessage,
          recipientLabel,
          targetUserId: targetUserId || 'all',
          targetType,
          childId,
          routeName,
        });

        if (res && res.dbConfigured !== false) {
          if (!res.ok || !res.notification) {
            return {
              ok: false as const,
              error: res.error || 'Could not send notification. Please verify Admin login.',
            };
          }
          set((state) => ({
            sentAnnouncements: [res.notification!, ...state.sentAnnouncements],
          }));
          return {
            ok: true as const,
            recipientCount: res.recipientCount || 1,
          };
        }

        const nowTime = formatNowTime();
        const notif: NotificationItem = {
          id: `notif_${nanoid(6)}`,
          userId: targetUserId || 'all',
          recipientRole: 'parent',
          type: 'school_notice',
          category: 'school',
          title: `School notification: ${cleanSubject}`,
          description: `${cleanMessage} (Sent to: ${recipientLabel})`,
          timestamp: new Date().toISOString(),
          displayTime: `Today, ${nowTime}`,
          read: false,
          link: '/notifications',
          metadata: {
            senderName: 'School Administrator',
            recipientLabel,
            childId,
            busRoute: routeName,
            targetScope: targetType,
            recipientCount: 1,
          },
        };
        set((state) => ({
          sentAnnouncements: [notif, ...state.sentAnnouncements],
          notifications: [notif, ...state.notifications],
          activeToast: notif,
        }));
        return { ok: true as const, recipientCount: 1 };
      },

      dismissToast: () => set({ activeToast: null }),

      resetDemoData: () => {
        postPortalAction('clear_parent_data');
        set({
          children: [],
          deletedChildren: [],
          extraSchoolStudents: [],
          drivers: [],
          caregivers: [],
          pickupRequests: [],
          notifications: [],
          sentAnnouncements: [],
          dismissedNotificationIds: [],
          autoCleanedCount: 0,
          handoverRecords: [],
          adminParents: [],
          activeToast: null,
        });
      },
    }),
    {
      name: 'moms-connect-prototype-store-v4',
    }
  )
);
