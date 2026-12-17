'use client';

import React from 'react';
import Link from 'next/link';
import { AlertCircle, ArrowRight, Check, Circle, Eye, EyeOff } from 'lucide-react';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { IdentityFields } from '@/features/auth/components/IdentityFields';
import { ProfileFields } from '@/features/auth/components/ProfileFields';
import { TermsConsent } from '@/features/auth/components/TermsConsent';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '@/features/auth/client';
import {
  useRegisterForm,
  type RegisterInitialPrefill,
} from '@/features/auth/use-register-form';
import { Reveal } from '@/components/ui/Reveal';
import { Magnetic } from '@/components/ui/Magnetic';

export function RegisterForm({
  next,
  initialPrefill,
}: {
  next: string;
  initialPrefill?: RegisterInitialPrefill;
}) {
  const {
    email,
    setEmail,
    emailError,
    validateEmail,
    emailRef,
    password,
    setPassword,
    confirm,
    setConfirm,
    showPassword,
    setShowPassword,
    showConfirm,
    setShowConfirm,
    passwordStrength,
    passwordChecklist,
    passwordError,
    confirmError,
    passwordRef,
    confirmRef,
    username,
    setUsername,
    usernameError,
    usernameStatus,
    usernameRef,
    displayName,
    setDisplayName,
    displayNameError,
    setDisplayNameError,
    organization,
    setOrganization,
    professionalArea,
    setProfessionalArea,
    acceptTerms,
    setAcceptTerms,
    termsError,
    termsRef,
    error,
    isSaving,
    honeypot,
    setHoneypot,
    handleSubmit,
  } = useRegisterForm(next, initialPrefill);

  const softInputClass =
    'w-full h-11 px-4 rounded-lg bg-[#ECE9E2] border border-[var(--border-hairline)] focus:bg-[#E5E1D8] focus:ring-1 focus:ring-[var(--accent-editorial)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/70 text-sm transition-colors outline-none';
  const labelClass = 'block text-xs font-medium text-[var(--text-secondary)] pl-1';

  const loginHref =
    next && next !== '/artigos'
      ? `/login?${new URLSearchParams({ next })}`
      : '/login';

  return (
    <AuthSplitLayout>
      <div className="w-full space-y-6">
        <div className="space-y-2">
          <Reveal variant="clip">
            <h1 className="font-editorial text-4xl sm:text-[2.6rem] font-normal tracking-tight text-[var(--text-primary)] leading-[1.08]">
              Crie sua conta.
            </h1>
          </Reveal>
          <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
            Acesse todos os módulos da Base SST, salve artigos na Minha Lista e acompanhe revisões normativas.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {error && (
            <div
              id="register-error-msg"
              role="alert"
              data-tone="danger"
              className="p-3 rounded-lg border border-red-500/20 bg-red-500/10 text-red-700 text-xs font-medium text-center"
            >
              {error}
            </div>
          )}

          {/* Campo honeypot anti-bot invisível */}
          <div aria-hidden="true" className="sr-only">
            <label htmlFor="register-website">Website</label>
            <input
              id="register-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
            />
          </div>

          <IdentityFields
            idPrefix="register"
            username={username}
            displayName={displayName}
            onUsernameChange={setUsername}
            onDisplayNameChange={(value) => {
              setDisplayName(value);
              if (displayNameError) setDisplayNameError(null);
            }}
            usernameStatus={usernameStatus}
            usernameError={usernameError}
            displayNameError={displayNameError}
            usernameRef={usernameRef}
            inputClass={softInputClass}
            labelClass={labelClass}
          />

          {/* Email */}
          <div className="group space-y-1.5">
            <label
              htmlFor="register-email"
              className={`${labelClass} group-focus-within:text-[var(--text-primary)] transition-colors duration-300`}
            >
              Email
            </label>
            <div className="relative">
              <input
                id="register-email"
                ref={emailRef}
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => validateEmail(email)}
                required
                placeholder="nome@empresa.com.br"
                aria-invalid={Boolean(emailError) || undefined}
                aria-describedby={emailError ? 'register-email-error' : undefined}
                className={softInputClass}
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-2 right-2 h-[2px] origin-left scale-x-0 bg-[var(--accent-editorial)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:scale-x-100"
              />
            </div>
            {emailError && (
              <p id="register-email-error" className="text-xs text-red-600 pl-1">
                {emailError}
              </p>
            )}
          </div>

          {/* Senha e Confirmação */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="group space-y-1.5">
              <label
                htmlFor="register-password"
                className={`${labelClass} group-focus-within:text-[var(--text-primary)] transition-colors duration-300`}
              >
                Senha
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  ref={passwordRef}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  maxLength={PASSWORD_MAX_LENGTH}
                  placeholder={`Mínimo ${PASSWORD_MIN_LENGTH} caracteres`}
                  aria-invalid={Boolean(passwordError) || undefined}
                  aria-describedby={passwordError ? 'register-password-error' : 'register-password-hint'}
                  className={`${softInputClass} pr-10`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-2 right-2 h-[2px] origin-left scale-x-0 bg-[var(--accent-editorial)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:scale-x-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors focus:outline-none cursor-pointer"
                  aria-label={showPassword ? 'Ocultar senha' : 'Exibir senha'}
                >
                  {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
              {password ? (
                <div className="space-y-1 px-1">
                  <div className="h-1 w-full rounded-full bg-black/10 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${passwordStrength.color}`}
                      style={{ width: `${Math.max(15, (passwordStrength.score / 4) * 100)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Força: <span className="font-medium text-[var(--text-primary)]">{passwordStrength.label}</span>
                  </p>
                </div>
              ) : (
                <p id="register-password-hint" className="text-[11px] text-[var(--text-muted)] pl-1">
                  Entre {PASSWORD_MIN_LENGTH} e {PASSWORD_MAX_LENGTH} caracteres.
                </p>
              )}
              {passwordError && (
                <p id="register-password-error" className="text-xs text-red-600 pl-1">
                  {passwordError}
                </p>
              )}
            </div>

            <div className="group space-y-1.5">
              <label
                htmlFor="register-confirm"
                className={`${labelClass} group-focus-within:text-[var(--text-primary)] transition-colors duration-300`}
              >
                Confirmar senha
              </label>
              <div className="relative">
                <input
                  id="register-confirm"
                  ref={confirmRef}
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                  placeholder="Repita a senha"
                  aria-invalid={Boolean(confirmError) || (confirm.length > 0 && password !== confirm) || undefined}
                  aria-describedby={confirmError ? 'register-confirm-error' : confirm.length > 0 ? 'register-confirm-status' : undefined}
                  className={`${softInputClass} pr-10 ${
                    confirm.length > 0
                      ? password === confirm
                        ? 'border-emerald-600/50 focus:ring-emerald-600'
                        : 'border-red-500/50 focus:ring-red-500'
                      : ''
                  }`}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-0 left-2 right-2 h-[2px] origin-left scale-x-0 bg-[var(--accent-editorial)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-focus-within:scale-x-100"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors focus:outline-none cursor-pointer"
                  aria-label={showConfirm ? 'Ocultar confirmação de senha' : 'Exibir confirmação de senha'}
                >
                  {showConfirm ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
              {confirm.length > 0 && !confirmError && (
                <p
                  id="register-confirm-status"
                  data-testid="password-match-status"
                  role="status"
                  aria-live="polite"
                  className={`flex items-center gap-1.5 text-xs pl-1 ${
                    password === confirm ? 'text-emerald-700 font-medium' : 'text-red-600'
                  }`}
                >
                  {password === confirm ? (
                    <>
                      <Check size={13} aria-hidden="true" className="shrink-0" />
                      <span>As senhas coincidem</span>
                    </>
                  ) : (
                    <>
                      <AlertCircle size={13} aria-hidden="true" className="shrink-0" />
                      <span>As senhas não conferem</span>
                    </>
                  )}
                </p>
              )}
              {confirmError && (
                <p id="register-confirm-error" className="text-xs text-red-600 pl-1">
                  {confirmError}
                </p>
              )}
            </div>
          </div>

          {/* Checklist de requisitos mínimos da senha */}
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-paper)] px-3.5 py-3 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[var(--text-muted)]">
              Requisitos mínimos da senha
            </p>
            <ul
              role="list"
              aria-label="Requisitos mínimos da senha"
              aria-live="polite"
              className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5"
            >
              {passwordChecklist.map((req) => (
                <li
                  key={req.id}
                  data-met={req.met ? 'true' : 'false'}
                  className={`flex items-center gap-2 text-xs transition-colors duration-200 ${
                    req.met ? 'text-emerald-700 font-medium' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {req.met ? (
                    <Check size={13} aria-hidden="true" className="shrink-0 text-emerald-600" />
                  ) : (
                    <Circle size={12} aria-hidden="true" className="shrink-0 opacity-50" />
                  )}
                  <span>{req.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <ProfileFields
            idPrefix="register"
            organization={organization}
            professionalArea={professionalArea}
            onOrganizationChange={setOrganization}
            onProfessionalAreaChange={setProfessionalArea}
            inputClass={softInputClass}
            labelClass={labelClass}
          />

          <div className="pt-1">
            <TermsConsent
              id="register-terms"
              checked={acceptTerms}
              onChange={setAcceptTerms}
              error={termsError}
              inputRef={termsRef}
            />
          </div>

          <div className="pt-2">
            <Magnetic strength={0.15} className="block w-full">
              <button
                type="submit"
                disabled={isSaving}
                className="group w-full h-11 px-6 rounded-full font-semibold text-sm tracking-wide bg-spectral-gradient text-white hover:opacity-95 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-sm"
              >
                {isSaving ? (
                  <>
                    <span className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>Criando conta…</span>
                  </>
                ) : (
                  <>
                    <span>Criar conta</span>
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

          <p className="pt-2 text-center text-xs text-[var(--text-secondary)]">
            Já possui uma conta?{' '}
            <Link
              href={loginHref}
              className="font-semibold text-[var(--accent-editorial)] hover:underline underline-offset-4"
            >
              Entrar
            </Link>
          </p>
        </form>
      </div>
    </AuthSplitLayout>
  );
}
