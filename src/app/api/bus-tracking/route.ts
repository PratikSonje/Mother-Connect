import { NextRequest, NextResponse } from 'next/server';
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

export async function GET(req: NextRequest) {
  const busNo = cleanStr(req.nextUrl.searchParams.get('busNo'), 32);
  if (!busNo) {
    return NextResponse.json(
      { error: 'busNo query parameter is required.' },
      { status: 400 }
    );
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

    const store = getTelemetryStore();
    const record: BusTelemetry = {
      busNo,
      childId: cleanStr(body.childId, 32) || undefined,
      driverName: cleanStr(body.driverName, 64) || 'Bus Driver',
      driverPhone: cleanStr(body.driverPhone, 24) || '—',
      lat,
      lng,
      speedKmh: speed,
      heading:
        typeof body.heading === 'number' && Number.isFinite(body.heading)
          ? body.heading
          : 0,
      phase,
      source:
        body.source === 'driver_road_broadcast'
          ? 'driver_road_broadcast'
          : 'device_gps',
      updatedAt: new Date().toISOString(),
    };

    store[busNo] = record;
    return NextResponse.json({ ok: true, telemetry: record });
  } catch {
    return NextResponse.json(
      { error: 'Invalid telemetry payload.' },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const busNo = cleanStr(req.nextUrl.searchParams.get('busNo'), 32);
  const store = getTelemetryStore();
  if (busNo && store[busNo]) {
    delete store[busNo];
  }
  return NextResponse.json({ ok: true });
}
