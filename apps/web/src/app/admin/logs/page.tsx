import { requireRole, USER_ADMIN_ROLES } from '@/features/auth/session';
import { appendAuditLog, queryAuditLogs } from '@/features/audit/audit-store';
import { AuditLogsViewer } from './AuditLogsViewer';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/**
 * Painel de Logs de Auditoria: acessível exclusivamente para administradores (`admin`).
 * Editores e usuários comuns recebem HTTP 403 via `requireRole`.
 */
export default async function AdminLogsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { user } = await requireRole(USER_ADMIN_ROLES, '/admin/logs', await searchParams);

  await appendAuditLog({
    action: 'admin.logs_viewed',
    severity: 'info',
    actorId: user.id,
    actorEmail: user.email,
    actorUsername: user.username,
    actorRole: user.role,
    companyId: user.companyId ?? null,
    targetType: 'audit_logs',
    summary: `Logs de auditoria consultados por ${user.username || user.email}.`,
  });

  const initialData = await queryAuditLogs({
    limit: 50,
    offset: 0,
    companyId: user.companyId ?? undefined,
  });

  return <AuditLogsViewer initialData={initialData} />;
}
