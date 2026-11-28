'use client';

import * as React from 'react';
import { useUser } from '@clerk/nextjs';
import { useAppStore } from '@/store/useAppStore';
import { AccessBlockedView } from './AccessBlockedView';
import type { UserRole } from '@/types';

export function ClerkRoleCheck({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  const { isLoaded, isSignedIn, user } = useUser();
  const { demoAuthenticated, demoRole, logoutDemo, syncClerkUser, hydrateFromServer } =
    useAppStore();

  React.useEffect(() => {
    if (isLoaded && isSignedIn && user) {
      const clerkRole =
        (user.publicMetadata?.role as UserRole | undefined) || 'parent';
      const email = user.primaryEmailAddress?.emailAddress || '';
      const name =
        user.fullName || user.firstName || email.split('@')[0] || 'Parent';
      const phone = user.primaryPhoneNumber?.phoneNumber || '';
      syncClerkUser({
        id: user.id,
        name,
        email,
        phone,
        role: clerkRole,
      });
      hydrateFromServer(clerkRole === 'school_admin' ? 'admin' : 'parent');
    }
  }, [isLoaded, isSignedIn, user, syncClerkUser, hydrateFromServer]);

  // Driver portal strictly uses school-admin-created username/password session
  if (allowedRole === 'driver') {
    if (!demoAuthenticated || demoRole !== 'driver') {
      return (
        <AccessBlockedView
          expectedRole="driver"
          actualRole={demoAuthenticated ? demoRole : null}
          onLogout={logoutDemo}
        />
      );
    }
    return <>{children}</>;
  }

  // School Admin can access either via Clerk publicMetadata.role === 'school_admin'
  // OR via dedicated School Admin login session when not signed in as a Parent
  if (allowedRole === 'school_admin') {
    if (isLoaded && isSignedIn) {
      const clerkRole =
        (user?.publicMetadata?.role as UserRole | undefined) || 'parent';
      if (clerkRole === 'school_admin') {
        return <>{children}</>;
      }
      return (
        <AccessBlockedView
          expectedRole="school_admin"
          actualRole={clerkRole}
          onLogout={logoutDemo}
        />
      );
    }
    if (demoAuthenticated && demoRole === 'school_admin') {
      return <>{children}</>;
    }
    return (
      <AccessBlockedView
        expectedRole="school_admin"
        actualRole={demoAuthenticated ? demoRole : null}
        onLogout={logoutDemo}
      />
    );
  }

  if (!isLoaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF6F9] text-sm font-medium text-[#8B1A4A]">
        Verifying your MOM&rsquo;S CONNECT session...
      </div>
    );
  }

  if (isSignedIn) {
    const clerkRole =
      (user?.publicMetadata?.role as UserRole | undefined) || 'parent';
    if (clerkRole !== allowedRole) {
      return (
        <AccessBlockedView
          expectedRole={allowedRole}
          actualRole={clerkRole}
          onLogout={logoutDemo}
        />
      );
    }
    return <>{children}</>;
  }

  if (demoAuthenticated && demoRole === allowedRole) {
    return <>{children}</>;
  }

  return (
    <AccessBlockedView
      expectedRole={allowedRole}
      actualRole={demoAuthenticated ? demoRole : null}
      onLogout={logoutDemo}
    />
  );
}
