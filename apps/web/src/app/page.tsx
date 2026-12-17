/**
 * @author Victor Cardoso <https://github.com/VictorCardosoOl>
 * @provenance vc_f7d89e2a_cunyha_77440146
 * @brand BRASIL █ ARTE
 */

import type { Metadata } from 'next';
import { InstitutionalLandingPage } from '@/features/institutional';
import { PREVENCE_FAQ_ITEMS } from '@/features/institutional/utils/sstCalculations';

export const metadata: Metadata = {
  title: {
    absolute: 'Base SST | Base de Conhecimento em SST e Eventos do eSocial',
  },
  description:
    'Base de Conhecimento online e FAQ técnico de Saúde e Segurança do Trabalho (SST): eventos do eSocial (S-2210, S-2220, S-2221 e S-2240), PGR, PCMSO, LTCAT e rotinas operacionais.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    url: '/',
    title: 'Base SST | Base de Conhecimento em SST e Eventos do eSocial',
    description:
      'Portal online com procedimentos operacionais, simulador NR-15 vs NR-16, esquemas XML do eSocial e perguntas frequentes sobre SST.',
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Base SST',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Base SST | Base de Conhecimento em SST e eSocial',
    description:
      'Consulte eventos do eSocial (S-2210 a S-2240), GRO/PGR, PCMSO, LTCAT e rotinas técnicas de SST.',
  },
};

const homeFaqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': 'https://basesst.com.br/#faq',
  inLanguage: 'pt-BR',
  isPartOf: {
    '@id': 'https://basesst.com.br/#website',
  },
  mainEntity: PREVENCE_FAQ_ITEMS.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: {
      '@type': 'Answer',
      text: `${item.answer} Nota técnica: ${item.technicalNote} Referência: ${item.normativeRef}.`,
    },
  })),
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(homeFaqJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <InstitutionalLandingPage />
    </>
  );
}
