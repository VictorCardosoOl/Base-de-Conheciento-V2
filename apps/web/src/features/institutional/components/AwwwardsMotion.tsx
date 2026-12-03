/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useMemo } from 'react';
import gsap from 'gsap';
import { motion } from 'motion/react';
import { calculateMagneticPull, tokenizeSplitText } from '../utils/sstCalculations';

export const EASE_AWWWARDS: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface SplitTextRevealProps {
  text: string;
  highlightText?: string;
  className?: string;
  highlightClassName?: string;
  as?: 'h1' | 'h2' | 'h3' | 'span';
  delay?: number;
  charStagger?: number;
}

/**
 * Editorial Word-Level Reveal:
 * Animates each word smoothly on scroll/view with a clean vertical rise,
 * avoiding heavy character-by-character DOM span soup while preserving natural kerning.
 */
export const SplitTextReveal: React.FC<SplitTextRevealProps> = ({
  text,
  highlightText,
  className = '',
  highlightClassName = 'italic font-normal',
  as: Tag = 'h2',
  delay = 0,
}) => {
  const wordTokens = useMemo(
    () => tokenizeSplitText(text, highlightText),
    [text, highlightText]
  );

  const fullAccessibleText = highlightText ? `${text} ${highlightText}` : text;

  return (
    <Tag aria-label={fullAccessibleText} className={className}>
      <span aria-hidden="true" className="inline">
        {wordTokens.map((wordObj, wIdx) => (
          <React.Fragment key={`word-${wIdx}`}>
            <motion.span
              data-split-word={wordObj.word}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-8%' }}
              transition={{
                duration: 0.55,
                delay: delay + wIdx * 0.035,
                ease: EASE_AWWWARDS,
              }}
              className={`inline-block whitespace-nowrap ${
                wordObj.isHighlight
                  ? `${highlightClassName} text-[var(--accent-editorial)]`
                  : ''
              }`}
            >
              {wordObj.word}
            </motion.span>
            {wIdx < wordTokens.length - 1 && ' '}
          </React.Fragment>
        ))}
      </span>
    </Tag>
  );
};

interface MagneticProps {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}

export const MagneticWrapper: React.FC<MagneticProps> = ({
  children,
  strength = 0.14,
  className = 'inline-block',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const quickXRef = useRef<gsap.QuickToFunc | null>(null);
  const quickYRef = useRef<gsap.QuickToFunc | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    quickXRef.current = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' });
    quickYRef.current = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' });
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const pull = calculateMagneticPull(e.clientX, e.clientY, centerX, centerY, strength);
    quickXRef.current?.(pull.x);
    quickYRef.current?.(pull.y);
  };

  const handleMouseLeave = () => {
    quickXRef.current?.(0);
    quickYRef.current?.(0);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`${className} will-change-transform`}
    >
      {children}
    </div>
  );
};
