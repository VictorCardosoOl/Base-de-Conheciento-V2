import { notFound } from 'next/navigation';
import { requireSession } from '@/features/auth/session';
import { loadArticleBySlugForServer } from '@/features/articles/server-articles';
import { canUserManageArticle } from '@/features/articles/db-article-mapper';
import { ModalWrapper } from './ModalWrapper';

export const dynamic = 'force-dynamic';

export default async function ModalArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, accessToken } = await requireSession(`/artigo/${encodeURIComponent(id)}`, undefined);

  const loaded = await loadArticleBySlugForServer(id, accessToken);
  if (!loaded) {
    notFound();
  }

  const canManage = canUserManageArticle(user.role, user.companyId, loaded.article.companyId);

  return (
    <ModalWrapper
      article={loaded.article}
      initialHtml={loaded.htmlContent}
      canManage={canManage}
    />
  );
}
