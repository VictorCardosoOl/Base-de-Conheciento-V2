import 'server-only';
import { cache } from 'react';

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

export const fetchDatabaseArticleBySlug = cache(async function fetchDatabaseArticleBySlug(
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
});
