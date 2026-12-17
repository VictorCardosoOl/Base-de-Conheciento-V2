import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { USER_ADMIN_ROLES, requireRole } from '@/features/auth/session';
import { buildLoginRedirect } from '@/features/auth/redirect';
import { fetchCompanyRoles } from '@/features/auth/roles-client';
import { parseUuidParam } from '@/lib/admin-params';
import { RolesManagerClient } from './RolesManagerClient';
import { ButtonLink } from '@/components/ui/Button';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Perfis e Permissões | SST Base de Conhecimento',
};

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function RolesAdminPage({ searchParams }: Props) {
  const params = await searchParams;
  const session = await requireRole(USER_ADMIN_ROLES, '/admin/cargos', params);

  const requestedCompany = parseUuidParam(params.company);
  // Supervisor de empresa fica restrito ao próprio tenant; apenas Super Admin pode filtrar ?company=
  const effectiveCompanyId = session.user.companyId ?? requestedCompany;

  const rolesResult = await fetchCompanyRoles(session.accessToken, effectiveCompanyId);
  if (!rolesResult.ok) {
    if (rolesResult.error === 'session_expired' || rolesResult.error === 'unauthenticated') {
      redirect(buildLoginRedirect('/admin/cargos', params));
    }
    throw new Error(`Falha ao carregar perfis (${rolesResult.error})`);
  }

  return (
    <div className="max-w-screen-2xl mx-auto space-y-8 p-1 sm:p-4">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <ButtonLink href="/admin" size="sm" variant="ghost">
              <ArrowLeft size={16} /> Voltar ao Painel
            </ButtonLink>
          </div>
          <h1 className="ui-page-title flex items-center gap-2">
            <ShieldCheck className="text-accent" /> Perfis e Permissões da Empresa
          </h1>
          <p className="text-text-muted mt-2 max-w-2xl">
            Configure os cargos e funções dos colaboradores. Defina permissões atômicas para determinar quem pode ler, criar procedimentos internos ou acessar módulos específicos.
          </p>
        </div>
      </header>

      <RolesManagerClient
        initialRoles={rolesResult.value.roles}
        companyId={effectiveCompanyId}
      />
    </div>
  );
}
