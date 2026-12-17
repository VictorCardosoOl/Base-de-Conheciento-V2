'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Magnetic } from '@/components/ui/Magnetic';
import { EASE_EDITORIAL } from '@/lib/motion';

/**
 * FAB CTA contextual para a landing page:
 * Entra após scrollY > 500 envolto em <Magnetic strength={0.3}> com tooltip lateral no hover.
 */
export function FloatingCtaButton() {
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    let ticking = false;
    const update = () => {
      setVisible(window.scrollY > 500);
      ticking = false;
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="floating-cta-fab"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.4, ease: EASE_EDITORIAL }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="fixed bottom-20 right-6 z-40 flex items-center gap-2.5"
        >
          <AnimatePresence>
            {hovered && (
              <motion.span
                key="fab-tooltip"
                initial={{ opacity: 0, x: 10, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 10, scale: 0.95 }}
                transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
                className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-full bg-[#11151A] text-[#F4F2ED] text-[11px] font-mono uppercase tracking-[0.14em] border border-white/10 shadow-lg pointer-events-none whitespace-nowrap"
              >
                Acessar Plataforma
              </motion.span>
            )}
          </AnimatePresence>

          <Magnetic strength={0.3}>
            <Link
              href="/login"
              aria-label="Acessar Plataforma Base SST"
              className="group w-12 h-12 rounded-full bg-[var(--accent-editorial)] text-white flex items-center justify-center shadow-lg border border-white/15 transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
            >
              <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </Magnetic>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
