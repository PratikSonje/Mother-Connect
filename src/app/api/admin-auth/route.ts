import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createSignedToken,
  getAdminSession,
  timingSafeEqualStrings,
} from '@/lib/server-auth';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  return NextResponse.json({ ok: true, ...session });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (!email || !password) {
      return NextResponse.json(
        { ok: false, error: 'Admin email and password are required.' },
        { status: 400 }
      );
    }

    const configuredPasscode = process.env.SCHOOL_ADMIN_PASSCODE;
    if (process.env.NODE_ENV === 'production' && !configuredPasscode) {
      return NextResponse.json(
        {
          ok: false,
          error: 'School Admin passcode is not configured on this deployment.',
        },
        { status: 500 }
      );
    }

    const expectedPasscode = configuredPasscode || 'MomsAdmin@2026';

    if (!timingSafeEqualStrings(password, expectedPasscode)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid School Admin credentials.' },
        { status: 401 }
      );
    }

    const token = createSignedToken({
      role: 'school_admin',
      email,
      name: 'School Administrator',
    });

    const res = NextResponse.json({
      ok: true,
      name: 'School Administrator',
      email,
    });

    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid login request.' },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
