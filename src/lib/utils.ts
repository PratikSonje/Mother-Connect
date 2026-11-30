import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sanitizeInput(value: string): string {
  return value
    .replace(/[<>]/g, '')
    .trim();
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'MC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function generateDemoOtp(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export const DEFAULT_TIME_ZONE = 'Asia/Kolkata';

export function resolveValidTimeZone(timeZone?: unknown): string {
  if (typeof timeZone === 'string' && timeZone.trim()) {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: timeZone.trim() });
      return timeZone.trim();
    } catch {
      // fall through to default timezone
    }
  }
  return DEFAULT_TIME_ZONE;
}

export function getClientTimeZone(): string {
  if (typeof window !== 'undefined') {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) return resolveValidTimeZone(tz);
    } catch {
      // ignore
    }
  }
  return DEFAULT_TIME_ZONE;
}

export function formatTimeInZone(
  input: Date | string = new Date(),
  timeZone?: string,
  includeSeconds = false
): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    ...(includeSeconds ? { second: '2-digit' } : {}),
    hour12: true,
    timeZone: resolveValidTimeZone(timeZone),
  });
}

export function formatDateKeyInZone(
  input: Date | string = new Date(),
  timeZone?: string
): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-CA', {
    timeZone: resolveValidTimeZone(timeZone),
  });
}

export function formatNotificationDisplayTime(
  timestamp?: string,
  fallbackDisplayTime?: string,
  timeZone?: string
): string {
  if (!timestamp) return fallbackDisplayTime || '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return fallbackDisplayTime || '';

  const tz = timeZone ? resolveValidTimeZone(timeZone) : getClientTimeZone();
  const timeStr = formatTimeInZone(date, tz);
  const targetDay = formatDateKeyInZone(date, tz);
  const todayDay = formatDateKeyInZone(new Date(), tz);

  if (targetDay === todayDay) {
    return `Today, ${timeStr}`;
  }

  const [y, m, d] = todayDay.split('-').map(Number);
  const yesterdayDay = new Date(Date.UTC(y, m - 1, d - 1))
    .toISOString()
    .split('T')[0];

  if (targetDay === yesterdayDay) {
    return `Yesterday, ${timeStr}`;
  }

  const shortDate = date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: tz,
  });
  return `${shortDate}, ${timeStr}`;
}

export function formatNotificationFullDateTime(
  timestamp?: string,
  fallbackDisplayTime?: string,
  timeZone?: string
): string {
  if (!timestamp) return fallbackDisplayTime || '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return fallbackDisplayTime || '';

  const tz = timeZone ? resolveValidTimeZone(timeZone) : getClientTimeZone();
  return date.toLocaleString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZone: tz,
  });
}

export function formatReadableDate(dateStr: string): string {
  try {
    const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
      ? `${dateStr}T12:00:00`
      : dateStr;
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return dateStr;
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: getClientTimeZone(),
    });
  } catch {
    return dateStr;
  }
}

export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function hashSecret(secret: string): Promise<string> {
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const data = new TextEncoder().encode(`mc-salt-v1:${secret}`);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return secret;
}
