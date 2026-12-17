'use client';

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import Lenis from 'lenis';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import {
  LENIS_EASING,
  prefersReducedMotion,
  SPRING_SHEET_ENTER,
  TWEEN_SHEET_EXIT,
  useIsMobilePointer,
} from '@/lib/motion';
import { useLenis } from '@/context/ScrollContext';

export interface ContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  sheetClassName?: string;
  backdropClassName?: string;
  containerClassName?: string;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
  containerRef?: React.RefObject<HTMLDivElement | null>;
  contentRef?: React.RefObject<HTMLDivElement | null>;
  /** Chave opcional para reiniciar o Lenis interno ao trocar conteúdo/artigo. */
  contentKey?: string | number;
}

/**
 * Modal Sheet Heavy Luxury com Lenis isolado interno:
 * - Portal para document.body (backdrop z-[9998], sheet z-[9999])
 * - Pausa Lenis global e trava scroll do body durante abertura
 * - Entrada com mola (damping 30, stiffness 300, mass 1) e saída SEMPRE em tween (0.4s easeInOut)
 * - Instancia Lenis próprio após 300ms com RAF exclusivo e data-lenis-prevent
 * - Suporta Escape, clique no backdrop e swipe vertical no mobile (drag="y")
 */
export function ContentModal({
  isOpen,
  onClose,
  children,
  ariaLabelledBy,
  ariaLabel,
  sheetClassName = '',
  backdropClassName = 'bg-black/95',
  containerClassName = 'h-full w-full overflow-y-auto no-scrollbar pb-24',
  sheetRef: externalSheetRef,
  containerRef: externalContainerRef,
  contentRef: externalContentRef,
  contentKey,
}: ContentModalProps) {
  const { stop: stopMainLenis, start: startMainLenis } = useLenis();

  const internalSheetRef = useRef<HTMLDivElement>(null);
  const internalContainerRef = useRef<HTMLDivElement>(null);
  const internalContentRef = useRef<HTMLDivElement>(null);

  const sheetRef = externalSheetRef ?? internalSheetRef;
  const modalContainerRef = externalContainerRef ?? internalContainerRef;
  const modalContentRef = externalContentRef ?? internalContentRef;

  const isMobileDrag = useIsMobilePointer();

  // Escape para fechar
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Pausa Lenis global + trava body overflow (restaurando o valor prévio)
  useEffect(() => {
    if (!isOpen) return;

    stopMainLenis();
    const prevOverflow = document.body.style.overflow;
    const prevPaddingRight = document.body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;

    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.body.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevOverflow;
      document.body.style.paddingRight = prevPaddingRight;
      startMainLenis();
    };
  }, [isOpen, startMainLenis, stopMainLenis]);

  // Lenis isolado interno iniciado 300ms após abertura (após acomodação da mola)
  useEffect(() => {
    if (!isOpen || prefersReducedMotion()) return;

    let innerLenis: Lenis | null = null;
    let rafId = 0;

    const timerId = window.setTimeout(() => {
      const wrapper = modalContainerRef.current;
      const content = modalContentRef.current;
      if (!wrapper || !content) return;

      innerLenis = new Lenis({
        wrapper,
        content,
        duration: 1.2,
        easing: LENIS_EASING,
        orientation: 'vertical',
        gestureOrientation: 'vertical',
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 2,
      });

      const raf = (time: number) => {
        innerLenis?.raf(time);
        rafId = window.requestAnimationFrame(raf);
      };
      rafId = window.requestAnimationFrame(raf);
    }, 300);

    return () => {
      window.clearTimeout(timerId);
      if (rafId) window.cancelAnimationFrame(rafId);
      innerLenis?.destroy();
      innerLenis = null;
    };
  }, [isOpen, contentKey, modalContainerRef, modalContentRef]);

  if (typeof document === 'undefined') return null;

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const container = modalContainerRef.current;
    const atTop = !container || container.scrollTop <= 2;
    if (atTop && (info.offset.y > 100 || info.velocity.y > 200)) {
      onClose();
    }
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="content-modal-backdrop"
            data-testid="content-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.3, ease: 'easeOut' } }}
            exit={{ opacity: 0, transition: TWEEN_SHEET_EXIT }}
            onClick={onClose}
            className={`fixed inset-0 z-[9998] ${backdropClassName}`}
          />

          <motion.div
            key="content-modal-sheet"
            ref={sheetRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={ariaLabelledBy}
            aria-label={ariaLabel}
            initial={{ y: '100%', opacity: 0.9 }}
            animate={{ y: 0, opacity: 1, transition: SPRING_SHEET_ENTER }}
            exit={{ y: '100%', opacity: 0, transition: TWEEN_SHEET_EXIT }}
            drag={isMobileDrag ? 'y' : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.2 }}
            onDragEnd={isMobileDrag ? handleDragEnd : undefined}
            className={`article-sheet fixed inset-x-0 bottom-0 z-[9999] will-change-transform ${sheetClassName}`.trim()}
          >
            <div
              ref={modalContainerRef}
              data-lenis-prevent
              className={containerClassName}
            >
              <div ref={modalContentRef}>{children}</div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
