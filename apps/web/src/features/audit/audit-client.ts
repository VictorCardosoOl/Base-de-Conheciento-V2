'use client';

import type { AuditAction, AuditSeverity } from './audit-types';

export interface ClientAuditEventPayload {
  action: AuditAction;
  summary: string;
  severity?: AuditSeverity;
  targetType?: string;
  targetId?: string;
  identifier?: string;
}

/**
 * Registra eventos de auditoria no servidor (`/api/audit-logs`) de forma não-bloqueante.
 * Nunca bloqueia o fluxo do usuário e nunca envia senhas ou tokens.
 */
export function recordClientAuditEvent(payload: ClientAuditEventPayload): void {
  if (typeof window === 'undefined' || typeof fetch !== 'function') return;

  try {
    void fetch('/api/audit-logs', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Auditoria nunca deve quebrar o fluxo da UI (inclusive em ambientes de teste sem servidor).
  }
}
