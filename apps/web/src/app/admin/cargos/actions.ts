'use server';

import { revalidatePath } from 'next/cache';
import {
  USER_ADMIN_ROLES,
  AuthServiceUnavailableError,
  authorizeAction,
  loadSessionDeps,
  type AuthenticatedSession,
  type SessionDeps,
} from '@/features/auth/session';
import {
  createCompanyRole,
  updateCompanyRole,
  deleteCompanyRole,
  type CompanyRoleItem,
} from '@/features/auth/roles-client';
import type { AdminApiResult } from '@/features/auth/users';
import { UUID_RE } from '@/lib/admin-params';

type RoleActionFailure =
  | 'unauthenticated'
  | 'session_expired'
  | 'password_change_required'
  | 'forbidden'
  | 'unavailable'
  | 'invalid_input'
  | 'not_found'
  | 'already_decided'
  | 'username_taken'
  | 'email_taken';

async function authorizeRoleAction(): Promise<
  | { ok: true; session: AuthenticatedSession }
  | { ok: false; error: RoleActionFailure }
> {
  let deps: SessionDeps;
  try {
    deps = await loadSessionDeps();
  } catch (error) {
    if (error instanceof AuthServiceUnavailableError) {
      return { ok: false, error: 'unavailable' };
    }
    throw error;
  }
  const auth = await authorizeAction(USER_ADMIN_ROLES, deps);
  return auth.ok ? { ok: true, session: auth.session } : { ok: false, error: auth.reason };
}

function resolveTenantCompanyId(
  userCompanyId: string | null | undefined,
  requestedCompanyId: string | null | undefined
): string | null {
  if (userCompanyId) return userCompanyId;
  const trimmed = requestedCompanyId?.trim();
  return trimmed && UUID_RE.test(trimmed) ? trimmed : null;
}

export async function createRoleAction(
  companyId: string | null | undefined,
  payload: {
    name: string;
    description?: string;
    is_default?: boolean;
    permissions: string[];
  }
): Promise<AdminApiResult<CompanyRoleItem> | { ok: false; error: RoleActionFailure }> {
  const auth = await authorizeRoleAction();
  if (!auth.ok) return auth;

  const trimmedName = payload.name?.trim();
  if (!trimmedName) {
    return { ok: false, error: 'invalid_input' };
  }

  const effectiveCompanyId = resolveTenantCompanyId(auth.session.user.companyId, companyId);
  const res = await createCompanyRole(
    auth.session.accessToken,
    { ...payload, name: trimmedName },
    effectiveCompanyId
  );
  if (res.ok) {
    revalidatePath('/admin/cargos');
  }
  return res;
}

export async function updateRoleAction(
  roleId: string,
  companyId: string | null | undefined,
  payload: {
    name?: string;
    description?: string;
    is_default?: boolean;
    permissions?: string[];
  }
): Promise<AdminApiResult<CompanyRoleItem> | { ok: false; error: RoleActionFailure }> {
  const auth = await authorizeRoleAction();
  if (!auth.ok) return auth;

  const trimmedRoleId = roleId?.trim();
  if (!trimmedRoleId || !UUID_RE.test(trimmedRoleId)) {
    return { ok: false, error: 'invalid_input' };
  }

  const effectiveCompanyId = resolveTenantCompanyId(auth.session.user.companyId, companyId);
  const res = await updateCompanyRole(
    auth.session.accessToken,
    trimmedRoleId,
    payload,
    effectiveCompanyId
  );
  if (res.ok) {
    revalidatePath('/admin/cargos');
  }
  return res;
}

export async function deleteRoleAction(
  roleId: string,
  companyId: string | null | undefined
): Promise<AdminApiResult<void> | { ok: false; error: RoleActionFailure }> {
  const auth = await authorizeRoleAction();
  if (!auth.ok) return auth;

  const trimmedRoleId = roleId?.trim();
  if (!trimmedRoleId || !UUID_RE.test(trimmedRoleId)) {
    return { ok: false, error: 'invalid_input' };
  }

  const effectiveCompanyId = resolveTenantCompanyId(auth.session.user.companyId, companyId);
  const res = await deleteCompanyRole(
    auth.session.accessToken,
    trimmedRoleId,
    effectiveCompanyId
  );
  if (res.ok) {
    revalidatePath('/admin/cargos');
  }
  return res;
}
