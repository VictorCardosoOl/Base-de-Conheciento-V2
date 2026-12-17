'use client';

import React, { useRef, useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowLeft, Award, Maximize2, X } from 'lucide-react';
import { FAQItem } from '@/features/articles/types';
import { useArticleContent } from '@/features/articles/use-article-content';
import { useReadingGoalTracker } from '@/features/reading/use-reading-goal-tracker';
import { useReadingProgress } from '@/features/reading/use-reading-progress';
import { ArticleContent } from './ArticleContent';
import { ArticleSkeleton } from './ArticleSkeleton';
import { ArticleActions } from './ArticleActions';
import { RelatedArticles } from './RelatedArticles';
import { LazyMount } from '@/components/ui/LazyMount';
import { ArticleInteractions } from '@/features/content/components/ArticleInteractions';
import { catalogTextOf, readingMinutes } from '@/features/articles/article-meta';
import { ArticleReadingControls } from './ArticleReadingControls';
import { TableOfContents } from './TableOfContents';
import { useZenMode } from '../hooks/use-zen-mode';
import { ArticleHero } from './ArticleHero';
import { ArticleNeighbors } from './ArticleNeighbors';
import {
  ReadingExperienceService,
  TypographyPreferences,
} from '@/features/reading/reading-experience-service';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { ContentModal } from '@/components/ui/ContentModal';
import { Magnetic } from '@/components/ui/Magnetic';

const ModalArticleContent = ({
  article,
  initialHtml,
  typography,
}: {
  article: FAQItem;
  initialHtml?: string;
  typography?: TypographyPreferences;
}) => {
  const { htmlContent, isLoading } = useArticleContent(article, initialHtml);

  if (isLoading) {
    return <ArticleSkeleton />;
  }

  return (
    <div className="w-full flex flex-col gap-8">
      <div className="flex-1 min-w-0">
        <ArticleContent
          htmlContent={htmlContent}
          articleId={article.id}
          typography={typography}
        />
      </div>
    </div>
  );
};

interface ArticleModalProps {
  isOpen: boolean;
  onClose: () => void;
  item?: FAQItem | null;
  initialHtml?: string;
  canManage?: boolean;
  onSelectArticleById?: (articleId: string) => void;
  onDeleted?: (articleId: string) => void;
}

