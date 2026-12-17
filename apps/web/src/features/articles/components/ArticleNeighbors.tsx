import React from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { FAQ_DATA } from '@/features/articles/catalog';
import { Reveal } from '@/components/ui/Reveal';

/** Anterior/próximo dentro do mesmo módulo (a ordem é a do catálogo). */
export function neighborsOf(id: string) {
  const current = FAQ_DATA.find((item) => item.id === id);
  if (!current) return { previous: null, next: null };
  const sameModule = FAQ_DATA.filter((item) => item.category === current.category);
  const index = sameModule.findIndex((item) => item.id === id);
  return {
    previous: index > 0 ? sameModule[index - 1] : null,
    next: index >= 0 && index < sameModule.length - 1 ? sameModule[index + 1] : null,
  };
}

/**
 * Continuação da leitura: artigo anterior e próximo do módulo. No modal, `replace`
 * troca o artigo sem empilhar histórico (voltar fecha o modal, como esperado) ou
 * alterna instantaneamente em memória quando `onSelectArticleById` é informado.
 */
export function ArticleNeighbors({
  articleId,
  replace = false,
  onSelectArticleById,
}: {
  articleId: string;
  replace?: boolean;
  onSelectArticleById?: (articleId: string) => void;
}) {
  const { previous, next } = neighborsOf(articleId);
  if (!previous && !next) return null;

  const handleNeighborClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    if (
      onSelectArticleById &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.shiftKey &&
      !e.altKey &&
      e.button === 0
    ) {
      e.preventDefault();
      onSelectArticleById(targetId);
    }
  };

  return (
    <Reveal variant="translate">
      <nav aria-label="Continue lendo" className="below-fold border-t border-border pt-10 sm:pt-14 mt-12 sm:mt-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 sm:gap-12">
          {previous ? (
            <Link
              href={`/artigo/${previous.id}`}
              replace={replace}
              prefetch={false}
              scroll={false}
              onClick={(e) => handleNeighborClick(e, previous.id)}
              className="group flex flex-col gap-2.5 py-2 text-left"
            >
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-text-muted font-mono">
                <ArrowLeft size={13} aria-hidden="true" className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-x-1" />
                Anterior
              </span>
              <span className="font-serif text-xl sm:text-2xl leading-snug text-text-main line-clamp-2 group-hover:italic group-hover:underline underline-offset-4 decoration-1 transition-colors duration-300">
                {previous.question}
              </span>
            </Link>
          ) : (
            <span aria-hidden="true" className="hidden sm:block" />
          )}
          {next && (
            <Link
              href={`/artigo/${next.id}`}
              replace={replace}
              prefetch={false}
              scroll={false}
              onClick={(e) => handleNeighborClick(e, next.id)}
              className="group flex flex-col gap-2.5 py-2 sm:text-right sm:items-end"
            >
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-text-muted font-mono">
                Próximo
                <ArrowRight size={13} aria-hidden="true" className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
              </span>
              <span className="font-serif text-xl sm:text-2xl leading-snug text-text-main line-clamp-2 group-hover:italic group-hover:underline underline-offset-4 decoration-1 transition-colors duration-300">
                {next.question}
              </span>
            </Link>
          )}
        </div>
      </nav>
    </Reveal>
  );
}
