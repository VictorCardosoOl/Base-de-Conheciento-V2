'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { usePrefersReducedMotion } from '@/lib/motion';

interface ArchiveLineProps {
  index: string;
  label: string;
  className?: string;
}

/**
 * Linha Divisória Editorial dirigida pelo Scroll:
 * A linha de 1px cresce continuamente em scaleX (0 -> 1) e opacity (0.3 -> 1)
 * conforme entra na viewport.
 */
export function ArchiveLine({ index, label, className = '' }: ArchiveLineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 0.9', 'start 0.6'],
  });

  const reduced = usePrefersReducedMotion();
  const scaleX = useTransform(scrollYProgress, [0, 1], [reduced ? 1 : 0, 1]);
  const lineOpacity = useTransform(scrollYProgress, [0, 1], [reduced ? 1 : 0.3, 1]);

  return (
    <div
      ref={containerRef}
      data-testid={`archive-line-${index}`}
      className={`w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-6 sm:px-10 lg:px-16 2xl:px-24 3xl:px-32 4xl:px-44 py-5 flex items-center gap-4 text-[11px] font-mono uppercase tracking-[0.2em] text-[var(--text-muted)] select-none ${className}`.trim()}
    >
      <span className="font-semibold text-[var(--accent-ochre)] tabular-nums shrink-0">
        {index}
      </span>

      <motion.span
        aria-hidden="true"
        style={{ scaleX, opacity: lineOpacity }}
        className="h-[1px] flex-1 bg-[var(--border-hairline)] origin-left block will-change-transform"
      />

      <span className="truncate shrink-0 text-[var(--text-secondary)]">{label}</span>
    </div>
  );
}
