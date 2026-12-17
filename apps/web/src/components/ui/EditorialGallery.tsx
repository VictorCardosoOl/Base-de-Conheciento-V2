'use client';

import React, { useState } from 'react';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { SPRING_GALLERY, usePrefersReducedMotion } from '@/lib/motion';

export interface EditorialGallerySlide {
  id: string;
  src: string;
  alt: string;
  code: string;
  title: string;
  caption: string;
}

interface EditorialGalleryProps {
  slides: readonly EditorialGallerySlide[];
  className?: string;
}

/**
 * Galeria Interativa Editorial:
 * - Transição direcional com escala (1.05 -> 1 -> 0.95) e blur
 * - Suporte a arraste horizontal (drag="x" + swipePower)
 * - Setas laterais em group-hover + miniaturas com grayscale/cor
 */
export function EditorialGallery({ slides, className = '' }: EditorialGalleryProps) {
  const [[currentIndex, direction], setPage] = useState<[number, number]>([0, 0]);
  const reduced = usePrefersReducedMotion();

  if (!slides.length) return null;

  const activeSlide = slides[currentIndex];

  const paginate = (newDirection: number) => {
    setPage(([prev]) => {
      const next = (prev + newDirection + slides.length) % slides.length;
      return [next, newDirection];
    });
  };

  const goTo = (index: number) => {
    setPage(([prev]) => [index, index >= prev ? 1 : -1]);
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const swipePower = Math.abs(info.offset.x) * info.velocity.x;
    if (swipePower < -10000 || info.offset.x < -60) {
      paginate(1);
    } else if (swipePower > 10000 || info.offset.x > 60) {
      paginate(-1);
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Galeria técnica da Base de Conhecimento SST"
      data-testid="editorial-gallery"
      className={`space-y-4 ${className}`.trim()}
    >
      <div className="group relative aspect-[16/9] sm:aspect-[21/9] w-full overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[#0B0F14]">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={activeSlide.id}
            custom={direction}
            variants={{
              enter: (dir: number) =>
                reduced
                  ? { opacity: 0 }
                  : {
                      x: dir >= 0 ? 50 : -50,
                      opacity: 0,
                      scale: 1.05,
                      filter: 'blur(4px)',
                    },
              center: {
                x: 0,
                opacity: 1,
                scale: 1,
                filter: 'blur(0px)',
              },
              exit: (dir: number) =>
                reduced
                  ? { opacity: 0 }
                  : {
                      x: dir >= 0 ? -50 : 50,
                      opacity: 0,
                      scale: 0.95,
                      filter: 'blur(4px)',
                    },
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              x: SPRING_GALLERY,
              opacity: { duration: 0.35 },
              scale: { duration: 0.45 },
              filter: { duration: 0.35 },
            }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            className="absolute inset-0 cursor-grab active:cursor-grabbing"
          >
            <figure className="relative m-0 w-full h-full">
              <img
                src={activeSlide.src}
                alt={`Base SST — ${activeSlide.title}: ${activeSlide.caption}`}
                draggable={false}
                className="w-full h-full object-cover select-none editorial-media-zoom"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080C11]/85 via-[#080C11]/25 to-transparent"
              />
              <figcaption className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex flex-wrap items-end justify-between gap-3 text-white">
                <div className="space-y-1 max-w-xl">
                  <span className="inline-block text-[10px] font-mono uppercase tracking-[0.2em] text-[#D9A44E]">
                    {activeSlide.code}
                  </span>
                  <div className="font-editorial text-lg sm:text-2xl font-normal leading-tight">
                    {activeSlide.title}
                  </div>
                  <p className="text-xs text-white/80 leading-relaxed">{activeSlide.caption}</p>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-white/70">
                  {String(currentIndex + 1).padStart(2, '0')} /{' '}
                  {String(slides.length).padStart(2, '0')}
                </span>
              </figcaption>
            </figure>
          </motion.div>
        </AnimatePresence>

        {/* Setas laterais reveladas no group-hover */}
        <button
          type="button"
          onClick={() => paginate(-1)}
          aria-label="Lâmina anterior"
          className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:scale-110 transition-all duration-300 cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => paginate(1)}
          aria-label="Próxima lâmina"
          className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 hover:scale-110 transition-all duration-300 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Miniaturas com grayscale -> cor */}
      <div className="grid grid-cols-3 gap-3" role="tablist" aria-label="Selecionar lâmina técnica">
        {slides.map((slide, idx) => {
          const isActive = idx === currentIndex;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => goTo(idx)}
              className={`group/thumb relative aspect-[16/7] overflow-hidden rounded-lg border transition-all duration-300 cursor-pointer ${
                isActive
                  ? 'ring-2 ring-[var(--accent-editorial)] border-transparent scale-[1.01] opacity-100 grayscale-0'
                  : 'border-[var(--border-hairline)] grayscale opacity-40 hover:opacity-90 hover:grayscale-0 hover:scale-[1.02]'
              }`}
            >
              <img
                src={slide.src}
                alt=""
                aria-hidden="true"
                draggable={false}
                className="w-full h-full object-cover"
              />
              <span className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 text-[10px] font-mono text-white bg-gradient-to-t from-black/80 to-transparent text-left truncate">
                {slide.code} &middot; {slide.title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
