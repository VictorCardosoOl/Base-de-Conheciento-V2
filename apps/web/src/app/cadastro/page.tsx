import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Cadastro Corporativo | Base SST',
  robots: { index: false, follow: false },
};

// Em modelo SaaS B2B o cadastro público é fechado: o acesso é credenciado pelo Supervisor ou Administrador da empresa
export default function RegisterPage() {
  redirect('/login');
}
