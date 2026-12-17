'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { EASE_EDITORIAL, prefersReducedMotion } from '@/lib/motion';
import { useLenis } from '@/context/ScrollContext';

interface PageTransitionContextValue {
  navigateToSection: (href: string) => void;
  isTransitioning: boolean;
}

const PageTransitionContext = createContext<PageTransitionContextValue>({
  navigateToSection: (href: string) => {
    if (typeof window === 'undefined') return;
    if (href === '#hero') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const target = document.getElementById(href.replace(/^#/, ''));
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
  isTransitioning: false,
});

export function usePageTransition(): PageTransitionContextValue {
  return useContext(PageTransitionContext);
}

/**
 * Cortina de transição editorial entre seções/âncoras internas.
 * Sobe a partir da base (0.8s [0.22, 1, 0.36, 1]), reposiciona o scroll no ponto médio (500ms)
 * e recolhe para o topo revelando o destino.
 */
export function PageTransitionProvider({ children }: { children: React.ReactNode }) {
  const { scrollTo } = useLenis();
  const [phase, setPhase] = useState<'idle' | 'entering' | 'exiting'>('idle');
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const navigateToSection = useCallback(
    (href: string) => {
      if (typeof window === 'undefined') return;

      const cleanId = href.replace(/^\/?#/, '');
      const targetEl = cleanId === 'hero' ? null : document.getElementById(cleanId);

      const jumpImmediate = () => {
        if (cleanId === 'hero') {
          scrollTo(0, { immediate: true, force: true });
          window.history.pushState(null, '', '/');
          return;
        }
        if (targetEl) {
          scrollTo(targetEl, { immediate: true, force: true });
          window.history.pushState(null, '', `#${cleanId}`);
        }
      };

      if (prefersReducedMotion()) {
        if (cleanId === 'hero') {
          scrollTo(0, { immediate: true });
        } else if (targetEl) {
          scrollTo(targetEl, { immediate: true });
        }
        return;
      }

      if (phase !== 'idle') return;

      clearTimers();
      setPhase('entering');

      const midTimer = window.setTimeout(() => {
        jumpImmediate();
        setPhase('exiting');
      }, 500);

      const doneTimer = window.setTimeout(() => {
        setPhase('idle');
      }, 1250);

      timersRef.current = [midTimer, doneTimer];
    },
    [clearTimers, phase, scrollTo]
  );

  const value = useMemo(
    () => ({ navigateToSection, isTransitioning: phase !== 'idle' }),
    [navigateToSection, phase]
  );

  const curtain =
    typeof document !== 'undefined'
      ? createPortal(
          <AnimatePresence>
            {phase !== 'idle' && (
              <motion.div
                key="editorial-curtain"
                aria-hidden="true"
                data-testid="page-transition-curtain"
                initial={{ scaleY: 0 }}
                animate={{
                  scaleY: phase === 'entering' ? 1 : 0,
                }}
                exit={{ scaleY: 0 }}
                transition={{ duration: 0.8, ease: EASE_EDITORIAL }}
                style={{
                  transformOrigin: phase === 'entering' ? 'bottom' : 'top',
                }}
                className="fixed inset-0 z-[9980] pointer-events-none bg-[#11151A] text-[#F4F2ED] flex items-center justify-center overflow-hidden"
              >
                <motion.span
                  initial={{ opacity: 0, y: 20 }}
                  animate={{
                    opacity: phase === 'entering' ? 0.2 : 0,
                    y: phase === 'entering' ? 0 : -20,
                  }}
                  transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
                  className="font-editorial text-3xl sm:text-5xl tracking-[0.18em] uppercase select-none"
                >
                  BASE SST
                </motion.span>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  return (
    <PageTransitionContext.Provider value={value}>
      {children}
      {curtain}
    </PageTransitionContext.Provider>
  );
}
