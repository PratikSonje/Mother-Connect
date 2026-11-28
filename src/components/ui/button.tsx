import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    | 'default'
    | 'gradient'
    | 'outline'
    | 'ghost'
    | 'danger'
    | 'success';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = 'default', size = 'md', type = 'button', ...props },
    ref
  ) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      default:
        'bg-[#8B1A4A] text-white hover:bg-[#6B1038] shadow-sm focus-visible:ring-[#8B1A4A]',
      gradient:
        'bg-gradient-to-r from-[#8B1A4A] to-[#E91E7B] text-white hover:from-[#6B1038] hover:to-[#C81667] shadow-md hover:shadow-lg focus-visible:ring-[#E91E7B]',
      outline:
        'border border-[#E5B8CC] bg-white text-[#8B1A4A] hover:bg-[#FFF0F5] focus-visible:ring-[#8B1A4A]',
      ghost:
        'bg-transparent text-[#2D2D2D] hover:bg-[#FFF0F5] hover:text-[#8B1A4A]',
      danger:
        'bg-red-500 text-white hover:bg-red-600 shadow-sm focus-visible:ring-red-500',
      success:
        'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm focus-visible:ring-emerald-600',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'h-8 px-3 text-xs rounded-lg',
      md: 'h-10 px-4 py-2 text-sm rounded-lg',
      lg: 'h-11 px-6 text-sm rounded-xl',
      icon: 'h-9 w-9 rounded-lg',
    };

    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
