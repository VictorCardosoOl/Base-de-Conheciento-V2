'use client';

import React, { useEffect, useState } from 'react';
import { Activity, BookOpen, Search, AlertCircle, TrendingUp, Users, Clock, Timer } from 'lucide-react';
import { authFetch } from '@/features/auth/client';

interface SupervisorMetrics {
  total_users: number;
  active_users: number;
  adoption_rate_pct: number;
  total_article_reads: number;
  total_highlights: number;
  avg_reading_minutes: number;
  top_searches: Array<{ term: string; count: number }>;
  gap_searches_zero_results: Array<{ term: string; count: number }>;
  top_articles: Array<{ article_id: string; views: number }>;
  friction_articles: Array<{ article_id: string; avg_minutes: number; total_reads: number }>;
}

interface SuperAdminMetrics {
  total_events: number;
  active_tenants: number;
  total_searches: number;
  top_articles_global: Array<{ article_id: string; views: number }>;
  content_gaps_global: Array<{ term: string; count: number }>;
}

export function TelemetryAnalyticsView({
  isSuperAdmin = false,
  companyId = null,
}: {
  isSuperAdmin?: boolean;
  companyId?: string | null;
}) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [supervisorData, setSupervisorData] = useState<SupervisorMetrics | null>(null);
  const [superAdminData, setSuperAdminData] = useState<SuperAdminMetrics | null>(null);

  useEffect(() => {
    let active = true;
    const fetchMetrics = async () => {
      setLoading(true);
      setError(null);
      try {
        const url = isSuperAdmin
          ? '/telemetry/admin/telemetry/metrics'
          : `/telemetry/admin/telemetry/company-metrics${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ''}`;

        const res = await authFetch(url);
        if (!res.ok) {
          throw new Error(`Falha ao carregar métricas (${res.status})`);
        }
        const data = await res.json();
        if (active) {
          if (isSuperAdmin) {
            setSuperAdminData(data);
          } else {
            setSupervisorData(data);
          }
        }
      } catch (err: unknown) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Erro ao obter dados de telemetria.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchMetrics();
    return () => {
      active = false;
    };
  }, [isSuperAdmin, companyId]);

  if (loading) {
    return (
      <div className="p-8 text-center text-text-muted animate-pulse">
        Carregando métricas e dados de telemetria...
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-lg border border-red-200 bg-red-50 text-red-700 dark:bg-red-950/20 dark:border-red-900 flex items-center gap-3">
        <AlertCircle size={20} className="shrink-0" />
        <p className="text-sm">{error}</p>
      </div>
    );
  }

  if (isSuperAdmin && superAdminData) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
            <div className="flex items-center gap-2 text-text-muted mb-2">
              <Users size={16} />
              <span className="text-xs uppercase tracking-wider font-semibold">Empresas Ativas</span>
            </div>
            <p className="text-3xl font-bold tabular-nums text-text-main">{superAdminData.active_tenants}</p>
            <p className="text-xs text-text-muted mt-1">com consumo registrado</p>
          </div>

          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
            <div className="flex items-center gap-2 text-text-muted mb-2">
              <Activity size={16} />
              <span className="text-xs uppercase tracking-wider font-semibold">Volume de Ações</span>
            </div>
            <p className="text-3xl font-bold tabular-nums text-text-main">{superAdminData.total_events}</p>
            <p className="text-xs text-text-muted mt-1">eventos de navegação e leitura</p>
          </div>

          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
            <div className="flex items-center gap-2 text-text-muted mb-2">
              <Search size={16} />
              <span className="text-xs uppercase tracking-wider font-semibold">Buscas Globais</span>
            </div>
            <p className="text-3xl font-bold tabular-nums text-text-main">{superAdminData.total_searches}</p>
            <p className="text-xs text-text-muted mt-1">consultas realizadas</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] space-y-4">
            <h3 className="text-sm font-semibold text-text-main flex items-center gap-2">
              <TrendingUp size={16} className="text-accent" />
              Artigos Mais Acessados na Plataforma
            </h3>
            {superAdminData.top_articles_global.length === 0 ? (
              <p className="text-xs text-text-muted">Ainda não há dados suficientes.</p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {superAdminData.top_articles_global.map((art) => (
                  <li key={art.article_id} className="py-2.5 flex justify-between items-center text-sm">
                    <span className="font-medium text-text-main">Artigo #{art.article_id}</span>
                    <span className="ui-badge text-xs font-mono">{art.views} leituras</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] space-y-4">
            <h3 className="text-sm font-semibold text-text-main flex items-center gap-2">
              <AlertCircle size={16} className="text-amber-500" />
              Gaps de Conteúdo (Buscas com 0 Resultados)
            </h3>
            {superAdminData.content_gaps_global.length === 0 ? (
              <p className="text-xs text-text-muted">Nenhum termo sem resposta detectado.</p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {superAdminData.content_gaps_global.map((gap) => (
                  <li key={gap.term} className="py-2.5 flex justify-between items-center text-sm">
                    <span className="font-mono text-xs text-amber-600 dark:text-amber-400">&ldquo;{gap.term}&rdquo;</span>
                    <span className="ui-badge text-xs font-mono">{gap.count} buscas sem resposta</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (supervisorData) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
            <div className="flex items-center gap-2 text-text-muted mb-2">
              <Users size={16} />
              <span className="text-xs uppercase tracking-wider font-semibold">Adoção da Equipe</span>
            </div>
            <p className="text-3xl font-bold tabular-nums text-text-main">{supervisorData.adoption_rate_pct}%</p>
            <p className="text-xs text-text-muted mt-1">
              {supervisorData.active_users} de {supervisorData.total_users} colaboradores ativos
            </p>
          </div>

          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
            <div className="flex items-center gap-2 text-text-muted mb-2">
              <BookOpen size={16} />
              <span className="text-xs uppercase tracking-wider font-semibold">Artigos Consultados</span>
            </div>
            <p className="text-3xl font-bold tabular-nums text-text-main">{supervisorData.total_article_reads}</p>
            <p className="text-xs text-text-muted mt-1">procedimentos e normas abertas</p>
          </div>

          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
            <div className="flex items-center gap-2 text-text-muted mb-2">
              <Clock size={16} />
              <span className="text-xs uppercase tracking-wider font-semibold">Tempo Médio de Leitura</span>
            </div>
            <p className="text-3xl font-bold tabular-nums text-text-main">{supervisorData.avg_reading_minutes} <span className="text-sm font-normal text-text-muted">min</span></p>
            <p className="text-xs text-text-muted mt-1">dedicação média por procedimento</p>
          </div>

          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)]">
            <div className="flex items-center gap-2 text-text-muted mb-2">
              <Activity size={16} />
              <span className="text-xs uppercase tracking-wider font-semibold">Destaques e Notas</span>
            </div>
            <p className="text-3xl font-bold tabular-nums text-text-main">{supervisorData.total_highlights}</p>
            <p className="text-xs text-text-muted mt-1">marcações de texto realizadas</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] space-y-4">
            <h3 className="text-sm font-semibold text-text-main flex items-center gap-2">
              <Search size={16} className="text-accent" />
              Termos Mais Pesquisados pelos Colaboradores
            </h3>
            {supervisorData.top_searches.length === 0 ? (
              <p className="text-xs text-text-muted">Ainda não há buscas registradas na empresa.</p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {supervisorData.top_searches.map((s) => (
                  <li key={s.term} className="py-2.5 flex justify-between items-center text-sm">
                    <span className="font-mono text-xs">{s.term}</span>
                    <span className="ui-badge text-xs font-mono">{s.count} consultas</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] space-y-4">
            <h3 className="text-sm font-semibold text-text-main flex items-center gap-2">
              <AlertCircle size={16} className="text-amber-500" />
              Dúvidas Sem Resposta Direta (Gap de Treinamento)
            </h3>
            {supervisorData.gap_searches_zero_results.length === 0 ? (
              <p className="text-xs text-text-muted">A base atendeu 100% das buscas da equipe.</p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {supervisorData.gap_searches_zero_results.map((gap) => (
                  <li key={gap.term} className="py-2.5 flex justify-between items-center text-sm">
                    <span className="font-mono text-xs text-amber-600 dark:text-amber-400">&ldquo;{gap.term}&rdquo;</span>
                    <span className="ui-badge text-xs font-mono">{gap.count} vezes</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {supervisorData.friction_articles && supervisorData.friction_articles.length > 0 && (
          <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] space-y-4">
            <h3 className="text-sm font-semibold text-text-main flex items-center gap-2">
              <Timer size={16} className="text-amber-600" />
              Procedimentos com Maior Tempo de Leitura (Possíveis Pontos de Fricção)
            </h3>
            <p className="text-xs text-text-muted">
              Artigos onde os colaboradores passam tempo significativamente acima da média — indicativo de alta complexidade ou necessidade de revisão explicativa.
            </p>
            <ul className="divide-y divide-[var(--border-hairline)]">
              {supervisorData.friction_articles.map((item) => (
                <li key={item.article_id} className="py-2.5 flex justify-between items-center text-sm">
                  <span className="font-medium text-text-main">Artigo #{item.article_id}</span>
                  <div className="flex items-center gap-2">
                    <span className="ui-badge text-xs font-mono bg-amber-500/10 text-amber-700 dark:text-amber-400">
                      Média: {item.avg_minutes} min
                    </span>
                    <span className="text-xs text-text-muted">({item.total_reads} leituras)</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return null;
}

