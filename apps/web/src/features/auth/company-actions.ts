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
  return auth.ok ? { ...auth, config: session.config } : { ok: false, error: auth.reason };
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

  const res = await updateCompany(auth.config, auth.session.accessToken, companyId, input);
  if (!res.ok) {
    return { ok: false, error: res.error };
  }

  revalidatePath('/admin/empresas');
  return { ok: true, company: res.value };
}

