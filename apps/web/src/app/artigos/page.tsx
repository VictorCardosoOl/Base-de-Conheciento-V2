import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireSession } from '@/features/auth/session';
import { loadArticlesForServer } from '@/features/articles/server-articles';
import { HomeGrid } from '@/features/articles/components/HomeGrid';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Artigos',
  description: 'Catálogo de artigos, rotinas e orientações práticas de Saúde e Segurança do Trabalho e eSocial.',
};

export default async function ArtigosPage(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await props.searchParams;
  const { user, accessToken } = await requireSession('/artigos', resolvedSearchParams);
  const initialArticles = await loadArticlesForServer(accessToken);

  const categoryParam =
    typeof resolvedSearchParams?.category === 'string' ? resolvedSearchParams.category : null;
  const canManage = user.role === 'admin' || user.role === 'editor';

  return (
    <div className="w-full">
      <div className="mt-4">
        <Suspense fallback={<div className="min-h-[400px] flex items-center justify-center text-xs font-mono text-[var(--text-muted)]">Carregando acervo técnico...</div>}>
          <HomeGrid
            categoryParam={categoryParam}
            initialArticles={initialArticles}
            canManage={canManage}
            userRole={user.role}
            userCompanyId={user.companyId ?? null}
          />
        </Suspense>
      </div>
    </div>
  );
}
