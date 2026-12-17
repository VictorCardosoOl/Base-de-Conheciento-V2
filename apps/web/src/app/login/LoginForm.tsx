"use client";

import React, { useEffect, useRef, useState } from 'react';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import Link from 'next/link';
import { Eye, EyeOff, ArrowRight, CheckCircle2, KeyRound, Mail } from 'lucide-react';
import {
  login,
  refreshSession,
  requestEmailLoginCode,
  verifyEmailLoginCode,
  type EmailLoginCodeRequestResult,
  type EmailLoginCodeVerifyResult,
  type LoginResult,
} from '@/features/auth/client';
import { clearAuthReturn, isAuthReturnLoop, markAuthReturn } from '@/features/auth/return-guard';
import { hardNavigate } from '@/lib/navigation';
import { PASSWORD_CHANGE_PATH } from '@/features/auth/redirect';
import { tooManyAttemptsMessage } from '@/features/auth/presentation';
import { recordClientAuditEvent } from '@/features/audit/audit-client';
import { Reveal } from '@/components/ui/Reveal';
import { Magnetic } from '@/components/ui/Magnetic';

type LoginMode = 'password' | 'code';
type FailedLogin = Exclude<LoginResult, { ok: true }>;
type FailedCodeRequest = Exclude<EmailLoginCodeRequestResult, { ok: true }>;
type FailedCodeVerify = Exclude<EmailLoginCodeVerifyResult, { ok: true }>;

function messageFor(result: FailedLogin): string {
  switch (result.reason) {
    case 'invalid_credentials':
      return 'Email, usuário ou senha inválidos.';
    case 'rate_limited':
      return tooManyAttemptsMessage(result.retryAfterSeconds);
    case 'validation':
      return 'Verifique o email/usuário e a senha informados.';
    case 'unavailable':
      return 'Serviço de autenticação indisponível. Tente novamente em instantes.';
  }
}

function codeRequestErrorMessage(result: FailedCodeRequest): string {
  switch (result.reason) {
    case 'unsupported':
      return 'O login por código provisório requer a atualização do AuthService (consulte docs/AUTHSERVICE_PATCH_LOGIN_E_LOGS.md).';
    case 'rate_limited':
      return tooManyAttemptsMessage(result.retryAfterSeconds);
    case 'validation':
      return 'Informe um endereço de e-mail válido.';
    case 'unavailable':
      return 'Serviço de autenticação indisponível. Tente novamente em instantes.';
  }
}

function codeVerifyErrorMessage(result: FailedCodeVerify): string {
  switch (result.reason) {
    case 'invalid_or_expired':
      return 'Código inválido ou expirado. Solicite um novo código e tente novamente.';
    case 'unsupported':
      return 'O login por código provisório requer a atualização do AuthService (consulte docs/AUTHSERVICE_PATCH_LOGIN_E_LOGS.md).';
    case 'rate_limited':
      return tooManyAttemptsMessage(result.retryAfterSeconds);
    case 'validation':
      return 'Informe o e-mail e o código provisório recebido.';
    case 'unavailable':
      return 'Serviço de autenticação indisponível. Tente novamente em instantes.';
  }
}

const SESSION_NOT_KEPT =
  'Não foi possível manter a sessão neste navegador. Tente entrar novamente; se o problema continuar, contate o administrador.';

function returnTo(next: string) {
  markAuthReturn(next);
  hardNavigate(next);
}

