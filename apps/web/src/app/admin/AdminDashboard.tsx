"use client";
import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  FilePenLine,
  FileText,
  MessageSquare,
  Plus,
  ScrollText,
  Shield,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserCircle,
  Users,
} from 'lucide-react';
import { FAQ_DATA } from '@/features/articles/catalog';
import { validityOf } from '@/features/articles/article-meta';
import type { FAQItem } from '@/features/articles/types';
import { canUserManageArticle } from '@/features/articles/db-article-mapper';
import { deleteDbArticle } from '@/features/articles/articles-browser-client';
import { recordClientAuditEvent } from '@/features/audit/audit-client';
import { LogoutButton } from '@/features/auth/components/LogoutButton';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/StateMessage';
import { Tabs, tabPanelProps } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/Toast';
import { BarList, RingGauge } from '@/components/ui/glass/GlassMetrics';
import { Reveal } from '@/components/ui/Reveal';
import { Tilt } from '@/components/ui/Tilt';
import { Magnetic } from '@/components/ui/Magnetic';
import { CorrectionsQueue } from './CorrectionsQueue';
import { CommentsModeration } from './CommentsModeration';
import { TelemetryAnalyticsView } from './TelemetryAnalyticsView';

type Tab = 'corrections' | 'comments' | 'validity' | 'articles' | 'analytics';

/**
 * Painel de governança do conteúdo (editor e admin).
 * Integra sugestões/comentários, validade normativa e CRUD dos artigos persistidos no banco.
 */
