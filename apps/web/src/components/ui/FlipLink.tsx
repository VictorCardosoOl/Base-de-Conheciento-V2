'use client';

import React from 'react';

interface FlipLinkProps {
  children: string;
  className?: string;
}

/**
 * Flip tipográfico letra por letra via compositor GPU (CSS puro):
 * - DOM idêntico entre SSR e cliente (zero mismatch de hidratação)
 * - Zero overhead de Framer Motion por caractere
 * - Desativado automaticamente sob prefers-reduced-motion: reduce
 */
export function FlipLink({ children, className = '' }: FlipLinkProps) {
  const chars = Array.from(children);

  return (
    <span className={`flip-link relative inline-flex items-center ${className}`.trim()}>
      <span className="sr-only">{children}</span>
      <span aria-hidden="true" className="inline-flex">
        {chars.map((char, index) => {
          const glyph = char === ' ' ? '\u00A0' : char;
          const delay = `${index * 25}ms`;

          return (
            <span
              key={`flip-${index}-${char}`}
              className="relative inline-block overflow-hidden leading-[1.15]"
            >
              <span className="flip-link__top inline-block" style={{ transitionDelay: delay }}>
                {glyph}
              </span>
              <span
                className="flip-link__bottom absolute inset-0 inline-block font-semibold"
                style={{ transitionDelay: delay }}
              >
                {glyph}
              </span>
            </span>
          );
        })}
      </span>
    </span>
  );
}