export function LoginForm({
  next,
  initialError = null,
  notice = null,
}: {
  next: string;
  initialError?: string | null;
  notice?: string | null;
}) {
  const [mode, setMode] = useState<LoginMode>('password');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [codeEmail, setCodeEmail] = useState('');
  const [code, setCode] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [error, setError] = useState(initialError ?? '');
  const [infoMessage, setInfoMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const otpRef = useRef<HTMLInputElement>(null);

  // Renovação silenciosa em segundo plano (sem bloquear a renderização do formulário).
  useEffect(() => {
    let active = true;
    refreshSession()
      .then((renewed) => {
        if (!active) return;
        if (renewed && isAuthReturnLoop(next)) {
          console.error(
            '[auth] Sessão renovada, mas o destino voltou ao login. Verifique a configuração de cookies.'
          );
          clearAuthReturn();
          setError(SESSION_NOT_KEPT);
        } else if (renewed) {
          returnTo(next);
        } else {
          clearAuthReturn();
        }
      })
      .catch(() => {
        if (active) clearAuthReturn();
      });

    return () => {
      active = false;
    };
  }, [next]);

  // Contador regressivo para reenvio do código provisório.
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const switchMode = (nextMode: LoginMode) => {
    setMode(nextMode);
    setError('');
    setInfoMessage('');
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setIsLoading(true);
    const cleanIdentifier = identifier.trim();

    try {
      const result = await login(cleanIdentifier, password);
      if (result.ok) {
        recordClientAuditEvent({
          action: 'auth.login_success',
          severity: 'info',
          identifier: cleanIdentifier,
          summary: `Autenticação realizada via senha (${result.user.username || result.user.email}).`,
        });
        returnTo(
          result.user.must_change_password
            ? `${PASSWORD_CHANGE_PATH}?${new URLSearchParams({ next })}`
            : next
        );
        return;
      }

      recordClientAuditEvent({
        action: 'auth.login_failed',
        severity: result.reason === 'rate_limited' ? 'critical' : 'warning',
        identifier: cleanIdentifier,
        summary: `Tentativa de login com falha (${result.reason}).`,
      });
      setPassword('');
      setError(messageFor(result));
      setIsLoading(false);
      passwordRef.current?.focus();
    } catch {
      setPassword('');
      setError('Serviço de autenticação indisponível. Tente novamente em instantes.');
      setIsLoading(false);
      passwordRef.current?.focus();
    }
  };

  const handleRequestCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanEmail = codeEmail.trim().toLowerCase();
    setError('');
    setInfoMessage('');
    setIsLoading(true);

    const result = await requestEmailLoginCode(cleanEmail);
    setIsLoading(false);

    if (!result.ok) {
      setError(codeRequestErrorMessage(result));
      return;
    }

    setCodeSent(true);
    setResendCooldown(60);
    setInfoMessage(
      'Se o e-mail estiver cadastrado, enviamos um código provisório de acesso válido por 10 minutos.'
    );
    recordClientAuditEvent({
      action: 'auth.login_code_requested',
      severity: 'info',
      identifier: cleanEmail,
      summary: 'Solicitação de código provisório por e-mail.',
    });
    window.setTimeout(() => otpRef.current?.focus(), 40);
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = codeEmail.trim().toLowerCase();
    const cleanCode = code.trim();
    setError('');
    setInfoMessage('');
    setIsLoading(true);

    const result = await verifyEmailLoginCode(cleanEmail, cleanCode);
    if (result.ok) {
      recordClientAuditEvent({
        action: 'auth.login_code_verified',
        severity: 'info',
        identifier: cleanEmail,
        summary: `Autenticação concluída via código provisório (${result.user.username || result.user.email}).`,
      });
      returnTo(
        result.user.must_change_password
          ? `${PASSWORD_CHANGE_PATH}?${new URLSearchParams({ next })}`
          : next
      );
      return;
    }

    recordClientAuditEvent({
      action: 'auth.login_failed',
      severity: 'warning',
      identifier: cleanEmail,
      summary: `Código provisório rejeitado (${result.reason}).`,
    });
    setCode('');
    setError(codeVerifyErrorMessage(result));
    setIsLoading(false);
    otpRef.current?.focus();
  };

  const softInputClass =
    'w-full h-11 px-4 rounded-lg bg-[#ECE9E2] border border-[var(--border-hairline)] focus:bg-[#E5E1D8] focus:ring-1 focus:ring-[var(--accent-editorial)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70 text-sm transition-all outline-none';

  const registerHref =
    next && next !== '/artigos'
      ? `/cadastro?${new URLSearchParams({ next })}`
      : '/cadastro';

  return (
    <AuthSplitLayout>
      <div className="w-full space-y-6">
        {/* Cabeçalho Minimalista Sem Bordas */}
        <div className="space-y-2">
          <Reveal variant="clip">
            <h1 className="font-editorial text-4xl sm:text-[2.6rem] font-normal tracking-tight text-[var(--text-primary)] leading-[1.08]">
              Bem-vindo, acesse sua conta.
            </h1>
          </Reveal>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Consulte os cadernos operacionais de GRO/PGR, LTCAT, eventos S-2210 a S-2240 e matrizes de conformidade.
          </p>
        </div>

        {/* Alternador entre Senha (Email/Usuário) e Código Provisório por E-mail */}
        <div
          role="tablist"
          aria-label="Modo de acesso"
          className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#ECE9E2] border border-[var(--border-hairline)]"
        >
          <button
            id="login-mode-password"
            type="button"
            role="tab"
            aria-selected={mode === 'password'}
            onClick={() => switchMode('password')}
            className={`h-9 px-3 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'password'
                ? 'bg-white text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <KeyRound size={14} aria-hidden="true" />
            <span>Email ou usuário</span>
          </button>
          <button
            id="login-mode-code"
            type="button"
            role="tab"
            aria-selected={mode === 'code'}
            onClick={() => switchMode('code')}
            className={`h-9 px-3 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              mode === 'code'
                ? 'bg-white text-[var(--text-primary)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Mail size={14} aria-hidden="true" />
            <span>Código por e-mail</span>
          </button>
        </div>

        {(infoMessage || (notice && !error)) && (
          <div
            role="status"
            data-tone="success"
            className="p-3.5 rounded-xl bg-emerald-500/10 text-xs text-[var(--text-primary)] flex items-center gap-2"
          >
            <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
            <span>{infoMessage || notice}</span>
          </div>
        )}

        {error && (
          <div
            id="login-error-msg"
            role="alert"
            data-tone="danger"
            className="p-3 rounded-lg border border-red-500/20 bg-red-500/10 text-red-700 text-xs font-medium text-center"
          >
            {error}
          </div>
        )}

        {mode === 'password' ? (
          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            {/* Campo: Email ou Usuário */}
            <div className="group space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-[var(--text-secondary)] group-focus-within:text-[var(--text-primary)] transition-colors duration-300 pl-1"
              >
                Email ou usuário
              </label>
              <div className="relative">
                <input
                  id="login-email"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                  placeholder="nome@empresa.com.br ou seu.usuario"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-error-msg' : undefined}
                  className={softInputClass}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-2 right-2 h-[2px] origin-left scale-x-0 bg-[var(--accent-editorial)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:scale-x-100"
                />
              </div>
            </div>

            {/* Campo: Senha */}
            <div className="group space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <label
                  htmlFor="login-password"
                  className="block text-xs font-medium text-[var(--text-secondary)] group-focus-within:text-[var(--text-primary)] transition-colors duration-300"
                >
                  Senha
                </label>
                <Link
                  href={`/esqueci-senha?${new URLSearchParams({ next })}`}
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-editorial)] underline underline-offset-4 transition-colors"
                >
                  Esqueceu a senha?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  ref={passwordRef}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Sua senha de acesso"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-error-msg' : undefined}
                  className={`${softInputClass} pr-11`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-2 right-2 h-[2px] origin-left scale-x-0 bg-[var(--accent-editorial)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:scale-x-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center pr-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors focus:outline-none cursor-pointer"
                  aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                >
                  {showPassword ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {/* Botão Principal */}
            <div className="pt-2">
              <Magnetic strength={0.15} className="block w-full">
                <button
                  type="submit"
                  disabled={isLoading}
                  aria-label="Entrar"
                  className="group w-full h-11 px-6 rounded-full font-semibold text-sm tracking-wide bg-spectral-gradient text-white hover:opacity-95 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
                >
                  {isLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>Autenticando…</span>
                    </>
                  ) : (
                    <>
                      <span>Entrar na Plataforma</span>
                      <ArrowRight
                        size={16}
                        aria-hidden="true"
                        className="transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1"
                      />
                    </>
                  )}
                </button>
              </Magnetic>
            </div>
          </form>
        ) : !codeSent ? (
          <form onSubmit={handleRequestCode} className="space-y-4" noValidate>
            <div className="group space-y-1.5">
              <label
                htmlFor="login-code-email"
                className="block text-xs font-medium text-[var(--text-secondary)] group-focus-within:text-[var(--text-primary)] transition-colors duration-300 pl-1"
              >
                Email cadastrado
              </label>
              <div className="relative">
                <input
                  id="login-code-email"
                  type="email"
                  autoComplete="email"
                  value={codeEmail}
                  onChange={(e) => setCodeEmail(e.target.value)}
                  required
                  placeholder="nome@empresa.com.br"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-error-msg' : 'login-code-hint'}
                  className={softInputClass}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-2 right-2 h-[2px] origin-left scale-x-0 bg-[var(--accent-editorial)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:scale-x-100"
                />
              </div>
              <p id="login-code-hint" className="text-[11px] text-[var(--text-muted)] pl-1">
                Enviaremos um token provisório de uso único para iniciar sua sessão sem digitar senha.
              </p>
            </div>

            <div className="pt-2">
              <Magnetic strength={0.15} className="block w-full">
                <button
                  type="submit"
                  disabled={isLoading || !codeEmail.trim()}
                  className="group w-full h-11 px-6 rounded-full font-semibold text-sm tracking-wide bg-spectral-gradient text-white hover:opacity-95 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
                >
                  {isLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>Enviando código…</span>
                    </>
                  ) : (
                    <>
                      <span>Enviar código provisório</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </>
                  )}
                </button>
              </Magnetic>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="space-y-4" noValidate>
            <div className="group space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <label
                  htmlFor="login-otp-code"
                  className="block text-xs font-medium text-[var(--text-secondary)] group-focus-within:text-[var(--text-primary)] transition-colors duration-300"
                >
                  Código provisório
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setCodeSent(false);
                    setCode('');
                    setError('');
                    setInfoMessage('');
                  }}
                  className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent-editorial)] underline underline-offset-4 cursor-pointer"
                >
                  Trocar e-mail
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-otp-code"
                  ref={otpRef}
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={12}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  required
                  placeholder="Digite o código recebido"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'login-error-msg' : undefined}
                  className={`${softInputClass} font-mono tracking-[0.22em] text-center text-base`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-2 right-2 h-[2px] origin-left scale-x-0 bg-[var(--accent-editorial)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:scale-x-100"
                />
              </div>
              <p className="text-[11px] text-[var(--text-muted)] pl-1">
                Enviado para <span className="font-medium text-[var(--text-primary)]">{codeEmail.trim().toLowerCase()}</span>.
              </p>
            </div>

            <div className="pt-1 space-y-2.5">
              <Magnetic strength={0.15} className="block w-full">
                <button
                  type="submit"
                  disabled={isLoading || !code.trim()}
                  className="group w-full h-11 px-6 rounded-full font-semibold text-sm tracking-wide bg-spectral-gradient text-white hover:opacity-95 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
                >
                  {isLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>Validando código…</span>
                    </>
                  ) : (
                    <>
                      <span>Entrar com código</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </>
                  )}
                </button>
              </Magnetic>

              <button
                type="button"
                disabled={isLoading || resendCooldown > 0}
                onClick={() => void handleRequestCode()}
                className="w-full h-9 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {resendCooldown > 0
                  ? `Reenviar código em ${resendCooldown}s`
                  : 'Reenviar código provisório'}
              </button>
            </div>
          </form>
        )}

        {/* Acesso ao cadastro para novos leitores */}
        <p className="pt-3 text-center text-xs text-[var(--text-secondary)]">
          Ainda não possui conta?{' '}
          <Link
            href={registerHref}
            className="font-semibold text-[var(--accent-editorial)] hover:underline underline-offset-4 transition-colors"
          >
            Criar conta gratuita
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}
