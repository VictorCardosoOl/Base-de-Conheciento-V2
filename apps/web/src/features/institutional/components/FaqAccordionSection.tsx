'use client';

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useRef, useEffect } from 'react';
import gsap from 'gsap';
import {
  Plus,
  ArrowUpRight,
  ArrowRight,
  Search,
  Copy,
  Check,
  X,
  BookOpen,
} from 'lucide-react';
import {
  PREVENCE_FAQ_CATEGORIES,
  PREVENCE_FAQ_ITEMS,
  SstFaqCategory,
  filterFaqItems,
  toggleFaqAccordionItem,
  formatNormativeCitation,
} from '../utils/sstCalculations';
import { useClipboardCopy } from '../hooks/useInteractiveHooks';
import { prefersReducedMotion } from '@/lib/motion';
import { SplitTextReveal } from './AwwwardsMotion';
import { ArchivalSectionDivider } from '@/components/ui/ArchivalMarkers';
import { Reveal } from '@/components/ui/Reveal';
import { Magnetic } from '@/components/ui/Magnetic';

interface FaqAccordionSectionProps {
  onOpenCommandPalette: () => void;
  onSelectLabTab?: (tab: 'esocial' | 'gro' | 'ti' | 'juridico') => void;
}

interface AccordionRowProps {
  item: (typeof PREVENCE_FAQ_ITEMS)[number];
  isOpen: boolean;
  isCopied: boolean;
  onToggle: (id: string) => void;
  onCopyCitation: (id: string, code: string, question: string, ref: string) => void;
  onActionClick: (category: SstFaqCategory, href: string) => void;
}

/**
 * Linha de Acordeão Editorial com medição real de altura no GSAP:
 * - Abertura: 0 -> offsetHeight (0.5s, power3.out) + cascata interna
 * - Fechamento: offsetHeight -> 0 (0.45s, power3.in) + display: none
 * - Ícone + rotaciona 45deg virando × (0.35s)
 */
