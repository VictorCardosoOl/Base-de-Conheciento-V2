import { CONTENT_ROLES, requireRole } from '@/features/auth/session';
import { loadArticlesForServer } from '@/features/articles/server-articles';
import { AdminDashboard } from './AdminDashboard';

// Sessão e configuração de autenticação só em tempo de requisição (nunca no build).
export const dynamic = 'force-dynamic';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Autorização no servidor, na própria página (não no layout): admin e editor; user → 403.
export default async function AdminPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { user, accessToken } = await requireRole(
    CONTENT_ROLES,
    '/admin',
    await searchParams
  );
  const initialArticles = await loadArticlesForServer(accessToken);

  return (
    <AdminDashboard
      canManageUsers={user.role === 'admin'}
      isSuperAdmin={user.role === 'admin' && !user.companyId}
      companyId={user.companyId ?? null}
      userRole={user.role}
      initialArticles={initialArticles}
    />
  );
}
