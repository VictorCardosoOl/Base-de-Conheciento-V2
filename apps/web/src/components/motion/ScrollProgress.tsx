'use client';

import React from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { SPRING_PROGRESS } from '@/lib/motion';

/**
 * Barra de progresso global consciente do scroll (2px no topo).
 * Alimentada por useScroll + useSpring ({ stiffness: 100, damping: 30, restDelta: 0.001 })
 * para eliminar micro-tremores com aceleração GPU (scaleX + will-change-transform).
 */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, SPRING_PROGRESS);

  return (
    <motion.div
      aria-hidden="true"
      data-testid="scroll-progress-bar"
      style={{
        scaleX,
        background:
          'var(--gradient-signature, linear-gradient(90deg, #132E29 0%, #1C4E46 52%, #3E685E 100%))',
      }}
      className="fixed top-0 left-0 right-0 h-[2px] z-[9990] pointer-events-none origin-left will-change-transform"
    />
  );
}
