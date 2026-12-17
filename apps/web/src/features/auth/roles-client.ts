import 'server-only';

import { AuthConfigError, parseAuthConfig, type AuthConfig } from './config';
import { executeAuthServiceCall, mapReplyFailure } from './admin-client';
import type { AdminApiResult } from './users';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeParseAuthConfig(): AuthConfig | null {
  try {
    return parseAuthConfig();
  } catch (error) {
    if (error instanceof AuthConfigError) return null;
    throw error;
  }
}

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
  const config = safeParseAuthConfig();
  if (!config) return { ok: false, error: 'unavailable' };

  const query = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
  const reply = await executeAuthServiceCall(config, accessToken, `/admin/roles${query}`, {
    method: 'GET',
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  const body = reply.body;
  if (!body || typeof body !== 'object' || !Array.isArray((body as CompanyRoleList).roles)) {
    return { ok: false, error: 'unavailable' };
  }
  return { ok: true, value: body as CompanyRoleList };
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
  const config = safeParseAuthConfig();
  if (!config) return { ok: false, error: 'unavailable' };

  const query = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
  const reply = await executeAuthServiceCall(config, accessToken, `/admin/roles${query}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  const body = reply.body;
  if (!body || typeof body !== 'object' || typeof (body as CompanyRoleItem).id !== 'string') {
    return { ok: false, error: 'unavailable' };
  }
  return { ok: true, value: body as CompanyRoleItem };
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
  const trimmedRoleId = roleId?.trim();
  if (!trimmedRoleId || !UUID_RE.test(trimmedRoleId)) {
    return { ok: false, error: 'invalid_input' };
  }
  const config = safeParseAuthConfig();
  if (!config) return { ok: false, error: 'unavailable' };

  const query = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
  const reply = await executeAuthServiceCall(
    config,
    accessToken,
    `/admin/roles/${encodeURIComponent(trimmedRoleId)}${query}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  const body = reply.body;
  if (!body || typeof body !== 'object' || typeof (body as CompanyRoleItem).id !== 'string') {
    return { ok: false, error: 'unavailable' };
  }
  return { ok: true, value: body as CompanyRoleItem };
}

export async function deleteCompanyRole(
  accessToken: string,
  roleId: string,
  companyId?: string | null
): Promise<AdminApiResult<void>> {
  const trimmedRoleId = roleId?.trim();
  if (!trimmedRoleId || !UUID_RE.test(trimmedRoleId)) {
    return { ok: false, error: 'invalid_input' };
  }
  const config = safeParseAuthConfig();
  if (!config) return { ok: false, error: 'unavailable' };

  const query = companyId ? `?company_id=${encodeURIComponent(companyId)}` : '';
  const reply = await executeAuthServiceCall(
    config,
    accessToken,
    `/admin/roles/${encodeURIComponent(trimmedRoleId)}${query}`,
    {
      method: 'DELETE',
    }
  );

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }
  return { ok: true, value: undefined };
}
