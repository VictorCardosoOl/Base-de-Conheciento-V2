'use client';

import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { prefersReducedMotion } from '@/lib/motion';

const PRELOADER_SESSION_KEY = 'base_sst_preloader_v1';

let preloaderCompleted = false;
const preloaderSubscribers = new Set<() => void>();

function subscribePreloader(listener: () => void): () => void {
  preloaderSubscribers.add(listener);
  return () => {
    preloaderSubscribers.delete(listener);
  };
}

function getPreloaderSnapshot(): boolean {
  if (preloaderCompleted) return false;
  if (typeof window === 'undefined' || process.env.NODE_ENV === 'test') return false;
  if (prefersReducedMotion()) return false;
  try {
    return window.sessionStorage.getItem(PRELOADER_SESSION_KEY) !== '1';
  } catch {
    return false;
  }
}

function finishPreloader() {
  preloaderCompleted = true;
  try {
    window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
  } catch {
    // noop
  }
  preloaderSubscribers.forEach((cb) => cb());
}

/**
 * Preloader Cinematográfico (1x por sessão via sessionStorage).
 * Importa gsap dinamicamente para não bloquear o bundle inicial e nunca usa setState por frame.
 */
export function Preloader() {
  const isActive = useSyncExternalStore(
    subscribePreloader,
    getPreloaderSnapshot,
    () => false
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const topLineRef = useRef<HTMLDivElement>(null);
  const bottomLineRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const monogramRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!isActive) return;

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    const runTimeline = async () => {
      const { default: gsap } = await import('gsap');
      if (cancelled || !rootRef.current) return;

      ctx = gsap.context(() => {
        const progress = { value: 0 };
        const tl = gsap.timeline({
          onComplete: () => {
            if (!cancelled) finishPreloader();
          },
        });

        tl.fromTo(
          [topLineRef.current, bottomLineRef.current],
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.5,
            ease: 'power3.out',
            stagger: 0.08,
          },
          0
        )
          .fromTo(
            labelRef.current,
            { y: 6, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.35, ease: 'power3.out' },
            0.22
          )
          .fromTo(
            monogramRef.current,
            { y: 24, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.6,
              ease: 'expo.out',
            },
            0.35
          )
          .fromTo(
            barRef.current,
            { scaleX: 0 },
            { scaleX: 1, duration: 1.0, ease: 'power2.inOut' },
            0.75
          )
          .to(
            progress,
            {
              value: 100,
              duration: 1.0,
              ease: 'power2.inOut',
              onUpdate: () => {
                if (counterRef.current) {
                  counterRef.current.textContent = String(
                    Math.round(progress.value)
                  ).padStart(3, '0');
                }
              },
            },
            0.75
          )
          .to({}, { duration: 0.2 })
          .to(rootRef.current, {
            yPercent: -100,
            duration: 0.85,
            ease: 'power4.inOut',
          });
      }, rootRef);
    };

    void runTimeline();

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [isActive]);

  if (!isActive) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-testid="editorial-preloader"
      className="fixed inset-0 z-[9995] bg-[#11151A] text-[#F4F2ED] flex flex-col justify-between p-6 sm:p-10 pointer-events-auto select-none will-change-transform"
    >
      <div
        ref={topLineRef}
        className="w-full h-[1px] bg-white/20 origin-left"
        style={{ transform: 'scaleX(0)' }}
      />

      <div className="max-w-xl w-full mx-auto space-y-6 text-center">
        <div
          ref={labelRef}
          className="text-[11px] font-mono uppercase tracking-[0.26em] text-[#D9A44E] opacity-0"
        >
          Engenharia de Segurança &middot; Acervo Normativo
        </div>

        <div
          ref={monogramRef}
          className="font-editorial text-4xl sm:text-6xl tracking-[-0.02em] font-normal opacity-0"
        >
          Base <span className="text-[#D9A44E]">SST</span>
        </div>

        <div className="space-y-2 max-w-xs mx-auto">
          <div className="w-full h-[1px] bg-white/15 overflow-hidden">
            <div
              ref={barRef}
              className="w-full h-full bg-[#D9A44E] origin-left"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-white/60 tabular-nums">
            <span>ESOCIAL S-1.3</span>
            <span ref={counterRef}>000</span>
          </div>
        </div>
      </div>

      <div
        ref={bottomLineRef}
        className="w-full h-[1px] bg-white/20 origin-right"
        style={{ transform: 'scaleX(0)' }}
      />
    </div>
  );
}
