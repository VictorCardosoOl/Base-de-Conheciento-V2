import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import {
  AUTHOR_FINGERPRINT,
  DevConsoleSignature,
  resetDevConsoleSignatureForTest,
} from '@/features/shell/components/DevConsoleSignature';

describe('DevConsoleSignature', () => {
  beforeEach(() => {
    resetDevConsoleSignatureForTest();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('registra window.__AUTHOR_FINGERPRINT__ imutável e imprime a assinatura no console uma única vez', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    const { rerender } = render(<DevConsoleSignature />);
    rerender(<DevConsoleSignature />);
    render(<DevConsoleSignature />);

    const descriptor = Object.getOwnPropertyDescriptor(window, '__AUTHOR_FINGERPRINT__');
    expect(descriptor).toBeDefined();
    expect(descriptor?.writable).toBe(false);
    expect(descriptor?.configurable).toBe(false);
    expect(window.__AUTHOR_FINGERPRINT__).toEqual(AUTHOR_FINGERPRINT);
    expect(Object.isFrozen(window.__AUTHOR_FINGERPRINT__)).toBe(true);

    // 5 chamadas no console: losango/círculo, tipografia BRASIL █ ARTE, banner, frase e badges
    expect(logSpy).toHaveBeenCalledTimes(5);

    const allLoggedArgs = logSpy.mock.calls.flat().join('\n');
    expect(allLoggedArgs).toContain('#1a36b0');
    expect(allLoggedArgs).toContain('#050505');
    expect(allLoggedArgs).toContain('██╔══██╗');
    expect(allLoggedArgs).toContain('👁️ BRASIL █ ARTE ── ARQUITETURA & CÓDIGO');
    expect(allLoggedArgs).toContain('Da agulha à tela, do pixel à arquitetura.');
    expect(allLoggedArgs).toContain('Victor Cardoso');
    expect(allLoggedArgs).toContain('https://github.com/VictorCardosoOl');
    expect(allLoggedArgs).toContain('https://linkedin.com/in/victorccunha');
    expect(allLoggedArgs).toContain('+55 (11) 97744-0146');
    expect(allLoggedArgs).toContain('vc_f7d89e2a_cunyha_77440146');
  });
});
