import type { Metadata } from 'next';
import { LegalDocumentView } from '@/features/legal/components/LegalDocumentView';
import { PRIVACY_POLICY } from '@/features/legal/documents';

export const metadata: Metadata = {
  title: 'Política de Privacidade',
  description: 'Como a Base SST trata dados pessoais, por quanto tempo e como exercer seus direitos (LGPD).',
  alternates: { canonical: '/privacidade' },
  openGraph: {
    url: '/privacidade',
    title: 'Política de Privacidade | Base SST',
    description: 'Como a Base SST trata dados pessoais, por quanto tempo e como exercer seus direitos (LGPD).',
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Base SST',
  },
  twitter: {
    card: 'summary',
    title: 'Política de Privacidade | Base SST',
    description: 'Tratamento de dados pessoais e direitos do titular na Base SST (LGPD).',
  },
};

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://basesst.com.br/' },
    { '@type': 'ListItem', position: 2, name: 'Política de Privacidade', item: 'https://basesst.com.br/privacidade' },
  ],
};

export default function PrivacyPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <LegalDocumentView document={PRIVACY_POLICY} current="/privacidade" />
    </>
  );
}
