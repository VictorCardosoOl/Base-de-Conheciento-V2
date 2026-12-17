'use server';

import { revalidatePath } from 'next/cache';
import {
  USER_ADMIN_ROLES,
  AuthServiceUnavailableError,
  authorizeAction,
  loadSessionDeps,
  type AuthenticatedSession,
  type SessionDeps,
} from './session';
import {
  createCompany,
  updateCompany,
  type CompanyPlan,
  type CreateCompanyPayload,
  type ManagedCompany,
  type UpdateCompanyPayload,
} from './companies';
import type { AdminApiError } from './users';
import { UUID_RE } from '@/lib/admin-params';

export type CompanyActionError =
  | AdminApiError
  | 'password_change_required'
  | 'invalid_input';

export type CompanyActionResult<T = ManagedCompany> =
  | { ok: true; company: T }
  | { ok: false; error: CompanyActionError };

const VALID_PLANS: CompanyPlan[] = ['starter', 'pro', 'enterprise'];

async function authorize(): Promise<
  | { ok: true; session: AuthenticatedSession; config: SessionDeps['config'] }
  | { ok: false; error: CompanyActionError }
> {
  let session: SessionDeps;
  try {
    session = await loadSessionDeps();
  } catch (error) {
    if (error instanceof AuthServiceUnavailableError) return { ok: false, error: 'unavailable' };
    throw error;
  }
  const auth = await authorizeAction(USER_ADMIN_ROLES, session);
  if (!auth.ok) return { ok: false, error: auth.reason };
  // Apenas Super Admin (companyId === null) pode criar ou alterar empresas clientes.
  if (auth.session.user.companyId !== null) {
    return { ok: false, error: 'forbidden' };
  }
  return { ...auth, config: session.config };
}

export async function createCompanyAction(
  input: {
    name: string;
    tradeName?: string;
    cnpj?: string;
    plan: CompanyPlan;
    maxUsers: number;
    contactEmail?: string;
    contactPhone?: string;
  }
): Promise<CompanyActionResult> {
  const auth = await authorize();
  if (!auth.ok) return auth;

  if (!input.name || input.name.trim().length === 0) {
    return { ok: false, error: 'invalid_input' };
  }

  if (!VALID_PLANS.includes(input.plan)) {
    return { ok: false, error: 'invalid_input' };
  }

  const payload: CreateCompanyPayload = {
    name: input.name.trim(),
    tradeName: input.tradeName?.trim() || undefined,
    cnpj: input.cnpj?.trim() || undefined,
    plan: input.plan,
    maxUsers: Math.max(1, Number(input.maxUsers) || 10),
    contactEmail: input.contactEmail?.trim() || undefined,
    contactPhone: input.contactPhone?.trim() || undefined,
  };

  const res = await createCompany(auth.config, auth.session.accessToken, payload);
  if (!res.ok) {
    return { ok: false, error: res.error };
  }

  revalidatePath('/admin/empresas');
  return { ok: true, company: res.value };
}

export async function updateCompanyAction(
  companyId: string,
  input: UpdateCompanyPayload
): Promise<CompanyActionResult> {
  const auth = await authorize();
  if (!auth.ok) return auth;

  const trimmedCompanyId = companyId?.trim();
  if (!trimmedCompanyId || !UUID_RE.test(trimmedCompanyId)) {
    return { ok: false, error: 'invalid_input' };
  }
  if (input.plan !== undefined && !VALID_PLANS.includes(input.plan)) {
    return { ok: false, error: 'invalid_input' };
  }
  if (input.name !== undefined && input.name.trim().length === 0) {
    return { ok: false, error: 'invalid_input' };
  }
  if (input.maxUsers !== undefined && (!Number.isFinite(input.maxUsers) || input.maxUsers < 1)) {
    return { ok: false, error: 'invalid_input' };
  }

  const sanitizedInput: UpdateCompanyPayload = {
    ...input,
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
  };

  const res = await updateCompany(auth.config, auth.session.accessToken, trimmedCompanyId, sanitizedInput);
  if (!res.ok) {
    return { ok: false, error: res.error };
  }

  revalidatePath('/admin/empresas');
  return { ok: true, company: res.value };
}

