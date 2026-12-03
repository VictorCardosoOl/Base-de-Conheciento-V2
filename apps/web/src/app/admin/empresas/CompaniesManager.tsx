'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Building2, Plus, Search, Users, CheckCircle2, AlertCircle, ArrowLeft, Shield } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/StateMessage';
import type { ManagedCompany } from '@/features/auth/companies';
import { CreateCompanyDialog } from './CreateCompanyDialog';

interface CompaniesManagerProps {
  companies: ManagedCompany[];
  page: number;
  totalPages: number;
  total: number;
  query: string;
}

const PLAN_LABELS: Record<string, { label: string; tone: string }> = {
  starter: { label: 'Starter', tone: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' },
  pro: { label: 'Pro', tone: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20' },
  enterprise: { label: 'Enterprise', tone: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20' },
};

export function CompaniesManager({
  companies,
  page,
  totalPages,
  total,
  query,
}: CompaniesManagerProps) {
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState(query);
  const [dialogOpen, setDialogOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (searchTerm.trim()) qs.set('q', searchTerm.trim());
    router.push(`/admin/empresas?${qs.toString()}`);
  };

  return (
    <div className="max-w-screen-2xl mx-auto space-y-8 p-1 sm:p-4">
      {/* Top Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <ButtonLink href="/admin" size="sm" variant="ghost" className="-ml-2">
              <ArrowLeft size={14} aria-hidden="true" /> Voltar ao Painel
            </ButtonLink>
          </div>
          <p className="ui-eyebrow">Administração Geral do SaaS</p>
          <h1 className="ui-page-title mt-1 flex items-center gap-3">
            <Building2 className="text-primary" size={28} aria-hidden="true" />
            Empresas Clientes (Tenants)
          </h1>
          <p className="text-text-muted mt-2 max-w-2xl">
            Cadastre as empresas contratantes do sistema. Cada empresa possui limite próprio de colaboradores, plano e isolamento de acervo privado.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="primary"
            onClick={() => setDialogOpen(true)}
            className="flex items-center gap-2"
          >
            <Plus size={16} aria-hidden="true" /> Cadastrar Empresa
          </Button>
        </div>
      </header>

      {/* Filter and Stats Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <form onSubmit={handleSearch} className="flex-1 max-w-md relative">
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por razão social, nome fantasia ou CNPJ..."
            className="ui-input w-full pl-10 pr-4"
          />
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
        </form>

        <div className="text-xs text-text-muted flex items-center gap-4">
          <span>Total cadastrado: <strong className="text-text-main font-semibold">{total}</strong></span>
          <span>Página <strong className="text-text-main font-semibold">{page}</strong> de <strong className="text-text-main font-semibold">{totalPages}</strong></span>
        </div>
      </div>

      {/* Companies Table */}
      <div className="ui-table-wrap rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] shadow-sm">
        <table className="ui-table">
          <caption className="sr-only">Empresas Clientes Cadastradas ({total})</caption>
          <thead>
            <tr>
              <th scope="col">Empresa / Razão Social</th>
              <th scope="col">CNPJ</th>
              <th scope="col">Plano</th>
              <th scope="col">Ocupação / Limite</th>
              <th scope="col">Status</th>
              <th scope="col">Contato</th>
              <th scope="col" className="text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((comp) => {
              const planConfig = PLAN_LABELS[comp.plan] || { label: comp.plan, tone: 'bg-gray-500/10 text-gray-400' };
              const percentUsed = Math.min(100, Math.round((comp.activeUsersCount / comp.maxUsers) * 100));

              return (
                <tr key={comp.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="font-medium text-text-main">
                    <div>
                      <p className="font-semibold text-text-main">{comp.name}</p>
                      {comp.tradeName && (
                        <p className="text-xs text-text-muted">{comp.tradeName}</p>
                      )}
                    </div>
                  </td>
                  <td className="text-text-muted font-mono text-xs">
                    {comp.cnpj || '—'}
                  </td>
                  <td>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${planConfig.tone}`}>
                      {planConfig.label}
                    </span>
                  </td>
                  <td>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs">
                        <Users size={13} className="text-text-muted" aria-hidden="true" />
                        <span className="font-semibold text-text-main">{comp.activeUsersCount}</span>
                        <span className="text-text-muted">/ {comp.maxUsers} colaboradores</span>
                      </div>
                      <div className="w-28 h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${percentUsed > 90 ? 'bg-amber-500' : 'bg-primary'}`}
                          style={{ width: `${percentUsed}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td>
                    {comp.isActive ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                        <CheckCircle2 size={13} aria-hidden="true" /> Ativa
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-rose-600 dark:text-rose-400 font-medium">
                        <AlertCircle size={13} aria-hidden="true" /> Bloqueada
                      </span>
                    )}
                  </td>
                  <td className="text-xs text-text-muted">
                    {comp.contactEmail && <div>{comp.contactEmail}</div>}
                    {comp.contactPhone && <div>{comp.contactPhone}</div>}
                    {!comp.contactEmail && !comp.contactPhone && '—'}
                  </td>
                  <td className="text-right">
                    <ButtonLink
                      href={`/admin/usuarios?company=${comp.id}`}
                      size="sm"
                      variant="ghost"
                      className="text-xs"
                    >
                      Ver Colaboradores
                    </ButtonLink>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {companies.length === 0 && (
          <EmptyState
            title="Nenhuma empresa cliente encontrada"
            icon={<Building2 size={24} aria-hidden="true" />}
          >
            Cadastre a primeira empresa cliente usando o botão acima para iniciar a distribuição de acessos.
          </EmptyState>
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 pt-2">
          {page > 1 && (
            <ButtonLink
              href={`/admin/empresas?pagina=${page - 1}${query ? `&q=${encodeURIComponent(query)}` : ''}`}
              size="sm"
              variant="ghost"
            >
              Anterior
            </ButtonLink>
          )}
          <span className="text-xs text-text-muted px-2">
            Página {page} de {totalPages}
          </span>
          {page < totalPages && (
            <ButtonLink
              href={`/admin/empresas?pagina=${page + 1}${query ? `&q=${encodeURIComponent(query)}` : ''}`}
              size="sm"
              variant="ghost"
            >
              Próxima
            </ButtonLink>
          )}
        </div>
      )}

      {/* Modal */}
      <CreateCompanyDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSuccess={() => {
          router.refresh();
        }}
      />
    </div>
  );
}
