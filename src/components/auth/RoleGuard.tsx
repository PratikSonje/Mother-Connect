'use client';

import * as React from 'react';
import { isClerkConfigured } from '@/lib/clerk-config';
import { useAppStore } from '@/store/useAppStore';
import { AccessBlockedView } from './AccessBlockedView';
import { ClerkRoleCheck } from './ClerkRoleCheck';
import type { UserRole } from '@/types';

function DemoRoleCheck({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  const { demoAuthenticated, demoRole, logoutDemo } = useAppStore();
  const [hydrated, setHydrated] = React.useState(false);

  React.useEffect(() => {
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF6F9] text-sm font-medium text-[#8B1A4A]">
        Loading MOM&rsquo;S CONNECT...
      </div>
    );
  }

  if (!demoAuthenticated) {
    return (
      <AccessBlockedView
        expectedRole={allowedRole}
        actualRole={null}
        onLogout={logoutDemo}
      />
    );
  }

  if (demoRole !== allowedRole) {
    return (
      <AccessBlockedView
        expectedRole={allowedRole}
        actualRole={demoRole}
        onLogout={logoutDemo}
      />
    );
  }

  return <>{children}</>;
}

export function RoleGuard({
  allowedRole,
  children,
}: {
  allowedRole: UserRole;
  children: React.ReactNode;
}) {
  if (isClerkConfigured() && allowedRole !== 'driver') {
    return <ClerkRoleCheck allowedRole={allowedRole}>{children}</ClerkRoleCheck>;
  }
  return <DemoRoleCheck allowedRole={allowedRole}>{children}</DemoRoleCheck>;
}
