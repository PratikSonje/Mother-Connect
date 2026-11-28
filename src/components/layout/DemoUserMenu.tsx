'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronDown, LogOut, ShieldCheck } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getInitials } from '@/lib/utils';

export function DemoUserMenu() {
  const router = useRouter();
  const { currentUser, logoutDemo } = useAppStore();
  const [open, setOpen] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logoutDemo();
    setOpen(false);
    router.push('/');
  };

  const roleLabel =
    currentUser.role === 'school_admin'
      ? 'School Admin'
      : currentUser.role === 'driver'
      ? 'Bus Driver'
      : 'Parent';

  const homeHref =
    currentUser.role === 'school_admin'
      ? '/school-admin'
      : currentUser.role === 'driver'
      ? '/driver'
      : '/dashboard';

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex min-h-[40px] items-center gap-2.5 rounded-full border border-[#F5D0E0] bg-white py-1 pl-1.5 pr-3 shadow-xs hover:bg-[#FFF0F5] transition-colors"
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#8B1A4A] to-[#E91E7B] text-xs font-bold text-white">
          {getInitials(currentUser.name)}
        </div>
        <div className="hidden sm:block text-left leading-tight">
          <p className="text-xs font-semibold text-[#2D2D2D]">{currentUser.name}</p>
          <p className="text-[11px] font-medium text-[#8B1A4A]">{roleLabel}</p>
        </div>
        <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#F5D0E0] bg-white p-2 shadow-xl z-50"
        >
          <div className="border-b border-gray-100 px-3 py-2">
            <p className="text-xs font-semibold text-[#2D2D2D]">{currentUser.name}</p>
            <p className="text-[11px] text-[#6B7280] truncate">{currentUser.email}</p>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#FFF0F5] px-2 py-0.5 text-[10px] font-semibold text-[#8B1A4A]">
              <ShieldCheck className="h-3 w-3 text-[#E91E7B]" />
              {roleLabel} Role
            </span>
          </div>
          <Link
            href={homeHref}
            onClick={() => setOpen(false)}
            className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#2D2D2D] hover:bg-[#FFF0F5] hover:text-[#8B1A4A]"
          >
            My {roleLabel} Home
          </Link>
          <div className="my-1 border-t border-gray-100" />
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      )}
    </div>
  );
}
