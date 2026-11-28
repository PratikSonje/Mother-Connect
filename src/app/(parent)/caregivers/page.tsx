import { CaregiverList } from '@/components/caregivers/CaregiverList';

export default async function CaregiversPage({
  searchParams,
}: {
  searchParams: Promise<{ add?: string }>;
}) {
  const params = await searchParams;
  return <CaregiverList initialAddOpen={params?.add === 'true'} />;
}
