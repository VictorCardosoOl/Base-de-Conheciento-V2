'use client';

import React, { useCallback, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { authFetch } from '@/features/auth/client';
import {
  AUDIT_ACTION_LABELS,
  type AuditAction,
  type AuditLogPageResult,
  type AuditSeverity,
} from '@/features/audit/audit-types';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/StateMessage';
import { Reveal } from '@/components/ui/Reveal';
import { useToast } from '@/components/ui/Toast';

const SEVERITY_LABEL: Record<AuditSeverity, string> = {
  info: 'Informativo',
  warning: 'Alerta',
  critical: 'Crítico',
};

const SEVERITY_TONE: Record<AuditSeverity, 'info' | 'warning' | 'danger'> = {
  info: 'info',
  warning: 'warning',
  critical: 'danger',
};

function formatDateTimePt(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'medium',
  });
}

export function AuditLogsViewer({ initialData }: { initialData: AuditLogPageResult }) {
  const toast = useToast();
  const [data, setData] = useState<AuditLogPageResult>(initialData);
  const [q, setQ] = useState('');
  const [action, setAction] = useState<AuditAction | ''>('');
  const [severity, setSeverity] = useState<AuditSeverity | ''>('');
  const [offset, setOffset] = useState(initialData.offset);
  const [loading, setLoading] = useState(false);

  const loadLogs = useCallback(
    async (nextQuery = q, nextAction = action, nextSeverity = severity, nextOffset = 0) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (nextQuery.trim()) params.set('q', nextQuery.trim());
        if (nextAction) params.set('action', nextAction);
        if (nextSeverity) params.set('severity', nextSeverity);
        params.set('limit', String(data.limit || 50));
        params.set('offset', String(Math.max(0, nextOffset)));

        const res = await authFetch(`/api/audit-logs?${params.toString()}`, {
          cache: 'no-store',
        });
        if (!res.ok) {
          throw new Error(`Erro ${res.status}`);
        }
        const json = (await res.json()) as AuditLogPageResult;
        setData(json);
        setOffset(json.offset);
      } catch {
        toast.show({
          tone: 'danger',
          title: 'Erro ao atualizar logs',
          message: 'Verifique se sua sessão de administrador ainda está ativa.',
        });
      } finally {
        setLoading(false);
      }
    },
    [q, action, severity, data.limit, toast]
  );

  const handleSubmitFilters = (e: React.FormEvent) => {
    e.preventDefault();
    void loadLogs(q, action, severity, 0);
  };

  const exportCsvUrl = (() => {
    const params = new URLSearchParams({ format: 'csv' });
    if (q.trim()) params.set('q', q.trim());
    if (action) params.set('action', action);
    if (severity) params.set('severity', severity);
    return `/api/audit-logs?${params.toString()}`;
  })();

  const totalPages = Math.max(1, Math.ceil(data.total / Math.max(1, data.limit)));
  const currentPage = Math.floor(offset / Math.max(1, data.limit)) + 1;

  return (
    <div className="max-w-screen-2xl mx-auto space-y-8 p-1 sm:p-4">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <ButtonLink href="/admin" icon variant="ghost" aria-label="Voltar ao painel">
            <ArrowLeft size={18} aria-hidden="true" />
          </ButtonLink>
          <div>
            <p className="ui-eyebrow">Segurança &amp; Governança</p>
            <Reveal variant="clip">
              <h1 className="ui-page-title mt-1">Logs de Auditoria</h1>
            </Reveal>
            <p className="text-text-muted mt-1.5 max-w-2xl text-sm">
              Registro cronológico de autenticações, encerramentos por inatividade (1h) e alterações no acervo. Acesso restrito a administradores.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => void loadLogs(q, action, severity, offset)}
            loading={loading}
            loadingText="Atualizando…"
          >
            <RefreshCw size={14} aria-hidden="true" /> Atualizar
          </Button>
          <a
            href={exportCsvUrl}
            download="audit-logs.csv"
            className="ui-btn ui-btn--sm ui-btn--primary"
          >
            <Download size={14} aria-hidden="true" /> Exportar CSV
          </a>
        </div>
      </header>

      {/* Indicadores */}
      <section aria-label="Resumo dos eventos" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
          <div className="flex items-center gap-2 text-text-muted text-xs uppercase tracking-wider font-semibold">
            <Activity size={15} aria-hidden="true" />
            <span>Total de Registros</span>
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-text-main">
            {data.summary.total}
          </p>
        </div>
        <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
          <div className="flex items-center gap-2 text-red-600 text-xs uppercase tracking-wider font-semibold">
            <ShieldAlert size={15} aria-hidden="true" />
            <span>Críticos</span>
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-text-main">
            {data.summary.critical}
          </p>
        </div>
        <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
          <div className="flex items-center gap-2 text-amber-600 text-xs uppercase tracking-wider font-semibold">
            <AlertTriangle size={15} aria-hidden="true" />
            <span>Alertas / Inatividade</span>
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-text-main">
            {data.summary.warning}
          </p>
        </div>
        <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
          <div className="flex items-center gap-2 text-text-muted text-xs uppercase tracking-wider font-semibold">
            <Users size={15} aria-hidden="true" />
            <span>Contas Distintas</span>
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums text-text-main">
            {data.summary.uniqueActors}
          </p>
        </div>
      </section>

      {/* Filtros */}
      <form
        onSubmit={handleSubmitFilters}
        className="glass-card p-4 sm:p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
      >
        <label className="ui-field md:col-span-2">
          <span className="ui-label">Buscar por usuário, resumo, IP ou alvo</span>
          <div className="relative">
            <Search
              size={15}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ex.: admin, S-2240, inatividade, 127.0.0.1"
              className="ui-input !pl-9"
            />
          </div>
        </label>

        <label className="ui-field">
          <span className="ui-label">Evento</span>
          <select
            className="ui-input"
            value={action}
            onChange={(e) => {
              const nextAction = e.target.value as AuditAction | '';
              setAction(nextAction);
              void loadLogs(q, nextAction, severity, 0);
            }}
          >
            <option value="">Todos os eventos</option>
            {(Object.keys(AUDIT_ACTION_LABELS) as AuditAction[]).map((key) => (
              <option key={key} value={key}>
                {AUDIT_ACTION_LABELS[key]}
              </option>
            ))}
          </select>
        </label>

        <div className="flex gap-2 items-end">
          <label className="ui-field flex-1">
            <span className="ui-label">Severidade</span>
            <select
              className="ui-input"
              value={severity}
              onChange={(e) => {
                const nextSeverity = e.target.value as AuditSeverity | '';
                setSeverity(nextSeverity);
                void loadLogs(q, action, nextSeverity, 0);
              }}
            >
              <option value="">Todas</option>
              <option value="info">Informativo</option>
              <option value="warning">Alerta</option>
              <option value="critical">Crítico</option>
            </select>
          </label>
          <Button type="submit" variant="primary" size="md" disabled={loading}>
            Filtrar
          </Button>
        </div>
      </form>

      {/* Tabela */}
      <div className="ui-table-wrap rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
        <table className="ui-table">
          <caption className="sr-only">Eventos de auditoria ({data.total})</caption>
          <thead>
            <tr>
              <th scope="col">Data / Hora</th>
              <th scope="col">Severidade</th>
              <th scope="col">Evento</th>
              <th scope="col">Ator / Papel</th>
              <th scope="col">Alvo</th>
              <th scope="col">IP</th>
              <th scope="col">Resumo</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((item) => (
              <tr
                key={item.id}
                className="hover:bg-[var(--bg-paper-warm)]/60 transition-colors duration-200"
              >
                <td className="text-xs font-mono text-text-muted whitespace-nowrap tabular-nums">
                  {formatDateTimePt(item.timestamp)}
                </td>
                <td>
                  <span className="ui-badge" data-tone={SEVERITY_TONE[item.severity]}>
                    {SEVERITY_LABEL[item.severity]}
                  </span>
                </td>
                <td className="text-xs font-medium text-text-main whitespace-nowrap">
                  {AUDIT_ACTION_LABELS[item.action] ?? item.action}
                </td>
                <td className="text-xs text-text-secondary whitespace-nowrap">
                  <div>{item.actorEmail || item.actorUsername || 'Anônimo'}</div>
                  {item.actorRole && (
                    <span className="text-[10px] font-mono uppercase text-text-muted">
                      {item.actorRole}
                    </span>
                  )}
                </td>
                <td className="text-xs font-mono text-text-muted whitespace-nowrap">
                  {item.targetId ? `${item.targetType ?? 'item'}:${item.targetId}` : '—'}
                </td>
                <td className="text-xs font-mono text-text-muted whitespace-nowrap">
                  {item.ipAddress || '—'}
                </td>
                <td className="text-xs text-text-body max-w-md">{item.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.items.length === 0 && (
          <EmptyState title="Nenhum registro de auditoria encontrado">
            Ajuste os filtros ou aguarde novas ações de login, inatividade ou edição.
          </EmptyState>
        )}
      </div>

      {/* Paginação */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-text-muted">
          <span>
            Página {currentPage} de {totalPages} ({data.total} registros)
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={offset <= 0 || loading}
              onClick={() => void loadLogs(q, action, severity, Math.max(0, offset - data.limit))}
            >
              <ChevronLeft size={14} aria-hidden="true" /> Anterior
            </Button>
            <Button
              size="sm"
              disabled={offset + data.limit >= data.total || loading}
              onClick={() => void loadLogs(q, action, severity, offset + data.limit)}
            >
              Próxima <ChevronRight size={14} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
