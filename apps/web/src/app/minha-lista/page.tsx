import { requireSession } from '@/features/auth/session';
import { QueueClient } from './QueueClient';

export const dynamic = 'force-dynamic';

export default async function QueuePage() {
  await requireSession('/minha-lista', undefined);
  return <QueueClient />;
}
