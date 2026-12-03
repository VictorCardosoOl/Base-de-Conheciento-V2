import 'server-only';

import type { AuthConfig } from './config';
import type { AdminApiResult, AdminApiError } from './users';

type Config = Pick<AuthConfig, 'internalUrl'>;

export interface InternalApiReply {
  status: number;
  ok: boolean;
  body: unknown;
}

export function parseErrorCode(reply: InternalApiReply): string | null {
  const code = (reply.body as { error?: { code?: unknown } } | null)?.error?.code;
  return typeof code === 'string' ? code : null;
}

export function parseConflictField(reply: InternalApiReply): string | null {
  const details = (reply.body as { error?: { details?: unknown } } | null)?.error?.details;
  const field = Array.isArray(details) ? (details[0] as { field?: unknown } | null)?.field : null;
  return typeof field === 'string' ? field : null;
}

export function mapReplyFailure(reply: InternalApiReply, defaultConflict: AdminApiError = 'already_decided'): AdminApiError {
  switch (reply.status) {
    case 400:
      return 'invalid_input';
    case 401:
      return parseErrorCode(reply) === 'SESSION_EXPIRED' ? 'session_expired' : 'unauthenticated';
    case 403:
      return 'forbidden';
    case 404:
      return 'not_found';
    case 409:
      return defaultConflict;
    default:
      return 'unavailable';
  }
}

/**
 * Chamadas seguras do Next.js Server ao AuthService (FastAPI) com token Bearer e timeout defensivo.
 */
export async function executeAuthServiceCall(
  config: Config,
  token: string,
  path: string,
  init?: RequestInit
): Promise<InternalApiReply> {
  const url = `${config.internalUrl}${path}`;
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${token}`);
  headers.set('Accept', 'application/json');
  headers.set('Origin', 'http://localhost:3000');

  try {
    const res = await fetch(url, {
      ...init,
      headers,
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    let body: unknown = null;
    const text = await res.text();
    if (text) {
      try {
        body = JSON.parse(text);
      } catch {
        body = text;
      }
    }
    return { status: res.status, ok: res.ok, body };
  } catch {
    return { status: 503, ok: false, body: null };
  }
}

