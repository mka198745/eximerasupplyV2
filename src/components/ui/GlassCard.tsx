/**
 * GlassCard — Glassmorphism card for dark backgrounds
 * Features: backdrop blur, gradient border, hover glow
 */

import React from 'react';
import { cn } from '../../utils/cn';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  glow?: 'blue' | 'orange' | 'none';
  padding?: 'sm' | 'md' | 'lg' | 'none';
  onClick?: () => void;
}

const glowVariants = {
  blue:   'hover:shadow-blue-500/20 hover:border-blue-500/30',
  orange: 'hover:shadow-orange-500/20 hover:border-orange-500/30',
  none:   '',
};

const paddings = {
  none: '',
  sm:   'p-4',
  md:   'p-6',
  lg:   'p-8',
};

export function GlassCard({
  children,
  className,
  hover = true,
  glow = 'blue',
  padding = 'md',
  onClick,
}: GlassCardProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'relative rounded-2xl',
        'bg-white/[0.04] backdrop-blur-sm',
        'border border-white/[0.08]',
        paddings[padding],
        hover && [
          'transition-all duration-300 ease-out',
          'hover:-translate-y-2',
          'hover:bg-white/[0.07]',
          'hover:shadow-2xl',
          glow !== 'none' && glowVariants[glow],
          onClick && 'cursor-pointer',
        ],
        className
      )}
    >
      {/* Gradient border top */}
      <div
        className="absolute inset-x-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-white/20 to-transparent"
        aria-hidden
      />
      {children}
    </div>
  );
}
