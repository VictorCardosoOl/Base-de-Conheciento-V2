export const INACTIVITY_TIMEOUT_MS = 60 * 60 * 1000; // 1 hora
export const INACTIVITY_WARNING_MS = 58 * 60 * 1000; // aviso aos 58 minutos (2 min restantes)
export const ACTIVITY_STORAGE_KEY = 'base_sst_last_activity_at';
export const LOGOUT_BROADCAST_KEY = 'base_sst_inactivity_logout_at';

export type InactivityStatus = 'active' | 'warning' | 'expired';

export interface InactivityEvaluation {
  status: InactivityStatus;
  elapsedMs: number;
  remainingMs: number;
}

export function evaluateInactivityState(
  lastActivityAt: number,
  now: number,
  timeoutMs = INACTIVITY_TIMEOUT_MS,
  warningMs = INACTIVITY_WARNING_MS
): InactivityEvaluation {
  const safeTimeout = Math.max(1000, timeoutMs);
  const safeWarning = Math.min(Math.max(0, warningMs), safeTimeout);
  const elapsedMs = Math.max(0, now - lastActivityAt);
  const remainingMs = Math.max(0, safeTimeout - elapsedMs);

  if (elapsedMs >= safeTimeout) {
    return { status: 'expired', elapsedMs, remainingMs: 0 };
  }
  if (elapsedMs >= safeWarning) {
    return { status: 'warning', elapsedMs, remainingMs };
  }
  return { status: 'active', elapsedMs, remainingMs };
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function resetTrackedInactivity(now = Date.now()): void {
  try {
    window.localStorage.setItem(ACTIVITY_STORAGE_KEY, String(now));
  } catch {
    // armazenamento indisponível
  }
}

export function clearTrackedInactivity(): void {
  try {
    window.localStorage.removeItem(ACTIVITY_STORAGE_KEY);
  } catch {
    // armazenamento indisponível
  }
}
