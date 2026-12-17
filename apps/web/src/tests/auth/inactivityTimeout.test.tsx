import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';

const nav = vi.hoisted(() => ({ hardNavigate: vi.fn() }));
vi.mock('@/lib/navigation', () => nav);

const auth = vi.hoisted(() => ({ logout: vi.fn(async () => true) }));
vi.mock('@/features/auth/client', () => auth);

import {
  evaluateInactivityState,
  formatCountdown,
  INACTIVITY_TIMEOUT_MS,
  INACTIVITY_WARNING_MS,
} from '@/features/auth/inactivity-timeout';
import { InactivityLogoutGuard } from '@/features/auth/components/InactivityLogoutGuard';

describe('inactivity-timeout helpers', () => {
  it('avalia estados active, warning (58min) e expired (60min) corretamente', () => {
    const start = 1_000_000;
    expect(evaluateInactivityState(start, start + 10_000).status).toBe('active');
    expect(evaluateInactivityState(start, start + INACTIVITY_WARNING_MS).status).toBe('warning');
    expect(evaluateInactivityState(start, start + INACTIVITY_TIMEOUT_MS).status).toBe('expired');
    expect(formatCountdown(125_000)).toBe('02:05');
    expect(formatCountdown(0)).toBe('00:00');
  });
});

describe('InactivityLogoutGuard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-10T12:00:00Z'));
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra aviso após 58 minutos, permite continuar conectado e desloga após 1 hora', async () => {
    render(<InactivityLogoutGuard authenticated={true} />);

    expect(screen.queryByRole('dialog')).toBeNull();

    // Avança 58 minutos sem clique -> exibe aviso com contagem regressiva
    await act(async () => {
      vi.advanceTimersByTime(INACTIVITY_WARNING_MS + 1000);
    });
    expect(screen.getByRole('dialog', { name: 'Sessão prestes a expirar' })).toBeTruthy();

    // Clicar em Continuar conectado zera a contagem e fecha o diálogo
    fireEvent.click(screen.getByRole('button', { name: 'Continuar conectado' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(auth.logout).not.toHaveBeenCalled();

    // Avança 60 minutos inteiros sem atividade -> executa logout automático
    await act(async () => {
      vi.advanceTimersByTime(INACTIVITY_TIMEOUT_MS + 1000);
    });

    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(nav.hardNavigate).toHaveBeenCalledWith('/login?aviso=inatividade');
  });

  it('cliques e teclas reiniciam o contador de inatividade antes do aviso', async () => {
    render(<InactivityLogoutGuard authenticated={true} />);

    await act(async () => {
      vi.advanceTimersByTime(50 * 60 * 1000);
    });
    fireEvent.pointerDown(window);

    await act(async () => {
      vi.advanceTimersByTime(20 * 60 * 1000);
    });
    // Apesar de terem passado 70 min totais, houve clique aos 50 min (apenas 20 min ocioso)
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(auth.logout).not.toHaveBeenCalled();
  });
});
