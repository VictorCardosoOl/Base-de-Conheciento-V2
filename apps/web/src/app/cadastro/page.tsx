import type { Metadata } from 'next';
import { sanitizeNextPath } from '@/features/auth/redirect';
import { RegisterForm } from './RegisterForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Criar Conta | Base SST',
  robots: { index: false, follow: false },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function firstString(value: string | string[] | undefined): string | undefined {
  if (typeof value === 'string') return value.trim() || undefined;
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0].trim() || undefined;
  return undefined;
}

export default async function RegisterPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = sanitizeNextPath(params.next);
  const initialPrefill = {
    displayName: firstString(params.name),
    email: firstString(params.email),
    organization: firstString(params.org),
  };

  return <RegisterForm next={next} initialPrefill={initialPrefill} />;
}
