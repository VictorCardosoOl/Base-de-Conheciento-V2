import { Metadata } from 'next';
import { requireSession } from '@/features/auth/session';
import { fetchCompanyRoles } from '@/features/auth/roles-client';
import { RolesManagerClient } from './RolesManagerClient';
import { ButtonLink } from '@/components/ui/Button';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Perfis e Permissões | SST Base de Conhecimento',
};

interface Props {
  searchParams: Promise<{ company?: string }>;
}

export default async function RolesAdminPage({ searchParams }: Props) {
  const { company } = await searchParams;
  const session = await requireSession('/admin/cargos', { roles: ['admin', 'editor'] });

  const rolesResult = await fetchCompanyRoles(session.accessToken, company || session.user.companyId);
  const roles = rolesResult.ok ? rolesResult.value.roles : [];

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
        initialRoles={roles}
        companyId={company || session.user.companyId}
      />
    </div>
  );
}