export function AdminDashboard({
  canManageUsers = false,
  isSuperAdmin = false,
  companyId = null,
  userRole = 'editor',
  initialArticles,
}: {
  canManageUsers?: boolean;
  isSuperAdmin?: boolean;
  companyId?: string | null;
  userRole?: string;
  initialArticles?: FAQItem[];
}) {
  const toast = useToast();
  const [catalog, setCatalog] = useState<FAQItem[]>(() =>
    initialArticles && initialArticles.length > 0 ? initialArticles : FAQ_DATA
  );
  const [tab, setTab] = useState<Tab>('corrections');
  const [openCorrections, setOpenCorrections] = useState<number | null>(null);
  const [commentCount, setCommentCount] = useState<number | null>(null);
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<FAQItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const audit = useMemo(
    () =>
      catalog
        .filter((item) => item.category !== 'Sobre')
        .map((item) => ({ item, validity: validityOf(item) }))
        .filter((entry) => entry.validity && entry.validity.state !== 'ok')
        .sort(
          (a, b) =>
            b.validity!.months - b.validity!.maxMonths - (a.validity!.months - a.validity!.maxMonths)
        ),
    [catalog]
  );
  const expired = audit.filter((entry) => entry.validity!.state === 'expired').length;
  const healthy = catalog.length
    ? Math.round(((catalog.length - expired) / catalog.length) * 100)
    : 100;
  const byCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of catalog) counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
    return Array.from(counts, ([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [catalog]);
  const articles = useMemo(() => {
    const term = query.trim().toLowerCase();
    return term
      ? catalog.filter((item) =>
          `${item.question} ${item.category} ${item.id}`.toLowerCase().includes(term)
        )
      : catalog;
  }, [catalog, query]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget?.dbId) return;
    setIsDeleting(true);
    const result = await deleteDbArticle(deleteTarget.dbId);
    setIsDeleting(false);

    if (!result.ok) {
      toast.show({
        tone: 'danger',
        title: 'Não foi possível excluir',
        message: result.message,
      });
      setDeleteTarget(null);
      return;
    }

    recordClientAuditEvent({
      action: 'article.deleted',
      severity: 'warning',
      targetType: 'article',
      targetId: deleteTarget.id,
      summary: `Artigo excluído pelo painel: "${deleteTarget.question}" (${deleteTarget.id}).`,
    });
    setCatalog((prev) => prev.filter((item) => item.dbId !== deleteTarget.dbId));
    toast.show({
      tone: 'success',
      title: 'Artigo excluído',
      message: `“${deleteTarget.question}” foi removido do banco de dados.`,
    });
    setDeleteTarget(null);
  };

  const kpis = [
    { label: 'Sugestões em revisão', value: openCorrections, icon: FilePenLine, tab: 'corrections' as const },
    { label: 'Comentários publicados', value: commentCount, icon: MessageSquare, tab: 'comments' as const },
    { label: 'Alertas de validade', value: audit.length, icon: ShieldAlert, tab: 'validity' as const },
    { label: 'Artigos publicados', value: catalog.length, icon: FileText, tab: 'articles' as const },
  ];

  return (
    <div className="max-w-screen-2xl mx-auto space-y-8 p-1 sm:p-4">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <p className="ui-eyebrow">Painel</p>
          <Reveal variant="clip">
            <h1 className="ui-page-title mt-2">Governança do conteúdo</h1>
          </Reveal>
          <p className="text-text-muted mt-2 max-w-2xl">
            Sugestões de correção dos leitores, moderação de comentários, validade normativa e gestão dos artigos persistidos no banco de dados.
          </p>
        </div>
        <nav aria-label="Administração" className="flex flex-wrap gap-2">
          {canManageUsers && (
            <>
              {isSuperAdmin ? (
                <ButtonLink href="/admin/empresas" size="sm">
                  <Building2 size={15} aria-hidden="true" /> Empresas
                </ButtonLink>
              ) : null}
              <ButtonLink href={companyId ? `/admin/usuarios?company=${companyId}` : '/admin/usuarios'} size="sm">
                <Users size={15} aria-hidden="true" /> {isSuperAdmin ? 'Usuários Globais' : 'Colaboradores'}
              </ButtonLink>
              <ButtonLink href={companyId ? `/admin/cargos?company=${companyId}` : '/admin/cargos'} size="sm">
                <Shield size={15} aria-hidden="true" /> Perfis & Permissões
              </ButtonLink>
              <ButtonLink href="/admin/logs" size="sm">
                <ScrollText size={15} aria-hidden="true" /> Logs de Auditoria
              </ButtonLink>
            </>
          )}
          <ButtonLink href="/admin/solicitacoes" size="sm">
            <UserCheck size={15} aria-hidden="true" /> Solicitações
          </ButtonLink>
          <ButtonLink href="/conta" size="sm">
            <UserCircle size={15} aria-hidden="true" /> Minha conta
          </ButtonLink>
          <LogoutButton className="ui-btn ui-btn--sm ui-btn--ghost" />
          <Magnetic strength={0.2}>
            <ButtonLink href="/admin/editor" size="sm" variant="primary">
              <Plus size={15} aria-hidden="true" /> Novo artigo
            </ButtonLink>
          </Magnetic>
        </nav>
      </header>

      <Reveal variant="translate" delay={80}>
        <section aria-label="Indicadores" className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          <div className="col-span-2 lg:row-span-2 p-6 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] flex flex-col items-center justify-center gap-3 text-center">
            <p className="ui-label">Saúde do acervo</p>
            <RingGauge value={healthy} size={140} stroke={12} label="Artigos dentro da validade">
              <span className="text-3xl font-semibold text-text-main tabular-nums">{healthy}%</span>
              <span className="text-[11px] text-text-muted">em dia</span>
            </RingGauge>
            <p className="text-xs text-text-muted">
              {expired} vencido(s) · {audit.length - expired} perto do vencimento
            </p>
          </div>
          {kpis.map((kpi) => (
            <Tilt key={kpi.label} maxAngle={5} withSheen className="h-full rounded-lg">
              <button
                type="button"
                onClick={() => setTab(kpi.tab)}
                className="group w-full h-full p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] hover:border-[var(--accent-editorial)]/50 transition-colors duration-300 flex flex-col justify-between gap-4 min-h-[8rem] text-left focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-editorial)] cursor-pointer"
              >
                <span className="w-8 h-8 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center text-text-main group-hover:border-[var(--border)] group-hover:scale-110 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]">
                  <kpi.icon size={15} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-3xl font-semibold tracking-tight text-text-main tabular-nums">
                    {kpi.value ?? '-'}
                  </span>
                  <span className="text-xs text-text-muted">{kpi.label}</span>
                </span>
              </button>
            </Tilt>
          ))}
          <div className="col-span-2 lg:col-span-4 p-6 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
            <p className="ui-label mb-4">Artigos por módulo</p>
            <BarList items={byCategory} label="Artigos por módulo" />
          </div>
        </section>
      </Reveal>

      <Tabs<Tab>
        label="Seções do painel"
        idPrefix="admin"
        value={tab}
        onChange={setTab}
        items={[
          ...(canManageUsers
            ? [{ id: 'analytics' as const, label: isSuperAdmin ? 'Métricas da Carteira' : 'Adoção e Telemetria' }]
            : []),
          { id: 'corrections', label: 'Sugestões de correção', count: openCorrections ?? undefined },
          { id: 'comments', label: 'Comentários', count: commentCount ?? undefined },
          { id: 'validity', label: 'Validade', count: audit.length },
          { id: 'articles', label: 'Artigos', count: catalog.length },
        ]}
      />

      {canManageUsers && tab === 'analytics' && (
        <div {...tabPanelProps('admin', 'analytics')} className="space-y-4">
          <TelemetryAnalyticsView isSuperAdmin={isSuperAdmin} companyId={companyId} />
        </div>
      )}

      {/* As filas montam uma vez (contagens nos indicadores) e ficam ocultas fora da aba. */}
      <div {...tabPanelProps('admin', 'corrections')} hidden={tab !== 'corrections'}>
        <CorrectionsQueue onOpenCountChange={setOpenCorrections} />
      </div>
      <div {...tabPanelProps('admin', 'comments')} hidden={tab !== 'comments'}>
        <CommentsModeration onCountChange={setCommentCount} />
      </div>

      {tab === 'validity' && (
        <div {...tabPanelProps('admin', 'validity')} className="space-y-4">
          <p className="text-sm text-text-muted max-w-2xl">
            Cada artigo tem um ciclo de revisão (padrão de 12 meses). Abra o editor para atualizar e salvar diretamente no banco de dados.
          </p>
          {audit.length === 0 ? (
            <EmptyState
              title="Todos os artigos estão dentro da validade"
              icon={<ShieldAlert size={20} aria-hidden="true" />}
            />
          ) : (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {audit.map(({ item, validity }) => (
                <li
                  key={item.id}
                  className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] hover:-translate-y-0.5 hover:border-[var(--accent-editorial)]/50 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/artigo/${item.id}`} className="ui-link font-semibold text-sm">
                      {item.question}
                    </Link>
                    <span
                      className="ui-badge shrink-0"
                      data-tone={validity!.state === 'expired' ? 'danger' : 'warning'}
                    >
                      {validity!.state === 'expired' ? 'Vencido' : 'Vence em breve'}
                    </span>
                  </div>
                  <p className="text-xs text-text-muted">
                    {item.category} · última revisão {item.lastReviewed || item.date} · {validity!.months} de{' '}
                    {validity!.maxMonths} meses
                    {item.verifiedBy && <> · {item.verifiedBy}</>}
                  </p>
                  {canUserManageArticle(userRole, companyId, item.companyId) && (
                    <ButtonLink
                      href={`/admin/editor?artigo=${encodeURIComponent(item.id)}`}
                      size="sm"
                      variant="ghost"
                      className="-ml-2"
                    >
                      <FilePenLine size={14} aria-hidden="true" /> Editar artigo
                    </ButtonLink>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === 'articles' && (
        <div {...tabPanelProps('admin', 'articles')} className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <label className="ui-field max-w-sm flex-1">
              <span className="ui-label">Filtrar artigos</span>
              <input
                className="ui-input"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Título, módulo ou identificador"
              />
            </label>
            <ButtonLink href="/admin/editor" size="sm" variant="primary">
              <Plus size={15} aria-hidden="true" /> Novo artigo no banco
            </ButtonLink>
          </div>
          <div className="ui-table-wrap rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
            <table className="ui-table">
              <caption className="sr-only">Artigos publicados ({articles.length})</caption>
              <thead>
                <tr>
                  <th scope="col">Artigo</th>
                  <th scope="col">Módulo</th>
                  <th scope="col">Publicado</th>
                  <th scope="col">Revisado</th>
                  <th scope="col">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {articles.map((item) => {
                  const canEdit = canUserManageArticle(userRole, companyId, item.companyId);
                  return (
                    <tr
                      key={item.dbId ?? item.id}
                      className="hover:bg-[var(--bg-paper-warm)]/60 transition-colors duration-200"
                    >
                      <td className="font-medium text-text-main">
                        <Link href={`/artigo/${item.id}`} className="ui-link">
                          {item.question}
                        </Link>
                      </td>
                      <td>
                        <span className="ui-badge">{item.category}</span>
                      </td>
                      <td className="text-text-muted whitespace-nowrap">{item.date || '-'}</td>
                      <td className="text-text-muted whitespace-nowrap">{item.lastReviewed || '-'}</td>
                      <td className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {canEdit && (
                            <ButtonLink
                              href={`/admin/editor?artigo=${encodeURIComponent(item.id)}`}
                              size="sm"
                              variant="ghost"
                              aria-label={`Editar ${item.question}`}
                            >
                              <FilePenLine size={14} aria-hidden="true" /> Editar
                            </ButtonLink>
                          )}
                          {canEdit && item.dbId && (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 hover:text-red-700"
                              aria-label={`Excluir ${item.question}`}
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 size={14} aria-hidden="true" /> Excluir
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {articles.length === 0 && <EmptyState title="Nenhum artigo encontrado" />}
          </div>
        </div>
      )}

      <Dialog
        open={deleteTarget !== null}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        title="Excluir artigo do banco de dados?"
        description={
          deleteTarget
            ? `O artigo "${deleteTarget.question}" será excluído permanentemente.`
            : undefined
        }
        footer={
          <>
            <Button onClick={() => setDeleteTarget(null)} disabled={isDeleting}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={isDeleting}
              loadingText="Excluindo…"
              onClick={() => void handleConfirmDelete()}
            >
              Confirmar exclusão
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-muted">
          Somente administradores e editores autorizados (RBAC) podem executar esta ação.
        </p>
      </Dialog>
    </div>
  );
}
