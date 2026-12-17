'use client';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Search, X, SlidersHorizontal, BookOpen, Clock, ArrowUpRight, Plus } from 'lucide-react';
import { ArticleGrid } from './ArticleGrid';
import { ArticleModal } from './ArticleModal';
import { FAQ_DATA } from '@/features/articles/catalog';
import { articleTime as timeOf, readingMinutes } from '@/features/articles/article-meta';
import { canUserManageArticle } from '@/features/articles/db-article-mapper';
import { prefetchArticleContent } from '@/features/articles/use-article-content';
import { IntroHero } from './IntroHero';
import { Category, type FAQItem } from '@/features/articles/types';
import { useSearch } from '@/features/search/use-search';
import { Button, ButtonLink } from '@/components/ui/Button';
import { ArchivalSectionDivider } from '@/components/ui/ArchivalMarkers';
import { EmptyState } from '@/components/ui/StateMessage';
import { Reveal } from '@/components/ui/Reveal';
import { Tilt } from '@/components/ui/Tilt';
import { Magnetic } from '@/components/ui/Magnetic';
import { prefersReducedMotion } from '@/lib/motion';

const SEARCH_KEYS = ['question', 'tags', 'answer', 'category', 'searchText'];
const SEARCH_OPTIONS = { keys: SEARCH_KEYS, threshold: 0.4 };

type Sort = 'relevance' | 'recent' | 'az';

function useSafeSearchParams() {
  try {
    return useSearchParams();
  } catch {
    return null;
  }
}

function useSafeRouter() {
  try {
    return useRouter();
  } catch {
    return null;
  }
}

/**
 * Catálogo e Acervo Técnico: busca instantânea em cápsula harmonizada ao PillNav,
 * ordenação analítica, cards editoriais elevados e abertura imediata (0ms) de dossiês.
 */
