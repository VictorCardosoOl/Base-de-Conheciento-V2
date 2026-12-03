import 'server-only';

import type { AuthConfig } from './config';
import type { AdminApiResult } from './users';
import { executeAuthServiceCall, mapReplyFailure } from './admin-client';

export type CompanyPlan = 'starter' | 'pro' | 'enterprise';

export interface ManagedCompany {
  id: string;
  name: string;
  tradeName: string | null;
  cnpj: string | null;
  plan: CompanyPlan;
  maxUsers: number;
  isActive: boolean;
  contactEmail: string | null;
  contactPhone: string | null;
  createdAt: string;
  updatedAt: string;
  activeUsersCount: number;
}

export interface CompanyPage {
  items: ManagedCompany[];
  total: number;
  limit: number;
  offset: number;
}

export interface CreateCompanyPayload {
  name: string;
  tradeName?: string;
  cnpj?: string;
  plan: CompanyPlan;
  maxUsers: number;
  contactEmail?: string;
  contactPhone?: string;
}

export interface UpdateCompanyPayload {
  name?: string;
  tradeName?: string;
  cnpj?: string;
  plan?: CompanyPlan;
  maxUsers?: number;
  isActive?: boolean;
  contactEmail?: string;
  contactPhone?: string;
}

type Config = Pick<AuthConfig, 'internalUrl'>;

function mapCompany(raw: any): ManagedCompany {
  return {
    id: raw.id,
    name: raw.name,
    tradeName: raw.trade_name ?? null,
    cnpj: raw.cnpj ?? null,
    plan: raw.plan,
    maxUsers: raw.max_users,
    isActive: Boolean(raw.is_active),
    contactEmail: raw.contact_email ?? null,
    contactPhone: raw.contact_phone ?? null,
    createdAt: raw.created_at,
    updatedAt: raw.updated_at,
    activeUsersCount: Number(raw.active_users_count || 0),
  };
}

export async function listCompanies(
  config: Config,
  token: string,
  params: { limit?: number; offset?: number; q?: string } = {}
): Promise<AdminApiResult<CompanyPage>> {
  const query = new URLSearchParams();
  if (params.limit) query.set('limit', String(params.limit));
  if (params.offset) query.set('offset', String(params.offset));
  if (params.q) query.set('q', params.q);

  const qs = query.toString();
  const reply = await executeAuthServiceCall(config, token, `/admin/companies${qs ? `?${qs}` : ''}`);

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }

  const raw = reply.body as { items: any[]; total: number; limit: number; offset: number };
  return {
    ok: true,
    value: {
      items: Array.isArray(raw?.items) ? raw.items.map(mapCompany) : [],
      total: raw?.total ?? 0,
      limit: raw?.limit ?? 50,
      offset: raw?.offset ?? 0,
    },
  };
}

export async function createCompany(
  config: Config,
  token: string,
  payload: CreateCompanyPayload
): Promise<AdminApiResult<ManagedCompany>> {
  const reply = await executeAuthServiceCall(config, token, '/admin/companies', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: payload.name,
      trade_name: payload.tradeName || null,
      cnpj: payload.cnpj || null,
      plan: payload.plan,
      max_users: payload.maxUsers,
      contact_email: payload.contactEmail || null,
      contact_phone: payload.contactPhone || null,
    }),
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }

  return { ok: true, value: mapCompany(reply.body) };
}

export async function updateCompany(
  config: Config,
  token: string,
  companyId: string,
  payload: UpdateCompanyPayload
): Promise<AdminApiResult<ManagedCompany>> {
  const reply = await executeAuthServiceCall(config, token, `/admin/companies/${companyId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(payload.name !== undefined ? { name: payload.name } : {}),
      ...(payload.tradeName !== undefined ? { trade_name: payload.tradeName } : {}),
      ...(payload.cnpj !== undefined ? { cnpj: payload.cnpj } : {}),
      ...(payload.plan !== undefined ? { plan: payload.plan } : {}),
      ...(payload.maxUsers !== undefined ? { max_users: payload.maxUsers } : {}),
      ...(payload.isActive !== undefined ? { is_active: payload.isActive } : {}),
      ...(payload.contactEmail !== undefined ? { contact_email: payload.contactEmail } : {}),
      ...(payload.contactPhone !== undefined ? { contact_phone: payload.contactPhone } : {}),
    }),
  });

  if (!reply.ok) {
    return { ok: false, error: mapReplyFailure(reply) };
  }

  return { ok: true, value: mapCompany(reply.body) };
}

