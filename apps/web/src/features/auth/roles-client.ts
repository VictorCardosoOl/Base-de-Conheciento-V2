import 'server-only';

import { parseAuthConfig } from './config';
import { executeAuthServiceCall, mapReplyFailure, type InternalApiReply } from './admin-client';
import type { AdminApiResult } from './users';

export interface CompanyRoleItem {
  id: string;
  company_id: string;
  name: string;
  description: string | null;
  is_default: boolean;
  permissions: string[];
  users_count: number;
}

export interface CompanyRoleList {
  roles: CompanyRoleItem[];
  total: number;
}

export async function fetchCompanyRoles(
  accessToken: string,
  companyId?: string | null
): Promise<AdminApiResult<CompanyRoleList>> {
  const config = parseAuthConfig();
  const query = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
  const reply = await executeAuthServiceCall(config, accessToken, `/admin/roles${query}`, {
    method: 'GET',
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  return { ok: true, value: reply.body as CompanyRoleList };
}

export async function createCompanyRole(
  accessToken: string,
  payload: {
    name: string;
    description?: string;
    is_default?: boolean;
    permissions: string[];
  },
  companyId?: string | null
): Promise<AdminApiResult<CompanyRoleItem>> {
  const config = parseAuthConfig();
  const query = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
  const reply = await executeAuthServiceCall(config, accessToken, `/admin/roles${query}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  return { ok: true, value: reply.body as CompanyRoleItem };
}

export async function updateCompanyRole(
  accessToken: string,
  roleId: string,
  payload: {
    name?: string;
    description?: string;
    is_default?: boolean;
    permissions?: string[];
  },
  companyId?: string | null
): Promise<AdminApiResult<CompanyRoleItem>> {
  const config = parseAuthConfig();
  const query = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
  const reply = await executeAuthServiceCall(config, accessToken, `/admin/roles/${roleId}${query}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  return { ok: true, value: reply.body as CompanyRoleItem };
}

export async function deleteCompanyRole(
  accessToken: string,
  roleId: string,
  companyId?: string | null
): Promise<AdminApiResult<void>> {
  const config = parseAuthConfig();
  const query = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
  const reply = await executeAuthServiceCall(config, accessToken, `/admin/roles/${roleId}${query}`, {
    method: 'DELETE',
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  return { ok: true, value: undefined };
}
