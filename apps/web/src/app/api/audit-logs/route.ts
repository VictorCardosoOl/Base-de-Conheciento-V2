import { NextRequest, NextResponse } from 'next/server';
import {
  AuthServiceUnavailableError,
  authorizeAction,
  CONTENT_ROLES,
  fetchCurrentUser,
  loadSessionDeps,
  USER_ADMIN_ROLES,
  verifyAccessToken,
  type CurrentUser,
} from '@/features/auth/session';
import { appendAuditLog, formatAuditLogsCsv, queryAuditLogs } from '@/features/audit/audit-store';
import {
  ANONYMOUS_ALLOWED_AUDIT_ACTIONS,
  CLIENT_ALLOWED_AUDIT_ACTIONS,
  CONTENT_AUDIT_ACTIONS,
  type AuditAction,
  type AuditSeverity,
} from '@/features/audit/audit-types';

export const dynamic = 'force-dynamic';

const AUDIT_POST_LIMIT = 30;
const AUDIT_POST_WINDOW_MS = 60_000;
const postRateBuckets = new Map<string, number[]>();

export function resetAuditPostRateLimit(): void {
  postRateBuckets.clear();
}

function isRateLimited(key: string, now = Date.now()): boolean {
  const cutoff = now - AUDIT_POST_WINDOW_MS;
  const timestamps = (postRateBuckets.get(key) ?? []).filter((t) => t > cutoff);
  if (timestamps.length >= AUDIT_POST_LIMIT) {
    postRateBuckets.set(key, timestamps);
    return true;
  }
  timestamps.push(now);
  postRateBuckets.set(key, timestamps);
  if (postRateBuckets.size > 2000) {
    for (const [bucketKey, times] of postRateBuckets.entries()) {
      if (times.every((t) => t <= cutoff)) postRateBuckets.delete(bucketKey);
    }
  }
  return false;
}

function extractClientIp(request: NextRequest): string | null {
  const trustedProxyCount = Math.max(0, Number(process.env.TRUSTED_PROXY_COUNT ?? '0') || 0);
  if (trustedProxyCount > 0) {
    const forwarded = request.headers.get('x-forwarded-for');
    if (forwarded) {
      const parts = forwarded
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
      if (parts.length > 0) {
        const idx = Math.max(0, parts.length - trustedProxyCount);
        return parts[idx] ?? null;
      }
    }
  }
  return request.headers.get('x-real-ip')?.trim() || null;
}

const VALID_SEVERITIES: ReadonlySet<string> = new Set(['info', 'warning', 'critical']);

export async function GET(request: NextRequest) {
  const auth = await authorizeAction(USER_ADMIN_ROLES);
  if (!auth.ok) {
    const status =
      auth.reason === 'unauthenticated' || auth.reason === 'session_expired'
        ? 401
        : auth.reason === 'unavailable'
          ? 503
          : 403;
    return NextResponse.json({ error: auth.reason }, { status });
  }

  const params = request.nextUrl.searchParams;
  const q = params.get('q') ?? undefined;
  const action = (params.get('action') ?? '') as AuditAction | '';
  const severityRaw = params.get('severity') ?? '';
  const severity = (VALID_SEVERITIES.has(severityRaw) ? severityRaw : '') as AuditSeverity | '';
  const limitRaw = Number(params.get('limit') ?? '50');
  const offsetRaw = Number(params.get('offset') ?? '0');
  const limit = Number.isFinite(limitRaw) ? limitRaw : 50;
  const offset = Number.isFinite(offsetRaw) ? offsetRaw : 0;

  const result = await queryAuditLogs({
    q,
    action,
    severity,
    companyId: auth.session.user.companyId ?? undefined,
    limit: params.get('format') === 'csv' ? 200 : limit,
    offset: params.get('format') === 'csv' ? 0 : offset,
  });

  if (params.get('format') === 'csv') {
    const csv = formatAuditLogsCsv(result.items);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="audit-logs.csv"',
        'Cache-Control': 'private, no-store',
      },
    });
  }

  return NextResponse.json(result, {
    status: 200,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: 'invalid_origin' }, { status: 403 });
  }

  const clientIp = extractClientIp(request);
  if (isRateLimited(clientIp ?? 'unknown')) {
    return NextResponse.json(
      { error: 'rate_limited' },
      { status: 429, headers: { 'Retry-After': '60', 'Cache-Control': 'private, no-store' } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'invalid_payload' }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  const action = typeof record.action === 'string' ? (record.action as AuditAction) : null;
  const summary = typeof record.summary === 'string' ? record.summary.trim() : '';

  if (!action || !CLIENT_ALLOWED_AUDIT_ACTIONS.has(action) || !summary) {
    return NextResponse.json({ error: 'invalid_action' }, { status: 400 });
  }

  const severity: AuditSeverity =
    typeof record.severity === 'string' && VALID_SEVERITIES.has(record.severity)
      ? (record.severity as AuditSeverity)
      : 'info';

  // Resolve identidade estritamente no servidor (nunca confia em role/userId enviado pelo cliente).
  let actor: CurrentUser | null = null;
  try {
    const deps = await loadSessionDeps();
    const state = await verifyAccessToken(
      await deps.readAccessToken(),
      deps.config,
      deps.keySet
    );
    if (state.status === 'valid') {
      actor = await fetchCurrentUser(state.token, deps.config, deps.fetchImpl);
    }
  } catch (error) {
    if (!(error instanceof AuthServiceUnavailableError)) {
      console.warn('[audit-logs] Falha inesperada ao resolver ator da requisição');
    }
    actor = null;
  }

  if (!ANONYMOUS_ALLOWED_AUDIT_ACTIONS.has(action)) {
    if (!actor) {
      return NextResponse.json({ error: 'unauthenticated' }, { status: 401 });
    }
    if (CONTENT_AUDIT_ACTIONS.has(action) && !CONTENT_ROLES.includes(actor.role)) {
      return NextResponse.json({ error: 'forbidden' }, { status: 403 });
    }
  }

  const identifierHint =
    !actor && typeof record.identifier === 'string' ? record.identifier.trim().slice(0, 254) : null;

  const saved = await appendAuditLog({
    action,
    severity,
    actorId: actor?.id ?? null,
    actorEmail: actor?.email ?? (identifierHint?.includes('@') ? identifierHint : null),
    actorUsername: actor?.username ?? (!identifierHint?.includes('@') ? identifierHint : null),
    actorRole: actor?.role ?? null,
    companyId: actor?.companyId ?? null,
    targetType: typeof record.targetType === 'string' ? record.targetType : null,
    targetId: typeof record.targetId === 'string' ? record.targetId : null,
    ipAddress: clientIp,
    userAgent: request.headers.get('user-agent'),
    summary,
  });

  return NextResponse.json(
    { ok: true, id: saved.id },
    { status: 201, headers: { 'Cache-Control': 'private, no-store' } }
  );
}
