import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { requireSession } from '@/features/auth/session';
import { HomeGrid } from '@/features/articles/components/HomeGrid';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Artigos | Base SST',
  description: 'Catálogo de artigos, rotinas e orientações práticas de Saúde e Segurança do Trabalho e eSocial.',
};

export default async function ArtigosPage(props: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedSearchParams = await props.searchParams;
  await requireSession('/artigos', resolvedSearchParams);

  const categoryParam =
    typeof resolvedSearchParams?.category === 'string' ? resolvedSearchParams.category : null;

  return (
    <div className="w-full">
      <div className="mt-4">
        <Suspense fallback={<div className="min-h-[400px] flex items-center justify-center text-xs font-mono text-[var(--text-muted)]">Carregando acervo técnico...</div>}>
          <HomeGrid categoryParam={categoryParam} />
        </Suspense>
      </div>
    </div>
  );
}
