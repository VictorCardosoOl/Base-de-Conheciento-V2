import { CONTENT_ROLES, requireRole } from '@/features/auth/session';
import { loadArticleBySlugForServer } from '@/features/articles/server-articles';
import { canUserManageArticle } from '@/features/articles/db-article-mapper';
import { ArticleEditor } from './ArticleEditor';

// Sessão e configuração de autenticação só em tempo de requisição (nunca no build).
export const dynamic = 'force-dynamic';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

// Autorização no servidor, na própria página (não no layout): admin e editor; user → 403.
export default async function EditorPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const { user, accessToken } = await requireRole(CONTENT_ROLES, '/admin/editor', params);
  const articleId = typeof params.artigo === 'string' ? params.artigo : undefined;
  const loaded = articleId ? await loadArticleBySlugForServer(articleId, accessToken) : null;
  const canManageArticle = loaded
    ? canUserManageArticle(user.role, user.companyId, loaded.article.companyId)
    : true;

  return (
    <ArticleEditor
      key={articleId ?? 'novo'}
      articleId={articleId}
      initialArticle={loaded?.article}
      canManageArticle={canManageArticle}
    />
  );
}
