import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import {
  getAdminSession,
  getAuthenticatedParent,
  getDriverSession,
} from '@/lib/server-auth';
import type { BusTelemetry } from '@/types';

declare global {
  // eslint-disable-next-line no-var
  var __busTelemetryStore: Record<string, BusTelemetry> | undefined;
}

function getTelemetryStore(): Record<string, BusTelemetry> {
  if (!globalThis.__busTelemetryStore) {
    globalThis.__busTelemetryStore = {};
  }
  return globalThis.__busTelemetryStore;
}

function cleanStr(val: unknown, maxLen = 64): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
}

function normalizeBus(val: string): string {
  return val.replace(/[\s-]+/g, '').trim().toLowerCase();
}

async function isAuthorizedForBus(busNo: string, requireWrite: boolean) {
  const drv = await getDriverSession();
  if (drv) {
    if (normalizeBus(drv.busNo) === normalizeBus(busNo)) {
      return { ok: true as const };
    }
    return { ok: false as const, status: 403 };
  }

  const admin = await getAdminSession();
  if (admin) {
    return { ok: true as const };
  }

  const parent = await getAuthenticatedParent();
  if (!parent) {
    return { ok: false as const, status: 401 };
  }

  if (isDatabaseConfigured()) {
    const parentChildren = await prisma.child.findMany({
      where: { parentId: parent.id, deletedAt: null },
      select: { busNo: true },
    });
    const ownsBus = parentChildren.some(
      (c) => normalizeBus(c.busNo) === normalizeBus(busNo)
    );
    if (!ownsBus && parentChildren.length > 0 && requireWrite) {
      return { ok: false as const, status: 403 };
    }
  }

  return { ok: true as const };
}

export async function GET(req: NextRequest) {
  const busNo = cleanStr(req.nextUrl.searchParams.get('busNo'), 32);
  if (!busNo) {
    return NextResponse.json(
      { error: 'busNo query parameter is required.' },
      { status: 400 }
    );
  }

  const authCheck = await isAuthorizedForBus(busNo, false);
  if (!authCheck.ok) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: authCheck.status }
    );
  }

  if (isDatabaseConfigured()) {
    try {
      const row = await prisma.busTelemetry.findFirst({
        where: {
          busNo: { equals: busNo, mode: 'insensitive' },
        },
      });
      if (row) {
        return NextResponse.json({
          telemetry: {
            busNo: row.busNo,
            driverName: row.driverName,
            driverPhone: row.driverPhone,
            lat: row.lat,
            lng: row.lng,
            speedKmh: row.speedKmh,
            phase: row.phase as BusTelemetry['phase'],
            source: row.source as BusTelemetry['source'],
            updatedAt: row.updatedAt,
          },
        });
      }
    } catch {
      // fallback to memory store if DB not migrated yet
    }
  }

  const store = getTelemetryStore();
  const entry = store[busNo] || null;
  return NextResponse.json({ telemetry: entry });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<BusTelemetry>;
    const busNo = cleanStr(body.busNo, 32);
    const lat = body.lat;
    const lng = body.lng;

    if (
      !busNo ||
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return NextResponse.json(
        { error: 'Valid busNo, lat (-90..90), and lng (-180..180) are required.' },
        { status: 400 }
      );
    }

    const authCheck = await isAuthorizedForBus(busNo, true);
    if (!authCheck.ok) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: authCheck.status }
      );
    }

    const speed =
      typeof body.speedKmh === 'number' &&
      Number.isFinite(body.speedKmh) &&
      body.speedKmh >= 0 &&
      body.speedKmh <= 160
        ? Math.round(body.speedKmh)
        : 0;

    const allowedPhases = new Set([
      'to_pickup',
      'boarded_to_school',
      'arrived_school',
      'idle',
    ]);
    const phase =
      typeof body.phase === 'string' && allowedPhases.has(body.phase)
        ? body.phase
        : 'to_pickup';

    const driverName = cleanStr(body.driverName, 60) || 'Bus Driver';
    const driverPhone = cleanStr(body.driverPhone, 24);
    const source =
      body.source === 'device_gps' ? 'device_gps' : 'driver_road_broadcast';
    const updatedAt = new Date().toISOString();

    const record: BusTelemetry = {
      busNo,
      driverName,
      driverPhone,
      lat,
      lng,
      speedKmh: speed,
      phase: phase as BusTelemetry['phase'],
      source,
      updatedAt,
    };

    const store = getTelemetryStore();
    store[busNo] = record;

    if (isDatabaseConfigured()) {
      try {
        await prisma.busTelemetry.upsert({
          where: { busNo },
          create: {
            busNo,
            driverName,
            driverPhone,
            lat,
            lng,
            speedKmh: speed,
            phase,
            source,
            updatedAt,
          },
          update: {
            driverName,
            driverPhone,
            lat,
            lng,
            speedKmh: speed,
            phase,
            source,
            updatedAt,
          },
        });
      } catch {
        // ignore if table not pushed yet
      }
    }

    return NextResponse.json({ ok: true, telemetry: record });
  } catch {
    return NextResponse.json(
      { error: 'Invalid telemetry payload.' },
      { status: 400 }
    );
  }
}
