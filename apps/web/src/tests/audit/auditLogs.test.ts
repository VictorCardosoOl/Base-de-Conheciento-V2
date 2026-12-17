import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { ReactElement } from 'react';

import { NextRequest } from 'next/server';

const auth = vi.hoisted(() => ({
  roleCalls: [] as unknown[][],
  impl: (async () => ({
    user: {
      id: 'adm-1',
      email: 'admin@empresa.com.br',
      username: 'admin.master',
      displayName: 'Admin',
      role: 'admin',
      companyId: null as string | null,
      mustChangePassword: false,
    },
    accessToken: 'tok',
  })) as (...args: unknown[]) => Promise<unknown>,
  actionAuth: {
    ok: true,
    session: {
      user: {
        id: 'adm-1',
        email: 'admin@empresa.com.br',
        username: 'admin.master',
        displayName: 'Admin',
        role: 'admin',
        companyId: null as string | null,
        mustChangePassword: false,
      },
      accessToken: 'tok',
    },
  } as unknown,
  tokenState: { status: 'missing' } as { status: string; token?: string },
  currentUser: null as unknown,
}));

vi.mock('@/features/auth/session', () => ({
  USER_ADMIN_ROLES: ['admin'],
  CONTENT_ROLES: ['admin', 'editor'],
  AuthServiceUnavailableError: class AuthServiceUnavailableError extends Error {},
  requireRole: (...args: unknown[]) => {
    auth.roleCalls.push(args);
    return auth.impl(...args);
  },
  authorizeAction: async () => auth.actionAuth,
  loadSessionDeps: async () => ({
    config: {},
    keySet: {},
    readAccessToken: async () => auth.tokenState.token,
  }),
  verifyAccessToken: async () => auth.tokenState,
  fetchCurrentUser: async () => auth.currentUser,
}));

vi.mock('@/app/admin/logs/AuditLogsViewer', () => ({ AuditLogsViewer: () => null }));

import {
  appendAuditLog,
  formatAuditLogsCsv,
  queryAuditLogs,
} from '@/features/audit/audit-store';
import {
  GET as auditGetRoute,
  POST as auditPostRoute,
  resetAuditPostRateLimit,
} from '@/app/api/audit-logs/route';
import AdminLogsPage from '@/app/admin/logs/page';
import { AuditLogsViewer } from '@/app/admin/logs/AuditLogsViewer';

describe('audit-store', () => {
  let tempFile: string;

  beforeEach(() => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'basesst-audit-'));
    tempFile = path.join(dir, 'audit.ndjson');
  });

  afterEach(() => {
    fs.rmSync(path.dirname(tempFile), { recursive: true, force: true });
  });

  it('grava eventos em NDJSON, ordena do mais recente para o mais antigo e filtra por busca/ação/severidade', async () => {
    await appendAuditLog(
      {
        action: 'auth.login_success',
        severity: 'info',
        actorId: 'u-1',
        actorEmail: 'maria@empresa.com.br',
        actorUsername: 'maria',
        actorRole: 'user',
        ipAddress: '10.0.0.10',
        summary: 'Autenticação realizada com usuário maria.',
      },
      tempFile
    );

    await new Promise((resolve) => setTimeout(resolve, 15));

    await appendAuditLog(
      {
        action: 'auth.inactivity_logout',
        severity: 'warning',
        actorId: 'u-1',
        actorEmail: 'maria@empresa.com.br',
        actorUsername: 'maria',
        actorRole: 'user',
        ipAddress: '10.0.0.10',
        summary: 'Sessão encerrada automaticamente após 1 hora de inatividade.',
      },
      tempFile
    );

    await new Promise((resolve) => setTimeout(resolve, 15));

    await appendAuditLog(
      {
        action: 'auth.login_failed',
        severity: 'critical',
        actorUsername: 'invasor',
        ipAddress: '192.168.1.99',
        summary: 'Bloqueio por excesso de tentativas.',
      },
      tempFile
    );

    const all = await queryAuditLogs({}, tempFile);
    expect(all.total).toBe(3);
    expect(all.items[0].action).toBe('auth.login_failed');
    expect(all.items[2].action).toBe('auth.login_success');
    expect(all.summary).toMatchObject({
      total: 3,
      info: 1,
      warning: 1,
      critical: 1,
      uniqueActors: 2,
    });

    const filteredByAction = await queryAuditLogs({ action: 'auth.inactivity_logout' }, tempFile);
    expect(filteredByAction.total).toBe(1);
    expect(filteredByAction.items[0].summary).toContain('1 hora');

    const filteredByQuery = await queryAuditLogs({ q: '192.168.1.99' }, tempFile);
    expect(filteredByQuery.total).toBe(1);
    expect(filteredByQuery.items[0].severity).toBe('critical');
  });

  it('exporta CSV escapando fórmulas maliciosas', async () => {
    const entry = await appendAuditLog(
      {
        action: 'article.updated',
        severity: 'info',
        actorEmail: 'editor@empresa.com.br',
        summary: '=CMD|calc',
      },
      tempFile
    );

    const csv = formatAuditLogsCsv([entry]);
    expect(csv).toContain('"\'=CMD|calc"');
    expect(csv).toContain('editor@empresa.com.br');
  });

  it('isola consultas multi-tenant por companyId', async () => {
    await appendAuditLog(
      { action: 'auth.login_success', companyId: 'comp-a', summary: 'Evento empresa A' },
      tempFile
    );
    await appendAuditLog(
      { action: 'auth.login_success', companyId: 'comp-b', summary: 'Evento empresa B' },
      tempFile
    );
    await appendAuditLog(
      { action: 'auth.login_success', companyId: null, summary: 'Evento plataforma global' },
      tempFile
    );

    const tenantA = await queryAuditLogs({ companyId: 'comp-a' }, tempFile);
    expect(tenantA.total).toBe(1);
    expect(tenantA.items[0].summary).toBe('Evento empresa A');

    const globalAdmin = await queryAuditLogs({ companyId: undefined }, tempFile);
    expect(globalAdmin.total).toBe(3);
  });
});

