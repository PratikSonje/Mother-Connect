'use client';

import * as React from 'react';
import { UserButton, useUser } from '@clerk/nextjs';
import { DemoUserMenu } from './DemoUserMenu';
import type { UserRole } from '@/types';

export function ClerkUserMenu({ mode = 'parent' }: { mode?: 'parent' | 'admin' }) {
  const { isLoaded, isSignedIn, user } = useUser();
  const clerkRole = (user?.publicMetadata?.role as UserRole | undefined) || 'parent';

  // When signed into School Admin via passcode (not Clerk) or mismatched Clerk session,
  // render DemoUserMenu so the header shows the active portal identity & Sign Out menu.
  if (!isLoaded || !isSignedIn || (mode === 'admin' && clerkRole !== 'school_admin')) {
    return <DemoUserMenu />;
  }

  const displayName =
    user?.fullName ||
    user?.firstName ||
    user?.primaryEmailAddress?.emailAddress ||
    (mode === 'admin' ? 'School Administrator' : 'Parent');

  const roleSubtitle = mode === 'admin' ? 'School Admin' : 'Parent';

  return (
    <div className="flex items-center gap-2.5">
      <div className="hidden sm:block text-right leading-tight">
        <p className="text-xs font-semibold text-[#2D2D2D]">{displayName}</p>
        <p className="text-[11px] font-medium text-[#8B1A4A]">{roleSubtitle}</p>
      </div>
      <UserButton
        appearance={{
          elements: {
            avatarBox: 'h-9 w-9 ring-2 ring-[#FFD6E8]',
          },
        }}
      />
    </div>
  );
}
