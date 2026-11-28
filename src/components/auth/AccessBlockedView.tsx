'use client';

import Link from 'next/link';
import { Lock, LogOut, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/layout/Logo';
import type { UserRole } from '@/types';

export function AccessBlockedView({
  expectedRole,
  actualRole,
  onLogout,
}: {
  expectedRole: UserRole;
  actualRole: UserRole | null;
  onLogout: () => void;
}) {
  const homeByRole: Record<UserRole, { href: string; label: string }> = {
    parent: { href: '/dashboard', label: 'Return to Parent Portal' },
    school_admin: { href: '/school-admin', label: 'Return to School Admin Portal' },
    driver: { href: '/driver', label: 'Return to Driver GPS Portal' },
  };

  const roleTitles: Record<UserRole, string> = {
    parent: 'Parent Portal',
    school_admin: 'School Admin Portal',
    driver: 'Bus Driver Portal',
  };

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-4 bg-[#FFF6F9]">
      <div className="mb-6">
        <Logo href="/" size="lg" showSubtext />
      </div>
      <div className="w-full max-w-md rounded-3xl border border-[#F5D0E0] bg-white p-7 text-center shadow-xl space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FFF0F5] text-[#8B1A4A]">
          {actualRole ? (
            <ShieldAlert className="h-7 w-7 text-[#E91E7B]" />
          ) : (
            <Lock className="h-7 w-7 text-[#8B1A4A]" />
          )}
        </div>

        <h1 className="font-heading text-xl font-bold text-[#8B1A4A]">
          {actualRole ? 'Role Access Restricted' : 'Sign In Required'}
        </h1>

        <p className="text-sm text-[#6B7280] leading-relaxed">
          {actualRole ? (
            <>
              You are currently signed in to the{' '}
              <strong>{roleTitles[actualRole]}</strong>. Accounts cannot switch
              across portals—please sign out to log into the{' '}
              <strong>{roleTitles[expectedRole]}</strong>.
            </>
          ) : (
            <>
              Please sign in with your{' '}
              <strong>{roleTitles[expectedRole]}</strong> credentials to continue.
            </>
          )}
        </p>

        <div className="flex flex-col gap-2.5 pt-2">
          {actualRole ? (
            <>
              <Link href={homeByRole[actualRole].href} className="w-full">
                <Button variant="gradient" size="lg" className="w-full">
                  {homeByRole[actualRole].label}
                </Button>
              </Link>
              <Link href="/" onClick={onLogout} className="w-full">
                <Button variant="outline" size="md" className="w-full">
                  <LogOut className="h-4 w-4" />
                  Sign Out &amp; Switch Account
                </Button>
              </Link>
            </>
          ) : (
            <Link href="/" className="w-full">
              <Button variant="gradient" size="lg" className="w-full">
                Go to Login Screen
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
