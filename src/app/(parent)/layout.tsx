import { AppShell } from '@/components/layout/AppShell';
import { RoleGuard } from '@/components/auth/RoleGuard';

export default function ParentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <RoleGuard allowedRole="parent">
      <AppShell mode="parent" topTitle="Mother Safety Sanctuary">
        {children}
      </AppShell>
    </RoleGuard>
  );
}
