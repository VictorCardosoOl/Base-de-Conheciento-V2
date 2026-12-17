import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';

const nav = vi.hoisted(() => ({ hardNavigate: vi.fn() }));
vi.mock('@/lib/navigation', () => nav);

const auth = vi.hoisted(() => ({
  PASSWORD_MIN_LENGTH: 12,
  PASSWORD_MAX_LENGTH: 256,
  login: vi.fn(),
  refreshSession: vi.fn(async () => false),
  register: vi.fn(),
  checkUsernameAvailable: vi.fn(async () => ({ status: 'available' as const })),
}));
vi.mock('@/features/auth/client', () => auth);

import { RegisterForm } from '@/app/cadastro/RegisterForm';
import RegisterPage from '@/app/cadastro/page';
import { LoginForm } from '@/app/login/LoginForm';
import { PRIVACY_VERSION, TERMS_VERSION } from '@/features/legal/documents';

describe('RegisterPage (/cadastro)', () => {
  it('sanitiza next e repassa prefill da URL', async () => {
    const safe = (await RegisterPage({
      searchParams: Promise.resolve({
        next: '/minha-lista',
        name: 'Maria Silva',
        email: 'maria@empresa.com.br',
        org: 'Empresa SST',
      }),
    })) as ReactElement<{
      next: string;
      initialPrefill: { displayName?: string; email?: string; organization?: string };
    }>;

    expect(safe.props.next).toBe('/minha-lista');
    expect(safe.props.initialPrefill).toEqual({
      displayName: 'Maria Silva',
      email: 'maria@empresa.com.br',
      organization: 'Empresa SST',
    });

    const evil = (await RegisterPage({
      searchParams: Promise.resolve({ next: 'https://evil.example' }),
    })) as ReactElement<{ next: string }>;
    expect(evil.props.next).toBe('/artigos');
  });
});

describe('RegisterForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renderiza todos os campos, valida termos e envia cadastro válido para AuthService', async () => {
    auth.register.mockResolvedValue({
      ok: true,
      user: {
        id: 'u1',
        email: 'maria@empresa.com.br',
        username: 'maria.silva',
        display_name: 'Maria Silva',
        role: 'user',
        must_change_password: false,
      },
    });

    render(<RegisterForm next="/artigos" />);

    expect(screen.getByRole('link', { name: 'Entrar' }).getAttribute('href')).toBe('/login');
    expect(screen.getByText('Mínimo de 12 caracteres')).toBeTruthy();
    expect(screen.getByText('Pelo menos 1 letra minúscula (a-z)')).toBeTruthy();
    expect(screen.getByText('Pelo menos 1 letra maiúscula (A-Z)')).toBeTruthy();
    expect(screen.getByText('Pelo menos 1 número (0-9)')).toBeTruthy();
    expect(screen.getByText('Pelo menos 1 símbolo especial (@, #, !, $...)')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Nome'), { target: { value: 'Maria Silva' } });
    fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: 'maria.silva' } });
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'maria@empresa.com.br' } });
    fireEvent.change(screen.getByLabelText('Senha'), { target: { value: 'SenhaForte@2026!' } });
    expect(screen.getByText('Mínimo de 12 caracteres').closest('li')?.getAttribute('data-met')).toBe('true');
    expect(screen.getByText('Não contém o nome de usuário').closest('li')?.getAttribute('data-met')).toBe('true');

    fireEvent.change(screen.getByLabelText('Confirmar senha'), {
      target: { value: 'Diferente@2026!' },
    });
    expect(screen.getByTestId('password-match-status').textContent).toContain('As senhas não conferem');

    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByText('A confirmação não confere com a senha.')).toBeTruthy();
    expect(auth.register).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Confirmar senha'), {
      target: { value: 'SenhaForte@2026!' },
    });
    expect(screen.getByTestId('password-match-status').textContent).toContain('As senhas coincidem');
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Criar conta' }));

    await waitFor(() =>
      expect(auth.register).toHaveBeenCalledWith({
        email: 'maria@empresa.com.br',
        password: 'SenhaForte@2026!',
        username: 'maria.silva',
        displayName: 'Maria Silva',
        acceptTerms: true,
        termsVersion: TERMS_VERSION,
        privacyVersion: PRIVACY_VERSION,
        organization: '',
        professionalArea: '',
      })
    );
    await waitFor(() => expect(nav.hardNavigate).toHaveBeenCalledWith('/artigos'));
  });
});

describe('LoginForm link para /cadastro', () => {
  it('exibe link para Criar conta gratuita preservando next quando necessário', async () => {
    const { unmount } = render(<LoginForm next="/artigos" />);
    const defaultLink = await screen.findByRole('link', { name: 'Criar conta gratuita' });
    expect(defaultLink.getAttribute('href')).toBe('/cadastro');
    unmount();

    render(<LoginForm next="/minha-lista" />);
    const nextLink = await screen.findByRole('link', { name: 'Criar conta gratuita' });
    expect(nextLink.getAttribute('href')).toBe('/cadastro?next=%2Fminha-lista');
  });
});
