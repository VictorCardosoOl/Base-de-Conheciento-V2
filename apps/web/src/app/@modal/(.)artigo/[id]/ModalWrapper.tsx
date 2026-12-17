'use client';

import { useRouter } from 'next/navigation';
import { ArticleModal } from '@/features/articles/components/ArticleModal';
import { FAQ_DATA } from '@/features/articles/catalog';
import type { FAQItem } from '@/features/articles/types';

export function ModalWrapper({
  id,
  article: serverArticle,
  initialHtml,
  canManage = false,
}: {
  id?: string;
  article?: FAQItem;
  initialHtml?: string;
  canManage?: boolean;
}) {
  const router = useRouter();
  const article = serverArticle ?? (id ? FAQ_DATA.find((a) => a.id === id) : undefined);

  if (!article) return null;

  return (
    <ArticleModal
      isOpen={true}
      onClose={() => router.back()}
      item={article}
      initialHtml={initialHtml}
      canManage={canManage}
    />
  );
}
