'use client';

import * as React from 'react';
import Link from 'next/link';
import { Bell, X } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileNav } from './MobileNav';
import { DemoFooter } from './DemoFooter';
import { Modal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/useAppStore';
import { APP_HERO_QUOTE } from '@/lib/constants';

interface AppShellProps {
  mode: 'parent' | 'admin';
  topTitle?: string;
  children: React.ReactNode;
}

export function AppShell({ mode, topTitle, children }: AppShellProps) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [quickInfo, setQuickInfo] = React.useState<'help' | 'settings' | null>(null);
  const {
    currentUser,
    updateProfile,
    resetDemoData,
    hydrateFromServer,
    activeToast,
    dismissToast,
  } = useAppStore();
  const [profileName, setProfileName] = React.useState(currentUser.name);
  const [profilePhone, setProfilePhone] = React.useState(currentUser.phone);
  const [savedNotice, setSavedNotice] = React.useState(false);

  React.useEffect(() => {
    setProfileName(currentUser.name);
    setProfilePhone(currentUser.phone);
  }, [currentUser.name, currentUser.phone]);

  React.useEffect(() => {
    const portalMode = mode === 'admin' ? 'admin' : 'parent';
    hydrateFromServer(portalMode);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        hydrateFromServer(portalMode);
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        hydrateFromServer(portalMode);
      }
    }, 30000);

    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
      clearInterval(interval);
    };
  }, [mode, hydrateFromServer]);

  React.useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'moms-connect-prototype-store-v4') {
        useAppStore.persist.rehydrate();
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  React.useEffect(() => {
    if (!activeToast) return;
    const t = setTimeout(() => dismissToast(), 5000);
    return () => clearTimeout(t);
  }, [activeToast, dismissToast]);

  const showToastForCurrentRole =
    activeToast &&
    (activeToast.recipientRole === 'both' ||
      (mode === 'admin'
        ? activeToast.recipientRole === 'school_admin'
        : activeToast.recipientRole === 'parent'));

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name: profileName, phone: profilePhone });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="min-h-[100dvh]">
      <Sidebar
        mode={mode}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        onOpenQuickInfo={(sec) => setQuickInfo(sec)}
      />

      <div className="lg:pl-[264px] flex min-h-[100dvh] flex-col">
        <Topbar mode={mode} onOpenMenu={() => setMobileOpen(true)} title={topTitle} />

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto pb-24 lg:pb-8">
          {children}
          <DemoFooter />
        </main>
      </div>

      {mode === 'parent' && <MobileNav />}

      {showToastForCurrentRole && activeToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 right-4 lg:bottom-6 lg:right-6 z-50 w-[340px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[#F5C2D7] bg-white p-4 shadow-2xl"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#8B1A4A] to-[#E91E7B] text-white">
              <Bell className="h-4 w-4" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-[#8B1A4A]">New Safety Alert</p>
              <p className="mt-0.5 text-xs font-semibold text-[#2D2D2D]">
                {activeToast.title}
              </p>
              {activeToast.description && (
                <p className="mt-0.5 text-[11px] text-[#6B7280] line-clamp-2">
                  {activeToast.description}
                </p>
              )}
              {activeToast.link && (
                <Link
                  href={activeToast.link}
                  onClick={dismissToast}
                  className="mt-1.5 inline-block text-[11px] font-semibold text-[#E91E7B] hover:underline"
                >
                  Open Details →
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="text-gray-400 hover:text-[#8B1A4A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      <Modal
        open={quickInfo === 'help'}
        onClose={() => setQuickInfo(null)}
        title="Help & Support"
        description="24×7 Child Safety Assistance Desk"
      >
        <div className="space-y-4 text-sm text-[#2D2D2D]">
          <div className="rounded-2xl bg-[#FFF0F5] p-4 border border-[#F5C2D7]">
            <p className="font-semibold text-[#8B1A4A]">Our Promise</p>
            <p className="mt-1 text-xs text-[#6B7280] italic">&ldquo;{APP_HERO_QUOTE}&rdquo;</p>
          </div>
          <div className="space-y-2 text-xs">
            <p>
              <strong>School Transport Desk:</strong> +91 22 4000 1234 (Mon–Sat, 7 AM – 6 PM)
            </p>
            <p>
              <strong>Caregiver OTP Verification:</strong> When an emergency pickup is requested,
              the OTP is sent to the caregiver and verified by the School Admin at the gate.
            </p>
          </div>
        </div>
      </Modal>

      <Modal
        open={quickInfo === 'settings'}
        onClose={() => setQuickInfo(null)}
        title="Parent Profile & Settings"
        description="Update profile preferences or clear local portal data"
      >
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#E91E7B] focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#2D2D2D] mb-1">
              Mobile Number
            </label>
            <input
              type="text"
              value={profilePhone}
              onChange={(e) => setProfilePhone(e.target.value)}
              className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm focus:border-[#E91E7B] focus:outline-none"
              required
            />
          </div>
          {savedNotice && (
            <p className="text-xs font-semibold text-emerald-600">
              Profile settings updated!
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                resetDemoData();
                setQuickInfo(null);
              }}
            >
              Clear Portal Data
            </Button>
            <Button type="submit" variant="gradient" size="sm">
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
