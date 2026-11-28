import { Suspense } from 'react';
import Link from 'next/link';
import { SignUp } from '@clerk/nextjs';
import { isClerkConfigured } from '@/lib/clerk-config';
import { Logo } from '@/components/layout/Logo';
import { AuthLanding } from '@/components/auth/AuthLanding';

export default function SignUpPage() {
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
            Loading Sign Up...
          </div>
        }
      >
        <SignUp
          path="/sign-up"
          routing="path"
          signInUrl="/sign-in"
          fallbackRedirectUrl="/dashboard"
        />
      </Suspense>
      <p className="mt-6 text-xs text-[#6B7280]">
        Already registered?{' '}
        <Link href="/sign-in" className="font-semibold text-[#8B1A4A] underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
