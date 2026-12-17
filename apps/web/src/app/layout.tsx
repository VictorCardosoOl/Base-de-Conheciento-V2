/**
 * @author Victor Cardoso <https://github.com/VictorCardosoOl>
 * @provenance vc_f7d89e2a_cunyha_77440146
 * @brand BRASIL █ ARTE
 */

import '@/assets/styles/global.css';
import '@/assets/styles/print.css';
import { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { ClientLayout } from '@/features/shell/components/ClientLayout';
import { ConsentProvider } from '@/features/consent/ConsentContext';

import { Inter, Plus_Jakarta_Sans, JetBrains_Mono, Lexend } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});
const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  style: ['normal', 'italic'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});
const lexend = Lexend({
  subsets: ['latin'],
  variable: '--font-lexend',
  display: 'swap',
});

export const viewport: Viewport = {
  themeColor: '#F4F3F0',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: 'Base SST | Base de Conhecimento em SST e Eventos do eSocial',
    template: '%s | Base SST',
  },
  description:
    'Base de Conhecimento online de Saúde e Segurança do Trabalho (SST): procedimentos operacionais, eventos do eSocial (S-2210, S-2220, S-2221 e S-2240), PGR, PCMSO, LTCAT, NR-15, NR-16 e e-CAC.',
  keywords: [
    'Base de Conhecimento SST',
    'SST',
    'eSocial',
    'Eventos do eSocial',
    'S-2210',
    'S-2220',
    'S-2221',
    'S-2240',
    'PGR',
    'PCMSO',
    'LTCAT',
    'NR-01',
    'PPP Eletrônico',
  ],
  creator: 'Victor Cardoso',
  other: {
    developer: 'Victor Cardoso (https://github.com/VictorCardosoOl)',
    'x-author-signature': 'vc_f7d89e2a_cunyha_77440146',
  },
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    shortcut: '/icon.svg',
    apple: '/apple-touch-icon.png',
  },
  metadataBase: new URL('https://basesst.com.br'),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-snippet': -1,
      'max-image-preview': 'large',
      'max-video-preview': -1,
    },
  },
  openGraph: {
    url: '/',
    title: 'Base SST | Base de Conhecimento em SST e Eventos do eSocial',
    description:
      'Portal online de FAQ técnico, procedimentos operacionais e conformidade de eventos de SST no eSocial (S-2210, S-2220, S-2221 e S-2240).',
    type: 'website',
    siteName: 'Base SST',
    locale: 'pt_BR',
    images: [
      {
        url: '/assets/aistudio/analise-metricas-indicadores_758a83f4.webp',
        width: 1200,
        height: 630,
        alt: 'Base SST — Base de Conhecimento em Saúde e Segurança do Trabalho e eSocial',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Base SST | Base de Conhecimento em SST e eSocial',
    description:
      'Respostas diretas e revisadas sobre Saúde e Segurança do Trabalho (SST) e eventos do eSocial (S-2210, S-2220, S-2221 e S-2240).',
    images: ['/assets/aistudio/analise-metricas-indicadores_758a83f4.webp'],
  },
};

const structuredDataGraph = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://basesst.com.br/#organization',
      name: 'Base SST',
      url: 'https://basesst.com.br',
      logo: 'https://basesst.com.br/pwa-512x512.png',
      email: 'suporte@basesst.br',
      areaServed: {
        '@type': 'Country',
        name: 'Brasil',
      },
      sameAs: ['https://github.com/VictorCardosoOl/Base_de_Conhecimento'],
      founder: {
        '@id': 'https://basesst.com.br/#founder',
      },
      knowsAbout: [
        'Saúde e Segurança do Trabalho (SST)',
        'Eventos do eSocial (S-2210, S-2220, S-2221, S-2240)',
        'GRO e PGR (NR-01)',
        'PCMSO (NR-07)',
        'LTCAT e PPP Eletrônico',
        'Insalubridade (NR-15) e Periculosidade (NR-16)',
      ],
    },
    {
      '@type': 'Person',
      '@id': 'https://basesst.com.br/#founder',
      name: 'Victor Cardoso',
      jobTitle: 'Idealizador e Arquiteto',
      url: 'https://victor-cardoso.vercel.app',
      sameAs: [
        'https://github.com/VictorCardosoOl',
        'https://linkedin.com/in/victorccunha',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': 'https://basesst.com.br/#website',
      url: 'https://basesst.com.br',
      name: 'Base SST | Base de Conhecimento em SST e eSocial',
      description:
        'Portal técnico online de Saúde e Segurança do Trabalho (SST), eventos do eSocial (S-2210, S-2220, S-2221, S-2240), PGR, PCMSO e LTCAT.',
      inLanguage: 'pt-BR',
      publisher: {
        '@id': 'https://basesst.com.br/#organization',
      },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': 'https://basesst.com.br/#application',
      name: 'Base SST',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      inLanguage: 'pt-BR',
      description:
        'Base de Conhecimento online e FAQ técnico sobre Saúde e Segurança do Trabalho (SST) e mensageria de eventos do eSocial.',
      publisher: {
        '@id': 'https://basesst.com.br/#organization',
      },
      author: {
        '@id': 'https://basesst.com.br/#founder',
      },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'BRL',
      },
    },
  ],
};

export default function RootLayout({
  children,
  modal,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
}) {
  return (
    <html
      lang="pt-BR"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${inter.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} ${lexend.variable}`}
    >
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredDataGraph).replace(/</g, '\\u003c'),
          }}
        />
      </head>
      <body
        className="bg-bg-main text-text-main font-sans antialiased selection:bg-selection"
        suppressHydrationWarning
      >
        <Script id="theme-script" strategy="beforeInteractive">
          {`
            (function () {
              window.__SST_THEME_DARK__ = false;
              var root = document.documentElement;
              root.classList.remove('dark');
              root.classList.add('theme-alabaster');
              root.dataset.theme = 'light';
              root.style.colorScheme = 'light';
              if (document.body) {
                document.body.classList.remove('dark');
                document.body.classList.add('theme-alabaster');
                document.body.dataset.theme = 'light';
              }
            })();
          `}
        </Script>
        <ConsentProvider>
          <ClientLayout>{children}{modal}</ClientLayout>
        </ConsentProvider>
      </body>
    </html>
  );
}
