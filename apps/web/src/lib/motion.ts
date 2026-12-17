import { useSyncExternalStore } from 'react';

/**
 * Motion Design System Tokens — "Heavy Luxury / Editorial Cinemático".
 * Centraliza curvas, molas, parâmetros de inércia e detecção segura de acessibilidade.
 */

export const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_CINEMATIC: [number, number, number, number] = [0.76, 0, 0.24, 1];

export const LENIS_EASING = (t: number): number =>
  Math.min(1, 1.001 - Math.pow(2, -10 * t));

export const SPRING_MAGNETIC = { damping: 15, stiffness: 150, mass: 0.1 } as const;
export const SPRING_TILT = { damping: 20, stiffness: 200, mass: 0.5 } as const;
export const SPRING_PROGRESS = { stiffness: 100, damping: 30, restDelta: 0.001 } as const;
export const SPRING_SHEET_ENTER = {
  type: 'spring' as const,
  damping: 30,
  stiffness: 300,
  mass: 1,
};
export const TWEEN_SHEET_EXIT = {
  type: 'tween' as const,
  duration: 0.4,
  ease: 'easeInOut' as const,
};
export const SPRING_GALLERY = { type: 'spring' as const, stiffness: 300, damping: 30 } as const;
export const SPRING_TEXT_REVEAL = { type: 'spring' as const, damping: 12, stiffness: 100 } as const;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function isCoarsePointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(pointer: coarse)').matches;
}

function subscribeMediaQuery(query: string, onStoreChange: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mq = window.matchMedia(query);
  mq.addEventListener('change', onStoreChange);
  return () => mq.removeEventListener('change', onStoreChange);
}

/**
 * Hook SSR-safe para prefers-reduced-motion: retorna false no servidor e na
 * primeira passagem de hidratação no cliente, evitando hydration mismatches.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => subscribeMediaQuery('(prefers-reduced-motion: reduce)', cb),
    () => prefersReducedMotion(),
    () => false
  );
}

/**
 * Hook SSR-safe para detectar ponteiro touch/tela estreita sem quebrar hidratação.
 */
export function useIsMobilePointer(): boolean {
  return useSyncExternalStore(
    (cb) => {
      if (typeof window === 'undefined') return () => {};
      window.addEventListener('resize', cb, { passive: true });
      const unsub = subscribeMediaQuery('(pointer: coarse)', cb);
      return () => {
        window.removeEventListener('resize', cb);
        unsub();
      };
    },
    () =>
      typeof window !== 'undefined' &&
      (isCoarsePointer() || window.innerWidth < 768),
    () => false
  );
}
