import type { DatabaseArticleItem } from './database-articles-client';
import { stripMarkdownToPlainText } from './article-text';
import { Category, type FAQItem } from './types';

const MONTHS_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function normalizeKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const CATEGORY_LOOKUP = new Map<string, Category>(
  Object.values(Category).map((cat) => [normalizeKey(cat), cat])
);

export function normalizeCategory(raw: string | null | undefined): Category {
  if (!raw) return Category.INFORMACOES;
  const matched = CATEGORY_LOOKUP.get(normalizeKey(raw));
  if (matched) return matched;
  return raw as Category;
}

export function formatPtShortDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const day = String(date.getUTCDate()).padStart(2, '0');
  const month = MONTHS_PT[date.getUTCMonth()] ?? 'Jan';
  return `${day} ${month} ${date.getUTCFullYear()}`;
}

export function stripMarkdownForSearch(markdown: string): string {
  return stripMarkdownToPlainText(markdown);
}

export function mapDbArticleToFaqItem(item: DatabaseArticleItem): FAQItem {
  const plainText = stripMarkdownForSearch(item.content_markdown || '');
  return {
    id: item.slug,
    dbId: item.id,
    companyId: item.company_id,
    category: normalizeCategory(item.category),
    question: item.title,
    answer: item.summary,
    excerpt: item.summary,
    date: formatPtShortDate(item.created_at),
    lastReviewed: formatPtShortDate(item.updated_at),
    tags: item.tags ?? [],
    searchText: plainText || item.summary,
    content: item.content_markdown,
    author: item.author_name ?? undefined,
    complexity: item.complexity,
    isPublished: item.is_published,
    estimatedReadingMinutes: item.estimated_reading_minutes,
    validityMonths: 12,
  };
}

/**
 * Regra de RBAC espelhada com o backend (`ArticleDatabaseService`):
 * Super Admin (`companyId === null`) gerencia qualquer artigo; admins e editores de
 * empresa gerenciam apenas os artigos pertencentes ao próprio tenant.
 */
export function canUserManageArticle(
  role: string | undefined | null,
  userCompanyId: string | null | undefined,
  articleCompanyId: string | null | undefined
): boolean {
  const userTenant = userCompanyId ?? null;
  const articleTenant = articleCompanyId ?? null;
  if (role === 'admin' && userTenant === null) return true;
  if (role === 'admin' || role === 'editor') {
    return articleTenant === userTenant;
  }
  return false;
}
