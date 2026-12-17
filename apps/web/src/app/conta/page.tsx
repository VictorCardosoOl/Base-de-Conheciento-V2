import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { LogoutButton } from '@/features/auth/components/LogoutButton';
import { roleLabel } from '@/features/auth/presentation';
import { CONTENT_ROLES, loadSessionDeps, requireSession } from '@/features/auth/session';
import { getOwnRoleRequest } from '@/features/auth/users';
import { EditorAccessRequest, type EditorRequestState } from './EditorAccessRequest';
import { EmailVerificationStatus } from './EmailVerificationStatus';
import { ReadingQueueTile } from './ReadingQueueTile';
import { MyCorrections } from './MyCorrections';
import { RingGauge } from '@/components/ui/glass/GlassMetrics';
import { Reveal } from '@/components/ui/Reveal';

// Sessão e configuração de autenticação só em tempo de requisição (nunca no build).
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Minha conta', robots: { index: false, follow: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Qualquer usuário autenticado; com a troca de senha pendente, vai antes para /conta/senha.
export default async function AccountPage({ searchParams }: { searchParams: SearchParams }) {
  const deps = await loadSessionDeps();
  const { user, accessToken } = await requireSession('/conta', await searchParams, {}, deps);

  // Só leitores pedem acesso de editor; a situação vem do AuthService, no servidor.
  let editorRequest: EditorRequestState | null = null;
  if (user.role === 'user') {
    const result = await getOwnRoleRequest(accessToken, deps.config);
    const own = result.ok ? result.value : null;
    editorRequest = !result.ok
      ? { kind: 'unavailable' }
      : own?.status === 'pending'
        ? { kind: 'pending', since: own.createdAt }
        : own?.status === 'rejected'
          ? { kind: 'rejected', decidedAt: own.decidedAt }
          : { kind: 'none' };
  }
  const linkClass =
    'group inline-flex items-center justify-between gap-2 rounded-md px-4 py-2.5 text-sm font-medium text-text-main bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] border border-[var(--border-hairline)] hover:border-[var(--accent-editorial)]/50 hover:-translate-y-0.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]';

  // Proteção da conta: o que dá para conferir daqui (email confirmado e senha definida).
  const checks = [
    { label: 'Email confirmado', ok: user.emailVerified },
    { label: 'Senha definida', ok: user.hasPassword },
  ].filter((check): check is { label: string; ok: boolean } => check.ok !== undefined);
  const protection = checks.length
    ? Math.round((checks.filter((check) => check.ok).length / checks.length) * 100)
    : null;
  const initials = user.displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <div className="max-w-6xl mx-auto py-4 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-1">
        <div>
          <p className="ui-eyebrow">Sua conta</p>
          <Reveal variant="clip">
            <h1 className="ui-page-title mt-2">Minha conta</h1>
          </Reveal>
        </div>
        <LogoutButton className="ui-btn self-start sm:self-auto" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-6 gap-4 lg:gap-5 auto-rows-[minmax(0,auto)]">
        {/* Identidade */}
        <Reveal variant="translate" className="md:col-span-4">
          <section
            aria-labelledby="account-identity"
            className="h-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] p-6 sm:p-8"
          >
          <h2 id="account-identity" className="sr-only">Identificação</h2>
          <div className="relative flex flex-col sm:flex-row sm:items-center gap-6">
            <span
              aria-hidden="true"
              className="w-16 h-16 shrink-0 rounded-lg flex items-center justify-center text-xl font-serif font-medium text-white bg-[var(--accent-editorial)] shadow-xs"
            >
              {initials || '?'}
            </span>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-sm flex-1 min-w-0">
              <div>
                <dt className="ui-label">Nome</dt>
                <dd className="text-text-main text-lg font-medium break-words">{user.displayName}</dd>
              </div>
              <div>
                <dt className="ui-label">Usuário</dt>
                <dd className="text-text-main font-mono break-all">{user.username}</dd>
              </div>
              <div>
                <dt className="ui-label">Email</dt>
                <dd className="text-text-main break-all">{user.email}</dd>
                {user.emailVerified !== undefined && (
                  <dd className="mt-1">
                    <EmailVerificationStatus verified={user.emailVerified} />
                  </dd>
                )}
              </div>
              <div>
                <dt className="ui-label">Papel</dt>
                <dd>
                  <span className="inline-block mt-0.5 px-2.5 py-0.5 rounded text-xs font-mono font-medium text-text-secondary bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
                    {roleLabel(user.role)}
                  </span>
                </dd>
              </div>
            </dl>
          </div>
          </section>
        </Reveal>

        {/* Proteção da conta */}
        <Reveal variant="translate" delay={70} className="md:col-span-2">
          <section
            aria-labelledby="account-protection"
            className="h-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] p-6 flex flex-col items-center justify-center gap-4 text-center"
          >
          <h2 id="account-protection" className="ui-label">
            Proteção da conta
          </h2>
          {protection !== null ? (
            <RingGauge value={protection} label="Proteção da conta">
              <span className="text-2xl font-semibold text-text-main tabular-nums">{protection}%</span>
            </RingGauge>
          ) : null}
          <ul className="space-y-1 text-xs text-text-muted">
            {checks.map((check) => (
              <li key={check.label} className="flex items-center justify-center gap-1.5">
                <span aria-hidden="true" className={check.ok ? 'text-[color:var(--tone-success)]' : 'text-[color:var(--tone-warning)]'}>
                  {check.ok ? '●' : '○'}
                </span>
                {check.label}: {check.ok ? 'sim' : 'pendente'}
              </li>
            ))}
          </ul>
          </section>
        </Reveal>

        {/* Lista de leitura */}
        <Reveal variant="translate" delay={120} className="md:col-span-2">
          <ReadingQueueTile />
        </Reveal>

        {/* Atalhos */}
        <Reveal variant="translate" delay={160} className="md:col-span-4">
          <nav
            aria-label="Ações da conta"
            className="h-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] p-6 grid grid-cols-1 sm:grid-cols-2 gap-2.5 content-start"
          >
            {user.hasPassword === false ? (
              // Conta de login social sem senha: cria uma pelo link enviado ao email.
              <Link href="/esqueci-senha?next=%2Fconta" className={linkClass}>
                <span>Criar uma senha</span>
                <ArrowUpRight size={14} aria-hidden="true" className="text-text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            ) : (
              <Link href="/conta/senha?next=%2Fconta" className={linkClass}>
                <span>Trocar senha</span>
                <ArrowUpRight size={14} aria-hidden="true" className="text-text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}
            {CONTENT_ROLES.includes(user.role) && (
              <Link href="/admin" className={linkClass}>
                <span>Painel administrativo</span>
                <ArrowUpRight size={14} aria-hidden="true" className="text-text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}
            {CONTENT_ROLES.includes(user.role) && (
              <Link href="/admin/solicitacoes" className={linkClass}>
                <span>Solicitações de acesso</span>
                <ArrowUpRight size={14} aria-hidden="true" className="text-text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}
            {user.role === 'admin' && (
              <Link href="/admin/usuarios" className={linkClass}>
                <span>Usuários</span>
                <ArrowUpRight size={14} aria-hidden="true" className="text-text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
            )}
            <Link href="/" className={linkClass}>
              <span>Voltar para a Base SST</span>
              <ArrowUpRight size={14} aria-hidden="true" className="text-text-muted transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
            {/* Encerra também as sessões de outros navegadores (ex.: suspeita de acesso indevido). */}
            <div className="sm:col-span-2 mt-2 flex flex-col sm:flex-row sm:items-center gap-2.5 border-t border-[var(--border-hairline)] pt-4">
              <p className="text-sm text-text-muted flex-1">
                Entrou em outro computador ou suspeita de acesso indevido? Encerre a sessão em todos os dispositivos.
                Limpar só parte dos dados do site no navegador não encerra a sessão: para sair, use Sair.
              </p>
              <LogoutButton scope="all" className="ui-btn self-start sm:self-auto">
                Sair de todos os dispositivos
              </LogoutButton>
            </div>
          </nav>
        </Reveal>

        <Reveal variant="translate" className="md:col-span-6 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] p-6">
          <MyCorrections />
        </Reveal>

        {editorRequest && (
          <Reveal variant="translate" className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] dark:bg-[var(--bg-island)] md:col-span-6 p-6">
            <EditorAccessRequest initial={editorRequest} />
          </Reveal>
        )}
      </div>
    </div>
  );
}
