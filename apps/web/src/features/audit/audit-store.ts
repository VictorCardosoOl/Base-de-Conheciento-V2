import 'server-only';

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AuditAction,
  AuditLogEntry,
  AuditLogPageResult,
  AuditLogQuery,
  AuditSeverity,
} from './audit-types';

function getDefaultAuditFile(): string {
  const configured = process.env.AUDIT_LOG_FILE?.trim();
  if (configured) return configured;
  const baseDir = process.env.VERCEL === '1' ? os.tmpdir() : process.cwd();
  return path.join(baseDir, '.data', 'audit-logs.ndjson');
}
const MAX_LINE_BYTES = 16_384;
const MAX_STORED_ENTRIES = Math.max(100, Number(process.env.AUDIT_MAX_ENTRIES) || 5000);
const COMPACTION_WATERMARK = MAX_STORED_ENTRIES + 500;
const writeQueues = new Map<string, Promise<void>>();

function enqueueFileWrite(filePath: string, task: () => Promise<void>): Promise<void> {
  const prev = writeQueues.get(filePath) ?? Promise.resolve();
  const next = prev.then(task, task).finally(() => {
    if (writeQueues.get(filePath) === next) {
      writeQueues.delete(filePath);
    }
  });
  writeQueues.set(filePath, next);
  return next;
}

function sanitizeText(value: string | null | undefined, maxLength = 300): string | null {
  if (!value) return null;
  const cleaned = value
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;
  return cleaned.slice(0, maxLength);
}

export interface AppendAuditInput {
  action: AuditAction;
  severity?: AuditSeverity;
  actorId?: string | null;
  actorEmail?: string | null;
  actorUsername?: string | null;
  actorRole?: string | null;
  companyId?: string | null;
  targetType?: string | null;
  targetId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  summary: string;
}

export async function appendAuditLog(
  input: AppendAuditInput,
  auditFilePath = getDefaultAuditFile()
): Promise<AuditLogEntry> {
  const entry: AuditLogEntry = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    action: input.action,
    severity: input.severity ?? 'info',
    actorId: sanitizeText(input.actorId, 80),
    actorEmail: sanitizeText(input.actorEmail, 254),
    actorUsername: sanitizeText(input.actorUsername, 80),
    actorRole: sanitizeText(input.actorRole, 32),
    companyId: sanitizeText(input.companyId, 80),
    targetType: sanitizeText(input.targetType, 60),
    targetId: sanitizeText(input.targetId, 160),
    ipAddress: sanitizeText(input.ipAddress, 80),
    userAgent: sanitizeText(input.userAgent, 200),
    summary: sanitizeText(input.summary, 300) ?? input.action,
  };

  if (process.env.AUDIT_STDOUT === 'true') {
    process.stdout.write(`${JSON.stringify({ type: 'audit_log', ...entry })}\n`);
  }

  await enqueueFileWrite(auditFilePath, async () => {
    try {
      await fs.promises.mkdir(path.dirname(auditFilePath), { recursive: true });
      await fs.promises.appendFile(auditFilePath, `${JSON.stringify(entry)}\n`, 'utf-8');
    } catch (error) {
      if (process.env.VERCEL === '1') {
        return;
      }
      throw error;
    }

    try {
      const content = await fs.promises.readFile(auditFilePath, 'utf-8');
      const lines = content.split('\n').filter((line) => line.trim().length > 0);
      if (lines.length > COMPACTION_WATERMARK) {
        const trimmed = lines.slice(-MAX_STORED_ENTRIES).join('\n') + '\n';
        await fs.promises.writeFile(auditFilePath, trimmed, 'utf-8');
      }
    } catch {
      // Compactação oportunista não deve falhar o registro principal.
    }
  });
  return entry;
}

async function readAllEntries(auditFilePath: string): Promise<AuditLogEntry[]> {
  let raw = '';
  try {
    raw = await fs.promises.readFile(auditFilePath, 'utf-8');
  } catch {
    return [];
  }

  const lines = raw.split('\n');
  const entries: AuditLogEntry[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.length > MAX_LINE_BYTES) continue;
    try {
      const parsed = JSON.parse(trimmed) as AuditLogEntry;
      if (parsed && typeof parsed.id === 'string' && typeof parsed.action === 'string') {
        entries.push(parsed);
      }
    } catch {
      // ignora linha corrompida sem interromper leitura dos demais registros
    }
  }

  entries.sort((a, b) => (a.timestamp < b.timestamp ? 1 : a.timestamp > b.timestamp ? -1 : 0));
  return entries;
}

export async function queryAuditLogs(
  query: AuditLogQuery = {},
  auditFilePath = getDefaultAuditFile()
): Promise<AuditLogPageResult> {
  const all = await readAllEntries(auditFilePath);
  const searchTerm = (query.q ?? '').trim().toLowerCase();
  const actionFilter = query.action ?? '';
  const severityFilter = query.severity ?? '';
  const limit = Math.min(200, Math.max(1, Math.floor(query.limit ?? 50)));
  const offset = Math.max(0, Math.floor(query.offset ?? 0));

  const filtered = all.filter((item) => {
    if (query.companyId && item.companyId !== query.companyId) return false;
    if (actionFilter && item.action !== actionFilter) return false;
    if (severityFilter && item.severity !== severityFilter) return false;
    if (searchTerm) {
      const haystack = [
        item.summary,
        item.actorEmail,
        item.actorUsername,
        item.actorRole,
        item.action,
        item.targetId,
        item.ipAddress,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(searchTerm)) return false;
    }
    return true;
  });

  let info = 0;
  let warning = 0;
  let critical = 0;
  const actors = new Set<string>();
  for (const item of filtered) {
    if (item.severity === 'critical') critical += 1;
    else if (item.severity === 'warning') warning += 1;
    else info += 1;
    const actorKey = item.actorId ?? item.actorEmail ?? item.actorUsername;
    if (actorKey) actors.add(actorKey);
  }

  return {
    items: filtered.slice(offset, offset + limit),
    total: filtered.length,
    limit,
    offset,
    summary: {
      total: filtered.length,
      info,
      warning,
      critical,
      uniqueActors: actors.size,
    },
  };
}

function escapeCsvCell(value: string | null | undefined): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function formatAuditLogsCsv(items: AuditLogEntry[]): string {
  const header = [
    'ID',
    'Timestamp',
    'Severidade',
    'Ação',
    'Usuário',
    'E-mail',
    'Papel',
    'Alvo',
    'IP',
    'Resumo',
  ]
    .map(escapeCsvCell)
    .join(',');

  const rows = items.map((item) =>
    [
      item.id,
      item.timestamp,
      item.severity,
      item.action,
      item.actorUsername ?? '',
      item.actorEmail ?? '',
      item.actorRole ?? '',
      [item.targetType, item.targetId].filter(Boolean).join(':'),
      item.ipAddress ?? '',
      item.summary,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return [header, ...rows].join('\r\n');
}
