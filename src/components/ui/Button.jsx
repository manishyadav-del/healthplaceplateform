import React from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

export function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  className,
  onClick,
  ...props
}) {
  const base =
    'inline-flex items-center justify-center font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#124B35] focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none rounded-lg cursor-pointer';

  const variants = {
    primary:
      'bg-[#124B35] text-white hover:bg-[#1D7650] active:bg-[#0E3B29] shadow-sm',
    secondary:
      'bg-[#E8F5E9] text-[#124B35] hover:bg-[#D1ECD5] active:bg-[#BBE0C1]',
    outline:
      'border border-[#E5ECE7] bg-white text-[#17251E] hover:bg-[#F7F9F7] hover:border-[#C5D6CB]',
    danger:
      'bg-[#D9534F] text-white hover:bg-[#C9302C] shadow-sm',
    warning:
      'bg-[#E8A23A] text-white hover:bg-[#D48E24] shadow-sm',
    ghost:
      'text-[#718078] hover:bg-[#E8F5E9]/60 hover:text-[#124B35]',
    link:
      'text-[#1D7650] underline-offset-4 hover:underline p-0 h-auto font-medium',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs gap-1.5',
    md: 'h-10 px-4 text-sm gap-2',
    lg: 'h-11 px-5 text-base gap-2.5',
    icon: 'h-9 w-9 p-0',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(base, variants[variant] || variants.primary, sizes[size], className)}
      onClick={onClick}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin text-current" />}
      {children}
    </button>
  );
}
