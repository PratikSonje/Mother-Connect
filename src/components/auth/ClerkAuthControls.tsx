'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  ClerkLoaded,
  ClerkLoading,
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from '@clerk/nextjs';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ClerkHeaderControls() {
  return (
    <React.Suspense fallback={null}>
      <ClerkLoading>
        <div className="flex items-center gap-2">
          <Link href="/sign-in">
            <Button variant="outline" size="sm" className="min-h-[38px]">
              Sign In
            </Button>
          </Link>
          <Link href="/sign-up">
            <Button variant="gradient" size="sm" className="min-h-[38px]">
              Get Started
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </ClerkLoading>
      <ClerkLoaded>
        <Show when="signed-out">
          <div className="flex items-center gap-2">
            <SignInButton mode="modal">
              <Button variant="outline" size="sm" className="min-h-[38px]">
                Sign In
              </Button>
            </SignInButton>
            <SignUpButton mode="modal">
              <Button variant="gradient" size="sm" className="min-h-[38px]">
                Get Started
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </SignUpButton>
          </div>
        </Show>
        <Show when="signed-in">
          <div className="flex items-center gap-2.5">
            <Link href="/dashboard">
              <Button variant="gradient" size="sm" className="min-h-[38px]">
                Open Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: 'h-9 w-9 ring-2 ring-[#FFD6E8]',
                },
              }}
            />
          </div>
        </Show>
      </ClerkLoaded>
    </React.Suspense>
  );
}

export function ClerkParentCardControls() {
  return (
    <React.Suspense fallback={null}>
      <ClerkLoading>
        <div className="grid gap-3">
          <Link href="/sign-in" className="block w-full">
            <Button variant="gradient" size="lg" className="w-full min-h-[46px]">
              Sign In as Parent
            </Button>
          </Link>
          <Link href="/sign-up" className="block w-full">
            <Button variant="outline" size="lg" className="w-full min-h-[46px]">
              Create New Parent Account
            </Button>
          </Link>
        </div>
      </ClerkLoading>
      <ClerkLoaded>
        <Show when="signed-out">
          <div className="grid gap-3">
            <SignInButton mode="modal" forceRedirectUrl="/dashboard">
              <Button variant="gradient" size="lg" className="w-full min-h-[46px]">
                Sign In as Parent
              </Button>
            </SignInButton>
            <SignUpButton mode="modal" forceRedirectUrl="/dashboard">
              <Button variant="outline" size="lg" className="w-full min-h-[46px]">
                Create New Parent Account
              </Button>
            </SignUpButton>
          </div>
        </Show>
        <Show when="signed-in">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
              <span className="font-semibold">Signed In</span>
              <UserButton />
            </div>
            <Link href="/dashboard" className="block w-full">
              <Button variant="gradient" size="lg" className="w-full min-h-[46px]">
                Continue to Parent Portal
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </Show>
      </ClerkLoaded>
    </React.Suspense>
  );
}
