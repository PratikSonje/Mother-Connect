import { RoleGuard } from '@/components/auth/RoleGuard';
import { DriverConsole } from '@/components/tracking/DriverConsole';

export default function DriverPage() {
  return (
    <RoleGuard allowedRole="driver">
      <DriverConsole />
    </RoleGuard>
  );
}
