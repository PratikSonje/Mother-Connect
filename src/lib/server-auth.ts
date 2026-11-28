import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { auth, currentUser } from '@clerk/nextjs/server';
import { isClerkConfigured } from './clerk-config';

export const ADMIN_COOKIE_NAME = 'mc_admin_session';
export const DRIVER_COOKIE_NAME = 'mc_driver_session';

function getSigningSecret(): string {
  const secret =
    process.env.SESSION_SIGNING_SECRET ||
    process.env.CLERK_SECRET_KEY ||
    process.env.SCHOOL_ADMIN_PASSCODE;

  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'Missing SESSION_SIGNING_SECRET, CLERK_SECRET_KEY, or SCHOOL_ADMIN_PASSCODE in production.'
      );
    }
    return 'moms-connect-local-dev-secret';
  }
  return secret;
}

export function timingSafeEqualStrings(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function hashDriverPasswordServer(secret: string): string {
  return crypto
    .createHash('sha256')
    .update(`mc-salt-v1:${secret}`)
    .digest('hex');
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSigningSecret())
    .update(payloadB64)
    .digest('base64url');
}

export function createSignedToken<T extends object>(data: T): string {
  const payload = {
    ...data,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7, // 7 days
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySignedToken<T extends object>(
  token: string | undefined
): (T & { exp: number }) | null {
  if (!token || !token.includes('.')) return null;
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as T & { exp: number };
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getAuthenticatedParent() {
  if (isClerkConfigured() && process.env.CLERK_SECRET_KEY) {
    const { userId } = await auth();
    if (!userId) return null;
    const clerkUser = await currentUser();
    const email = clerkUser?.emailAddresses?.[0]?.emailAddress || '';
    const realName =
      [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(' ').trim() ||
      clerkUser?.fullName ||
      '';
    const fullName = realName || email.split('@')[0] || 'Parent';
    const phone = clerkUser?.phoneNumbers?.[0]?.phoneNumber || '';
    return {
      id: userId,
      name: fullName,
      hasRealName: Boolean(realName),
      email,
      phone,
    };
  }
  return {
    id: 'usr_parent',
    name: 'Parent',
    hasRealName: false,
    email: 'parent@momsconnect.local',
    phone: '',
  };
}

export async function getAdminSession(): Promise<{
  email: string;
  name: string;
} | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const verified = verifySignedToken<{ email: string; name: string; role: string }>(
    raw
  );
  if (verified && verified.role === 'school_admin') {
    return { email: verified.email, name: verified.name };
  }

  if (isClerkConfigured() && process.env.CLERK_SECRET_KEY) {
    const { userId } = await auth();
    if (userId) {
      const clerkUser = await currentUser();
      const role = clerkUser?.publicMetadata?.role;
      if (role === 'school_admin') {
        return {
          email: clerkUser?.emailAddresses?.[0]?.emailAddress || 'admin@school.edu.in',
          name: clerkUser?.fullName || 'School Administrator',
        };
      }
    }
  }
  return null;
}

export async function getDriverSession(): Promise<{
  driverId: string;
  username: string;
  name: string;
  busNo: string;
  busRoute: string;
  phone: string;
} | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(DRIVER_COOKIE_NAME)?.value;
  const verified = verifySignedToken<{
    driverId: string;
    username: string;
    name: string;
    busNo: string;
    busRoute: string;
    phone: string;
    role: string;
  }>(raw);
  if (verified && verified.role === 'driver') {
    return verified;
  }
  return null;
}
