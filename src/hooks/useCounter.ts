/**
 * useCounter — Animated number counter hook
 * Easing: ease-out cubic
 */

import { useEffect, useRef, useState } from 'react';

export function useCounter(
  target: number,
  duration: number = 2200,
  active: boolean = false,
  decimals: number = 0
): string {
  const [count, setCount] = useState(0);
  const rafRef = useRef<number>(0);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!active || startedRef.current) return;
    startedRef.current = true;

    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(target * eased);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setCount(target);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [active, target, duration]);

  return decimals > 0 ? count.toFixed(decimals) : Math.floor(count).toLocaleString();
}
