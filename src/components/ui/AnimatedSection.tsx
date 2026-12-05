/**
 * AnimatedSection — Fade + slide up reveal on scroll
 * Wraps any section with intersection-observer animation.
 */

import React from 'react';
import { useInView } from '../../hooks/useInView';
import { cn } from '../../utils/cn';

interface AnimatedSectionProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;      // ms
  direction?: 'up' | 'down' | 'left' | 'right' | 'none';
  distance?: number;   // px
  as?: React.ElementType;
}

export function AnimatedSection({
  children,
  className,
  delay = 0,
  direction = 'up',
  distance = 40,
  as: Tag = 'div',
}: AnimatedSectionProps) {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.1 });

  const initialTransform = {
    up:    `translateY(${distance}px)`,
    down:  `translateY(-${distance}px)`,
    left:  `translateX(${distance}px)`,
    right: `translateX(-${distance}px)`,
    none:  'none',
  }[direction];

  return (
    <Tag
      ref={ref}
      className={cn(className)}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? 'none' : initialTransform,
        transition: `opacity 0.75s cubic-bezier(0.05, 0.7, 0.1, 1) ${delay}ms, transform 0.75s cubic-bezier(0.05, 0.7, 0.1, 1) ${delay}ms`,
        willChange: 'opacity, transform',
      }}
    >
      {children}
    </Tag>
  );
}
