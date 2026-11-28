import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-[#2D2D2D] placeholder:text-gray-400 focus:border-[#E91E7B] focus:outline-none focus:ring-2 focus:ring-[#FFD6E8] disabled:cursor-not-allowed disabled:bg-gray-50 disabled:opacity-60 transition-colors',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
