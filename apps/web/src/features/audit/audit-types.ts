export type AuditSeverity = 'info' | 'warning' | 'critical';

export type AuditAction =
  | 'auth.login_success'
  | 'auth.login_failed'
  | 'auth.login_code_requested'
  | 'auth.login_code_verified'
  | 'auth.logout'
  | 'auth.inactivity_logout'
  | 'auth.register'
  | 'article.created'
  | 'article.updated'
  | 'article.deleted'
  | 'admin.logs_viewed'
  | 'security.access_denied';

export const ANONYMOUS_ALLOWED_AUDIT_ACTIONS: ReadonlySet<AuditAction> = new Set<AuditAction>([
  'auth.login_failed',
  'auth.login_code_requested',
]);

export const CONTENT_AUDIT_ACTIONS: ReadonlySet<AuditAction> = new Set<AuditAction>([
  'article.created',
  'article.updated',
  'article.deleted',
]);

export const CLIENT_ALLOWED_AUDIT_ACTIONS: ReadonlySet<AuditAction> = new Set<AuditAction>([
  'auth.login_success',
  'auth.login_failed',
  'auth.login_code_requested',
  'auth.login_code_verified',
  'auth.logout',
  'auth.inactivity_logout',
  'auth.register',
  'article.created',
  'article.updated',
  'article.deleted',
]);

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  'auth.login_success': 'Login realizado',
  'auth.login_failed': 'Falha de login',
  'auth.login_code_requested': 'Código provisório solicitado',
  'auth.login_code_verified': 'Login por código provisório',
  'auth.logout': 'Logout manual',
  'auth.inactivity_logout': 'Logout por inatividade (1h)',
  'auth.register': 'Novo cadastro',
  'article.created': 'Artigo criado',
  'article.updated': 'Artigo atualizado',
  'article.deleted': 'Artigo excluído',
  'admin.logs_viewed': 'Logs de auditoria consultados',
  'security.access_denied': 'Acesso negado',
};

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: AuditAction;
  severity: AuditSeverity;
  actorId: string | null;
  actorEmail: string | null;
  actorUsername: string | null;
  actorRole: string | null;
  companyId: string | null;
  targetType: string | null;
  targetId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  summary: string;
}

export interface AuditLogQuery {
  q?: string;
  action?: AuditAction | '';
  severity?: AuditSeverity | '';
  companyId?: string | null;
  limit?: number;
  offset?: number;
}

export interface AuditLogSummary {
  total: number;
  info: number;
  warning: number;
  critical: number;
  uniqueActors: number;
}

export interface AuditLogPageResult {
  items: AuditLogEntry[];
  total: number;
  limit: number;
  offset: number;
  summary: AuditLogSummary;
}
