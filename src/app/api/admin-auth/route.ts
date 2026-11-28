import { NextRequest, NextResponse } from 'next/server';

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

    const expectedPasscode =
      process.env.SCHOOL_ADMIN_PASSCODE || 'MomsAdmin@2026';

    if (password !== expectedPasscode) {
      return NextResponse.json(
        { ok: false, error: 'Invalid School Admin credentials.' },
        { status: 401 }
      );
    }

    return NextResponse.json({
      ok: true,
      name: 'School Administrator',
      email,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Invalid login request.' },
      { status: 400 }
    );
  }
}
