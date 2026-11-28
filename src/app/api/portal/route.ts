import { NextRequest, NextResponse } from 'next/server';
import { nanoid } from 'nanoid';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import {
  formatNowTime,
  mapAdminParentSummary,
  mapCaregiver,
  mapChild,
  mapDriverSafe,
  mapHandoverRecord,
  mapNotification,
  mapPickupRequest,
} from '@/lib/db-mappers';
import {
  getAdminSession,
  getAuthenticatedParent,
  getDriverSession,
  hashDriverPasswordServer,
} from '@/lib/server-auth';
import { generateDemoOtp, sanitizeInput } from '@/lib/utils';

function sanitizeImageDataUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Allow only raster data URLs up to ~512 KB (never SVG/script URLs)
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return null;
  }
  if (trimmed.length > 550_000) return null;
  return trimmed;
}

export async function GET(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ dbConfigured: false });
  }

  const portal = req.nextUrl.searchParams.get('portal') || 'parent';

  try {
    if (portal === 'admin') {
      const admin = await getAdminSession();
      if (!admin) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const [
        users,
        childrenRows,
        caregiverRows,
        driverRows,
        pickupRows,
        handoverRows,
        notifRows,
      ] = await Promise.all([
        prisma.user.findMany({
          where: { role: 'parent' },
          include: { children: true },
          orderBy: { updatedAt: 'desc' },
        }),
        prisma.child.findMany({ orderBy: { createdAt: 'asc' } }),
        prisma.caregiver.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.driver.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.pickupRequest.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.handoverRecord.findMany({ orderBy: { createdAt: 'desc' } }),
        prisma.notification.findMany({
          where: { recipientRole: { in: ['school_admin', 'both'] } },
          orderBy: { timestamp: 'desc' },
          take: 60,
        }),
      ]);

      return NextResponse.json({
        dbConfigured: true,
        adminParents: users.map(mapAdminParentSummary),
        children: childrenRows.map(mapChild),
        caregivers: caregiverRows.map(mapCaregiver),
        drivers: driverRows.map(mapDriverSafe),
        pickupRequests: pickupRows.map(mapPickupRequest),
        handoverRecords: handoverRows.map(mapHandoverRecord),
        notifications: notifRows.map(mapNotification),
      });
    }

    if (portal === 'driver') {
      const drvSession = await getDriverSession();
      if (!drvSession) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const [driverRow, childrenRows] = await Promise.all([
        prisma.driver.findUnique({ where: { id: drvSession.driverId } }),
        prisma.child.findMany({ orderBy: { createdAt: 'asc' } }),
      ]);

      if (!driverRow || !driverRow.active) {
        return NextResponse.json(
          { error: 'Driver account inactive or missing' },
          { status: 403 }
        );
      }

      return NextResponse.json({
        dbConfigured: true,
        loggedInDriver: mapDriverSafe(driverRow),
        children: childrenRows.map(mapChild),
      });
    }

    // Default: Parent Portal
    const parent = await getAuthenticatedParent();
    if (!parent) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const existingUser = parent.hasRealName
      ? null
      : await prisma.user.findUnique({ where: { id: parent.id } });

    const userRecord = await prisma.user.upsert({
      where: { id: parent.id },
      create: {
        id: parent.id,
        name: parent.name,
        email: parent.email,
        phone: parent.phone,
        role: 'parent',
      },
      update: {
        name:
          parent.hasRealName
            ? parent.name
            : existingUser?.name && existingUser.name !== 'Parent'
            ? existingUser.name
            : parent.name,
        email: parent.email || existingUser?.email || '',
        phone: parent.phone || existingUser?.phone || '',
      },
    });

    const [childrenRows, caregiverRows, pickupRows, notifRows, driverRows] =
      await Promise.all([
        prisma.child.findMany({
          where: { parentId: parent.id },
          orderBy: { createdAt: 'asc' },
        }),
        prisma.caregiver.findMany({
          where: { parentId: parent.id },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.pickupRequest.findMany({
          where: { parentId: parent.id },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.notification.findMany({
          where: {
            recipientRole: { in: ['parent', 'both'] },
            userId: { in: [parent.id, 'all'] },
          },
          orderBy: { timestamp: 'desc' },
          take: 60,
        }),
        prisma.driver.findMany({
          where: { active: true },
          orderBy: { createdAt: 'desc' },
        }),
      ]);

    return NextResponse.json({
      dbConfigured: true,
      currentUser: {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        phone: userRecord.phone,
        role: 'parent' as const,
      },
      children: childrenRows.map(mapChild),
      caregivers: caregiverRows.map(mapCaregiver),
      pickupRequests: pickupRows.map(mapPickupRequest),
      notifications: notifRows.map(mapNotification),
      drivers: driverRows.map(mapDriverSafe),
    });
  } catch (err) {
    console.error('[GET /api/portal] error:', err);
    return NextResponse.json(
      { error: 'Database query failed. Ensure schema is pushed.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ dbConfigured: false });
  }

  try {
    const body = (await req.json()) as {
      action: string;
      payload?: Record<string, unknown>;
    };
    const { action, payload = {} } = body;

    // ─── ADMIN ACTIONS ────────────────────────────────────────────────────────
    if (
      [
        'add_driver',
        'toggle_driver_active',
        'remove_driver',
        'set_caregiver_status',
        'verify_pickup_request',
        'complete_pickup_handover',
        'send_admin_notification',
      ].includes(action)
    ) {
      const admin = await getAdminSession();
      if (!admin) {
        return NextResponse.json({ error: 'Admin session required' }, { status: 401 });
      }

      if (action === 'add_driver') {
        const cleanUsername = sanitizeInput(String(payload.username || '')).toLowerCase();
        const rawPassword = String(payload.password || '');
        if (!cleanUsername || rawPassword.length < 4) {
          return NextResponse.json(
            { ok: false, error: 'Valid username and password (min 4 chars) required.' },
            { status: 400 }
          );
        }
        const existing = await prisma.driver.findUnique({
          where: { username: cleanUsername },
        });
        if (existing) {
          return NextResponse.json(
            { ok: false, error: `Username "${cleanUsername}" is already taken.` },
            { status: 409 }
          );
        }
        const created = await prisma.driver.create({
          data: {
            id: `drv_${nanoid(6)}`,
            name: sanitizeInput(String(payload.name || '')),
            phone: sanitizeInput(String(payload.phone || '')),
            busNo: sanitizeInput(String(payload.busNo || '')).toUpperCase(),
            busRoute: sanitizeInput(String(payload.busRoute || '')),
            username: cleanUsername,
            passwordHash: hashDriverPasswordServer(rawPassword),
            active: true,
            createdAt: new Date().toISOString().split('T')[0],
          },
        });
        return NextResponse.json({ ok: true, driver: mapDriverSafe(created) });
      }

      if (action === 'toggle_driver_active') {
        const existing = await prisma.driver.findUnique({
          where: { id: String(payload.id) },
        });
        if (!existing) return NextResponse.json({ ok: false }, { status: 404 });
        const updated = await prisma.driver.update({
          where: { id: existing.id },
          data: { active: !existing.active },
        });
        return NextResponse.json({ ok: true, driver: mapDriverSafe(updated) });
      }

      if (action === 'remove_driver') {
        await prisma.driver.delete({ where: { id: String(payload.id) } });
        return NextResponse.json({ ok: true });
      }

      if (action === 'set_caregiver_status') {
        const status = String(payload.status) as 'approved' | 'pending' | 'rejected';
        const cg = await prisma.caregiver.update({
          where: { id: String(payload.id) },
          data: { status },
        });
        const nowTime = formatNowTime();
        const notif = await prisma.notification.create({
          data: {
            id: `notif_${nanoid(6)}`,
            userId: cg.parentId,
            recipientRole: 'parent',
            type: status === 'approved' ? 'pickup_approved' : 'school_notice',
            category: 'alerts',
            title:
              status === 'approved'
                ? `Caregiver ${cg.name} approved by school.`
                : status === 'rejected'
                ? `Caregiver ${cg.name} verification declined.`
                : `Caregiver ${cg.name} set to Pending.`,
            description:
              status === 'approved'
                ? 'You can now select them for emergency school pickup.'
                : 'Contact school admin for ID proof verification details.',
            timestamp: new Date().toISOString(),
            displayTime: `Today, ${nowTime}`,
            read: false,
            link: '/caregivers',
          },
        });
        return NextResponse.json({
          ok: true,
          caregiver: mapCaregiver(cg),
          notification: mapNotification(notif),
        });
      }

      if (action === 'verify_pickup_request') {
        const staffName = String(payload.staffName || admin.name || 'School Admin');
        const reqRow = await prisma.pickupRequest.update({
          where: { id: String(payload.id) },
          data: { status: 'verified', verifiedBy: staffName },
        });
        const nowTime = formatNowTime();
        await prisma.notification.create({
          data: {
            id: `notif_${nanoid(6)}`,
            userId: reqRow.parentId,
            recipientRole: 'parent',
            type: 'pickup_approved',
            category: 'alerts',
            title: `Caregiver ${reqRow.caregiverName} OTP verified at school gate.`,
            description: `Verified by ${staffName} using OTP ${reqRow.otp}. Handover in progress.`,
            timestamp: new Date().toISOString(),
            displayTime: `Today, ${nowTime}`,
            read: false,
            link: '/emergency-pickup',
          },
        });
        return NextResponse.json({ ok: true, pickupRequest: mapPickupRequest(reqRow) });
      }

      if (action === 'complete_pickup_handover') {
        const staffName = String(payload.staffName || admin.name || 'School Admin');
        const existing = await prisma.pickupRequest.findUnique({
          where: { id: String(payload.id) },
        });
        if (!existing || existing.status === 'completed') {
          return NextResponse.json({ ok: false }, { status: 404 });
        }
        const caregiver = await prisma.caregiver.findUnique({
          where: { id: existing.caregiverId },
        });
        const nowTime = formatNowTime();

        const [updatedReq, handoverRow, adminNotif] = await prisma.$transaction([
          prisma.pickupRequest.update({
            where: { id: existing.id },
            data: {
              status: 'completed',
              verifiedBy: staffName,
              handoverTime: nowTime,
            },
          }),
          prisma.handoverRecord.create({
            data: {
              id: `hr_${nanoid(6)}`,
              date: existing.date,
              childName: existing.childName,
              collectedBy: existing.caregiverName,
              relationship: caregiver?.relationship || 'Authorised Caregiver',
              verifiedBy: staffName,
              time: nowTime,
              status: 'Completed',
            },
          }),
          prisma.notification.create({
            data: {
              id: `notif_${nanoid(6)}`,
              userId: 'adm_school',
              recipientRole: 'school_admin',
              type: 'handover',
              category: 'pickup_drop',
              title: `Emergency pickup completed: ${existing.childName} picked up from school.`,
              description: `Collected by ${existing.caregiverName} at ${nowTime} (Verified by ${staffName}, OTP ${existing.otp}).`,
              timestamp: new Date().toISOString(),
              displayTime: `Today, ${nowTime}`,
              read: false,
              link: '/school-admin',
            },
          }),
          prisma.notification.create({
            data: {
              id: `notif_${nanoid(6)}`,
              userId: existing.parentId,
              recipientRole: 'parent',
              type: 'handover',
              category: 'pickup_drop',
              title: `${existing.childName} has been picked up from school by ${existing.caregiverName}.`,
              description: `Verified by ${staffName} at ${nowTime}. Safe handover recorded.`,
              timestamp: new Date().toISOString(),
              displayTime: `Today, ${nowTime}`,
              read: false,
              link: '/emergency-pickup',
            },
          }),
          prisma.child.updateMany({
            where: { id: existing.childId },
            data: {
              status: 'at_home',
              estimatedTime: `Picked up ${nowTime}`,
            },
          }),
        ]);

        return NextResponse.json({
          ok: true,
          pickupRequest: mapPickupRequest(updatedReq),
          handoverRecord: mapHandoverRecord(handoverRow),
          notification: mapNotification(adminNotif),
        });
      }

      if (action === 'send_admin_notification') {
        const cleanSubject = sanitizeInput(String(payload.subject || ''));
        const cleanMessage = sanitizeInput(String(payload.message || ''));
        const recipientLabel = sanitizeInput(
          String(payload.recipientLabel || 'All Parents')
        );
        const targetUserId = String(payload.targetUserId || 'all');
        const nowTime = formatNowTime();
        const created = await prisma.notification.create({
          data: {
            id: `notif_${nanoid(6)}`,
            userId: targetUserId,
            recipientRole: 'parent',
            type: 'school_notice',
            category: 'school',
            title: `School notification: ${cleanSubject}`,
            description: `${cleanMessage} (Sent to: ${recipientLabel})`,
            timestamp: new Date().toISOString(),
            displayTime: `Today, ${nowTime}`,
            read: false,
            link: '/notifications',
          },
        });
        return NextResponse.json({ ok: true, notification: mapNotification(created) });
      }
    }

    // ─── SHARED BUS ASSIGNMENT OR JOURNEY EVENTS (ADMIN OR DRIVER) ───────────
    if (action === 'assign_child_bus') {
      const admin = await getAdminSession();
      const drv = await getDriverSession();
      if (!admin && !drv) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      const updated = await prisma.child.update({
        where: { id: String(payload.childId) },
        data: {
          busNo: sanitizeInput(String(payload.busNo || '')),
          busRoute: sanitizeInput(String(payload.busRoute || '')),
        },
      });
      return NextResponse.json({ ok: true, child: mapChild(updated) });
    }

    if (
      [
        'mark_child_boarded',
        'mark_child_reached_school',
        'reset_child_journey',
      ].includes(action)
    ) {
      const drv = await getDriverSession();
      const parent = drv ? null : await getAuthenticatedParent();
      if (!drv && !parent) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const child = await prisma.child.findUnique({
        where: { id: String(payload.childId) },
      });
      if (!child) return NextResponse.json({ ok: false }, { status: 404 });
      if (parent && !drv && child.parentId !== parent.id) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      if (action === 'mark_child_boarded') {
        if (child.status === 'on_bus') {
          return NextResponse.json({ ok: true, child: mapChild(child) });
        }
        const nowTime = formatNowTime();
        const pickupName = String(payload.locationLabel || child.pickupLabel);
        const [updatedChild, notif] = await prisma.$transaction([
          prisma.child.update({
            where: { id: child.id },
            data: { status: 'on_bus', estimatedTime: 'En Route to School' },
          }),
          prisma.notification.create({
            data: {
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
            },
          }),
        ]);
        return NextResponse.json({
          ok: true,
          child: mapChild(updatedChild),
          notification: mapNotification(notif),
        });
      }

      if (action === 'mark_child_reached_school') {
        if (child.status === 'at_school') {
          return NextResponse.json({ ok: true, child: mapChild(child) });
        }
        const nowTime = formatNowTime();
        const [updatedChild, notif] = await prisma.$transaction([
          prisma.child.update({
            where: { id: child.id },
            data: { status: 'at_school', estimatedTime: `Reached ${nowTime}` },
          }),
          prisma.notification.create({
            data: {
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
            },
          }),
        ]);
        return NextResponse.json({
          ok: true,
          child: mapChild(updatedChild),
          notification: mapNotification(notif),
        });
      }

      if (action === 'reset_child_journey') {
        const updatedChild = await prisma.child.update({
          where: { id: child.id },
          data: { status: 'at_home', estimatedTime: 'Awaiting Bus Pickup' },
        });
        return NextResponse.json({ ok: true, child: mapChild(updatedChild) });
      }
    }

    // ─── NOTIFICATION READ STATE (PARENT OR ADMIN) ────────────────────────────
    if (action === 'mark_notification_read') {
      const notifId = String(payload.id || '');
      if (!notifId) {
        return NextResponse.json({ error: 'Notification ID required' }, { status: 400 });
      }
      const admin = await getAdminSession();
      if (admin) {
        await prisma.notification.updateMany({
          where: {
            id: notifId,
            recipientRole: { in: ['school_admin', 'both'] },
          },
          data: { read: true },
        });
        return NextResponse.json({ ok: true });
      }
      const parent = await getAuthenticatedParent();
      if (!parent) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      await prisma.notification.updateMany({
        where: {
          id: notifId,
          recipientRole: { in: ['parent', 'both'] },
          userId: { in: [parent.id, 'all'] },
        },
        data: { read: true },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === 'mark_all_notifications_read') {
      const role = payload.role as string | undefined;
      if (role === 'school_admin') {
        const admin = await getAdminSession();
        if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        await prisma.notification.updateMany({
          where: { recipientRole: { in: ['school_admin', 'both'] } },
          data: { read: true },
        });
      } else {
        const parent = await getAuthenticatedParent();
        if (!parent) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        await prisma.notification.updateMany({
          where: {
            recipientRole: { in: ['parent', 'both'] },
            userId: { in: [parent.id, 'all'] },
          },
          data: { read: true },
        });
      }
      return NextResponse.json({ ok: true });
    }

    // ─── PARENT ACTIONS ───────────────────────────────────────────────────────
    const parent = await getAuthenticatedParent();
    if (!parent) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await prisma.user.upsert({
      where: { id: parent.id },
      create: {
        id: parent.id,
        name: parent.name,
        email: parent.email,
        phone: parent.phone,
        role: 'parent',
      },
      update: {},
    });

    if (action === 'update_profile') {
      const updated = await prisma.user.update({
        where: { id: parent.id },
        data: {
          name: sanitizeInput(String(payload.name || parent.name)),
          phone: sanitizeInput(String(payload.phone || '')),
        },
      });
      return NextResponse.json({ ok: true, user: updated });
    }

    if (action === 'add_child') {
      const pickupLoc = payload.pickupLocation as
        | { label?: string; lat?: number; lng?: number }
        | undefined;
      const schoolLoc = payload.schoolLocation as
        | { label?: string; lat?: number; lng?: number }
        | undefined;
      const created = await prisma.child.create({
        data: {
          id: String(payload.id || `child_${nanoid(6)}`),
          parentId: parent.id,
          name: sanitizeInput(String(payload.name || '')),
          dob: String(payload.dob || ''),
          gender: String(payload.gender || 'Female'),
          bloodGroup: String(payload.bloodGroup || 'A+'),
          school: sanitizeInput(String(payload.school || '')),
          grade: sanitizeInput(String(payload.grade || '')),
          section: sanitizeInput(String(payload.section || '')),
          busRoute: sanitizeInput(String(payload.busRoute || '')),
          busNo: sanitizeInput(String(payload.busNo || '')),
          transportMode: String(payload.transportMode || 'School Bus'),
          status: String(payload.status || 'at_home'),
          estimatedTime: String(payload.estimatedTime || 'Awaiting Bus Pickup'),
          emergencyContactName: sanitizeInput(String(payload.emergencyContactName || '')),
          emergencyContact: sanitizeInput(String(payload.emergencyContact || '')),
          medicalNotes: payload.medicalNotes
            ? sanitizeInput(String(payload.medicalNotes))
            : null,
          photo: sanitizeImageDataUrl(payload.photo),
          pickupLabel: String(pickupLoc?.label || ''),
          pickupLat: Number(pickupLoc?.lat || 20.5937),
          pickupLng: Number(pickupLoc?.lng || 78.9629),
          schoolLabel: String(schoolLoc?.label || ''),
          schoolLat: Number(schoolLoc?.lat || 20.5937),
          schoolLng: Number(schoolLoc?.lng || 78.9629),
        },
      });
      return NextResponse.json({ ok: true, child: mapChild(created) });
    }

    if (action === 'update_child') {
      const existing = await prisma.child.findUnique({
        where: { id: String(payload.id) },
      });
      if (!existing || existing.parentId !== parent.id) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
      const updates = (payload.updates || {}) as Record<string, unknown>;
      const updPickup = updates.pickupLocation as
        | { label?: string; lat?: number; lng?: number }
        | undefined;
      const updSchool = updates.schoolLocation as
        | { label?: string; lat?: number; lng?: number }
        | undefined;
      const updated = await prisma.child.update({
        where: { id: existing.id },
        data: {
          ...(updates.name !== undefined && { name: sanitizeInput(String(updates.name)) }),
          ...(updates.dob !== undefined && { dob: String(updates.dob) }),
          ...(updates.gender !== undefined && { gender: String(updates.gender) }),
          ...(updates.bloodGroup !== undefined && { bloodGroup: String(updates.bloodGroup) }),
          ...(updates.school !== undefined && { school: sanitizeInput(String(updates.school)) }),
          ...(updates.grade !== undefined && { grade: sanitizeInput(String(updates.grade)) }),
          ...(updates.section !== undefined && { section: sanitizeInput(String(updates.section)) }),
          ...(updates.busRoute !== undefined && { busRoute: sanitizeInput(String(updates.busRoute)) }),
          ...(updates.busNo !== undefined && { busNo: sanitizeInput(String(updates.busNo)) }),
          ...(updates.transportMode !== undefined && { transportMode: String(updates.transportMode) }),
          ...(updates.emergencyContactName !== undefined && {
            emergencyContactName: sanitizeInput(String(updates.emergencyContactName)),
          }),
          ...(updates.emergencyContact !== undefined && {
            emergencyContact: sanitizeInput(String(updates.emergencyContact)),
          }),
          ...(updates.medicalNotes !== undefined && {
            medicalNotes: updates.medicalNotes ? sanitizeInput(String(updates.medicalNotes)) : null,
          }),
          ...(updPickup && {
            pickupLabel: String(updPickup.label || ''),
            pickupLat: Number(updPickup.lat || 20.5937),
            pickupLng: Number(updPickup.lng || 78.9629),
          }),
          ...(updSchool && {
            schoolLabel: String(updSchool.label || ''),
            schoolLat: Number(updSchool.lat || 20.5937),
            schoolLng: Number(updSchool.lng || 78.9629),
          }),
        },
      });
      return NextResponse.json({ ok: true, child: mapChild(updated) });
    }

    if (action === 'delete_child') {
      await prisma.child.deleteMany({
        where: { id: String(payload.id), parentId: parent.id },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === 'add_caregiver') {
      const dbUser = await prisma.user.findUnique({ where: { id: parent.id } });
      const parentName = dbUser?.name || parent.name;
      const today = new Date().toISOString().split('T')[0];
      const nowTime = formatNowTime();
      const cgId = String(payload.id || `cg_${nanoid(6)}`);
      const cgName = sanitizeInput(String(payload.name || ''));
      const idProofType = String(payload.idProofType || 'Aadhaar');

      const [createdCg, , parentNotif] = await prisma.$transaction([
        prisma.caregiver.create({
          data: {
            id: cgId,
            parentId: parent.id,
            parentName,
            name: cgName,
            relationship: String(payload.relationship || 'Relative'),
            phone: sanitizeInput(String(payload.phone || '')),
            email: payload.email ? sanitizeInput(String(payload.email)) : null,
            idProofType,
            idProofNumber: sanitizeInput(String(payload.idProofNumber || '')),
            photo: sanitizeImageDataUrl(payload.photo),
            authType: String(payload.authType || 'one_time'),
            scheduleNote: payload.scheduleNote
              ? sanitizeInput(String(payload.scheduleNote))
              : null,
            notes: payload.notes ? sanitizeInput(String(payload.notes)) : null,
            status: 'pending',
            addedOn: today,
          },
        }),
        prisma.notification.create({
          data: {
            id: `notif_${nanoid(6)}`,
            userId: 'adm_school',
            recipientRole: 'school_admin',
            type: 'school_notice',
            category: 'alerts',
            title: `New caregiver "${cgName}" awaiting verification.`,
            description: `Submitted by ${parentName} (${idProofType}).`,
            timestamp: new Date().toISOString(),
            displayTime: `Today, ${nowTime}`,
            read: false,
            link: '/school-admin',
          },
        }),
        prisma.notification.create({
          data: {
            id: `notif_${nanoid(6)}`,
            userId: parent.id,
            recipientRole: 'parent',
            type: 'school_notice',
            category: 'system',
            title: `Caregiver "${cgName}" submitted for school approval.`,
            description: 'School admin will verify ID proof before enabling pickup.',
            timestamp: new Date().toISOString(),
            displayTime: `Today, ${nowTime}`,
            read: false,
            link: '/caregivers',
          },
        }),
      ]);

      return NextResponse.json({
        ok: true,
        caregiver: mapCaregiver(createdCg),
        notification: mapNotification(parentNotif),
      });
    }

    if (action === 'update_caregiver') {
      const existing = await prisma.caregiver.findUnique({
        where: { id: String(payload.id) },
      });
      if (!existing || existing.parentId !== parent.id) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
      const updates = (payload.updates || {}) as Record<string, unknown>;
      const updated = await prisma.caregiver.update({
        where: { id: existing.id },
        data: {
          ...(updates.name !== undefined && { name: sanitizeInput(String(updates.name)) }),
          ...(updates.phone !== undefined && { phone: sanitizeInput(String(updates.phone)) }),
          ...(updates.relationship !== undefined && { relationship: String(updates.relationship) }),
          ...(updates.authType !== undefined && { authType: String(updates.authType) }),
        },
      });
      return NextResponse.json({ ok: true, caregiver: mapCaregiver(updated) });
    }

    if (action === 'remove_caregiver') {
      await prisma.caregiver.deleteMany({
        where: { id: String(payload.id), parentId: parent.id },
      });
      return NextResponse.json({ ok: true });
    }

    if (action === 'create_pickup_request') {
      const child = await prisma.child.findFirst({
        where: { id: String(payload.childId), parentId: parent.id },
      });
      const caregiver = await prisma.caregiver.findFirst({
        where: { id: String(payload.caregiverId), parentId: parent.id },
      });
      if (!child || !caregiver) {
        return NextResponse.json({ error: 'Child or caregiver not found' }, { status: 404 });
      }
      const dbUser = await prisma.user.findUnique({ where: { id: parent.id } });
      const parentName = dbUser?.name || parent.name;

      const otp = generateDemoOtp();
      const id = String(payload.id || `pr_${nanoid(6)}`);
      const nowTime = formatNowTime();
      const qrPayload = `MOMSCONNECT|${id.toUpperCase()}|${child.name
        .toUpperCase()
        .replace(/\s+/g, '-')}|${caregiver.name
        .toUpperCase()
        .replace(/\s+/g, '-')}|OTP:${otp}`;

      const [createdReq, , parentNotif] = await prisma.$transaction([
        prisma.pickupRequest.create({
          data: {
            id,
            parentId: parent.id,
            parentName,
            childId: child.id,
            childName: child.name,
            caregiverId: caregiver.id,
            caregiverName: caregiver.name,
            caregiverPhone: caregiver.phone,
            reason: payload.reason ? sanitizeInput(String(payload.reason)) : null,
            date: String(payload.date || ''),
            time: String(payload.time || ''),
            otp,
            qrPayload,
            status: 'school_notified',
            createdAt: new Date().toISOString(),
          },
        }),
        prisma.notification.create({
          data: {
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
          },
        }),
        prisma.notification.create({
          data: {
            id: `notif_${nanoid(6)}`,
            userId: parent.id,
            recipientRole: 'parent',
            type: 'emergency_submitted',
            category: 'alerts',
            title: `Pickup OTP sent to ${caregiver.name} for ${child.name}.`,
            description: `Caregiver (${caregiver.phone}) received OTP ${otp}. School gate will verify OTP on arrival.`,
            timestamp: new Date().toISOString(),
            displayTime: `Today, ${nowTime}`,
            read: false,
            link: '/emergency-pickup',
          },
        }),
      ]);

      return NextResponse.json({
        ok: true,
        pickupRequest: mapPickupRequest(createdReq),
        notification: mapNotification(parentNotif),
      });
    }

    if (action === 'clear_parent_data') {
      await prisma.$transaction([
        prisma.pickupRequest.deleteMany({ where: { parentId: parent.id } }),
        prisma.caregiver.deleteMany({ where: { parentId: parent.id } }),
        prisma.child.deleteMany({ where: { parentId: parent.id } }),
        prisma.notification.deleteMany({ where: { userId: parent.id } }),
      ]);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    console.error('[POST /api/portal] error:', err);
    return NextResponse.json(
      { error: 'Database operation failed' },
      { status: 500 }
    );
  }
}
