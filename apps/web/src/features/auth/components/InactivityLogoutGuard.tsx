'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { Dialog } from '@/components/ui/Dialog';
import { Button } from '@/components/ui/Button';
import { logout } from '@/features/auth/client';
import { hardNavigate } from '@/lib/navigation';
import { recordClientAuditEvent } from '@/features/audit/audit-client';
import {
  ACTIVITY_STORAGE_KEY,
  clearTrackedInactivity,
  evaluateInactivityState,
  formatCountdown,
  INACTIVITY_TIMEOUT_MS,
  INACTIVITY_WARNING_MS,
  LOGOUT_BROADCAST_KEY,
  resetTrackedInactivity,
} from '../inactivity-timeout';

interface InactivityLogoutGuardProps {
  authenticated: boolean;
  timeoutMs?: number;
  warningMs?: number;
}

/**
 * Monitora interação do usuário autenticado e encerra automaticamente a sessão
 * após 1 hora de inatividade (com aviso nos 2 minutos finais e sincronia entre abas).
 */
export function InactivityLogoutGuard({
  authenticated,
  timeoutMs = INACTIVITY_TIMEOUT_MS,
  warningMs = INACTIVITY_WARNING_MS,
}: InactivityLogoutGuardProps) {
  const [warningOpen, setWarningOpen] = useState(false);
  const [remainingMs, setRemainingMs] = useState(Math.max(0, timeoutMs - warningMs));
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const lastActivityRef = useRef<number>(0);
  const warningOpenRef = useRef(false);
  const expiringRef = useRef(false);

  useEffect(() => {
    warningOpenRef.current = warningOpen;
  }, [warningOpen]);

  const performAutoLogout = useCallback(async () => {
    if (expiringRef.current) return;
    expiringRef.current = true;
    setIsLoggingOut(true);

    recordClientAuditEvent({
      action: 'auth.inactivity_logout',
      severity: 'warning',
      summary: 'Sessão encerrada automaticamente após 1 hora sem atividade.',
    });

    await logout().catch(() => false);
    clearTrackedInactivity();
    try {
      window.localStorage.setItem(LOGOUT_BROADCAST_KEY, String(Date.now()));
    } catch {
      // ignora erro de armazenamento
    }
    hardNavigate('/login?aviso=inatividade');
  }, []);

  const handleStaySignedIn = useCallback(() => {
    const now = Date.now();
    lastActivityRef.current = now;
    resetTrackedInactivity(now);
    setWarningOpen(false);
    warningOpenRef.current = false;
  }, []);

  useEffect(() => {
    if (!authenticated) {
      expiringRef.current = false;
      return;
    }

    const initialNow = Date.now();
    let storedTimestamp = initialNow;
    try {
      const raw = window.localStorage.getItem(ACTIVITY_STORAGE_KEY);
      const parsed = raw ? Number(raw) : NaN;
      if (Number.isFinite(parsed) && parsed > 0) {
        storedTimestamp = parsed;
      } else {
        resetTrackedInactivity(initialNow);
      }
    } catch {
      // fallback em memória
    }

    lastActivityRef.current = storedTimestamp;
    expiringRef.current = false;

    let lastMouseMoveAt = 0;

    const recordActivity = () => {
      if (warningOpenRef.current || expiringRef.current) return;
      const now = Date.now();
      lastActivityRef.current = now;
      resetTrackedInactivity(now);
    };

    const onMouseMove = () => {
      const now = Date.now();
      if (now - lastMouseMoveAt < 10_000) return;
      lastMouseMoveAt = now;
      recordActivity();
    };

    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'wheel',
      'touchstart',
      'scroll',
    ];
    for (const eventName of events) {
      window.addEventListener(eventName, recordActivity, { passive: true });
    }
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    const onStorage = (event: StorageEvent) => {
      if (event.key === ACTIVITY_STORAGE_KEY && event.newValue) {
        const parsed = Number(event.newValue);
        if (Number.isFinite(parsed) && parsed > lastActivityRef.current) {
          lastActivityRef.current = parsed;
          if (warningOpenRef.current) {
            setWarningOpen(false);
            warningOpenRef.current = false;
          }
        }
      } else if (event.key === LOGOUT_BROADCAST_KEY && event.newValue) {
        hardNavigate('/login?aviso=inatividade');
      }
    };
    window.addEventListener('storage', onStorage);

    const evaluateTick = () => {
      if (expiringRef.current) return;
      const evaluation = evaluateInactivityState(
        lastActivityRef.current,
        Date.now(),
        timeoutMs,
        warningMs
      );
      if (evaluation.status === 'expired') {
        void performAutoLogout();
        return;
      }
      if (evaluation.status === 'warning') {
        setRemainingMs(evaluation.remainingMs);
        if (!warningOpenRef.current) {
          warningOpenRef.current = true;
          setWarningOpen(true);
        }
      } else if (warningOpenRef.current) {
        warningOpenRef.current = false;
        setWarningOpen(false);
      }
    };

    evaluateTick();
    const intervalId = window.setInterval(evaluateTick, 1000);

    return () => {
      window.clearInterval(intervalId);
      for (const eventName of events) {
        window.removeEventListener(eventName, recordActivity);
      }
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('storage', onStorage);
    };
  }, [authenticated, timeoutMs, warningMs, performAutoLogout]);

  if (!authenticated || !warningOpen) return null;

  return (
    <Dialog
      open={warningOpen}
      onClose={() => {
        if (!isLoggingOut) handleStaySignedIn();
      }}
      title="Sessão prestes a expirar"
      description="Não detectamos atividade recentemente. Por segurança, sua conta será desconectada após 1 hora sem interações."
      footer={
        <>
          <Button
            variant="ghost"
            disabled={isLoggingOut}
            onClick={() => void performAutoLogout()}
          >
            Sair agora
          </Button>
          <Button
            variant="primary"
            loading={isLoggingOut}
            loadingText="Encerrando…"
            onClick={handleStaySignedIn}
          >
            Continuar conectado
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-3 rounded-lg border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-sm text-[var(--text-primary)]">
        <Clock size={18} aria-hidden="true" className="shrink-0 text-amber-600" />
        <span>
          Encerramento automático em{' '}
          <strong data-testid="inactivity-countdown" className="font-mono tabular-nums">
            {formatCountdown(remainingMs)}
          </strong>
          .
        </span>
      </div>
    </Dialog>
  );
}
