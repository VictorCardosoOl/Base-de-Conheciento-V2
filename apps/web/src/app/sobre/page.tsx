import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BookOpenCheck,
  Bookmark,
  CalendarClock,
  Layers,
  MessageSquareText,
  Search,
  type LucideIcon,
} from 'lucide-react';
import { ButtonLink } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { FAQ_DATA } from '@/features/articles/catalog';
import { Category } from '@/features/articles/types';
import { INSTITUTIONAL } from '@/features/legal/institutional';
import {
  AUDIENCE,
  COMMITMENTS,
  DISCLAIMER,
  FEATURES,
  MAINTENANCE,
  ORIGIN,
  CONSULTANTS,
  MAINTAINERS,
} from '@/features/sobre/about-content';
import { AboutAccountLink } from '@/features/sobre/components/AboutAccountLink';
import { ConsultantCard, MaintainerProfile } from '@/features/sobre/components/People';
import { Reveal } from '@/components/ui/Reveal';
import { Tilt } from '@/components/ui/Tilt';
import { Magnetic } from '@/components/ui/Magnetic';

export const metadata: Metadata = {
  title: 'Sobre',
  description:
    'O que é a Base SST, para quem ela existe, quais recursos oferece e como o conteúdo sobre Saúde e Segurança do Trabalho (SST) e eSocial é mantido.',
  alternates: { canonical: '/sobre' },
  openGraph: {
    url: '/sobre',
    title: 'Sobre a Base SST | Base de Conhecimento em SST e eSocial',
    description:
      'Conheça a origem, os módulos técnicos, a equipe idealizadora e a governança editorial da Base SST.',
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Base SST',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sobre | Base SST',
    description:
      'Conheça a origem, os módulos técnicos e os responsáveis pela Base de Conhecimento em SST e eSocial.',
  },
};

const sobreJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'AboutPage',
      '@id': 'https://basesst.com.br/sobre#webpage',
      url: 'https://basesst.com.br/sobre',
      name: 'Sobre | Base SST',
      description:
        'Apresentação institucional da Base de Conhecimento em Saúde e Segurança do Trabalho (SST) e eSocial.',
      inLanguage: 'pt-BR',
      isPartOf: { '@id': 'https://basesst.com.br/#website' },
      mainEntity: { '@id': 'https://basesst.com.br/#organization' },
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Início',
          item: 'https://basesst.com.br/',
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Sobre',
          item: 'https://basesst.com.br/sobre',
        },
      ],
    },
  ],
};

// Números do acervo publicado (catálogo do build).
const PUBLISHED = FAQ_DATA.filter((item) => item.category !== Category.SOBRE);
const MODULE_COUNT = new Set(PUBLISHED.map((item) => item.category)).size;

const FEATURE_ICONS: Record<string, LucideIcon> = {
  modulos: Layers,
  busca: Search,
  leitura: BookOpenCheck,
  lista: Bookmark,
  participacao: MessageSquareText,
  revisao: CalendarClock,
};

function SectionHeading({ id, eyebrow, title, children }: { id: string; eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <header className="max-w-[var(--measure-reading)]">
      <p className="ui-eyebrow">{eyebrow}</p>
      <Reveal variant="clip">
        <h2 id={id} className="mt-2 font-serif text-[clamp(1.6rem,1.2rem+1.4vw,2.25rem)] leading-tight text-text-main">
          {title}
        </h2>
      </Reveal>
      {children && <p className="mt-3 text-text-muted leading-relaxed">{children}</p>}
    </header>
  );
}

/**
 * Página "Sobre": apresentação institucional nativa do design system (Liquid Glass).
 * Superfícies sem desfoque para cartões e painéis, superfície de leitura para o texto
 * corrido; entrada ao rolar pelo [data-reveal] global (CSS + IntersectionObserver).
 */
