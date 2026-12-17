import { useState, useEffect } from 'react';
import { FAQItem } from './types';
import { reportContentError } from '@/features/analytics/telemetry';
import { sanitizeArticleHtml } from './sanitize-html';
import { renderMarkdownToSafeHtml, renderMarkdownToSafeHtmlSync } from './markdown';

type ContentLoaderFn = () => Promise<{ default: { content: string } }>;

const STRING_HTML_CACHE = new Map<string, string>();
const LOADER_HTML_CACHE = new WeakMap<ContentLoaderFn, string>();
const MAX_CLIENT_HTML_CACHE = 120;

function cacheStringHtml(articleId: string, rawContent: string, html: string) {
  if (!articleId || !rawContent || !html) return;
  const key = `${articleId}::${rawContent}`;
  if (STRING_HTML_CACHE.size >= MAX_CLIENT_HTML_CACHE) {
    const oldest = STRING_HTML_CACHE.keys().next().value;
    if (oldest !== undefined) STRING_HTML_CACHE.delete(oldest);
  }
  STRING_HTML_CACHE.set(key, html);
}

function cacheArticleHtml(article: FAQItem, html: string) {
  if (!html) return;
  if (typeof article.content === 'function') {
    LOADER_HTML_CACHE.set(article.content, html);
  } else if (typeof article.content === 'string') {
    cacheStringHtml(article.id, article.content, html);
  }
}

function getCachedHtml(article: FAQItem): string | undefined {
  if (typeof article.content === 'function') {
    return LOADER_HTML_CACHE.get(article.content);
  }
  if (typeof article.content === 'string') {
    return STRING_HTML_CACHE.get(`${article.id}::${article.content}`);
  }
  return undefined;
}

function resolveSyncHtml(article: FAQItem, initialHtml?: string): string | undefined {
  if (initialHtml) {
    cacheArticleHtml(article, initialHtml);
    return initialHtml;
  }
  const cached = getCachedHtml(article);
  if (cached) return cached;

  if (typeof article.content === 'string') {
    const safeHtml = article.content.trim()
      ? renderMarkdownToSafeHtmlSync(article.content)
      : sanitizeArticleHtml(article.answer || '');
    cacheArticleHtml(article, safeHtml);
    return safeHtml;
  }
  return undefined;
}

/**
 * Pré-aquece o cache de HTML ao passar o mouse/focar no card para abertura instantânea.
 */
export async function prefetchArticleContent(article: FAQItem): Promise<void> {
  if (!article || getCachedHtml(article)) return;
  try {
    if (typeof article.content === 'string') {
      resolveSyncHtml(article);
      return;
    }
    let markdownContent = '';
    if (typeof article.content === 'function') {
      const loaded = await article.content();
      markdownContent = loaded.default.content;
    }
    const safeHtml = markdownContent
      ? await renderMarkdownToSafeHtml(markdownContent)
      : sanitizeArticleHtml(article.answer || '');
    cacheArticleHtml(article, safeHtml);
  } catch {
    // Pré-carregamento é best-effort; falha não impacta a navegação.
  }
}

export const useArticleContent = (article: FAQItem, initialHtml?: string) => {
  const syncHtml = resolveSyncHtml(article, initialHtml);

  const [htmlContent, setHtmlContent] = useState<string>(() => syncHtml ?? '');
  const [isLoading, setIsLoading] = useState<boolean>(() => syncHtml === undefined);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let mounted = true;
    const precomputed = resolveSyncHtml(article, initialHtml);

    if (precomputed !== undefined) {
      setHtmlContent(precomputed);
      setIsLoading(false);
      setError(null);
      return () => {
        mounted = false;
      };
    }

    setIsLoading(true);

    const loadContent = async () => {
      try {
        let markdownContent = '';

        if (typeof article.content === 'function') {
          const loaded = await article.content();
          markdownContent = loaded.default.content;
        } else if (typeof article.content === 'string') {
          markdownContent = article.content;
        }

        const safeHtml = markdownContent
          ? await renderMarkdownToSafeHtml(markdownContent)
          : sanitizeArticleHtml(article.answer || '');

        cacheArticleHtml(article, safeHtml);

        if (mounted) {
          setHtmlContent(safeHtml);
          setError(null);
        }
      } catch (err) {
        reportContentError(err, {
          articleId: article.id,
          question: article.question,
        });
        if (mounted) {
          setError(
            err instanceof Error ? err : new Error('Failed to load content')
          );
          setHtmlContent(sanitizeArticleHtml(article.answer || ''));
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    void loadContent();
    return () => {
      mounted = false;
    };
  }, [article, initialHtml]);

  return { htmlContent, isLoading, error };
};
