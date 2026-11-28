'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bell,
  Bus,
  CheckCircle2,
  Eye,
  EyeOff,
  Handshake,
  Heart,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RevealOnScroll } from '@/components/ui/RevealOnScroll';
import { isClerkConfigured } from '@/lib/clerk-config';
import { APP_HERO_QUOTE, APP_TAGLINE } from '@/lib/constants';
import { useAppStore } from '@/store/useAppStore';
import {
  ClerkHeaderControls,
  ClerkParentCardControls,
} from '@/components/auth/ClerkAuthControls';

export function AuthLanding() {
  const router = useRouter();
  const clerkActive = isClerkConfigured();
  const { loginDemo, loginDriver } = useAppStore();

  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [role, setRole] = React.useState<'parent' | 'school_admin' | 'driver'>(
    'parent'
  );
  const [mode, setMode] = React.useState<'login' | 'register'>('login');
  const [showPassword, setShowPassword] = React.useState(false);

  // Parent / Admin fields (clean empty defaults)
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');

  // Driver credentials (created by School Admin)
  const [driverUsername, setDriverUsername] = React.useState('');
  const [driverPassword, setDriverPassword] = React.useState('');

  const [error, setError] = React.useState('');
  const [forgotSent, setForgotSent] = React.useState(false);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const portal = params.get('portal');
    if (portal === 'school_admin') {
      setRole('school_admin');
    } else if (portal === 'driver') {
      setRole('driver');
    }
  }, []);

  const selectPortalAndScroll = (
    targetRole: 'parent' | 'school_admin' | 'driver'
  ) => {
    setRole(targetRole);
    setMode('login');
    setError('');
    const el = document.getElementById('login-portal');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (role === 'driver') {
      const result = await loginDriver(driverUsername, driverPassword);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push('/driver');
      return;
    }

    if (!email.trim()) {
      setError('Please enter your email or mobile number.');
      return;
    }
    if (!password.trim() || password.length < 4) {
      setError('Please enter a password (at least 4 characters).');
      return;
    }

    if (role === 'school_admin') {
      try {
        const res = await fetch('/api/admin-auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setError(data.error || 'Invalid School Admin credentials.');
          return;
        }
        loginDemo('school_admin', data.name, data.email);
        router.push('/school-admin');
        return;
      } catch {
        setError('Unable to verify School Admin credentials.');
        return;
      }
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      loginDemo('parent', name, email);
    } else {
      loginDemo('parent', 'Parent', email);
    }

    router.push('/dashboard');
  };

  const featuresList = [
    {
      icon: MapPin,
      title: 'Live Indian Road Bus Tracking',
      desc: 'Follow your child’s school bus on real Indian roads with live GPS pins, pickup stops, and ETA updates.',
      accent: 'from-[#8B1A4A] to-[#E91E7B]',
    },
    {
      icon: Bell,
      title: 'Instant Boarding & Arrival Alerts',
      desc: 'Receive real-time notifications the moment your child boards the school bus and safely reaches school.',
      accent: 'from-[#E91E7B] to-rose-500',
    },
    {
      icon: Users,
      title: 'Trusted Caregiver Circle',
      desc: 'Add grandparents, relatives, or trusted adults with photo & ID proof using permanent, scheduled, or one-time access.',
      accent: 'from-[#6B1038] to-[#A93168]',
    },
    {
      icon: KeyRound,
      title: 'Caregiver OTP Gate Pass',
      desc: 'Post an emergency pickup request to send an OTP to your caregiver—School Admin enters the OTP to verify their ID before handover.',
      accent: 'from-[#8B1A4A] to-[#E91E7B]',
    },
    {
      icon: ShieldCheck,
      title: 'School Admin Verification Desk',
      desc: 'Schools manage enrolled students, approve caregivers, create driver login accounts, and maintain handover audit records.',
      accent: 'from-emerald-600 to-teal-600',
    },
    {
      icon: Bus,
      title: 'Dedicated Driver GPS Portal',
      desc: 'Bus drivers log in separately with school-issued credentials to stream live GPS and collect all students along their route.',
      accent: 'from-[#A93168] to-[#E91E7B]',
    },
  ];

  const caregiverSteps = [
    {
      step: '01',
      title: 'Mother Registers Trusted Caregivers',
      desc: 'Add grandparents or trusted relatives with photo, contact, and Aadhaar/PAN/Licence ID proof.',
    },
    {
      step: '02',
      title: 'Pickup Request Sends OTP to Caregiver',
      desc: 'When stuck at work, select your child & approved caregiver—an instant verification OTP goes to them.',
    },
    {
      step: '03',
      title: 'School Admin Verifies OTP & Identity',
      desc: 'At the school gate, Admin types the caregiver’s OTP to pull up their registered photo and ID details.',
    },
    {
      step: '04',
      title: 'Handover Recorded & Both Notified',
      desc: 'Staff confirm handover; both the Mother and School Admin immediately receive confirmation alerts.',
    },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col">
      {/* Sticky Website Header */}
      <header className="sticky top-0 z-40 w-full border-b border-[#F5D0E0]/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo href="/" size="md" showSubtext />

          <nav
            className="hidden md:flex items-center gap-6 text-xs font-semibold text-[#2D2D2D]"
            aria-label="Front page navigation"
          >
            <a href="#about" className="hover:text-[#E91E7B] transition-colors">
              About
            </a>
            <a href="#features" className="hover:text-[#E91E7B] transition-colors">
              Features
            </a>
            <a
              href="#caregiver-flow"
              className="hover:text-[#E91E7B] transition-colors"
            >
              Caregiver Flow
            </a>
            <a
              href="#login-portal"
              className="hover:text-[#E91E7B] transition-colors"
            >
              Portals
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {clerkActive ? (
              <div className="hidden sm:flex items-center">
                <ClerkHeaderControls />
              </div>
            ) : (
              <Button
                variant="gradient"
                size="sm"
                onClick={() => selectPortalAndScroll('parent')}
                className="hidden sm:inline-flex min-h-[38px]"
              >
                Sign In / Get Started
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="rounded-xl p-2 text-[#8B1A4A] hover:bg-[#FFF0F5] md:hidden"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile dropdown nav */}
        {mobileMenuOpen && (
          <div className="border-t border-[#F5D0E0] bg-white px-4 py-3 space-y-2 md:hidden">
            {[
              { href: '#about', label: 'About Platform' },
              { href: '#features', label: 'Features We Provide' },
              { href: '#caregiver-flow', label: 'How Caregiver Works' },
              { href: '#login-portal', label: 'Login to Portals' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-xl px-3 py-2 text-sm font-semibold text-[#8B1A4A] hover:bg-[#FFF0F5]"
              >
                {item.label}
              </a>
            ))}
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden py-10 sm:py-16 lg:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12">
          {/* Left Hero Copy */}
          <div className="space-y-6 lg:col-span-6 animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F5C2D7] bg-white/90 px-4 py-1.5 text-xs font-semibold text-[#8B1A4A] shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#E91E7B]" />
              Smart Child Safety &amp; Daily Assistance Platform
            </span>

            <h1 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight text-[#6B1038] leading-[1.14]">
              Safe Journeys,
              <br />
              <span className="bg-gradient-to-r from-[#8B1A4A] to-[#E91E7B] bg-clip-text text-transparent">
                Bright Futures ♥
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#4B5563] leading-relaxed max-w-xl">
              &ldquo;{APP_HERO_QUOTE}&rdquo;
            </p>

            <p className="text-sm text-[#6B7280] max-w-xl leading-relaxed">
              Track your child&rsquo;s school bus on Indian roads in real time, receive
              instant boarding and school-arrival alerts, and authorise trusted
              caregivers with school-verified OTP passes.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1 animate-fade-up-delay-1">
              <Button
                variant="gradient"
                size="lg"
                onClick={() => selectPortalAndScroll('parent')}
                className="min-h-[48px] rounded-2xl px-6 shadow-lg"
              >
                Login / Open Portal
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                onClick={() => {
                  document
                    .getElementById('features')
                    ?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="min-h-[48px] rounded-2xl px-6"
              >
                Explore Features
              </Button>
            </div>

            {/* Trust indicators */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-semibold text-[#8B1A4A] animate-fade-up-delay-2">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#E91E7B]" />
                Real-Time Bus GPS
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#E91E7B]" />
                Caregiver OTP Gate Pass
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#E91E7B]" />
                Role-Separated Access
              </span>
            </div>
          </div>

          {/* Right Properly Shaped Hero Image */}
          <div className="relative lg:col-span-6 animate-fade-up-delay-1">
            <div className="relative mx-auto max-w-lg">
              {/* Soft decorative blush backdrop */}
              <div className="absolute -inset-3 rounded-[3rem] rounded-tr-[6rem] bg-gradient-to-br from-[#FFD6E8] via-[#FFF0F5] to-[#8B1A4A]/20 blur-sm" />

              <div className="relative overflow-hidden rounded-[2.5rem] rounded-tr-[5.5rem] border-4 border-white shadow-[0_24px_60px_rgba(139,26,74,0.2)] aspect-[4/3]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/mother-child-hero.jpg"
                  alt="Smiling Indian mother warmly hugging her schoolgirl daughter"
                  decoding="async"
                  className="h-full w-full object-cover object-top"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#6B1038]/90 via-[#8B1A4A]/40 to-transparent p-5 sm:p-6 text-white">
                  <p className="font-heading text-sm sm:text-base font-bold">
                    Always Connected to Your Child&rsquo;s Safety
                  </p>
                  <p className="text-[11px] sm:text-xs text-pink-100">
                    {APP_TAGLINE}
                  </p>
                </div>
              </div>

              {/* Floating Trust Chip (Top-left, clear of bottom caption) */}
              <div className="hidden sm:flex absolute -top-4 -left-4 items-center gap-2.5 rounded-2xl border border-[#F5C2D7] bg-white px-4 py-3 shadow-xl">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B1A4A] to-[#E91E7B] text-white">
                  <Heart className="h-5 w-5 fill-white" />
                </div>
                <div className="text-xs">
                  <p className="font-bold text-[#8B1A4A]">Verified Handover</p>
                  <p className="text-[#6B7280]">School Gate OTP &amp; ID Check</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT / WHY MOM'S CONNECT EXISTS */}
      <section id="about" className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealOnScroll>
            <div className="rounded-[2.25rem] border border-[#F5D0E0] bg-white/95 p-6 sm:p-10 shadow-[0_12px_40px_rgba(139,26,74,0.07)]">
              <div className="grid gap-8 lg:grid-cols-12 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF0F5] px-3.5 py-1 text-xs font-semibold text-[#8B1A4A] border border-[#F5C2D7]">
                    Why MOM&rsquo;S CONNECT Exists
                  </span>
                  <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#8B1A4A]">
                    More Than Bus Tracking — A Complete Daily Safety Circle
                  </h2>
                  <p className="text-sm text-[#4B5563] leading-relaxed">
                    Imagine a working mother in an office meeting when she realises she
                    cannot reach school on time. Normally, she has to make frantic calls to
                    relatives and school staff hoping the child is released to the right
                    person. <strong>MOM&rsquo;S CONNECT</strong> replaces uncertainty with
                    pre-approved caregivers, instant OTP gate verification, and confirmed
                    handover alerts.
                  </p>
                </div>

                <div className="lg:col-span-5 grid gap-3">
                  {[
                    {
                      title: 'Mother / Parent Portal',
                      desc: 'Track bus, manage children & send caregiver pickup OTPs.',
                      roleKey: 'parent' as const,
                    },
                    {
                      title: 'School Admin Desk',
                      desc: 'Verify caregiver OTPs, view students & manage bus drivers.',
                      roleKey: 'school_admin' as const,
                    },
                    {
                      title: 'Bus Driver GPS Portal',
                      desc: 'Separate login for drivers to stream live GPS on route.',
                      roleKey: 'driver' as const,
                    },
                  ].map((p) => (
                    <button
                      key={p.roleKey}
                      type="button"
                      onClick={() => selectPortalAndScroll(p.roleKey)}
                      className="flex items-center justify-between rounded-2xl border border-[#F5D0E0] bg-[#FFF7FA] px-4 py-3 text-left hover:bg-[#FFF0F5] hover:border-[#E91E7B] transition-all group"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#8B1A4A]">{p.title}</p>
                        <p className="text-[11px] text-[#6B7280]">{p.desc}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 text-[#E91E7B] shrink-0 transition-transform group-hover:translate-x-1" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* FEATURES WE PROVIDE (Sliding Up From Bottom) */}
      <section id="features" className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-10">
          <RevealOnScroll className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD6E8] px-3.5 py-1 text-xs font-semibold text-[#8B1A4A]">
              Platform Capabilities
            </span>
            <h2 className="font-heading text-2xl sm:text-4xl font-bold text-[#6B1038]">
              Features Built for Peace of Mind
            </h2>
            <p className="text-sm text-[#6B7280]">
              Every feature connects mothers, trusted caregivers, school staff, and bus
              drivers on one secure, mobile-friendly platform.
            </p>
          </RevealOnScroll>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuresList.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <RevealOnScroll key={feat.title} delayMs={idx * 90}>
                  <div className="h-full rounded-3xl border border-[#F5D0E0] bg-white/95 p-6 shadow-[0_10px_30px_rgba(139,26,74,0.06)] hover:shadow-[0_16px_40px_rgba(139,26,74,0.12)] hover:-translate-y-1 transition-all duration-300">
                    <div
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${feat.accent} text-white shadow-md`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-heading text-lg font-bold text-[#2D2D2D]">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-xs sm:text-sm text-[#6B7280] leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* CAREGIVER WORKFLOW (4 Steps Sliding Up) */}
      <section id="caregiver-flow" className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealOnScroll className="rounded-[2.5rem] bg-gradient-to-br from-[#6B1038] via-[#8B1A4A] to-[#A93168] p-6 sm:p-12 text-white shadow-xl">
            <div className="max-w-2xl space-y-2 mb-8">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <Handshake className="h-3.5 w-3.5 text-pink-200" />
                The Heart of MOM&rsquo;S CONNECT
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold">
                How Caregiver Pickup Verification Works
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {caregiverSteps.map((st, idx) => (
                <RevealOnScroll key={st.step} delayMs={idx * 110}>
                  <div className="h-full rounded-3xl border border-white/20 bg-white/10 p-5 backdrop-blur-sm">
                    <span className="inline-block font-heading text-2xl font-bold text-pink-200">
                      {st.step}
                    </span>
                    <h3 className="mt-2 font-heading text-sm font-bold text-white">
                      {st.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-pink-100 leading-relaxed">
                      {st.desc}
                    </p>
                  </div>
                </RevealOnScroll>
              ))}
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* LOGIN & PORTAL ACCESS SECTION (Mother-Child Photo + 3-Role Login) */}
      <section id="login-portal" className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealOnScroll>
            <div className="grid w-full overflow-hidden rounded-[2.25rem] border border-[#F5D0E0] bg-white shadow-[0_24px_64px_rgba(139,26,74,0.14)] lg:grid-cols-12">
              {/* Left Mother-Child Image Panel (Properly Shaped Photo Container) */}
              <div className="relative min-h-[280px] sm:min-h-[340px] lg:min-h-[540px] lg:col-span-6 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/mother-child-hero.jpg"
                  alt="Indian mother and daughter smiling together before school"
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover object-top"
                />
                {/* Soft maroon/pink overlay for legible text */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#6B1038]/90 via-[#8B1A4A]/25 to-transparent" />

                <div className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-8 text-white">
                  <div className="inline-flex w-fit items-center gap-2 rounded-full bg-white/90 px-3.5 py-1.5 shadow-md">
                    <Heart className="h-3.5 w-3.5 fill-[#E91E7B] text-[#E91E7B]" />
                    <span className="font-heading text-xs font-bold text-[#8B1A4A]">
                      MOM&rsquo;S CONNECT
                    </span>
                  </div>

                  <div className="space-y-2 max-w-md pt-32 lg:pt-0">
                    <h2 className="font-heading text-2xl sm:text-3xl font-bold leading-tight drop-shadow-sm">
                      Safe Journeys,
                      <br />
                      Bright Futures ♥
                    </h2>
                    <p className="text-xs sm:text-sm text-pink-100 leading-relaxed">
                      {APP_HERO_QUOTE}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right 3-Role Login Form */}
              <div className="relative z-10 flex flex-col justify-center p-6 sm:p-10 lg:col-span-6">
                <div className="mb-5">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                    Choose Your Portal
                  </p>
                  <div
                    role="tablist"
                    aria-label="Choose Your Portal"
                    className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#F5D0E0] bg-[#FFF6F9] p-1.5"
                  >
                    {[
                      { key: 'parent', label: 'Parent', icon: Heart },
                      { key: 'school_admin', label: 'School Admin', icon: ShieldCheck },
                      { key: 'driver', label: 'Bus Driver', icon: Bus },
                    ].map((item) => {
                      const Icon = item.icon;
                      const active = role === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => {
                            setRole(item.key as typeof role);
                            setMode('login');
                            setError('');
                          }}
                          className={`flex min-h-[42px] cursor-pointer select-none items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E91E7B] ${
                            active
                              ? 'bg-gradient-to-r from-[#8B1A4A] to-[#E91E7B] text-white shadow-sm'
                              : 'text-[#6B7280] hover:text-[#8B1A4A] hover:bg-white/70'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {clerkActive && role === 'parent' ? (
                  <div className="space-y-5">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Secure Account Access
                      </span>
                      <h3 className="mt-3 font-heading text-2xl font-bold text-[#8B1A4A]">
                        Parent Account Sign In
                      </h3>
                      <p className="mt-1 text-sm text-[#6B7280]">
                        Sign in or create your mother safety account securely.
                      </p>
                    </div>

                    <ClerkParentCardControls />
                  </div>
                ) : (
                  <div>
                    <div>
                      <h3 className="font-heading text-2xl font-bold text-[#8B1A4A]">
                        {role === 'driver'
                          ? 'Bus Driver Sign In'
                          : role === 'school_admin'
                          ? 'School Admin Sign In'
                          : mode === 'login'
                          ? 'Welcome Back, Mom!'
                          : 'Create Parent Account'}
                      </h3>
                      <p className="mt-1 text-xs sm:text-sm text-[#6B7280]">
                        {role === 'driver'
                          ? 'Sign in with the username & password assigned by your School Admin.'
                          : role === 'school_admin'
                          ? 'Access the school gate verification, students & driver management desk.'
                          : mode === 'login'
                          ? 'Sign in to check your children’s live bus & caregiver safety.'
                          : 'Register to manage children, caregivers & pickups.'}
                      </p>
                    </div>

                    <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                      {role === 'driver' ? (
                        <>
                          <div className="rounded-2xl border border-[#FFD6E8] bg-[#FFF0F5] px-3.5 py-2.5 text-[11px] text-[#8B1A4A]">
                            Sign in using the driver username &amp; password created by
                            your School Admin.
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                              Driver Username
                            </label>
                            <div className="relative">
                              <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                              <Input
                                type="text"
                                placeholder="e.g. driver1"
                                value={driverUsername}
                                onChange={(e) => setDriverUsername(e.target.value)}
                                className="pl-9"
                                required
                              />
                            </div>
                          </div>
                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                              Password
                            </label>
                            <div className="relative">
                              <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                              <Input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Enter driver password"
                                value={driverPassword}
                                onChange={(e) => setDriverPassword(e.target.value)}
                                className="pl-9 pr-10"
                                required
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((p) => !p)}
                                aria-label={
                                  showPassword ? 'Hide password' : 'Show password'
                                }
                                className="absolute right-3 top-2.5 text-gray-400 hover:text-[#8B1A4A]"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          {mode === 'register' && role === 'parent' && (
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                                Full Name
                              </label>
                              <div className="relative">
                                <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                <Input
                                  type="text"
                                  placeholder="e.g. Sneha Naik"
                                  value={name}
                                  onChange={(e) => setName(e.target.value)}
                                  className="pl-9"
                                  required
                                />
                              </div>
                            </div>
                          )}

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                              Email Address or Mobile Number
                            </label>
                            <div className="relative">
                              <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                              <Input
                                type="text"
                                placeholder="Enter your email or mobile"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="pl-9"
                                required
                              />
                            </div>
                          </div>

                          {mode === 'register' && role === 'parent' && (
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                                Mobile Number
                              </label>
                              <div className="relative">
                                <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                <Input
                                  type="tel"
                                  placeholder="+91 98765 43210"
                                  value={phone}
                                  onChange={(e) => setPhone(e.target.value)}
                                  className="pl-9"
                                  required
                                />
                              </div>
                            </div>
                          )}

                          <div>
                            <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                              Password
                            </label>
                            <div className="relative">
                              <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                              <Input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="pl-9 pr-10"
                                required
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((p) => !p)}
                                aria-label={
                                  showPassword ? 'Hide password' : 'Show password'
                                }
                                className="absolute right-3 top-2.5 text-gray-400 hover:text-[#8B1A4A]"
                              >
                                {showPassword ? (
                                  <EyeOff className="h-4 w-4" />
                                ) : (
                                  <Eye className="h-4 w-4" />
                                )}
                              </button>
                            </div>
                          </div>

                          {mode === 'register' && role === 'parent' && (
                            <div>
                              <label className="mb-1 block text-xs font-semibold text-[#2D2D2D]">
                                Confirm Password
                              </label>
                              <div className="relative">
                                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                                <Input
                                  type={showPassword ? 'text' : 'password'}
                                  placeholder="Confirm password"
                                  value={confirmPassword}
                                  onChange={(e) =>
                                    setConfirmPassword(e.target.value)
                                  }
                                  className="pl-9"
                                  required
                                />
                              </div>
                            </div>
                          )}
                        </>
                      )}

                      {error && (
                        <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600 border border-red-200">
                          {error}
                        </p>
                      )}

                      {forgotSent && (
                        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 border border-emerald-200">
                          Demo reset notice sent! Sign in directly with the pre-filled
                          demo credentials.
                        </p>
                      )}

                      <Button
                        type="submit"
                        variant="gradient"
                        size="lg"
                        className="w-full min-h-[46px]"
                      >
                        {role === 'driver'
                          ? 'Login to Bus Driver Portal'
                          : role === 'school_admin'
                          ? 'Login to School Admin Portal'
                          : mode === 'login'
                          ? 'Login to Parent Portal'
                          : 'Register & Continue'}
                      </Button>

                      {role === 'parent' && mode === 'login' && (
                        <div className="flex items-center justify-between pt-1 text-xs">
                          <button
                            type="button"
                            onClick={() => setForgotSent(true)}
                            className="font-medium text-[#8B1A4A] hover:underline"
                          >
                            Forgot Password?
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMode('register');
                              setError('');
                            }}
                            className="font-semibold text-[#E91E7B] hover:underline"
                          >
                            Create New Account →
                          </button>
                        </div>
                      )}

                      {role === 'parent' && mode === 'register' && (
                        <div className="text-center text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setMode('login');
                              setError('');
                            }}
                            className="font-semibold text-[#8B1A4A] hover:underline"
                          >
                            Already have an account? Back to Login
                          </button>
                        </div>
                      )}
                    </form>
                  </div>
                )}

                <p className="mt-6 text-center text-xs font-medium text-[#6B7280]">
                  Safe &bull; Secure &bull; Role-Separated &bull;{' '}
                  <span className="text-[#E91E7B]">Always With You ♥</span>
                </p>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* Website Footer */}
      <footer className="mt-auto border-t border-[#F5D0E0] bg-white/85 py-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 text-xs text-[#6B7280]">
          <Logo href="/" size="sm" showSubtext />
          <p className="text-center font-medium text-[#8B1A4A]">{APP_TAGLINE}</p>
          <p>Because Every Child Matters ♥</p>
        </div>
      </footer>
    </div>
  );
}
