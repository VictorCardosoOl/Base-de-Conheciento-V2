import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { buildLoginRedirect } from '@/features/auth/redirect';
import { USER_ADMIN_ROLES, loadSessionDeps, requireRole } from '@/features/auth/session';
import { listCompanies } from '@/features/auth/companies';
import { CompaniesManager } from './CompaniesManager';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Empresas Clientes · Administração',
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const PAGE_SIZE = 20;

function pageNumber(value: string | string[] | undefined): number {
  const n = typeof value === 'string' && /^\d{1,6}$/.test(value) ? Number(value) : 1;
  return n >= 1 ? n : 1;
}

function searchTerm(value: string | string[] | undefined): string {
  const raw = Array.isArray(value) ? value[0] : value;
  return (raw ?? '').trim().slice(0, 150);
}

export default async function EmpresasPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const deps = await loadSessionDeps();
  const { user, accessToken } = await requireRole(USER_ADMIN_ROLES, '/admin/empresas', params, deps);

  // Se o usuário não for Super Admin da plataforma (tiver company_id vinculado), ele não pode gerenciar outras empresas
  if (user.companyId) {
    redirect('/admin');
  }

  const page = pageNumber(params.pagina);
  const query = searchTerm(params.q);

  const result = await listCompanies(deps.config, accessToken, {
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
    q: query || undefined,
  });

  if (!result.ok) {
    if (result.error === 'session_expired' || result.error === 'unauthenticated') {
      redirect(buildLoginRedirect('/admin/empresas', params));
    }
    throw new Error(`Falha ao listar empresas clientes (${result.error})`);
  }

  return (
    <CompaniesManager
      companies={result.value.items}
      page={page}
      totalPages={Math.max(1, Math.ceil(result.value.total / PAGE_SIZE))}
      total={result.value.total}
      query={query}
    />
  );
}

