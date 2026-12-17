'use client';

import { authFetch } from '@/features/auth/client';

export interface DbArticleRecord {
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

export interface CreateDbArticleInput {
  title: string;
  summary: string;
  content_markdown: string;
  category: string;
  complexity?: 'facil' | 'intermediario' | 'avancado';
  slug?: string;
  tags?: string[];
  is_published?: boolean;
}

export interface UpdateDbArticleInput {
  title?: string;
  summary?: string;
  content_markdown?: string;
  category?: string;
  complexity?: 'facil' | 'intermediario' | 'avancado';
  tags?: string[];
  is_published?: boolean;
}

export type DbArticleClientResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; message: string };

async function extractErrorMessage(response: Response, fallback: string): Promise<string> {
  if (response.status === 401) {
    return 'Sua sessão expirou. Entre novamente para salvar alterações.';
  }
  if (response.status === 403) {
    return 'Você não tem permissão para modificar ou excluir este artigo.';
  }
  if (response.status === 404) {
    return 'Artigo não encontrado no banco de dados.';
  }
  try {
    const body = (await response.json()) as {
      detail?: unknown;
      error?: { message?: string };
    };
    if (body?.error?.message) return body.error.message;
    if (typeof body?.detail === 'string') return body.detail;
    if (Array.isArray(body?.detail) && body.detail[0]?.msg) {
      return String(body.detail[0].msg);
    }
  } catch {
    // fallback silencioso
  }
  return fallback;
}

export async function createDbArticle(
  payload: CreateDbArticleInput
): Promise<DbArticleClientResult<DbArticleRecord>> {
  try {
    const response = await authFetch('/articles-db', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: await extractErrorMessage(response, 'Não foi possível criar o artigo no banco.'),
      };
    }
    const data = (await response.json()) as DbArticleRecord;
    return { ok: true, data };
  } catch {
    return { ok: false, status: 0, message: 'Falha de conexão ao salvar o artigo no servidor.' };
  }
}

export async function updateDbArticle(
  articleId: string,
  payload: UpdateDbArticleInput
): Promise<DbArticleClientResult<DbArticleRecord>> {
  try {
    const response = await authFetch(`/articles-db/${encodeURIComponent(articleId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: await extractErrorMessage(response, 'Não foi possível atualizar o artigo no banco.'),
      };
    }
    const data = (await response.json()) as DbArticleRecord;
    return { ok: true, data };
  } catch {
    return { ok: false, status: 0, message: 'Falha de conexão ao atualizar o artigo.' };
  }
}

export async function deleteDbArticle(articleId: string): Promise<DbArticleClientResult<void>> {
  try {
    const response = await authFetch(`/articles-db/${encodeURIComponent(articleId)}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        message: await extractErrorMessage(response, 'Não foi possível excluir o artigo.'),
      };
    }
    return { ok: true, data: undefined };
  } catch {
    return { ok: false, status: 0, message: 'Falha de conexão ao excluir o artigo.' };
  }
}
