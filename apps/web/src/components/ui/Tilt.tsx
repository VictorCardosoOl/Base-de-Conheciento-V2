'use client';

import React, { useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'motion/react';
import { SPRING_TILT, useIsMobilePointer, usePrefersReducedMotion } from '@/lib/motion';

export interface TiltProps {
  children: React.ReactNode;
  maxAngle?: number;
  className?: string;
  withSheen?: boolean;
}

/**
 * Card 3D com inclinação suavizada por mola (perspective: 1000) e reflexo especular diagonal.
 * Não usa transition-transform CSS para não competir com o useSpring de rotação 3D.
 */
export function Tilt({
  children,
  maxAngle = 8,
  className = '',
  withSheen = true,
}: TiltProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const isMobile = useIsMobilePointer();
  const normX = useMotionValue(0);
  const normY = useMotionValue(0);

  const springX = useSpring(normX, SPRING_TILT);
  const springY = useSpring(normY, SPRING_TILT);

  const rotateX = useTransform(springY, [-0.5, 0.5], [maxAngle, -maxAngle]);
  const rotateY = useTransform(springX, [-0.5, 0.5], [-maxAngle, maxAngle]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || isMobile) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / (rect.width || 1) - 0.5;
    const py = (e.clientY - rect.top) / (rect.height || 1) - 0.5;
    normX.set(px);
    normY.set(py);
  };

  const handleMouseLeave = () => {
    normX.set(0);
    normY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      style={
        reduced || isMobile
          ? undefined
          : {
              perspective: 1000,
              rotateX,
              rotateY,
              transformStyle: 'preserve-3d',
            }
      }
      whileHover={reduced ? undefined : { y: -6 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`group relative transition-shadow duration-500 hover:shadow-[0_20px_40px_-12px_rgba(0,0,0,0.1)] ${className}`.trim()}
    >
      {withSheen && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-tr from-white/0 via-white/60 to-white/0 mix-blend-soft-light opacity-0 group-hover:opacity-100 transition-opacity duration-700 z-20"
        />
      )}
      {children}
    </motion.div>
  );
}
