/**
 * EXIMERA NEXUS — Design System Tokens
 * 
 * Single source of truth for all design decisions.
 * Mirror of governance/design-system/color-palette.md
 * Mirror of governance/design-system/typography.md
 * 
 * @version 1.0.0
 */

export const colors = {
  // Primary — Electric Blue
  primary: {
    50:  '#EFF6FF',
    100: '#DBEAFE',
    200: '#BFDBFE',
    300: '#93C5FD',
    400: '#60A5FA',
    500: '#3B82F6',
    600: '#2563EB',  // Brand Primary
    700: '#1D4ED8',
    800: '#1E40AF',
    900: '#1E3A8A',
    950: '#172554',
  },

  // Accent — Signal Orange
  accent: {
    400: '#FB923C',
    500: '#F97316',  // Brand Accent
    600: '#EA580C',
    700: '#C2410C',
  },

  // Dark Background System
  dark: {
    50:  '#0A0F1C',  // Deepest
    100: '#0D1422',  // Hero bg
    200: '#111827',  // Section bg
    300: '#1F2937',  // Card bg
    400: '#374151',  // Border
    500: '#4B5563',  // Subtle
  },

  // Neutral
  neutral: {
    50:  '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
  },

  // Semantic
  success: '#10B981',
  warning: '#F59E0B',
  error:   '#EF4444',
  info:    '#3B82F6',
} as const;

export const typography = {
  fonts: {
    heading: "'Inter', 'DM Sans', system-ui, sans-serif",
    body:    "'Inter', system-ui, sans-serif",
    mono:    "'JetBrains Mono', 'Courier New', monospace",
  },
  sizes: {
    xs:   '0.75rem',
    sm:   '0.875rem',
    base: '1rem',
    lg:   '1.125rem',
    xl:   '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
    '5xl': '3rem',
    '6xl': '3.75rem',
    '7xl': '4.5rem',
    '8xl': '6rem',
  },
} as const;

export const spacing = {
  sectionPy:    'py-20 md:py-28 lg:py-32',
  sectionPyLg:  'py-24 md:py-32 lg:py-40',
  container:    'max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16',
} as const;

export const motion = {
  duration: {
    fast:   '150ms',
    normal: '250ms',
    slow:   '400ms',
    xslow:  '700ms',
  },
  ease: {
    out:       'cubic-bezier(0, 0, 0.2, 1)',
    inOut:     'cubic-bezier(0.4, 0, 0.2, 1)',
    emphasized:'cubic-bezier(0.05, 0.7, 0.1, 1)',
    spring:    'cubic-bezier(0.34, 1.56, 0.64, 1)',
  },
} as const;
