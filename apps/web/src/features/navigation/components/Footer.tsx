'use client';

/**
 * @author Victor Cardoso <https://github.com/VictorCardosoOl>
 * @provenance vc_f7d89e2a_cunyha_77440146
 * @brand BRASIL █ ARTE
 */

import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { GithubIcon } from '@/components/ui/BrandIcons';
import { FAQ_DATA } from '@/features/articles/catalog';
import { recentArticles } from '@/features/articles/article-meta';
import { Category } from '@/features/articles/types';
import { useCurrentSession } from '@/features/auth/use-session-summary';
import { VersionButton } from './VersionButton';
import { ArchivalMicroDots } from '@/components/ui/ArchivalMarkers';
import { FlipLink } from '@/components/ui/FlipLink';
import { Magnetic } from '@/components/ui/Magnetic';


const SUPPORT_EMAIL = 'suporte@basesst.br';

const DESIGNERS = [
  { name: 'Victor Cardoso', href: 'https://github.com/VictorCardosoOl' },
];

// Números do acervo publicado (catálogo do build): nada estimado.
const PUBLISHED = FAQ_DATA.filter((item) => item.category !== Category.SOBRE);
const MODULE_COUNTS = Object.values(Category)
  .filter((cat) => cat !== Category.SOBRE)
  .map((cat) => ({ cat, count: PUBLISHED.filter((item) => item.category === cat).length }))
  .filter((entry) => entry.count > 0);
const RECENT = recentArticles(3);

const linkClass =
  'inline-flex min-h-8 items-center text-sm text-text-muted hover:text-text-main transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] rounded-full glass-focus';
const headingClass =
  'font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-text-muted mb-4';

/**
 * Rodapé editorial completo da plataforma: marca e métricas do acervo, módulos em
 * cápsula, publicações recentes, atalhos de conta e faixa legal alinhada.
 */