export function HomeGrid({
  categoryParam,
  initialArticles,
  canManage = false,
  userRole,
  userCompanyId = null,
}: {
  categoryParam: string | null;
  initialArticles?: FAQItem[];
  canManage?: boolean;
  userRole?: string;
  userCompanyId?: string | null;
}) {
  const router = useSafeRouter();
  const searchParams = useSafeSearchParams();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('relevance');
  const [activeArticle, setActiveArticle] = useState<FAQItem | null>(null);
  const [deletedIds, setDeletedIds] = useState<string[]>([]);

  const catalog = useMemo(() => {
    const base = initialArticles && initialArticles.length > 0 ? initialArticles : FAQ_DATA;
    if (deletedIds.length === 0) return base;
    const removed = new Set(deletedIds);
    return base.filter((item) => !removed.has(item.id));
  }, [initialArticles, deletedIds]);

  const recent = useMemo(
    () =>
      [...catalog]
        .filter((item) => item.category !== 'Sobre')
        .sort((a, b) => timeOf(b) - timeOf(a))
        .slice(0, 3),
    [catalog]
  );

  // Reatividade a query parameters no cliente
  const urlCategory = searchParams?.get('category');
  const activeCategory =
    urlCategory !== undefined && urlCategory !== null
      ? (urlCategory || null)
      : categoryParam;

  const inModule = useMemo(
    () => (activeCategory ? catalog.filter((a) => a.category === activeCategory) : catalog),
    [catalog, activeCategory]
  );

  const found = useSearch(inModule, query, SEARCH_OPTIONS);

  const articles = useMemo(() => {
    if (sort === 'recent') return [...found].sort((a, b) => timeOf(b) - timeOf(a));
    if (sort === 'az') return [...found].sort((a, b) => a.question.localeCompare(b.question, 'pt-BR'));
    return found;
  }, [found, sort]);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' ||
      prefersReducedMotion()
    ) {
      return;
    }
    gsap.registerPlugin(ScrollTrigger);
    const rafId = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [activeCategory, articles.length]);

  const handleOpenArticle = useCallback((item: FAQItem) => {
    void prefetchArticleContent(item);
    setActiveArticle(item);
  }, []);

  const handleOpenById = useCallback(
    (articleId: string) => {
      const target = catalog.find((item) => item.id === articleId);
      if (target) {
        void prefetchArticleContent(target);
        setActiveArticle(target);
      } else {
        router?.push(`/artigo/${encodeURIComponent(articleId)}`, { scroll: false });
      }
    },
    [catalog, router]
  );

  const handleDeletedArticle = useCallback((articleId: string) => {
    setDeletedIds((prev) => (prev.includes(articleId) ? prev : [...prev, articleId]));
    setActiveArticle(null);
  }, []);

  if (activeCategory === Category.SOBRE) {
    return (
      <div className="w-full flex flex-col items-center justify-center">
        <IntroHero />
      </div>
    );
  }

  const filtering = query.trim().length > 0;
  const countLabel = `${articles.length} ${articles.length === 1 ? 'artigo' : 'artigos'}${
    activeCategory ? ` em ${activeCategory}` : ''
  }${filtering ? ` para "${query.trim()}"` : ''}`;

  const handleSelectModule = (cat: string | null) => {
    if (cat) {
      router?.push(`/artigos?category=${encodeURIComponent(cat)}`, { scroll: false });
    } else {
      router?.push('/artigos', { scroll: false });
    }
  };

  const activeCanManage = activeArticle
    ? canManage && canUserManageArticle(userRole, userCompanyId, activeArticle.companyId)
    : false;

  return (
    <div className="space-y-10 w-full max-w-[1720px] mx-auto pb-16">
      {/* Cabeçalho Editorial */}
      <header className="space-y-6 border-b border-[var(--border-hairline)] pb-8">
        <ArchivalSectionDivider index="01" label="ACERVO TÉCNICO SST & ESOCIAL" />
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-3 max-w-4xl">
            <div className="flex items-center gap-2 text-xs font-mono text-[#1C4E46] tracking-wider">
              <BookOpen size={14} className="shrink-0" aria-hidden="true" />
              <span>Saúde e Segurança do Trabalho &amp; eSocial</span>
            </div>

            <Reveal variant="clip">
              <h1 className="font-editorial text-[clamp(2.25rem,1.4rem+3.2vw,3.75rem)] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--text-main)]">
                Base de <span className="italic font-semibold text-[#1C4E46]">Conhecimento</span>
              </h1>
            </Reveal>

            <p className="text-text-muted text-sm sm:text-base leading-relaxed" aria-live="polite">
              {countLabel}
            </p>
          </div>
          {canManage && (
            <Magnetic strength={0.2}>
              <ButtonLink href="/admin/editor" size="sm" variant="primary" className="self-start sm:self-end shrink-0">
                <Plus size={15} aria-hidden="true" /> Novo artigo
              </ButtonLink>
            </Magnetic>
          )}
        </div>

        {/* Barra de Busca e Ordenação em cápsula harmonizada com o PillNav */}
        <Reveal variant="translate" delay={80}>
          <div className="flex flex-col sm:flex-row gap-3 pt-2" role="search">
            <div className="group relative flex-1">
              <span className="sr-only">Filtrar artigos{activeCategory ? ` de ${activeCategory}` : ''}</span>
              <Search
                size={17}
                aria-hidden="true"
                className="pointer-events-none absolute left-4.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--accent-editorial)] transition-colors duration-300"
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={
                  activeCategory
                    ? `Buscar dentro do módulo ${activeCategory}...`
                    : 'Buscar por norma, agente, evento eSocial, CID ou palavra-chave...'
                }
                className="w-full h-12 pl-12 pr-12 rounded-full text-sm bg-white/95 text-[var(--text-main)] border border-[rgba(15,23,42,0.10)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_20px_-10px_rgba(15,23,42,0.16)] focus:border-[#1C4E46] focus:ring-2 focus:ring-[#1C4E46]/15 focus:outline-none transition-all [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpar termo de busca"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[#EAE8E2] transition-colors cursor-pointer"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label className="flex items-center gap-2 h-12 px-5 rounded-full border border-[rgba(15,23,42,0.10)] bg-white/95 text-xs font-mono text-[var(--text-secondary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_20px_-10px_rgba(15,23,42,0.14)]">
                <SlidersHorizontal size={14} className="text-[var(--text-muted)]" aria-hidden="true" />
                <span>Ordem:</span>
                <select
                  className="bg-transparent text-[var(--text-main)] font-sans font-medium text-xs focus:outline-none cursor-pointer"
                  value={sort}
                  onChange={(event) => setSort(event.target.value as Sort)}
                >
                  <option value="relevance">{filtering ? 'Relevância da busca' : 'Destaque curricular'}</option>
                  <option value="recent">Mais recentes primeiro</option>
                  <option value="az">Alfabética (A-Z)</option>
                </select>
              </label>

              {activeCategory && (
                <Magnetic strength={0.2}>
                  <button
                    type="button"
                    onClick={() => handleSelectModule(null)}
                    className="h-12 px-5 rounded-full text-xs font-medium bg-white/95 text-[#0B0B0C] border border-[rgba(15,23,42,0.12)] hover:bg-[#EAE8E2] hover:border-[rgba(11,11,12,0.25)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_-4px_rgba(15,23,42,0.12)] transition-all duration-300 hover:-translate-y-0.5 active:scale-95 inline-flex items-center gap-1.5 cursor-pointer"
                    title="Limpar filtro de módulo"
                  >
                    <X size={14} />
                    <span>Ver todos</span>
                  </button>
                </Magnetic>
              )}
            </div>
          </div>
        </Reveal>
      </header>

      {/* Seção de Atualizados Recentemente (Aparece apenas sem busca e no acervo geral) */}
      {!activeCategory && !filtering && recent.length > 0 && (
        <section aria-labelledby="secao-recentes" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="secao-recentes" className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)]">
              Publicações &amp; Revisões Técnicas Recentes
            </h2>
            <span className="text-xs font-mono text-[var(--text-muted)]">Validação pericial</span>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {recent.map((item, index) => {
              const minutes = item.estimatedReadingMinutes ?? readingMinutes(item.searchText);
              return (
                <Reveal key={item.id} variant="translate" delay={index * 70} className="h-full">
                  <Tilt maxAngle={5} withSheen className="h-full rounded-2xl">
                    <article
                      className="group relative h-full overflow-hidden rounded-2xl bg-white/95 border border-[rgba(11,11,12,0.08)] shadow-[0_1px_2px_rgba(11,11,12,0.03),0_12px_32px_-20px_rgba(11,11,12,0.16)] p-6 flex flex-col justify-between gap-4 transition-[border-color,box-shadow,background-color] duration-300 hover:bg-white hover:border-[#1C4E46]/30 hover:shadow-[0_22px_44px_-18px_rgba(19,46,41,0.18)]"
                    >
                      <span
                        aria-hidden="true"
                        style={{ background: 'var(--gradient-signature)' }}
                        className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      />
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--text-muted)]">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#F2F1EC] font-semibold text-[var(--accent-editorial)]">
                            {String(index + 1).padStart(2, '0')} · {item.category}
                          </span>
                          <span className="tabular-nums">{item.lastReviewed || item.date}</span>
                        </div>

                        <h3 className="font-editorial text-lg leading-snug font-semibold text-[var(--text-main)] group-hover:italic group-hover:text-[var(--accent-editorial)] transition-colors duration-300 line-clamp-2">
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
                            onClick={(e) => {
                              if (
                                !e.metaKey &&
                                !e.ctrlKey &&
                                !e.shiftKey &&
                                !e.altKey &&
                                e.button === 0
                              ) {
                                e.preventDefault();
                                handleOpenArticle(item);
                              }
                            }}
                            className="after:absolute after:inset-0 focus-visible:outline-none"
                          >
                            {item.question}
                          </Link>
                        </h3>

                        <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                          {item.answer}
                        </p>
                      </div>

                      <div className="pt-3.5 border-t border-[rgba(11,11,12,0.08)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                        {minutes ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF9F6] border border-[rgba(11,11,12,0.08)] font-mono text-[11px]">
                            <Clock size={11} />
                            <span>{minutes} min</span>
                          </span>
                        ) : <span />}
                        <span className="inline-flex items-center gap-2 text-[var(--text-main)] font-medium group-hover:text-[var(--accent-editorial)] transition-colors">
                          <span>Ler dossiê</span>
                          <span className="w-7 h-7 rounded-full border border-[rgba(11,11,12,0.10)] bg-[#FAF9F6] group-hover:bg-[#0B0B0C] group-hover:text-white group-hover:border-[#0B0B0C] inline-flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                            <ArrowUpRight size={13} className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                          </span>
                        </span>
                      </div>
                    </article>
                  </Tilt>
                </Reveal>
              );
            })}
          </div>
        </section>
      )}

      {/* Grid Principal dos Artigos */}
      <section aria-label="Lista de artigos técnicos">
        {articles.length ? (
          <ArticleGrid
            key={activeCategory ?? 'todos'}
            items={articles}
            onSelectArticle={handleOpenArticle}
          />
        ) : filtering ? (
          <EmptyState
            className="glass-card my-12"
            icon={<Search size={22} aria-hidden="true" />}
            title={`Nenhum dossiê encontrado para "${query.trim()}"`}
            action={
              <div className="flex gap-2">
                <Button size="sm" onClick={() => setQuery('')}>
                  <X size={14} aria-hidden="true" /> Limpar busca
                </Button>
                {activeCategory && (
                  <Button size="sm" variant="ghost" onClick={() => handleSelectModule(null)}>
                    Buscar em todos os módulos
                  </Button>
                )}
              </div>
            }
          >
            Tente buscar por termos técnicos alternativos (ex.: PGR, S-2240, insalubridade, ruído) ou limpe o filtro do módulo.
          </EmptyState>
        ) : (
          <EmptyState
            className="glass-card my-12"
            title="Nenhum artigo neste módulo ainda."
          >
            Este caderno técnico está sendo atualizado conforme as diretrizes do Ministério do Trabalho.
          </EmptyState>
        )}
      </section>

      <ArticleModal
        isOpen={Boolean(activeArticle)}
        onClose={() => setActiveArticle(null)}
        item={activeArticle}
        canManage={activeCanManage}
        onSelectArticleById={handleOpenById}
        onDeleted={handleDeletedArticle}
      />
    </div>
  );
}
