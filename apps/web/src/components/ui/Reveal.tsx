'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '@/lib/motion';

export type RevealVariant = 'translate' | 'clip' | 'blur' | 'chars';

interface RevealProps {
  children: React.ReactNode;
  variant?: RevealVariant;
  /** Atraso em milissegundos (default: 0). */
  delay?: number;
  /** Anima imediatamente ao montar, sem depender do ScrollTrigger da janela. */
  immediate?: boolean;
  className?: string;
  as?: 'div' | 'span' | 'section' | 'h1' | 'h2' | 'h3' | 'p';
}

/**
 * Componente unificado <Reveal> movido 100% pelo GSAP ScrollTrigger (once: true).
 * Suporta as 4 variantes editoriais (translate, clip, blur, chars) e respeita
 * prefers-reduced-motion: reduce sem ocultar conteúdo.
 */
export function Reveal({
  children,
  variant = 'translate',
  delay = 0,
  immediate = false,
  className = '',
  as: Tag = 'div',
}: RevealProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = containerRef.current;
    if (!root || typeof window.matchMedia !== 'function' || prefersReducedMotion()) return;

    gsap.registerPlugin(ScrollTrigger);
    const delaySeconds = Math.max(0, delay) / 1000;
    const insideModal = Boolean(root.closest('[data-lenis-prevent], [role="dialog"]'));
    const useScrollTrigger = !immediate && !insideModal;

    const triggerConfig = (start: string) =>
      useScrollTrigger
        ? {
            scrollTrigger: {
              trigger: root,
              start,
              once: true,
              fastScrollEnd: true,
              invalidateOnRefresh: true,
            },
          }
        : {};

    const ctx = gsap.context(() => {
      if (variant === 'clip') {
        const target = innerRef.current ?? root;
        gsap.fromTo(
          target,
          { yPercent: 105 },
          {
            yPercent: 0,
            duration: 1.0,
            delay: delaySeconds,
            ease: 'power3.out',
            clearProps: 'transform',
            ...triggerConfig('top 88%'),
          }
        );
        return;
      }

      if (variant === 'blur') {
        gsap.fromTo(
          root,
          { opacity: 0, scale: 1.06, filter: 'blur(10px)' },
          {
            opacity: 1,
            scale: 1,
            filter: 'blur(0px)',
            duration: 1.0,
            delay: delaySeconds,
            ease: 'power3.out',
            clearProps: 'transform,filter,opacity',
            ...triggerConfig('top 88%'),
          }
        );
        return;
      }

      if (variant === 'chars') {
        const charEls = root.querySelectorAll<HTMLElement>('[data-reveal-char]');
        if (charEls.length > 0) {
          gsap.fromTo(
            charEls,
            { yPercent: 110, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: 0.7,
              delay: delaySeconds,
              stagger: 0.025,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              ...triggerConfig('top 90%'),
            }
          );
          return;
        }
      }

      gsap.fromTo(
        root,
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          delay: delaySeconds,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          ...triggerConfig('top 90%'),
        }
      );
    }, root);

    return () => ctx.revert();
  }, [delay, immediate, variant]);

  const setContainerRef = (node: HTMLElement | null) => {
    containerRef.current = node;
  };

  if (variant === 'clip') {
    return (
      <Tag ref={setContainerRef} className={`overflow-hidden ${className}`.trim()}>
        <div ref={innerRef} className="will-change-transform">
          {children}
        </div>
      </Tag>
    );
  }

  if (variant === 'chars' && typeof children === 'string') {
    const words = children.split(' ');
    return (
      <Tag ref={setContainerRef} className={className}>
        <span className="sr-only">{children}</span>
        <span aria-hidden="true" className="inline">
          {words.map((word, wordIdx) => (
            <React.Fragment key={`w-${wordIdx}`}>
              <span className="inline-block whitespace-nowrap">
                {Array.from(word).map((char, charIdx) => (
                  <span
                    key={`c-${wordIdx}-${charIdx}`}
                    className="inline-block overflow-hidden align-bottom"
                  >
                    <span data-reveal-char className="inline-block">
                      {char}
                    </span>
                  </span>
                ))}
              </span>
              {wordIdx < words.length - 1 ? ' ' : null}
            </React.Fragment>
          ))}
        </span>
      </Tag>
    );
  }

  return (
    <Tag ref={setContainerRef} className={className}>
      {children}
    </Tag>
  );
}
