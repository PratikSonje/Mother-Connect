import { NextResponse, type NextFetchEvent, type NextRequest } from 'next/server';
import { clerkMiddleware } from '@clerk/nextjs/server';
import { isClerkConfigured } from '@/lib/clerk-config';

export default function middleware(req: NextRequest, event: NextFetchEvent) {
  if (!isClerkConfigured() || !process.env.CLERK_SECRET_KEY) {
    return NextResponse.next();
  }

  return clerkMiddleware()(req, event);
}

export const config = {
  matcher: [
    '/dashboard(.*)',
    '/children(.*)',
    '/caregivers(.*)',
    '/emergency-pickup(.*)',
    '/tracking(.*)',
    '/notifications(.*)',
    '/school-admin(.*)',
    '/sign-in(.*)',
    '/sign-up(.*)',
    '/api/portal(.*)',
    '/api/admin-auth(.*)',
    '/api/bus-tracking(.*)',
  ],
};
