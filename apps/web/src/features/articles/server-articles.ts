import 'server-only';

import {
  getAllArticlesAsync,
  getArticleByIdAsync,
  LEGACY_ARTICLE_SLUG_ALIASES,
  type ArticleFile,
} from './article-files';
import {
  fetchDatabaseArticleBySlug,
  fetchDatabaseArticles,
} from './database-articles-client';
import { mapDbArticleToFaqItem, normalizeCategory } from './db-article-mapper';
import { renderMarkdownToSafeHtml } from './markdown';
import type { FAQItem } from './types';

function isUnavailableError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('name' in error)) return false;
  const name = (error as { name?: unknown }).name;
  return name === 'AuthServiceUnavailableError' || name === 'AuthConfigError';
}

function mapDiskArticleToFaqItem(file: ArticleFile): FAQItem {
  return {
    id: file.id,
    category: normalizeCategory(file.category),
    question: file.question,
    answer: file.answer,
    excerpt: file.excerpt,
    date: file.date ?? '',
    lastReviewed: file.lastReviewed,
    validityMonths: file.validityMonths ?? 12,
    verifiedBy: file.verifiedBy,
    author: file.author,
    tags: file.tags ?? [],
    searchText: file.searchText,
    content: file.content,
  };
}

/**
 * Carrega a lista de artigos a partir do PostgreSQL (`/articles-db`), com fallback
 * automático para os arquivos Markdown caso o banco ainda não esteja populado ou acessível.
 */
export async function loadArticlesForServer(
  accessToken?: string | null,
  category?: string
): Promise<FAQItem[]> {
  try {
    const dbResult = await fetchDatabaseArticles(accessToken, category);
    if (dbResult.ok && dbResult.value.articles.length > 0) {
      return dbResult.value.articles.map(mapDbArticleToFaqItem);
    }
  } catch (error) {
    if (!isUnavailableError(error)) {
      console.warn('[articles] Falha inesperada ao consultar artigos no banco; usando fallback local');
    }
  }

  const disk = (await getAllArticlesAsync()).map(mapDiskArticleToFaqItem);
  if (!category) return disk;
  const target = normalizeCategory(category);
  return disk.filter((item) => item.category === target);
}

export interface LoadedServerArticle {
  article: FAQItem;
  htmlContent: string;
}

/**
 * Carrega um artigo por slug ou UUID diretamente do PostgreSQL e já pré-renderiza o HTML
 * seguro no servidor para abertura instantânea tanto na página dedicada quanto no modal.
 */
export async function loadArticleBySlugForServer(
  slugOrId: string,
  accessToken?: string | null
): Promise<LoadedServerArticle | null> {
  const canonicalId = LEGACY_ARTICLE_SLUG_ALIASES[slugOrId] ?? slugOrId;

  try {
    const dbResult = await fetchDatabaseArticleBySlug(canonicalId, accessToken);
    if (dbResult.ok) {
      const article = mapDbArticleToFaqItem(dbResult.value);
      const htmlContent = await renderMarkdownToSafeHtml(
        dbResult.value.content_markdown || dbResult.value.summary || ''
      );
      return { article, htmlContent };
    }

    // Se o banco respondeu 404, só faz fallback em disco se a tabela inteira estiver vazia.
    if (dbResult.error === 'not_found') {
      const probe = await fetchDatabaseArticles(accessToken);
      if (probe.ok && probe.value.total > 0) {
        return null;
      }
    }

    if (dbResult.error === 'forbidden') {
      return null;
    }
  } catch (error) {
    if (!isUnavailableError(error)) {
      console.warn('[articles] Falha inesperada ao carregar artigo do banco; usando fallback local');
    }
  }

  const file = await getArticleByIdAsync(canonicalId);
  if (!file) return null;
  const article = mapDiskArticleToFaqItem(file);
  const htmlContent = await renderMarkdownToSafeHtml(file.content || file.answer || '');
  return { article, htmlContent };
}