export const ArticleModal: React.FC<ArticleModalProps> = ({
  isOpen,
  onClose,
  item,
  initialHtml,
  canManage = false,
  onSelectArticleById,
  onDeleted,
}) => {
  const modalOpen = Boolean(isOpen && item);
  const dialogRef = useRef<HTMLDivElement>(null);
  const modalContainerRef = useRef<HTMLDivElement>(null);
  const modalContentRef = useRef<HTMLDivElement>(null);

  const progressRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useFocusTrap(dialogRef, modalOpen);

  // Rolagem no Lenis isolado e progresso escrito direto no DOM: ler o artigo não
  // re-renderiza o modal.
  useReadingProgress(progressRef, { container: modalContainerRef, active: modalOpen });

  // Próximo/anterior troca o artigo no mesmo modal: volta ao topo.
  useEffect(() => {
    modalContainerRef.current?.scrollTo({ top: 0 });
  }, [item?.id]);

  // Estados da experiência de leitura
  const { isZenMode, toggleZenMode } = useZenMode(modalOpen, onClose);
  const [typography, setTypography] = useState<TypographyPreferences>(() =>
    ReadingExperienceService.getTypography()
  );

  // Hook modular para meta de leitura
  const { goalReachedBanner, dismissBanner } = useReadingGoalTracker({
    articleId: item?.id || '',
    isActive: modalOpen,
  });

  return (
    <ContentModal
      isOpen={modalOpen}
      onClose={onClose}
      ariaLabelledBy={item ? `modal-title-${item.id}` : undefined}
      ariaLabel={!item ? 'Dossiê técnico' : undefined}
      sheetRef={dialogRef}
      containerRef={modalContainerRef}
      contentRef={modalContentRef}
      contentKey={item?.id}
      backdropClassName="bg-black/95"
      sheetClassName={`rounded-t-2xl h-[96vh] top-[4vh] ${
        isZenMode ? 'max-w-4xl' : 'max-w-[2000px] 4xl:max-w-[2400px]'
      } mx-auto overflow-hidden transition-[max-width] duration-200 border-t border-x border-[var(--border-hairline)] bg-[var(--bg-island)]`}
      containerClassName="h-full w-full overflow-y-auto no-scrollbar pb-24"
    >
      {/* Grab / Drag handle no topo para feedback visual de fechar arrastando */}
      <div className="w-full flex justify-center pt-2.5 pb-1 no-print">
        <span
          className="w-12 h-1 rounded-full bg-text-main/20 hover:bg-text-main transition-colors cursor-grab active:cursor-grabbing"
          aria-hidden="true"
        />
      </div>

      {/* Header Section inside the Modal (Zen Mode minimiza distrações) */}
      <nav
        aria-label="Ações do artigo"
        className="sticky top-0 z-50 px-4 sm:px-8 2xl:px-12 py-3 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] transition-colors no-print"
      >
        <div className="w-full flex items-center justify-between">
          <div
            ref={progressRef}
            aria-hidden="true"
            data-testid="reading-progress"
            className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--accent-editorial)] origin-left z-50 pointer-events-none"
            style={{ transform: 'scaleX(0)' }}
          />
          <div className={`w-full flex items-center justify-between ${isZenMode ? 'h-10' : 'h-12'}`}>
            <div className="flex items-center gap-2 text-xs text-text-muted">
              <button
                type="button"
                onClick={onClose}
                aria-label="Voltar para a página anterior"
                className="group hover:text-text-main transition-all duration-300 flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-paper)] border border-[var(--border-hairline)] hover:bg-[var(--bg-paper-warm)] hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-editorial)] cursor-pointer"
              >
                <ArrowLeft
                  size={15}
                  strokeWidth={1.6}
                  className="transition-transform duration-300 group-hover:-translate-x-0.5"
                />
                <span className="hidden sm:inline font-mono uppercase text-[11px] tracking-[0.16em]">
                  Voltar
                </span>
              </button>

              {!isZenMode && (
                <>
                  <div className="w-[1px] h-4 bg-[var(--border-hairline)] hidden sm:block mx-2" />
                  <div className="flex items-center gap-3 text-[10px] uppercase tracking-[0.2em] font-mono opacity-80">
                    <button
                      type="button"
                      onClick={onClose}
                      className="hover:text-text-main transition-colors cursor-pointer"
                    >
                      INÍCIO
                    </button>
                    <span className="text-[var(--border-hairline)]">/</span>
                    <span className="text-text-main font-semibold">{item?.category}</span>
                  </div>
                </>
              )}
            </div>

            {/* Ações do Artigo: Zen Mode, Tipografia, Página dedicada & Fechar */}
            <div className="flex items-center gap-1.5">
              <ArticleReadingControls
                isZenMode={isZenMode}
                onToggleZenMode={toggleZenMode}
                typography={typography}
                onTypographyChange={setTypography}
              />

              {item && !isZenMode && (
                <Link
                  href={`/artigo/${item.id}`}
                  className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[var(--border-hairline)] bg-[var(--bg-paper)] text-[var(--text-secondary)] hover:text-[var(--text-main)] hover:bg-[var(--bg-paper-warm)] transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
                  title="Abrir em página dedicada"
                >
                  <Maximize2 size={12} aria-hidden="true" />
                  <span>Página completa</span>
                </Link>
              )}

              <div className="w-[1px] h-4 bg-[var(--border-hairline)] mx-1.5" />

              <Magnetic strength={0.25}>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar Modal de Artigo"
                  className="group p-2 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-paper)] hover:bg-[var(--bg-paper-warm)] text-text-muted hover:text-text-main transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-editorial)] cursor-pointer"
                >
                  <X
                    size={17}
                    className="group-hover:rotate-90 transition-transform duration-300"
                  />
                </button>
              </Magnetic>
            </div>
          </div>
        </div>
      </nav>

      {/* Banner de Meta de Leitura */}
      {goalReachedBanner && (
        <div className="bg-text-main text-bg-main px-4 py-3 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-2.5 text-xs font-medium">
            <Award size={16} className="text-amber-400 shrink-0" />
            <span>
              Parabéns! Você alcançou sua <strong>Meta de Leitura</strong> programada na lista.
            </span>
          </div>
          <button
            type="button"
            onClick={dismissBanner}
            className="text-bg-main/80 hover:text-bg-main p-1 cursor-pointer"
            aria-label="Fechar notificação de meta"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Cabeçalho oficial visível apenas na impressão/PDF */}
      <div className="hidden print:block p-8 border-b-2 border-stone-800 text-stone-900 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold uppercase tracking-wider">
              Base Corporativa de Conhecimento SST
            </h2>
            <p className="text-xs text-stone-600">
              Diretoria de Governança, Saúde e Segurança do Trabalho
            </p>
          </div>
          <div className="text-right text-xs text-stone-500">
            <p>Documento Rastreável</p>
            <p>
              Impresso em: {new Date().toLocaleDateString('pt-BR')} às{' '}
              {new Date().toLocaleTimeString('pt-BR')}
            </p>
          </div>
        </div>
      </div>

      <div className="w-full pt-8 pb-4 px-4 sm:px-8 md:px-12 2xl:px-16 mx-auto">
        {item && (
          <ArticleHero
            article={item}
            titleId={`modal-title-${item.id}`}
            minutes={item.estimatedReadingMinutes ?? readingMinutes(item.searchText ?? catalogTextOf(item.id))}
            actions={
              <ArticleActions
                articleId={item.id}
                title={item.question}
                summary={item.answer}
                dbId={item.dbId}
                canManage={canManage}
                onDeleted={() => {
                  onDeleted?.(item.id);
                  onClose();
                }}
              />
            }
          />
        )}
      </div>

      {/* Grid de Conteúdo Principal + Índice Dinâmico (ToC) */}
      <div className="px-4 sm:px-8 md:px-12 2xl:px-16 py-6 md:py-10 mx-auto w-full">
        <div
          className={`grid grid-cols-1 ${
            !isZenMode ? 'xl:grid-cols-[1fr_270px] 2xl:grid-cols-[1fr_310px]' : ''
          } gap-8 xl:gap-14 items-start w-full`}
        >
          {/* Corpo do texto: folha de papel arquival editorial */}
          <div
            ref={bodyRef}
            className="min-w-0 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] px-6 sm:px-10 md:px-14 lg:px-16 py-8 sm:py-12"
          >
            {item && <ModalArticleContent article={item} initialHtml={initialHtml} typography={typography} />}
          </div>

          {/* Índice Dinâmico à Direita (oculto no Modo Zen) */}
          {!isZenMode && (
            <div className="hidden xl:block">
              <TableOfContents containerRef={modalContainerRef} contentRef={bodyRef} />
            </div>
          )}
        </div>

        {item && !isZenMode && (
          <div className="flex flex-col">
            <ArticleNeighbors
              articleId={item.id}
              replace
              onSelectArticleById={onSelectArticleById}
            />
            <RelatedArticles
              articleId={item.id}
              replace
              onSelectArticleById={onSelectArticleById}
            />
          </div>
        )}
        {/* Avaliar, sugerir correção e comentar: no fim da leitura */}
        {item && (
          <div>
            <LazyMount>
              <ArticleInteractions
                articleId={item.id}
                articleTitle={item.question}
                contentRef={bodyRef}
              />
            </LazyMount>
          </div>
        )}
      </div>
    </ContentModal>
  );
};
