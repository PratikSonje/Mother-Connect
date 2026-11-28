import { AppShell } from '@/components/layout/AppShell';
import { RoleGuard } from '@/components/auth/RoleGuard';

export default function SchoolAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="school_admin">
      <AppShell mode="admin" topTitle="School Admin Verification Desk">
        {children}
      </AppShell>
    </RoleGuard>
  );
}
