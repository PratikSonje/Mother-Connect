'use client';

import * as React from 'react';
import { ClerkProvider } from '@clerk/nextjs';
import { isClerkConfigured } from '@/lib/clerk-config';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const clerkActive = isClerkConfigured();

  if (!clerkActive) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider
      afterSignOutUrl="/"
      appearance={{
        variables: {
          colorPrimary: '#8B1A4A',
          colorForeground: '#2D2D2D',
          colorBackground: '#FFFFFF',
          colorInput: '#FFF7FA',
          borderRadius: '0.5rem',
        },
        elements: {
          formButtonPrimary:
            'bg-gradient-to-r from-[#8B1A4A] to-[#E91E7B] hover:opacity-95 text-white font-semibold shadow-sm',
          card: 'shadow-card border border-[#F3D9E5] rounded-2xl',
          headerTitle: 'text-[#8B1A4A] font-heading',
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
