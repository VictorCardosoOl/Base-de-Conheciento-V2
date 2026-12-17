import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push: vi.fn() }),
}));

import { InstitutionalNavbar } from '@/features/institutional/components/InstitutionalNavbar';

describe('InstitutionalNavbar', () => {
  it('não vaza a árvore de artigos nem a busca interna', () => {
    render(<InstitutionalNavbar activeSection="hero" />);

    // Garante que menus de categorias, busca interna e CTA legado não aparecem
    expect(screen.queryByText('eSocial')).toBeNull();
    expect(screen.queryByText('GRO')).toBeNull();
    expect(screen.queryByPlaceholderText(/buscar/i)).toBeNull();
    expect(screen.queryByText('Acessar Plataforma')).toBeNull();

    // Garante links reais da landing page e CTA de login
    expect(screen.getByText('A Ideia')).toBeDefined();
    expect(screen.getByText('Módulos')).toBeDefined();
    expect(screen.getByText('Plataforma')).toBeDefined();
    expect(screen.getByText('Entrar')).toBeDefined();
  });
});
