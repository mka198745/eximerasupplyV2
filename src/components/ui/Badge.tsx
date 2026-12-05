import React from 'react';
import { cn } from '../../utils/cn';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'blue' | 'orange' | 'green' | 'neutral' | 'dark';
  className?: string;
}

const badgeVariants = {
  blue:    'bg-blue-500/10 text-blue-400 border border-blue-500/20',
  orange:  'bg-orange-500/10 text-orange-400 border border-orange-500/20',
  green:   'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
  neutral: 'bg-white/5 text-neutral-400 border border-white/10',
  dark:    'bg-slate-800 text-slate-300 border border-slate-700',
};

export function Badge({ children, variant = 'blue', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase',
        badgeVariants[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