export const Footer = () => {
  const session = useCurrentSession();
  const signedIn = session?.authenticated === true;

  const account = signedIn
    ? [
        { href: '/conta', label: 'Minha conta' },
        { href: '/minha-lista', label: 'Minha Lista' },
      ]
    : [
        { href: '/cadastro', label: 'Criar conta' },
        { href: '/login', label: 'Entrar' },
        { href: '/minha-lista', label: 'Minha Lista' },
      ];

  return (
    <footer className="relative z-10 w-full bg-[#FAF9F6]/90 backdrop-blur-sm border-t border-[var(--border-hairline)] text-text-body font-sans px-6 md:px-12 2xl:px-16 pb-20 sm:pb-10 pt-14 lg:pt-16">
      <div className="max-w-[1720px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
          <div className="md:col-span-2 lg:col-span-4 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <Link href="/artigos" aria-label="Base SST - início" className="self-start rounded-full glass-focus">
                  <Logo />
                </Link>
                <ArchivalMicroDots />
              </div>
              <p className="text-sm text-text-muted max-w-sm leading-relaxed">
                Respostas diretas e revisadas sobre Saúde e Segurança do Trabalho e eSocial, para quem opera os eventos no dia a dia.
              </p>
              <dl className="inline-flex flex-wrap items-center gap-3">
                <div className="inline-flex items-baseline gap-2.5 px-4 py-2 rounded-full bg-white border border-[var(--border-hairline)] shadow-[0_1px_0_rgba(11,11,12,0.03)]">
                  <dt className="text-[11px] font-mono uppercase tracking-wider text-text-muted">Artigos</dt>
                  <dd className="text-base font-semibold text-text-main tabular-nums">{PUBLISHED.length}</dd>
                </div>
                <div className="inline-flex items-baseline gap-2.5 px-4 py-2 rounded-full bg-white border border-[var(--border-hairline)] shadow-[0_1px_0_rgba(11,11,12,0.03)]">
                  <dt className="text-[11px] font-mono uppercase tracking-wider text-text-muted">Módulos</dt>
                  <dd className="text-base font-semibold text-text-main tabular-nums">{MODULE_COUNTS.length}</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-sm">
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex min-h-9 items-center px-4 py-1.5 rounded-full bg-white border border-[var(--border-hairline)] text-xs font-medium text-text-main hover:bg-[#EAE8E2] transition-colors glass-focus"
              >
                {SUPPORT_EMAIL}
              </a>
              <Magnetic strength={0.25}>
                <a
                  href="https://github.com/VictorCardosoOl/Base_de_Conhecimento"
                  className="ui-btn ui-btn--ghost ui-btn--sm ui-btn--icon"
                  aria-label="Código-fonte no GitHub"
                >
                  <GithubIcon />
                </a>
              </Magnetic>
            </div>
          </div>

          <nav aria-label="Módulos" className="lg:col-span-2">
            <h2 className={headingClass}>Módulos</h2>
            <ul className="flex flex-col gap-1.5">
              {MODULE_COUNTS.map(({ cat, count }) => (
                <li key={cat}>
                  <Link
                    href={`/artigos?category=${encodeURIComponent(cat)}`}
                    className={`${linkClass} w-full justify-between gap-2 px-1 py-0.5 hover:bg-black/[0.03]`}
                  >
                    <span className="truncate">{cat}</span>
                    <span className="inline-flex items-center justify-center min-w-[1.6rem] px-2 py-0.5 rounded-full bg-[#EAE8E2]/80 text-[11px] font-mono text-text-main tabular-nums">
                      {count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Atualizados recentemente" className="lg:col-span-4">
            <h2 className={headingClass}>Atualizados recentemente</h2>
            <ul className="divide-y divide-[var(--border-hairline)]">
              {RECENT.map((item) => (
                <li key={item.id} className="first:pt-0 py-3 last:pb-0">
                  <Link href={`/artigo/${item.id}`} className="group block rounded-md glass-focus">
                    <span className="block text-sm font-medium text-text-main group-hover:italic group-hover:text-[#1C4E46] line-clamp-2 transition-colors duration-300">
                      {item.question}
                    </span>
                    <span className="mt-1 block text-[11px] font-mono text-text-muted">
                      {item.category} · {item.lastReviewed || item.date}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="lg:col-span-2 flex flex-col gap-6">
            <nav aria-label={signedIn ? 'Sua conta' : 'Participe'}>
              <h2 className={headingClass}>{signedIn ? 'Sua conta' : 'Participe'}</h2>
              <ul className="flex flex-col gap-1">
                {account.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className={linkClass}>
                      <FlipLink>{link.label}</FlipLink>
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/sobre" className={linkClass}>
                    <FlipLink>Sobre o projeto</FlipLink>
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        {/* Ordem em todas as larguras: copyright e créditos, versão (centralizada), links institucionais. */}
        <div className="mt-12 pt-6 border-t border-[var(--border-hairline)] grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-4 text-xs text-text-muted">
          <p className="text-center lg:text-left lg:justify-self-start">
            © {new Date().getFullYear()} Base SST · Desenvolvido por{' '}
            {DESIGNERS.map((designer, index) => (
              <React.Fragment key={designer.href}>
                {index > 0 && ' and '}
                <a href={designer.href} target="_blank" rel="noopener noreferrer" className="ui-link whitespace-nowrap">
                  {designer.name}
                  <span className="sr-only"> (abre em nova aba)</span>
                </a>
              </React.Fragment>
            ))}
          </p>
          <div className="justify-self-center">
            <VersionButton />
          </div>
          <nav aria-label="Documentos legais" className="flex flex-wrap items-center justify-center lg:justify-self-end gap-x-5 gap-y-1">
            <Link href="/termos" className="inline-flex min-h-8 items-center text-xs text-text-muted hover:text-text-main transition-colors glass-focus">
              Termos de uso
            </Link>
            <Link href="/privacidade" className="inline-flex min-h-8 items-center text-xs text-text-muted hover:text-text-main transition-colors glass-focus">
              Privacidade
            </Link>
            <Link href="/cookies" className="inline-flex min-h-8 items-center text-xs text-text-muted hover:text-text-main transition-colors glass-focus">
              Preferências de cookie
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
};