export default function SobrePage() {
  return (
    <div className="mx-auto max-w-6xl space-y-16 sm:space-y-20 py-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(sobreJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      {/* 1. Apresentação */}
      <section aria-labelledby="sobre-titulo" className="glass-card rounded-xl px-6 py-10 sm:px-10 sm:py-14 lg:px-16">
        <div className="max-w-3xl">
          <p className="ui-eyebrow">Sobre</p>
          <Reveal variant="clip">
            <h1 id="sobre-titulo" className="ui-page-title mt-3">
              Base SST
            </h1>
          </Reveal>
          <Reveal variant="translate" delay={70}>
            <p className="mt-5 text-lg sm:text-xl leading-relaxed text-text-body">
              A Base SST reúne, em um só lugar, orientações práticas sobre Saúde e Segurança do Trabalho (SST) e eSocial, para
              consulta rápida no dia a dia de quem opera essas rotinas.
            </p>
          </Reveal>
        </div>
        <dl className="mt-8 grid max-w-xl grid-cols-3 gap-3">
          <div className="glass-flat px-4 py-3">
            <dt className="text-xs text-text-muted">Artigos</dt>
            <dd className="text-2xl font-semibold tabular-nums text-text-main">{PUBLISHED.length}</dd>
          </div>
          <div className="glass-flat px-4 py-3">
            <dt className="text-xs text-text-muted">Módulos</dt>
            <dd className="text-2xl font-semibold tabular-nums text-text-main">{MODULE_COUNT}</dd>
          </div>
          <div className="glass-flat px-4 py-3">
            <dt className="text-xs text-text-muted">Revisão (padrão)</dt>
            <dd className="text-2xl font-semibold tabular-nums text-text-main">
              12<span className="ml-1 text-sm font-medium text-text-muted">meses</span>
            </dd>
          </div>
        </dl>
        <div className="mt-8 flex flex-wrap gap-3">
          <Magnetic strength={0.2}>
            <ButtonLink href="/artigos" variant="primary">
              Explorar artigos
            </ButtonLink>
          </Magnetic>
          <ButtonLink href="#manutencao" variant="ghost">
            Como o conteúdo é mantido
          </ButtonLink>
        </div>
      </section>

      {/* 2. Propósito e público */}
      <Reveal variant="translate">
        <section aria-labelledby="proposito" className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start">
          <div className="reading-surface px-6 py-8 sm:px-10 sm:py-10">
            <SectionHeading id="proposito" eyebrow="Propósito" title="Por que a Base SST existe" />
            <div className="mt-5 max-w-[var(--measure-reading)] space-y-4 leading-relaxed text-text-body">
              {ORIGIN.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>
          <aside aria-labelledby="publico" className="glass-card p-6 sm:p-8">
            <h3 id="publico" className="text-lg font-semibold text-text-main">
              Para quem é
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-text-muted">
              Profissionais que lidam com obrigações de SST e eSocial, nas áreas de atuação previstas no cadastro:
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {AUDIENCE.map((area) => (
                <li key={area} className="ui-badge !normal-case !tracking-normal !text-xs">
                  {area}
                </li>
              ))}
            </ul>
          </aside>
        </section>
      </Reveal>

      {/* 3. Recursos */}
      <Reveal variant="translate">
        <section aria-labelledby="recursos" className="space-y-8">
          <SectionHeading id="recursos" eyebrow="Recursos" title="O que você encontra">
            Os recursos abaixo estão disponíveis hoje na plataforma.
          </SectionHeading>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = FEATURE_ICONS[feature.id] ?? Layers;
              return (
                <li key={feature.id} className="h-full">
                  <Tilt maxAngle={5} withSheen className="h-full rounded-xl">
                    <div className="glass-card h-full flex flex-col gap-3 p-6">
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-[color:var(--tone-info-bg)] text-[color:var(--mesh-1)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110">
                        <Icon size={19} aria-hidden="true" />
                      </span>
                      <h3 className="text-base font-semibold text-text-main">{feature.title}</h3>
                      <p className="text-sm leading-relaxed text-text-muted">{feature.description}</p>
                      {feature.href && feature.linkLabel && (
                        <Link href={feature.href} className="ui-link mt-auto self-start text-sm font-medium">
                          {feature.linkLabel}
                        </Link>
                      )}
                    </div>
                  </Tilt>
                </li>
              );
            })}
          </ul>
        </section>
      </Reveal>

      {/* 4. Manutenção do conteúdo */}
      <Reveal variant="translate">
        <section id="manutencao" aria-labelledby="manutencao-titulo" className="reading-surface scroll-mt-28 px-6 py-8 sm:px-10 sm:py-10">
          <SectionHeading id="manutencao-titulo" eyebrow="Conteúdo" title="Como o conteúdo é mantido" />
          <ol className="mt-6 max-w-[var(--measure-reading)] space-y-5">
            {MAINTENANCE.map((step, index) => (
              <li key={step} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[color:color-mix(in_srgb,var(--mesh-1)_45%,transparent)] text-sm font-semibold text-[color:var(--mesh-1)]"
                >
                  {index + 1}
                </span>
                <p className="leading-relaxed text-text-body">{step}</p>
              </li>
            ))}
          </ol>
          <Alert tone="info" role="note" className="mt-8 max-w-[var(--measure-reading)]">
            {DISCLAIMER}
          </Alert>
        </section>
      </Reveal>

      {/* 5. Compromissos */}
      <Reveal variant="translate">
        <section aria-labelledby="compromissos" className="space-y-8">
          <SectionHeading id="compromissos" eyebrow="Compromissos" title="Princípios que orientam a plataforma" />
          <ul className="glass-card grid divide-y divide-[color:color-mix(in_srgb,var(--text-main)_8%,transparent)] sm:grid-cols-2 sm:divide-y-0">
            {COMMITMENTS.map((item, index) => (
              <li
                key={item.title}
                className={`p-6 sm:p-8 ${index > 1 ? 'sm:border-t' : ''} ${index % 2 === 1 ? 'sm:border-l' : ''} border-[color:color-mix(in_srgb,var(--text-main)_8%,transparent)]`}
              >
                <h3 className="text-base font-semibold text-text-main">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{item.description}</p>
                {item.href && item.linkLabel && (
                  <p className="mt-3 text-sm">
                    {item.href.startsWith('http') ? (
                      <a href={item.href} target="_blank" rel="noopener noreferrer" className="ui-link font-medium">
                        {item.linkLabel}
                        <span className="sr-only"> (abre em nova aba)</span>
                      </a>
                    ) : (
                      <Link href={item.href} className="ui-link font-medium">
                        {item.linkLabel}
                      </Link>
                    )}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      {/* 6. Quem faz a Base SST */}
      <Reveal variant="translate">
        <section aria-labelledby="equipe" className="space-y-8">
          <SectionHeading id="equipe" eyebrow="Equipe" title="Quem faz a Base SST">
            A plataforma é idealizada e desenvolvida por Victor Cardoso, responsável pela arquitetura, pela interface e pelos
            serviços que sustentam a base.
          </SectionHeading>
          <div className="space-y-10 lg:space-y-14">
            {MAINTAINERS.map((person, index) => (
              <MaintainerProfile key={person.id} person={person} reverse={index % 2 === 1} />
            ))}
          </div>
        </section>
      </Reveal>

      {/* 7. Consultoria técnica */}
      <Reveal variant="translate">
        <section aria-labelledby="consultoria" className="space-y-8">
          <SectionHeading id="consultoria" eyebrow="Consultoria" title="Consultoria técnica">
            Profissionais que contribuíram com conhecimento técnico e com a revisão do conteúdo publicado na base.
          </SectionHeading>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CONSULTANTS.map((person) => (
              <li key={person.id} className="h-full">
                <Tilt maxAngle={5} withSheen className="h-full rounded-xl">
                  <ConsultantCard person={person} />
                </Tilt>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      {/* 8. Encerramento */}
      <Reveal variant="translate">
        <section aria-labelledby="comecar" className="glass-card px-6 py-10 text-center sm:px-10">
          <h2 id="comecar" className="font-serif text-[clamp(1.5rem,1.2rem+1vw,2rem)] text-text-main">
            Comece pela busca ou pelos módulos
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-text-muted leading-relaxed">
            Para dúvidas sobre a plataforma ou sobre seus dados, escreva para{' '}
            <a href={`mailto:${INSTITUTIONAL.contactEmail}`} className="ui-link">
              {INSTITUTIONAL.contactEmail}
            </a>
            .
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Magnetic strength={0.2}>
              <ButtonLink href="/artigos" variant="primary">
                Explorar artigos
              </ButtonLink>
            </Magnetic>
            <AboutAccountLink />
          </div>
        </section>
      </Reveal>
    </div>
  );
}