describe('/api/audit-logs segurança e multi-tenant', () => {
  let tempFile: string;
  const origAuditFile = process.env.AUDIT_LOG_FILE;

  beforeEach(() => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'basesst-audit-api-'));
    tempFile = path.join(dir, 'audit.ndjson');
    process.env.AUDIT_LOG_FILE = tempFile;
    resetAuditPostRateLimit();
    auth.tokenState = { status: 'missing' };
    auth.currentUser = null;
  });

  afterEach(() => {
    if (origAuditFile === undefined) delete process.env.AUDIT_LOG_FILE;
    else process.env.AUDIT_LOG_FILE = origAuditFile;
    fs.rmSync(path.dirname(tempFile), { recursive: true, force: true });
  });

  it('rejeita Origin cruzada (403) e ações privilegiadas sem sessão/papel adequado (401/403)', async () => {
    const crossOriginReq = new NextRequest('http://localhost:3000/api/audit-logs', {
      method: 'POST',
      headers: { origin: 'https://evil.example', 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'auth.login_failed', summary: 'Falha' }),
    });
    expect((await auditPostRoute(crossOriginReq)).status).toBe(403);

    const unauthPrivilegeReq = new NextRequest('http://localhost:3000/api/audit-logs', {
      method: 'POST',
      headers: { origin: 'http://localhost:3000', 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'article.created', summary: 'Forjado' }),
    });
    expect((await auditPostRoute(unauthPrivilegeReq)).status).toBe(401);

    auth.tokenState = { status: 'valid', token: 'tok' };
    auth.currentUser = {
      id: 'u-1',
      email: 'leitor@empresa.com',
      username: 'leitor',
      displayName: 'Leitor',
      role: 'user',
      companyId: 'comp-a',
      mustChangePassword: false,
    };
    const forbiddenContentReq = new NextRequest('http://localhost:3000/api/audit-logs', {
      method: 'POST',
      headers: { origin: 'http://localhost:3000', 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'article.created', summary: 'Escalada' }),
    });
    expect((await auditPostRoute(forbiddenContentReq)).status).toBe(403);
  });

  it('aplica rate limit em rajadas POST e restringe GET ao tenant do supervisor', async () => {
    await appendAuditLog({ action: 'auth.login_failed', companyId: 'comp-a', summary: 'A1' }, tempFile);
    await appendAuditLog({ action: 'auth.login_failed', companyId: 'comp-b', summary: 'B1' }, tempFile);

    auth.actionAuth = {
      ok: true,
      session: {
        user: {
          id: 'sup-a',
          email: 'sup@a.com',
          username: 'supa',
          displayName: 'Sup A',
          role: 'admin',
          companyId: 'comp-a',
          mustChangePassword: false,
        },
        accessToken: 'tok',
      },
    };
    const getRes = await auditGetRoute(new NextRequest('http://localhost:3000/api/audit-logs'));
    expect(getRes.status).toBe(200);
    const body = (await getRes.json()) as { items: Array<{ summary: string }>; total: number };
    expect(body.total).toBe(1);
    expect(body.items[0].summary).toBe('A1');

    for (let i = 0; i < 30; i++) {
      const okReq = new NextRequest('http://localhost:3000/api/audit-logs', {
        method: 'POST',
        headers: { 'x-real-ip': '198.51.100.10', 'content-type': 'application/json' },
        body: JSON.stringify({ action: 'auth.login_failed', summary: `Tentativa ${i}` }),
      });
      expect((await auditPostRoute(okReq)).status).toBe(201);
    }
    const blockedReq = new NextRequest('http://localhost:3000/api/audit-logs', {
      method: 'POST',
      headers: { 'x-real-ip': '198.51.100.10', 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'auth.login_failed', summary: 'Excesso' }),
    });
    expect((await auditPostRoute(blockedReq)).status).toBe(429);
  });
});

describe('/admin/logs RBAC', () => {
  it('exige papel admin (USER_ADMIN_ROLES) e rejeita não administradores', async () => {
    auth.roleCalls = [];
    const el = (await AdminLogsPage({ searchParams: Promise.resolve({}) })) as ReactElement<{
      initialData: unknown;
    }>;
    expect(auth.roleCalls[0]).toEqual([['admin'], '/admin/logs', {}]);
    expect(el.type).toBe(AuditLogsViewer);

    auth.impl = async () => {
      throw new Error('403 Forbidden');
    };
    await expect(AdminLogsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow('403 Forbidden');
  });
});
