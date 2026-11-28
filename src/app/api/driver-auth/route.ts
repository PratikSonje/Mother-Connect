import { NextRequest, NextResponse } from 'next/server';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { mapDriverSafe } from '@/lib/db-mappers';
import {
  createSignedToken,
  DRIVER_COOKIE_NAME,
  getDriverSession,
  hashDriverPasswordServer,
} from '@/lib/server-auth';

export async function GET() {
  const session = await getDriverSession();
  if (!session) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  return NextResponse.json({ ok: true, session });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { username?: string; password?: string };
    const cleanUser = (body.username || '').trim().toLowerCase();
    const password = body.password || '';

    if (!cleanUser || !password) {
      return NextResponse.json(
        { ok: false, error: 'Driver username and password are required.' },
        { status: 400 }
      );
    }

    if (!isDatabaseConfigured()) {
      return NextResponse.json(
        { ok: false, useLocalFallback: true },
        { status: 200 }
      );
    }

    const found = await prisma.driver.findUnique({
      where: { username: cleanUser },
    });

    const expectedHash = hashDriverPasswordServer(password);
    if (!found || found.passwordHash !== expectedHash) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Invalid driver username or password. Ask your School Admin to create your driver login.',
        },
        { status: 401 }
      );
    }

    if (!found.active) {
      return NextResponse.json(
        {
          ok: false,
          error: 'This driver account is currently disabled by the School Admin.',
        },
        { status: 403 }
      );
    }

    const token = createSignedToken({
      role: 'driver',
      driverId: found.id,
      username: found.username,
      name: found.name,
      busNo: found.busNo,
      busRoute: found.busRoute,
      phone: found.phone,
    });

    const res = NextResponse.json({
      ok: true,
      driver: mapDriverSafe(found),
    });

    res.cookies.set(DRIVER_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to sign in driver.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DRIVER_COOKIE_NAME);
  return res;
}
