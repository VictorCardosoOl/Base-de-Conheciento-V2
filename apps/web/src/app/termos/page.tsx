import type { Metadata } from 'next';
import { LegalDocumentView } from '@/features/legal/components/LegalDocumentView';
import { TERMS_OF_USE } from '@/features/legal/documents';

export const metadata: Metadata = {
  title: 'Termos de Uso',
  description: 'Condições para utilizar a Base SST: acesso, conta, regras de participação e responsabilidades.',
  alternates: { canonical: '/termos' },
  openGraph: {
    url: '/termos',
    title: 'Termos de Uso | Base SST',
    description: 'Condições para utilizar a Base SST: acesso, conta, regras de participação e responsabilidades.',
    type: 'website',
    locale: 'pt_BR',
    siteName: 'Base SST',
  },
  twitter: {
    card: 'summary',
    title: 'Termos de Uso | Base SST',
    description: 'Condições para utilizar a Base SST.',
  },
};

const breadcrumbJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Início', item: 'https://basesst.com.br/' },
    { '@type': 'ListItem', position: 2, name: 'Termos de Uso', item: 'https://basesst.com.br/termos' },
  ],
};

export default function TermsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <LegalDocumentView document={TERMS_OF_USE} current="/termos" />
    </>
  );
}
