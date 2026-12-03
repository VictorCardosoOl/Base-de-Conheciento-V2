'use server';

import { revalidatePath } from 'next/cache';
import { requireSession } from '@/features/auth/session';
import {
  createCompanyRole,
  updateCompanyRole,
  deleteCompanyRole,
} from '@/features/auth/roles-client';

export async function createRoleAction(
  companyId: string | null | undefined,
  payload: {
    name: string;
    description?: string;
    is_default?: boolean;
    permissions: string[];
  }
) {
  const session = await requireSession('/admin/cargos', { roles: ['admin', 'editor'] });
  const res = await createCompanyRole(
    session.accessToken,
    payload,
    companyId || session.user.companyId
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
) {
  const session = await requireSession('/admin/cargos', { roles: ['admin', 'editor'] });
  const res = await updateCompanyRole(
    session.accessToken,
    roleId,
    payload,
    companyId || session.user.companyId
  );
  if (res.ok) {
    revalidatePath('/admin/cargos');
  }
  return res;
}

export async function deleteRoleAction(
  roleId: string,
  companyId: string | null | undefined
) {
  const session = await requireSession('/admin/cargos', { roles: ['admin', 'editor'] });
  const res = await deleteCompanyRole(
    session.accessToken,
    roleId,
    companyId || session.user.companyId
  );
  if (res.ok) {
    revalidatePath('/admin/cargos');
  }
  return res;
}
