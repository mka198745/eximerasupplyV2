/**
 * Button — Premium enterprise button with hover effects
 * Variants: primary, secondary, ghost, accent
 */

import React from 'react';
import { cn } from '../../utils/cn';
import { ArrowRight } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'accent' | 'dark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showArrow?: boolean;
  href?: string;
  external?: boolean;
}

const variants = {
  primary: [
    'bg-blue-600 text-white',
    'hover:bg-blue-500',
    'shadow-lg shadow-blue-600/30 hover:shadow-blue-500/40 hover:shadow-xl',
    'before:absolute before:inset-0 before:rounded-[inherit] before:bg-gradient-to-t before:from-blue-700 before:to-blue-500 before:opacity-0 before:transition-opacity hover:before:opacity-100',
  ].join(' '),

  secondary: [
    'bg-transparent text-white',
    'border border-white/20 hover:border-white/50',
    'backdrop-blur-sm hover:bg-white/5',
    'shadow-none',
  ].join(' '),

  ghost: [
    'bg-transparent text-blue-600',
    'border border-blue-600/30 hover:border-blue-600',
    'hover:bg-blue-50',
  ].join(' '),

  accent: [
    'bg-orange-500 text-white',
    'hover:bg-orange-400',
    'shadow-lg shadow-orange-500/30 hover:shadow-orange-500/40',
  ].join(' '),

  dark: [
    'bg-white/10 text-white',
    'border border-white/10 hover:border-white/30',
    'backdrop-blur-sm hover:bg-white/15',
  ].join(' '),
};

const sizes = {
  sm:  'px-4 py-2 text-sm min-h-[36px]',
  md:  'px-5 py-2.5 text-sm min-h-[42px]',
  lg:  'px-7 py-3.5 text-base min-h-[50px]',
  xl:  'px-9 py-4 text-lg min-h-[58px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  showArrow = false,
  href,
  external,
  children,
  className,
  ...props
}: ButtonProps) {
  const base = cn(
    'relative inline-flex items-center justify-center gap-2.5',
    'rounded-xl font-semibold tracking-tight',
    'transition-all duration-200 ease-out',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500',
    'disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none',
    'select-none overflow-hidden',
    'active:scale-[0.98]',
    variants[variant],
    sizes[size],
    className
  );

  const content = (
    <>
      <span className="relative z-10 flex items-center gap-2.5">
        {children}
        {showArrow && (
          <ArrowRight
            size={size === 'xl' ? 20 : size === 'lg' ? 18 : 16}
            className="transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden
          />
        )}
      </span>
    </>
  );

  if (href) {
    return (
      <a
        href={href}
        target={external ? '_blank' : undefined}
        rel={external ? 'noopener noreferrer' : undefined}
        className={cn('group', base)}
      >
        {content}
      </a>
    );
  }

  return (
    <button className={cn('group', base)} {...props}>
      {content}
    </button>
  );
}
