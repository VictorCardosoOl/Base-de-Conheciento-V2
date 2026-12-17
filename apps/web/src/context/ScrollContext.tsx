'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
} from 'react';
import { usePathname } from 'next/navigation';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { LENIS_EASING, prefersReducedMotion } from '@/lib/motion';

export interface ScrollToOptions {
  duration?: number;
  immediate?: boolean;
  force?: boolean;
  offset?: number;
}

export interface ScrollContextValue {
  lenis: Lenis | null;
  scrollTo: (target: string | number | HTMLElement, options?: ScrollToOptions) => void;
  stop: () => void;
  start: () => void;
}

function fallbackScrollTo(target: string | number | HTMLElement, options?: ScrollToOptions) {
  if (typeof window === 'undefined') return;
  const behavior: ScrollBehavior =
    options?.immediate || prefersReducedMotion() ? 'auto' : 'smooth';

  if (typeof target === 'number') {
    window.scrollTo({ top: target, left: 0, behavior });
    return;
  }

  if (typeof target === 'string') {
    const el =
      target.startsWith('#') || target.startsWith('.')
        ? document.querySelector(target)
        : document.getElementById(target);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior, block: 'start' });
    }
    return;
  }

  if (target instanceof HTMLElement) {
    target.scrollIntoView({ behavior, block: 'start' });
  }
}

const DEFAULT_CONTEXT: ScrollContextValue = {
  lenis: null,
  scrollTo: fallbackScrollTo,
  stop: () => {},
  start: () => {},
};

const ScrollContext = createContext<ScrollContextValue>(DEFAULT_CONTEXT);

export function useLenis(): ScrollContextValue {
  return useContext(ScrollContext);
}

export function ScrollProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const previousPathRef = useRef(pathname);
  const lenisRef = useRef<Lenis | null>(null);
  const listenersRef = useRef(new Set<() => void>());

  const subscribe = useCallback((listener: () => void) => {
    listenersRef.current.add(listener);
    return () => {
      listenersRef.current.delete(listener);
    };
  }, []);

  const getSnapshot = useCallback(() => lenisRef.current, []);
  const getServerSnapshot = useCallback(() => null, []);

  const lenis = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // Reseta a rolagem ao trocar de rota (preservando abertura/fechamento de modais /artigo/)
  useEffect(() => {
    const from = previousPathRef.current;
    previousPathRef.current = pathname;
    if (from === pathname) return;
    if (from?.startsWith('/artigo/') || pathname?.startsWith('/artigo/')) return;
    if (typeof window !== 'undefined' && !window.location.hash) {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true, force: true });
      } else {
        window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      }
      const rafId = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });
      return () => window.cancelAnimationFrame(rafId);
    }
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion()) {
      return;
    }

    gsap.registerPlugin(ScrollTrigger);
    const listeners = listenersRef.current;

    const instance = new Lenis({
      duration: 1.5,
      easing: LENIS_EASING,
      orientation: 'vertical',
      gestureOrientation: 'vertical',
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.5,
      syncTouch: false,
    });

    lenisRef.current = instance;
    listeners.forEach((cb) => cb());

    const handleScrollUpdate = () => {
      ScrollTrigger.update();
    };

    instance.on('scroll', handleScrollUpdate);

    ScrollTrigger.scrollerProxy(document.documentElement, {
      scrollTop(value?: number) {
        if (arguments.length && typeof value === 'number') {
          instance.scrollTo(value, { immediate: true, force: true });
        }
        return instance.scroll;
      },
      getBoundingClientRect() {
        return {
          top: 0,
          left: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        };
      },
    });

    // Sincroniza Lenis dentro do único loop ticker do GSAP (60fps travado sem RAF duplo)
    const updateTicker = (time: number) => {
      instance.raf(time * 1000);
    };
    gsap.ticker.add(updateTicker);
    gsap.ticker.lagSmoothing(0);

    const refreshId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      window.cancelAnimationFrame(refreshId);
      gsap.ticker.remove(updateTicker);
      instance.off('scroll', handleScrollUpdate);
      instance.destroy();
      lenisRef.current = null;
      listeners.forEach((cb) => cb());
    };
  }, []);

  const scrollTo = useCallback(
    (target: string | number | HTMLElement, options?: ScrollToOptions) => {
      const currentLenis = lenisRef.current;
      if (currentLenis && !prefersReducedMotion()) {
        currentLenis.scrollTo(target, {
          duration: options?.duration,
          immediate: options?.immediate,
          force: options?.force,
          offset: options?.offset,
        });
        return;
      }
      fallbackScrollTo(target, options);
    },
    []
  );

  const stop = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const start = useCallback(() => {
    lenisRef.current?.start();
  }, []);

  const value = useMemo<ScrollContextValue>(
    () => ({ lenis, scrollTo, stop, start }),
    [lenis, scrollTo, stop, start]
  );

  return <ScrollContext.Provider value={value}>{children}</ScrollContext.Provider>;
}
