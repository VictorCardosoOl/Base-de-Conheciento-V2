'use client';

import { useEffect } from 'react';
import { ButtonLink } from '@/components/ui/Button';
import { StatusPage } from '@/components/ui/StatusPage';

/**
 * Fallback global: o Next.js renderiza este componente para rotas inexistentes (404).
 * Força o tema claro (Alabaster) e remove o tema escuro.
 */
export default function NotFound() {
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.add('theme-alabaster');
    document.documentElement.dataset.theme = 'light';
    document.documentElement.style.colorScheme = 'light';
    if (document.body) {
      document.body.classList.remove('dark');
      document.body.classList.add('theme-alabaster');
      document.body.dataset.theme = 'light';
    }
  }, []);

  return (
    <StatusPage
      code="404"
      title="Página não encontrada"
      actions={
        <>
          <ButtonLink href="/" variant="primary" id="not-found-home-button">
            Ir para a página inicial
          </ButtonLink>
          <ButtonLink href="/minha-lista">Minha Lista</ButtonLink>
        </>
      }
    >
      O endereço pode ter sido digitado errado, o artigo pode ter mudado de lugar ou nunca ter existido. Use a busca no topo
      (atalho Ctrl+K) para encontrar o assunto.
    </StatusPage>
  );
}
