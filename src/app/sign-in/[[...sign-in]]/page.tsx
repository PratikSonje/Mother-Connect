import { Suspense } from 'react';
import Link from 'next/link';
import { SignIn } from '@clerk/nextjs';
import { isClerkConfigured } from '@/lib/clerk-config';
import { Logo } from '@/components/layout/Logo';
import { AuthLanding } from '@/components/auth/AuthLanding';

export default function SignInPage() {
  if (!isClerkConfigured()) {
    return <AuthLanding />;
  }

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-4 bg-[#FFF6F9]">
      <div className="mb-6">
        <Logo href="/" size="lg" showSubtext />
      </div>
      <Suspense
        fallback={
          <div className="rounded-2xl border border-[#F5D0E0] bg-white px-8 py-6 text-sm font-medium text-[#8B1A4A]">
            Loading Sign In...
          </div>
        }
      >
        <SignIn
          path="/sign-in"
          routing="path"
          signUpUrl="/sign-up"
          fallbackRedirectUrl="/dashboard"
        />
      </Suspense>
      <p className="mt-6 text-xs text-[#6B7280]">
        Looking for the landing page?{' '}
        <Link href="/" className="font-semibold text-[#8B1A4A] underline">
          Return home
        </Link>
      </p>
    </div>
  );
}
