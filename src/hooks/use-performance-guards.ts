import { useEffect, useState } from 'react';

/** Returns false when the browser tab is backgrounded / hidden. */
export function usePageVisible(): boolean {
  const [visible, setVisible] = useState<boolean>(() =>
    typeof document !== 'undefined' ? !document.hidden : true,
  );

  useEffect(() => {
    const onVisibilityChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  return visible;
}

/** Tracks the user's prefers-reduced-motion accessibility preference. */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

/** Detects mobile, coarse-pointer, or low-memory/low-core devices to scale back GPU cost. */
export function useLowPowerMode(): boolean {
  const compute = (): boolean => {
    if (typeof window === 'undefined') return false;
    const isNarrow = window.innerWidth < 768;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const cores = navigator.hardwareConcurrency;
    const lowCores = typeof cores === 'number' && cores > 0 && cores <= 4;
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
    const lowMem = typeof deviceMemory === 'number' && deviceMemory > 0 && deviceMemory <= 4;
    return isNarrow || isCoarse || lowCores || lowMem;
  };

  const [lowPower, setLowPower] = useState<boolean>(compute);

  useEffect(() => {
    const onResize = () => setLowPower(compute());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return lowPower;
}
