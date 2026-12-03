import 'server-only';

import { parseAuthConfig } from '@/features/auth/config';
import { executeAuthServiceCall, mapReplyFailure } from '@/features/auth/admin-client';
import type { AdminApiResult } from '@/features/auth/users';

export interface DatabaseArticleItem {
  id: string;
  company_id: string | null;
  author_id: string | null;
  author_name: string | null;
  slug: string;
  title: string;
  summary: string;
  content_markdown: string;
  category: string;
  complexity: 'facil' | 'intermediario' | 'avancado';
  estimated_reading_minutes: number;
  is_published: boolean;
  allowed_role_ids: string[] | null;
  tags: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface DatabaseArticleList {
  articles: DatabaseArticleItem[];
  total: number;
}

export async function fetchDatabaseArticles(
  accessToken?: string | null,
  category?: string
): Promise<AdminApiResult<DatabaseArticleList>> {
  const config = parseAuthConfig();
  const query = category ? `?category=${encodeURIComponent(category)}` : '';
  const reply = await executeAuthServiceCall(config, accessToken || '', `/articles-db${query}`, {
    method: 'GET',
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  return { ok: true, value: reply.body as DatabaseArticleList };
}

export async function fetchDatabaseArticleBySlug(
  slugOrId: string,
  accessToken?: string | null
): Promise<AdminApiResult<DatabaseArticleItem>> {
  const config = parseAuthConfig();
  const reply = await executeAuthServiceCall(
    config,
    accessToken || '',
    `/articles-db/${encodeURIComponent(slugOrId)}`,
    {
      method: 'GET',
    }
  );

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  return { ok: true, value: reply.body as DatabaseArticleItem };
}

export async function createDatabaseArticle(
  accessToken: string,
  payload: {
    title: string;
    summary: string;
    content_markdown: string;
    category?: string;
    complexity?: string;
    slug?: string;
    tags?: string[];
    allowed_role_ids?: string[];
    is_published?: boolean;
  }
): Promise<AdminApiResult<DatabaseArticleItem>> {
  const config = parseAuthConfig();
  const reply = await executeAuthServiceCall(config, accessToken, `/articles-db`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  return { ok: true, value: reply.body as DatabaseArticleItem };
}

export async function updateDatabaseArticle(
  accessToken: string,
  articleId: string,
  payload: {
    title?: string;
    summary?: string;
    content_markdown?: string;
    category?: string;
    complexity?: string;
    tags?: string[];
    allowed_role_ids?: string[];
    is_published?: boolean;
  }
): Promise<AdminApiResult<DatabaseArticleItem>> {
  const config = parseAuthConfig();
  const reply = await executeAuthServiceCall(config, accessToken, `/articles-db/${articleId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  return { ok: true, value: reply.body as DatabaseArticleItem };
}

export async function deleteDatabaseArticle(
  accessToken: string,
  articleId: string
): Promise<AdminApiResult<void>> {
  const config = parseAuthConfig();
  const reply = await executeAuthServiceCall(config, accessToken, `/articles-db/${articleId}`, {
    method: 'DELETE',
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  return { ok: true, value: undefined };
}