const AccordionRow: React.FC<AccordionRowProps> = ({
  item,
  isOpen,
  isCopied,
  onToggle,
  onCopyCitation,
  onActionClick,
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<HTMLSpanElement>(null);
  const prevOpenRef = useRef(isOpen);

  useEffect(() => {
    const panel = panelRef.current;
    const icon = iconRef.current;
    if (!panel) return;

    const wasOpen = prevOpenRef.current;
    prevOpenRef.current = isOpen;

    // Estado inicial síncrono antes de qualquer interação
    if (wasOpen === isOpen) {
      if (isOpen) {
        panel.style.display = 'block';
        panel.style.height = 'auto';
        panel.style.opacity = '1';
      } else {
        panel.style.display = 'none';
        panel.style.height = '0px';
        panel.style.opacity = '0';
      }
      if (icon) {
        icon.style.transform = isOpen ? 'rotate(45deg)' : 'rotate(0deg)';
      }
      return;
    }

    if (prefersReducedMotion()) {
      panel.style.display = isOpen ? 'block' : 'none';
      panel.style.height = isOpen ? 'auto' : '0px';
      panel.style.opacity = isOpen ? '1' : '0';
      if (icon) icon.style.transform = isOpen ? 'rotate(45deg)' : 'rotate(0deg)';
      return;
    }

    const ctx = gsap.context(() => {
      if (icon) {
        gsap.to(icon, {
          rotation: isOpen ? 45 : 0,
          duration: 0.35,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      }

      if (isOpen) {
        panel.style.display = 'block';
        panel.style.height = 'auto';
        const autoH = panel.offsetHeight;
        gsap.fromTo(
          panel,
          { height: 0, opacity: 0 },
          {
            height: autoH,
            opacity: 1,
            duration: 0.5,
            ease: 'power3.out',
            overwrite: 'auto',
            onComplete: () => {
              panel.style.height = 'auto';
            },
          }
        );

        const staggerItems = panel.querySelectorAll<HTMLElement>('[data-faq-stagger]');
        if (staggerItems.length > 0) {
          gsap.fromTo(
            staggerItems,
            { opacity: 0, y: 10, scale: 0.96 },
            {
              opacity: 1,
              y: 0,
              scale: 1,
              duration: 0.42,
              stagger: 0.04,
              delay: 0.15,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        }
      } else {
        const currentH = panel.offsetHeight;
        gsap.fromTo(
          panel,
          { height: currentH, opacity: 1 },
          {
            height: 0,
            opacity: 0,
            duration: 0.45,
            ease: 'power3.in',
            overwrite: 'auto',
            onComplete: () => {
              panel.style.display = 'none';
            },
          }
        );
      }
    }, panel);

    return () => ctx.revert();
  }, [isOpen]);

  const panelId = `${item.id}-panel`;
  const buttonId = `${item.id}-trigger`;

  return (
    <article
      data-testid={`faq-item-${item.indexCode}`}
      className={`rounded-lg transition-[border-color,background-color] duration-300 ${
        isOpen
          ? 'archival-card-precision'
          : 'border border-[var(--border-hairline)] bg-[#FFFFFF] hover:border-[var(--border)] shadow-[var(--glass-shadow)]'
      }`}
    >
      <button
        id={buttonId}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => onToggle(item.id)}
        className="w-full text-left p-5 sm:p-6 flex items-start justify-between gap-4 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-editorial)] rounded-lg cursor-pointer"
      >
        <div className="flex items-start gap-4 flex-1 min-w-0">
          {/* Coluna de numeração editorial em desktop */}
          <div
            aria-hidden="true"
            className="hidden sm:flex flex-col items-center shrink-0 w-10 pt-0.5"
          >
            <span className="font-editorial text-2xl font-light text-[var(--accent-ochre)] leading-none">
              {item.indexCode}
            </span>
            <span className="font-tabular text-[10px] uppercase tracking-[0.18em] text-[var(--text-muted)] mt-1">
              {item.roman}
            </span>
          </div>

          <div className="space-y-2 flex-1 min-w-0 pr-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-tabular text-[var(--text-muted)]">
              <span className="sm:hidden font-semibold text-[var(--accent-ochre)]">
                Parecer {item.indexCode}
              </span>
              <span aria-hidden="true" className="sm:hidden">
                ·
              </span>
              <span className="uppercase tracking-[0.14em] text-[var(--accent-editorial)] font-semibold">
                {item.categoryLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{item.normativeRef}</span>
            </div>

            <h3 className="font-editorial text-lg sm:text-xl 2xl:text-[1.4rem] font-normal text-[var(--text-primary)] group-hover:text-[var(--accent-editorial)] transition-colors leading-snug">
              {item.question}
            </h3>
          </div>
        </div>

        <span
          ref={iconRef}
          aria-hidden="true"
          className={`mt-1 w-9 h-9 shrink-0 rounded-md border flex items-center justify-center transition-colors duration-300 will-change-transform ${
            isOpen
              ? 'border-[#0B0B0C] bg-[#0B0B0C] text-[#FFFFFF]'
              : 'border-[var(--border-hairline)] bg-[#FFFFFF] text-[var(--text-secondary)] group-hover:border-[#0B0B0C] group-hover:text-[#0B0B0C]'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
        </span>
      </button>

      <div
        ref={panelRef}
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        style={{ display: isOpen ? 'block' : 'none' }}
        className="overflow-hidden"
      >
        <div className="px-5 sm:px-6 pb-5 sm:pb-6 sm:pl-[4.75rem] space-y-4">
          <div
            data-faq-stagger
            className="border-l-2 border-[var(--accent-ochre)] bg-[var(--bg-paper-warm)]/65 pl-4 pr-4 py-3.5 rounded-r-lg"
          >
            <p className="font-editorial italic text-base sm:text-lg text-[var(--text-primary)] leading-relaxed">
              &ldquo;{item.editorialPullQuote}&rdquo;
            </p>
          </div>

          <p
            data-faq-stagger
            className="text-sm sm:text-[15px] text-[var(--text-secondary)] leading-[1.8]"
          >
            {item.answer}
          </p>

          <div
            data-faq-stagger
            className="pt-4 border-t border-[var(--border-hairline)] space-y-4"
          >
            <div className="space-y-1">
              <span className="block text-[10px] font-tabular uppercase tracking-[0.18em] text-[var(--accent-editorial)] font-semibold">
                Nota técnica
              </span>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed max-w-2xl">
                {item.technicalNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() =>
                  onCopyCitation(
                    item.id,
                    item.indexCode,
                    item.question,
                    item.normativeRef
                  )
                }
                className={`inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-md border text-xs transition-all duration-200 hover:-translate-y-px active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                  isCopied
                    ? 'border-[#1C4E46] bg-[#1C4E46]/10 text-[#132E29] font-medium'
                    : 'border-[rgba(11,11,12,0.15)] bg-[#FFFFFF] text-[#0B0B0C] hover:bg-[#EAE8E2] hover:border-[rgba(11,11,12,0.25)]'
                }`}
              >
                {isCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[var(--accent-editorial)]" />
                    <span>Citação copiada</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar citação</span>
                  </>
                )}
              </button>

              <a
                href={item.actionHref}
                onClick={() => onActionClick(item.category, item.actionHref)}
                className="group/link inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-editorial)] underline underline-offset-4 shrink-0 whitespace-nowrap transition-colors"
              >
                <span>{item.actionLabel}</span>
                <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover/link:-translate-y-0.5 group-hover/link:translate-x-0.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};

export const FaqAccordionSection: React.FC<FaqAccordionSectionProps> = ({
  onOpenCommandPalette,
  onSelectLabTab,
}) => {
  const [activeCategory, setActiveCategory] = useState<SstFaqCategory>('todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openIds, setOpenIds] = useState<string[]>([PREVENCE_FAQ_ITEMS[0].id]);
  const [allowMultiple, setAllowMultiple] = useState<boolean>(false);

  const { copiedKey: copiedId, copyText } = useClipboardCopy(2500);

  const filteredItems = useMemo(
    () => filterFaqItems(activeCategory, searchQuery),
    [activeCategory, searchQuery]
  );

  const categoryCounts = useMemo(
    () =>
      PREVENCE_FAQ_CATEGORIES.reduce<Record<SstFaqCategory, number>>(
        (acc, cat) => ({
          ...acc,
          [cat.id]: filterFaqItems(cat.id).length,
        }),
        { todos: 0, esocial: 0, laudos: 0, previdenciario: 0, governanca: 0 }
      ),
    []
  );

  const allFilteredOpen =
    filteredItems.length > 0 && filteredItems.every((item) => openIds.includes(item.id));

  const handleToggleItem = (id: string) => {
    setOpenIds((prev) => toggleFaqAccordionItem(prev, id, allowMultiple));
  };

  const handleToggleAll = () => {
    if (allFilteredOpen) {
      setOpenIds([]);
    } else {
      setAllowMultiple(true);
      setOpenIds(filteredItems.map((item) => item.id));
    }
  };

  const handleCategoryChange = (category: SstFaqCategory) => {
    setActiveCategory(category);
    const nextFiltered = filterFaqItems(category, searchQuery);
    if (nextFiltered.length > 0 && !nextFiltered.some((item) => openIds.includes(item.id))) {
      setOpenIds([nextFiltered[0].id]);
    }
  };

  const handleActionClick = (itemCategory: SstFaqCategory, href: string) => {
    if (!onSelectLabTab || href !== '#laboratorio-normativo') return;
    if (itemCategory === 'esocial') onSelectLabTab('esocial');
    else if (itemCategory === 'laudos') onSelectLabTab('gro');
    else if (itemCategory === 'previdenciario') onSelectLabTab('juridico');
  };

  const handleCopyFaqCitation = (id: string, code: string, question: string, ref: string) => {
    const citation = formatNormativeCitation(`Parecer ${code}`, question, ref);
    void copyText(citation, id);
  };

  return (
    <section
      id="faq"
      aria-labelledby="faq-heading"
      data-testid="faq-accordion-section"
      className="relative border-b border-[var(--border-hairline)] bg-[var(--bg-main)] py-20 lg:py-28 2xl:py-36 overflow-x-clip"
    >
      <div className="relative z-10 w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-6 sm:px-10 lg:px-16 2xl:px-24 3xl:px-32 4xl:px-44 space-y-10">
        <ArchivalSectionDivider index="05" label="PERGUNTAS FREQUENTES" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 2xl:gap-20 items-start">
          {/* Coluna Esquerda Fixa em Desktop: Cabeçalho, Busca & Filtro por Domínio */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-6">
            <div className="space-y-3 max-w-prose">
              <span className="block text-[11px] font-tabular uppercase tracking-[0.2em] text-[var(--accent-ochre)]">
                Pareceres Técnicos · Acervo S-1.3
              </span>

              <SplitTextReveal
                id="faq-heading"
                as="h2"
                text="Perguntas"
                highlightText="frequentes."
                highlightClassName="italic font-semibold text-[#1C4E46]"
                className="font-editorial text-3xl sm:text-4xl lg:text-[2.85rem] 2xl:text-5xl font-semibold text-[var(--text-primary)] leading-[1.08] tracking-[-0.03em]"
              />

              <Reveal variant="translate" delay={80}>
                <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                  Orientações objetivas fundamentadas na legislação previdenciária, nas Normas
                  Regulamentadoras e no Manual de Orientação do eSocial (versão S-1.3).
                </p>
              </Reveal>
            </div>

            {/* Barra de Pesquisa Arquitetural (.omni-search-bar) */}
            <div className="omni-search-bar group/input relative">
              <Search className="w-4 h-4 shrink-0 text-[var(--text-muted)] group-focus-within/input:text-[var(--accent-editorial)] transition-colors pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar dúvida ou norma (ex: NR-15, S-2240, ruído)..."
                aria-label="Pesquisar perguntas frequentes"
                className="w-full min-w-0 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpar pesquisa"
                    className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-paper-warm)] transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  title="Abrir índice completo (Ctrl+K)"
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-tabular rounded-md border border-[var(--border-hairline)] bg-[var(--bg-paper-warm)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--accent-editorial)] transition-colors cursor-pointer"
                >
                  <span>Ctrl+K</span>
                </button>
              </div>
            </div>

            {/* Seletor Arquitetural por Domínio */}
            <div className="space-y-2">
              <span className="block text-[10px] font-tabular uppercase tracking-[0.2em] text-[var(--text-muted)]">
                Filtrar por domínio técnico
              </span>
              <div
                role="tablist"
                aria-label="Filtrar perguntas frequentes por domínio"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2"
              >
                {PREVENCE_FAQ_CATEGORIES.map((cat, idx) => {
                  const isActive = activeCategory === cat.id;
                  const count = categoryCounts[cat.id];
                  const indexCode = String(idx).padStart(2, '0');
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls="faq-accordion-list"
                      onClick={() => handleCategoryChange(cat.id)}
                      className={`min-h-[44px] w-full text-left px-4 py-2.5 rounded-lg border text-xs transition-all duration-200 cursor-pointer flex items-center justify-between gap-3 ${
                        isActive
                          ? 'archival-card-precision text-[#0B0B0C] font-medium'
                          : 'border-[var(--border-hairline)] bg-[#FFFFFF] text-[var(--text-secondary)] hover:text-[#0B0B0C] hover:border-[var(--border)]'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className={`font-tabular text-[11px] shrink-0 ${
                            isActive
                              ? 'text-[var(--accent-ochre)] font-semibold'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {indexCode}
                        </span>
                        <span className="truncate">{cat.label}</span>
                      </span>

                      <span
                        className={`font-tabular text-[10px] px-2 py-0.5 rounded-md shrink-0 transition-colors ${
                          isActive
                            ? 'bg-[#0B0B0C] text-[#FFFFFF] font-semibold'
                            : 'bg-[#EAE8E2] text-[var(--text-muted)]'
                        }`}
                      >
                        {String(count).padStart(2, '0')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Cartão Editorial de Acesso Rápido ao Índice Completo */}
            <div className="archival-card-precision p-5 space-y-3.5">
              <div className="border-l-2 border-[#1C4E46] pl-3.5 space-y-1">
                <div className="text-[10px] font-tabular uppercase tracking-[0.16em] text-[#1C4E46] font-semibold">
                  Índice Unificado do Acervo
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Precisa consultar procedimentos específicos além destas respostas? Pesquise em
                  todos os módulos técnicos via <strong className="font-mono text-[var(--text-primary)]">Ctrl+K</strong>.
                </p>
              </div>

              <Magnetic strength={0.22}>
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  className="group w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium bg-[#0B0B0C] text-[#FFFFFF] hover:bg-[#222226] transition-all duration-200 hover:-translate-y-px active:scale-[0.98] cursor-pointer"
                >
                  <span>Abrir índice completo (Ctrl+K)</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                </button>
              </Magnetic>
            </div>
          </div>

          {/* Coluna Direita: Diretório de Pareceres em Acordeão */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-hairline)] text-xs text-[var(--text-secondary)]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-tabular text-[11px] uppercase tracking-[0.14em] text-[var(--text-muted)]">
                  Mostrando
                </span>
                <strong className="font-tabular text-[var(--text-primary)] font-semibold">
                  {String(filteredItems.length).padStart(2, '0')}
                </strong>
                <span>{filteredItems.length === 1 ? 'parecer' : 'pareceres'}</span>
                {searchQuery && (
                  <span className="text-[var(--accent-editorial)] font-medium">
                    para &ldquo;{searchQuery}&rdquo;
                  </span>
                )}
              </div>

              {filteredItems.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleAll}
                  className="font-tabular text-[11px] uppercase tracking-[0.14em] font-medium text-[var(--text-secondary)] hover:text-[var(--accent-editorial)] hover:underline underline-offset-4 transition-colors cursor-pointer"
                >
                  {allFilteredOpen ? 'Recolher todas' : 'Expandir todas'}
                </button>
              )}
            </div>

            <div id="faq-accordion-list" className="space-y-3">
              {filteredItems.length === 0 ? (
                <div className="mzia-frame rounded-xl text-center py-14 px-6 space-y-3">
                  <BookOpen className="w-8 h-8 mx-auto text-[var(--text-muted)] opacity-60" />
                  <p className="font-editorial text-lg text-[var(--text-primary)]">
                    Nenhum parecer encontrado para os critérios selecionados.
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                    Tente buscar por outro termo ou selecione &ldquo;Todos os Domínios&rdquo; para
                    ver todo o acervo.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('todos');
                    }}
                    className="glass-interactive-tile mt-2 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:text-[var(--accent-editorial)] cursor-pointer"
                  >
                    Limpar filtros de busca
                  </button>
                </div>
              ) : (
                filteredItems.map((item) => (
                  <AccordionRow
                    key={item.id}
                    item={item}
                    isOpen={openIds.includes(item.id)}
                    isCopied={copiedId === item.id}
                    onToggle={handleToggleItem}
                    onCopyCitation={handleCopyFaqCitation}
                    onActionClick={handleActionClick}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
