'use client';

import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLenis } from '@/context/ScrollContext';
import { Magnetic } from '@/components/ui/Magnetic';
import { EASE_EDITORIAL, prefersReducedMotion } from '@/lib/motion';

/**
 * Botão flutuante contextual BackToTop:
 * Aparece próximo ao rodapé (scrollY + innerHeight >= scrollHeight - 150)
 * e retorna ao topo suavemente via lenis.scrollTo(0, { duration: 1.5 }).
 */
export const BackToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const { scrollTo } = useLenis();

  useEffect(() => {
    let ticking = false;

    const evaluateVisibility = () => {
      const scrollHeight = document.documentElement.scrollHeight;
      const innerHeight = window.innerHeight;
      const scrollY = window.scrollY;
      const totalHeight = scrollHeight - innerHeight;

      if (totalHeight <= 0) {
        setVisible(false);
      } else {
        setVisible(scrollY + innerHeight >= scrollHeight - 150);
      }
      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(evaluateVisibility);
      }
    };

    evaluateVisibility();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  const handleClick = () => {
    if (prefersReducedMotion()) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    scrollTo(0, { duration: 1.5 });
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="back-to-top-wrapper"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
          className="fixed bottom-6 right-6 z-40"
        >
          <Magnetic strength={0.3}>
            <button
              type="button"
              onClick={handleClick}
              aria-label="Voltar ao início da página"
              className="group glass-strong glass-chroma w-12 h-12 !rounded-full flex items-center justify-center text-text-main border border-[var(--border-hairline)] shadow-lg hover:border-[var(--accent-editorial)] transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer glass-focus"
            >
              <ArrowUp
                size={18}
                strokeWidth={2}
                className="group-hover:-translate-y-1 transition-transform duration-300"
              />
            </button>
          </Magnetic>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
