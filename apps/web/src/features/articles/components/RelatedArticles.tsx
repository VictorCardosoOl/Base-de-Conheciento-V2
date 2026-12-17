import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { relatedArticles } from '@/features/articles/article-meta';
import { neighborsOf } from './ArticleNeighbors';
import { Reveal } from '@/components/ui/Reveal';

/** "Veja também": até 3 artigos com tags em comum (fora anterior/próximo). */
export function RelatedArticles({
  articleId,
  replace = false,
  onSelectArticleById,
}: {
  articleId: string;
  replace?: boolean;
  onSelectArticleById?: (articleId: string) => void;
}) {
  const { previous, next } = neighborsOf(articleId);
  const items = relatedArticles(articleId, [previous?.id, next?.id].filter(Boolean) as string[]);
  if (!items.length) return null;
  return (
    <Reveal variant="translate">
      <section aria-labelledby={`related-${articleId}`} className="below-fold border-t border-border pt-10 sm:pt-14 mt-12 sm:mt-16">
        <div className="flex items-center justify-between mb-8">
          <h2 id={`related-${articleId}`} className="text-xs uppercase tracking-[0.2em] font-mono font-semibold text-text-muted">
            Veja também
          </h2>
          <span className="text-xs font-mono text-text-muted">{items.length} leituras relacionadas</span>
        </div>
        <ul className="grid gap-8 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border">
          {items.map((item, index) => (
            <li key={item.id} className={index > 0 ? 'pt-6 sm:pt-0 sm:pl-8' : 'pt-6 sm:pt-0'}>
              <Link
                href={`/artigo/${item.id}`}
                replace={replace}
                prefetch={false}
                scroll={false}
                onClick={(e) => {
                  if (
                    onSelectArticleById &&
                    !e.metaKey &&
                    !e.ctrlKey &&
                    !e.shiftKey &&
                    !e.altKey &&
                    e.button === 0
                  ) {
                    e.preventDefault();
                    onSelectArticleById(item.id);
                  }
                }}
                className="group flex h-full flex-col gap-2.5 transition-colors duration-300"
              >
                <span className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-wider text-text-muted font-medium">
                  <span>{item.category}</span>
                  <ArrowUpRight
                    size={13}
                    aria-hidden="true"
                    className="opacity-60 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </span>
                <span className="font-serif text-lg sm:text-xl leading-snug text-text-main line-clamp-3 group-hover:italic group-hover:underline underline-offset-4 decoration-1 transition-colors duration-300">
                  {item.question}
                </span>
                <span className="text-xs sm:text-sm text-text-muted line-clamp-2 font-light leading-relaxed mt-1">
                  {item.answer}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Reveal>
  );
}
