'use client';
import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Bookmark, BookmarkCheck, Clock } from 'lucide-react';
import type { FAQItem } from '@/features/articles/types';
import { readingMinutes } from '@/features/articles/article-meta';
import { prefetchArticleContent } from '@/features/articles/use-article-content';
import { useReadingQueue } from '@/features/reading/use-reading-queue';
import { Tilt } from '@/components/ui/Tilt';
import { prefersReducedMotion } from '@/lib/motion';

interface CardItemProps {
  item: FAQItem;
  /** Chamado ao abrir o artigo (além da navegação do link). */
  onClick?: () => void;
  /** Abertura instantânea em memória sem roundtrip de rede quando disponível. */
  onSelectArticle?: (item: FAQItem) => void;
  isInQueue: boolean;
  onToggleQueue: (e?: React.MouseEvent) => void;
  index?: number;
}

export const CardItem: React.FC<CardItemProps> = ({
  item,
  onClick,
  onSelectArticle,
  isInQueue,
  onToggleQueue,
  index = 0,
}) => {
  const minutes = item.estimatedReadingMinutes ?? readingMinutes(item.searchText);
  const visibleTags = (item.tags ?? []).slice(0, 2);

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      onSelectArticle &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.shiftKey &&
      !e.altKey &&
      e.button === 0
    ) {
      e.preventDefault();
      onSelectArticle(item);
    }
    onClick?.();
  };

  return (
    <Tilt maxAngle={5} withSheen className="h-full rounded-2xl">
      <article
        style={{ '--enter-index': index } as React.CSSProperties}
        className="group relative flex h-full flex-col justify-between gap-5 overflow-hidden rounded-2xl bg-white/95 border border-[rgba(11,11,12,0.08)] shadow-[0_1px_2px_rgba(11,11,12,0.03),0_12px_32px_-20px_rgba(11,11,12,0.16)] p-6 sm:p-7 transition-[border-color,box-shadow,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-white hover:border-[#1C4E46]/30 hover:shadow-[0_22px_44px_-18px_rgba(19,46,41,0.18)] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-[#1C4E46]"
      >
        {/* Linha editorial superior que desliza no hover */}
        <span
          aria-hidden="true"
          style={{ background: 'var(--gradient-signature)' }}
          className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] z-10"
        />

        <div className="flex flex-col gap-4">
          {/* Cabeçalho do Card: Módulo em Cápsula, Data e Marcador */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-[0.12em] font-semibold text-[#132E29] bg-[#F2F1EC] border border-[rgba(11,11,12,0.08)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1C4E46]" aria-hidden="true" />
                {item.category}
              </span>
              <span className="text-[11px] font-mono text-[var(--text-muted)] tabular-nums truncate">
                {item.lastReviewed || item.date}
              </span>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onToggleQueue(e);
              }}
              aria-label={
                isInQueue
                  ? `Remover "${item.question}" da lista de leitura`
                  : `Salvar "${item.question}" na lista de leitura`
              }
              aria-pressed={isInQueue}
              title={isInQueue ? 'Salvo na sua lista de leitura' : 'Salvar na sua lista de leitura'}
              className={`relative z-10 shrink-0 rounded-full p-2 transition-[opacity,background-color,color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1C4E46] focus-visible:opacity-100 [@media(hover:none)]:opacity-100 ${
                isInQueue
                  ? 'bg-[#0B0B0C] text-[#FFFFFF] shadow-xs'
                  : 'bg-[#FAF9F6] border border-[rgba(11,11,12,0.08)] text-[var(--text-muted)] hover:bg-[#EAE8E2] hover:text-[#0B0B0C] opacity-0 group-hover:opacity-100'
              }`}
            >
              {isInQueue ? (
                <BookmarkCheck size={15} aria-hidden="true" className="text-white" />
              ) : (
                <Bookmark size={15} aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Título Display Geométrico */}
          <h3 className="font-editorial text-[1.22rem] sm:text-[1.32rem] font-semibold leading-[1.2] tracking-[-0.025em] text-[#0B0B0C] group-hover:italic group-hover:text-[#1C4E46] transition-colors duration-300">
            <Link
              href={`/artigo/${item.id}`}
              scroll={false}
              prefetch={false}
              onMouseEnter={() => {
                void prefetchArticleContent(item);
              }}
              onFocus={() => {
                void prefetchArticleContent(item);
              }}
              onClick={handleLinkClick}
              className="after:absolute after:inset-0 after:rounded-[inherit] after:content-[''] focus-visible:outline-none"
            >
              {item.question}
            </Link>
          </h3>

          {/* Resumo Técnico / Síntese */}
          <p className="line-clamp-3 text-[13.5px] leading-relaxed text-[var(--text-secondary)] font-normal">
            {item.answer}
          </p>

          {visibleTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {visibleTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10.5px] font-mono text-[var(--text-muted)] bg-[#FAF9F6] border border-[rgba(11,11,12,0.07)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Rodapé do Card com Ação de Acesso em Cápsula */}
        <div className="pt-4 border-t border-[rgba(11,11,12,0.08)] flex items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2">
            {minutes ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[rgba(11,11,12,0.08)] text-[11px] font-mono text-[var(--text-muted)] tabular-nums">
                <Clock size={11} aria-hidden="true" />
                <span>{minutes} min</span>
              </span>
            ) : null}
          </div>

          <span
            aria-hidden="true"
            className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)] group-hover:text-[#1C4E46] transition-colors duration-300"
          >
            <span className="text-xs">Ler dossiê</span>
            <span className="w-8 h-8 rounded-full border border-[rgba(11,11,12,0.10)] bg-[#FAF9F6] group-hover:bg-[#0B0B0C] group-hover:text-white group-hover:border-[#0B0B0C] inline-flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
              <ArrowUpRight
                size={14}
                className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </span>
          </span>
        </div>
      </article>
    </Tilt>
  );
};

export const ArticleGrid = ({
  items,
  onModalStateChange,
  onSelectArticle,
}: {
  items: FAQItem[];
  onModalStateChange?: (isOpen: boolean) => void;
  onSelectArticle?: (item: FAQItem) => void;
}) => {
  const { queue, toggleQueue } = useReadingQueue();
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof window.matchMedia !== 'function' || prefersReducedMotion()) return;

    gsap.registerPlugin(ScrollTrigger);
    const cards = list.querySelectorAll<HTMLElement>('[data-article-card]');
    if (!cards.length) return;

    const ctx = gsap.context(() => {
      ScrollTrigger.batch(cards, {
        start: 'top 92%',
        once: true,
        fastScrollEnd: true,
        onEnter: (batch) => {
          gsap.fromTo(
            batch,
            { opacity: 0, y: 24 },
            {
              opacity: 1,
              y: 0,
              duration: 0.65,
              stagger: 0.045,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        },
      });
    }, list);

    return () => ctx.revert();
  }, [items.length]);

  return (
    <div className="relative">
      <ul ref={listRef} className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:gap-6 2xl:grid-cols-3" role="list">
        {items.map((item, idx) => (
          <li
            key={item.id}
            data-article-card
            className="h-full"
          >
            <CardItem
              item={item}
              index={idx}
              onClick={() => onModalStateChange?.(true)}
              onSelectArticle={onSelectArticle}
              isInQueue={queue.includes(item.id)}
              onToggleQueue={() => toggleQueue(item.id)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
};
