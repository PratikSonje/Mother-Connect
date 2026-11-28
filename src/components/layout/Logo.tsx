import Link from 'next/link';
import { cn } from '@/lib/utils';

interface LogoProps {
  href?: string;
  showSubtext?: boolean;
  size?: 'sm' | 'md' | 'lg';
  light?: boolean;
  className?: string;
}

export function Logo({
  href = '/dashboard',
  showSubtext = false,
  size = 'md',
  light = false,
  className,
}: LogoProps) {
  const iconSizes = {
    sm: 'h-8 w-8',
    md: 'h-10 w-10',
    lg: 'h-12 w-12',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg sm:text-xl',
    lg: 'text-2xl',
  };

  return (
    <Link
      href={href}
      className={cn('inline-flex items-center gap-2.5 group', className)}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 120 120"
        fill="none"
        className={cn(iconSizes[size], 'shrink-0 transition-transform group-hover:scale-105')}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mc-logo-grad" x1="12" y1="12" x2="108" y2="108" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#E91E7B" />
            <stop offset="100%" stopColor="#8B1A4A" />
          </linearGradient>
        </defs>
        <path
          d="M60 108C60 108 12 78.5 12 43.5C12 26.5 25.5 13 42.5 13C51.8 13 57.5 17.5 60 22.5C62.5 17.5 68.2 13 77.5 13C94.5 13 108 26.5 108 43.5C108 78.5 60 108 60 108Z"
          fill={light ? '#FFFFFF' : 'url(#mc-logo-grad)'}
        />
        <circle cx="46" cy="40" r="9.5" fill={light ? '#8B1A4A' : '#FFFFFF'} />
        <path
          d="M32 76C32 61.5 38.5 52 47.5 52C53 52 57.5 55.5 60 61C58 67 54 74 49 78.5C43 83.5 32 82.5 32 76Z"
          fill={light ? '#8B1A4A' : '#FFFFFF'}
        />
        <circle cx="71.5" cy="52" r="7.5" fill={light ? '#E91E7B' : '#FFD6E8'} />
        <path
          d="M57 82C57 69 62.5 62 71.5 62C79 62 84 68.5 84 77.5C84 82.5 76 86 67 86C61.5 86 57 84.5 57 82Z"
          fill={light ? '#E91E7B' : '#FFD6E8'}
        />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={cn(
            'font-heading font-bold tracking-tight',
            textSizes[size],
            light ? 'text-white' : 'text-[#8B1A4A]'
          )}
        >
          MOM&rsquo;S CONNECT
        </span>
        {showSubtext && (
          <span
            className={cn(
              'mt-0.5 text-[10px] font-medium tracking-wide',
              light ? 'text-pink-100' : 'text-[#6B7280]'
            )}
          >
            Always With You ♥
          </span>
        )}
      </div>
    </Link>
  );
}
