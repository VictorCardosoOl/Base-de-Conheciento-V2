import { Metadata } from 'next';
import { getArticleById } from '@/features/articles/article-files';
import { notFound } from 'next/navigation';
import { loadArticleBySlugForServer } from '@/features/articles/server-articles';
import { canUserManageArticle, normalizeCategory } from '@/features/articles/db-article-mapper';
import { fetchDatabaseArticleBySlug } from '@/features/articles/database-articles-client';
import { ArticleHero } from '@/features/articles/components/ArticleHero';
import { ArticleReader } from '@/features/articles/components/ArticleReader';
import { ArticleActions } from '@/features/articles/components/ArticleActions';
import { readingMinutes } from '@/features/articles/article-meta';
import { loadSessionDeps, requireSession, verifyAccessToken } from '@/features/auth/session';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

/** Serializa JSON-LD com segurança para inline em <script> (evita quebra por "</script>"). */
const toJsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, '\\u003c');

// Generate dynamic metadata for SEO and Social Sharing (apenas quando autenticado)
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  const deps = await loadSessionDeps().catch(() => null);
  const tokenState = deps
    ? await verifyAccessToken(await deps.readAccessToken(), deps.config, deps.keySet).catch(() => null)
    : null;

  if (!tokenState || tokenState.status !== 'valid') {
    return {
      title: 'Acesso restrito · Base SST',
      robots: { index: false, follow: false },
    };
  }

  let title: string | undefined;
  let description: string | undefined;
  let tags: string[] | undefined;
  let publishedTime: string | undefined;

  try {
    const dbRes = await fetchDatabaseArticleBySlug(id, tokenState.token);
    if (dbRes.ok) {
      title = dbRes.value.title;
      description = dbRes.value.summary;
      tags = dbRes.value.tags ?? undefined;
      publishedTime = dbRes.value.created_at;
    }
  } catch {
    // fallback para arquivo local
  }

  if (!title) {
    const disk = getArticleById(id);
    if (!disk) {
      return { title: 'Artigo não encontrado' };
    }
    title = disk.question;
    description = disk.excerpt || disk.answer;
    tags = disk.tags;
    publishedTime = disk.date;
  }

  return {
    title,
    description,
    alternates: { canonical: `/artigo/${id}` },
    openGraph: {
      title: `${title} | Base SST`,
      description,
      type: 'article',
      locale: 'pt_BR',
      siteName: 'Base SST',
      tags,
      publishedTime,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Base SST`,
      description,
    },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { id } = await params;
  const { user, accessToken } = await requireSession(`/artigo/${id}`, undefined);

  const loaded = await loadArticleBySlugForServer(id, accessToken);
  if (!loaded) {
    notFound();
  }

  const { article, htmlContent } = loaded;
  const canManage = canUserManageArticle(user.role, user.companyId, article.companyId);

  // Dados estruturados para motores de busca e de resposta (AEO)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: article.question,
        description: article.excerpt || article.answer,
        inLanguage: 'pt-BR',
        articleSection: normalizeCategory(article.category),
        keywords: article.tags?.join(', '),
        datePublished: article.date,
        dateModified: article.lastReviewed || article.date,
        publisher: { '@id': 'https://basesst.com.br/#organization' },
        ...(article.author && { author: { '@type': 'Person', name: article.author } }),
        ...(article.verifiedBy && {
          reviewedBy: { '@type': 'Person', name: article.verifiedBy },
        }),
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: article.question,
            acceptedAnswer: { '@type': 'Answer', text: article.answer },
          },
        ],
      },
    ],
  };

  return (
    <article className="w-full max-w-[1700px] mx-auto space-y-12 pb-24">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(jsonLd) }}
      />
      {/* Top Editorial Hero */}
      <ArticleHero
        article={article}
        minutes={article.estimatedReadingMinutes ?? readingMinutes(article.searchText)}
        actions={
          <ArticleActions
            articleId={article.id}
            title={article.question}
            summary={article.answer}
            dbId={article.dbId}
            canManage={canManage}
          />
        }
      />

      {/* Main Reading Flow & Side Index */}
      <ArticleReader
        htmlContent={htmlContent}
        articleId={article.id}
        title={article.question}
        summary={article.answer}
      />
    </article>
  );
}
