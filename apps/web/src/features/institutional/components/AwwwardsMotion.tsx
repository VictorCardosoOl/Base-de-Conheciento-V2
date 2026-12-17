'use client';

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { tokenizeSplitText } from '../utils/sstCalculations';
import { EASE_EDITORIAL, usePrefersReducedMotion } from '@/lib/motion';
import { Magnetic } from '@/components/ui/Magnetic';

export const EASE_AWWWARDS = EASE_EDITORIAL;

interface SplitTextRevealProps {
  id?: string;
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
 * Um único observador de viewport orquestra o escalonamento das palavras,
 * eliminando múltiplos IntersectionObservers por título e evitando engasgos.
 */
export const SplitTextReveal: React.FC<SplitTextRevealProps> = ({
  id,
  text,
  highlightText,
  className = '',
  highlightClassName = 'italic font-medium',
  as: Tag = 'h2',
  delay = 0,
}) => {
  const reduced = usePrefersReducedMotion();
  const wordTokens = useMemo(
    () => tokenizeSplitText(text, highlightText),
    [text, highlightText]
  );

  const fullAccessibleText = highlightText ? `${text} ${highlightText}` : text;

  return (
    <Tag id={id} aria-label={fullAccessibleText} className={className}>
      <motion.span
        aria-hidden="true"
        className="inline"
        initial={reduced ? 'visible' : 'hidden'}
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        variants={{
          hidden: {},
          visible: {
            transition: {
              delayChildren: delay,
              staggerChildren: 0.035,
            },
          },
        }}
      >
        {wordTokens.map((wordObj, wIdx) => (
          <React.Fragment key={`word-${wIdx}`}>
            <span className="inline-block overflow-hidden align-bottom py-[0.06em] -my-[0.06em] pr-[0.06em] -mr-[0.06em]">
              <motion.span
                data-split-word={wordObj.word}
                variants={{
                  hidden: { opacity: 0, y: '100%' },
                  visible: {
                    opacity: 1,
                    y: '0%',
                    transition: {
                      duration: 0.5,
                      ease: EASE_EDITORIAL,
                    },
                  },
                }}
                className={`inline-block whitespace-nowrap ${
                  wordObj.isHighlight
                    ? `${highlightClassName} text-[var(--accent-editorial)]`
                    : ''
                }`}
              >
                {wordObj.word}
              </motion.span>
            </span>
            {wIdx < wordTokens.length - 1 && ' '}
          </React.Fragment>
        ))}
      </motion.span>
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
  strength = 0.25,
  className = 'inline-block',
}) => {
  return (
    <Magnetic strength={strength} className={className}>
      {children}
    </Magnetic>
  );
};
