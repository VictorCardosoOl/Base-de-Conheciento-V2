"use client";
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Bold,
  Copy,
  Download,
  Heading2,
  Italic,
  List,
  Quote,
  Save,
  Trash2,
} from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { useToast } from '@/components/ui/Toast';
import { FAQ_DATA } from '@/features/articles/catalog';
import { Category, type FAQItem } from '@/features/articles/types';
import {
  createDbArticle,
  deleteDbArticle,
  updateDbArticle,
} from '@/features/articles/articles-browser-client';
import { recordClientAuditEvent } from '@/features/audit/audit-client';

function useSafeRouter() {
  try {
    return useRouter();
  } catch {
    return null;
  }
}

/** Pasta de cada módulo em src/content/artigos (fallback de exportação .md). */
const FOLDER: Record<string, string> = {
  [Category.ESOCIAL]: 'eSocial',
  [Category.GRO]: 'GRO',
  [Category.EVENTOS]: 'Eventos',
  [Category.INFORMACOES]: 'Informacoes',
  [Category.COLETIVO]: 'Coletivo',
  [Category.TI]: 'TI',
};
const CATEGORIES = Object.keys(FOLDER) as Category[];

const MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
function today(): string {
  const now = new Date();
  return `${String(now.getDate()).padStart(2, '0')} ${MONTHS[now.getMonth()]} ${now.getFullYear()}`;
}

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** Valor seguro para YAML numa linha (aspas quando precisa). */
function yaml(value: string): string {
  return /^[\p{L}\p{N} ,.()/-]+$/u.test(value) && !/^\d/.test(value) ? value : JSON.stringify(value);
}

type Complexity = 'facil' | 'intermediario' | 'avancado';

interface Draft {
  title: string;
  category: Category;
  complexity: Complexity;
  answer: string;
  tags: string;
  author: string;
  verifiedBy: string;
  date: string;
  body: string;
}

/**
 * Editor de artigos conectado ao banco de dados PostgreSQL (`/articles-db`) com controle
 * de acesso (RBAC), além de manter exportação e cópia em Markdown para backup.
 */
export function ArticleEditor({
  articleId,
  initialArticle,
  canManageArticle = true,
}: {
  articleId?: string;
  initialArticle?: FAQItem;
  canManageArticle?: boolean;
}) {
  const router = useSafeRouter();
  const toast = useToast();
  const source = useMemo(
    () => initialArticle ?? (articleId ? FAQ_DATA.find((item) => item.id === articleId) : undefined),
    [initialArticle, articleId]
  );

  const [draft, setDraft] = useState<Draft>(() => ({
    title: source?.question ?? '',
    category: CATEGORIES.includes(source?.category as Category)
      ? (source?.category as Category)
      : Category.ESOCIAL,
    complexity: source?.complexity ?? 'intermediario',
    answer: source?.answer ?? '',
    tags: source?.tags?.join(', ') ?? '',
    author: source?.author ?? '',
    verifiedBy: source?.verifiedBy ?? '',
    date: source?.date || today(),
    body: typeof source?.content === 'string' ? source.content.trim() : '',
  }));
  const [loadingBody, setLoadingBody] = useState(
    Boolean(source && typeof source.content === 'function')
  );
  const [isSavingDb, setIsSavingDb] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  // Fallback para testes/catálogo estático onde `content` é uma função dinâmica.
  useEffect(() => {
    if (!source || typeof source.content !== 'function') return;
    let active = true;
    source
      .content()
      .then((mod) => {
        if (active) setDraft((current) => ({ ...current, body: mod.default.content.trim() }));
      })
      .finally(() => active && setLoadingBody(false));
    return () => {
      active = false;
    };
  }, [source]);

  const id = source?.id ?? slugify(draft.title);
  const dbId = source?.dbId;
  const path = `src/content/artigos/${FOLDER[draft.category] ?? draft.category}/${id || 'novo-artigo'}.md`;
  const missing = [
    !draft.title.trim() && 'título',
    !draft.answer.trim() && 'resposta curta',
    !draft.body.trim() && 'conteúdo',
  ].filter(Boolean);

  const canSaveToDb =
    canManageArticle &&
    draft.title.trim().length >= 3 &&
    draft.answer.trim().length >= 5 &&
    draft.body.trim().length >= 10;

  const markdown = useMemo(() => {
    const tags = draft.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
    const lines = [
      '---',
      `title: ${yaml(draft.title.trim())}`,
      `category: ${draft.category}`,
      `date: ${yaml(draft.date.trim())}`,
      ...(source ? [`lastReviewed: ${yaml(today())}`] : []),
      ...(tags.length ? [`tags: [${tags.map(yaml).join(', ')}]`] : []),
      `answer: ${yaml(draft.answer.trim())}`,
      ...(draft.author.trim() ? [`author: ${yaml(draft.author.trim())}`] : []),
      ...(draft.verifiedBy.trim() ? [`verifiedBy: ${yaml(draft.verifiedBy.trim())}`] : []),
      '---',
      '',
      draft.body.trim(),
      '',
    ];
    return lines.join('\n');
  }, [draft, source]);

  /** Aplica a marcação à seleção do texto (ou insere no cursor) e mantém o foco. */
  const wrap = (before: string, after = '', linePrefix = false) => {
    const area = bodyRef.current;
    if (!area) return;
    const { selectionStart: start, selectionEnd: end, value } = area;
    const selected = value.slice(start, end);
    const insert = linePrefix
      ? (selected || 'texto')
          .split('\n')
          .map((line) => `${before}${line}`)
          .join('\n')
      : `${before}${selected || 'texto'}${after}`;
    const next = value.slice(0, start) + insert + value.slice(end);
    set({ body: next });
    requestAnimationFrame(() => {
      area.focus();
      area.setSelectionRange(start, start + insert.length);
    });
  };

  const handleSaveToDatabase = async () => {
    const cleanTitle = draft.title.trim().slice(0, 250);
    const cleanSummary = draft.answer.trim().slice(0, 500);
    const cleanBody = draft.body.trim();
    const cleanTags = draft.tags
      .split(',')
      .map((t) => t.trim().slice(0, 50))
      .filter(Boolean);

    if (cleanTitle.length < 3 || cleanSummary.length < 5 || cleanBody.length < 10) {
      toast.show({
        tone: 'info',
        title: 'Campos insuficientes',
        message: 'Título (3+ chars), resposta curta (5+ chars) e conteúdo (10+ chars) são obrigatórios.',
      });
      return;
    }

    setIsSavingDb(true);
    const result = dbId
      ? await updateDbArticle(dbId, {
          title: cleanTitle,
          summary: cleanSummary,
          content_markdown: cleanBody,
          category: draft.category,
          complexity: draft.complexity,
          tags: cleanTags,
          is_published: true,
        })
      : await createDbArticle({
          title: cleanTitle,
          slug: id || undefined,
          summary: cleanSummary,
          content_markdown: cleanBody,
          category: draft.category,
          complexity: draft.complexity,
          tags: cleanTags,
          is_published: true,
        });
    setIsSavingDb(false);

    if (!result.ok) {
      toast.show({
        tone: 'danger',
        title: 'Erro ao salvar no banco',
        message: result.message,
      });
      return;
    }

    recordClientAuditEvent({
      action: dbId ? 'article.updated' : 'article.created',
      severity: 'info',
      targetType: 'article',
      targetId: result.data.slug,
      summary: dbId
        ? `Artigo atualizado: "${result.data.title}" (${result.data.slug}).`
        : `Novo artigo publicado: "${result.data.title}" (${result.data.slug}).`,
    });
    toast.show({
      tone: 'success',
      title: dbId ? 'Alterações salvas no banco' : 'Artigo publicado no banco',
      message: `“${result.data.title}” já está disponível no catálogo.`,
    });
    router?.push(`/artigo/${result.data.slug}`);
    router?.refresh();
  };

  const handleConfirmDelete = async () => {
    if (!dbId) return;
    setIsDeleting(true);
    const result = await deleteDbArticle(dbId);
    setIsDeleting(false);

    if (!result.ok) {
      toast.show({
        tone: 'danger',
        title: 'Erro ao excluir artigo',
        message: result.message,
      });
      setConfirmDeleteOpen(false);
      return;
    }

    recordClientAuditEvent({
      action: 'article.deleted',
      severity: 'warning',
      targetType: 'article',
      targetId: id || dbId,
      summary: `Artigo excluído pelo editor: "${draft.title}" (${id || dbId}).`,
    });
    toast.show({
      tone: 'success',
      title: 'Artigo excluído',
      message: 'O artigo foi removido permanentemente do banco de dados.',
    });
    setConfirmDeleteOpen(false);
    router?.push('/admin');
    router?.refresh();
  };

  const download = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${id || 'novo-artigo'}.md`;
    link.click();
    URL.revokeObjectURL(url);
    toast.show({
      tone: 'success',
      title: 'Arquivo gerado',
      message: `Backup salvo como ${id || 'novo-artigo'}.md.`,
    });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      toast.show({ tone: 'success', title: 'Markdown copiado' });
    } catch {
      toast.show({ tone: 'danger', title: 'Não foi possível copiar', message: 'Use “Baixar .md”.' });
    }
  };

  const tool = 'ui-btn ui-btn--ghost ui-btn--sm ui-btn--icon';

  return (
    <div className="max-w-screen-2xl mx-auto space-y-6 p-1 sm:p-4">
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <ButtonLink href="/admin" icon variant="ghost" aria-label="Voltar ao painel">
            <ArrowLeft size={18} aria-hidden="true" />
          </ButtonLink>
          <div>
            <p className="ui-eyebrow">{source ? 'Edição de artigo' : 'Novo artigo'}</p>
            <h1 className="ui-page-title mt-1">
              {source ? source.question : 'Publicação no Banco de Dados'}
            </h1>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={copy} disabled={missing.length > 0}>
            <Copy size={15} aria-hidden="true" /> Copiar Markdown
          </Button>
          <Button onClick={download} disabled={missing.length > 0}>
            <Download size={15} aria-hidden="true" /> Baixar .md
          </Button>
          {dbId && canManageArticle && (
            <Button
              variant="danger"
              onClick={() => setConfirmDeleteOpen(true)}
              disabled={isSavingDb || isDeleting}
            >
              <Trash2 size={15} aria-hidden="true" /> Excluir
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => void handleSaveToDatabase()}
            loading={isSavingDb}
            loadingText="Salvando…"
            disabled={!canSaveToDb || isDeleting}
          >
            <Save size={15} aria-hidden="true" />{' '}
            {dbId ? 'Salvar alterações' : 'Publicar no banco'}
          </Button>
        </div>
      </header>

      {!canManageArticle ? (
        <Alert tone="warning" title="Modo somente leitura (RBAC)">
          Seu perfil de acesso permite visualizar este artigo, mas apenas administradores globais ou editores vinculados à mesma organização podem alterá-lo ou excluí-lo no banco de dados.
        </Alert>
      ) : (
        <Alert tone="info" title="Persistência em banco de dados">
          As alterações são gravadas diretamente no PostgreSQL (<code className="font-mono text-xs">/articles-db</code>) conforme seu controle de acesso (RBAC) e refletem imediatamente no catálogo.
          {missing.length > 0 && <> Falta preencher: {missing.join(', ')}.</>}
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className="glass-card p-5 sm:p-7 space-y-5">
          <div className="grid gap-5 md:grid-cols-4">
            <Field label="Título" className="md:col-span-2">
              {(control) => (
                <input
                  {...control}
                  value={draft.title}
                  onChange={(e) => set({ title: e.target.value })}
                  placeholder="Ex.: Como enviar o evento S-2220?"
                  required
                />
              )}
            </Field>
            <Field label="Módulo">
              {(control) => (
                <select
                  {...control}
                  value={draft.category}
                  onChange={(e) => set({ category: e.target.value as Category })}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}
            </Field>
            <Field label="Complexidade">
              {(control) => (
                <select
                  {...control}
                  value={draft.complexity}
                  onChange={(e) => set({ complexity: e.target.value as Complexity })}
                >
                  <option value="facil">Fácil</option>
                  <option value="intermediario">Intermediário</option>
                  <option value="avancado">Avançado</option>
                </select>
              )}
            </Field>
          </div>
          <Field
            label="Resposta curta"
            hint="Aparece como subtítulo e nos resultados de busca (1–2 frases, máx. 500 caracteres)."
          >
            {(control) => (
              <textarea
                {...control}
                rows={2}
                maxLength={500}
                value={draft.answer}
                onChange={(e) => set({ answer: e.target.value })}
                required
              />
            )}
          </Field>
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Tags" hint="Separadas por vírgula.">
              {(control) => (
                <input
                  {...control}
                  value={draft.tags}
                  onChange={(e) => set({ tags: e.target.value })}
                />
              )}
            </Field>
            <Field label="Autoria (opcional)">
              {(control) => (
                <input
                  {...control}
                  value={draft.author}
                  onChange={(e) => set({ author: e.target.value })}
                />
              )}
            </Field>
            <Field label="Revisão técnica (opcional)">
              {(control) => (
                <input
                  {...control}
                  value={draft.verifiedBy}
                  onChange={(e) => set({ verifiedBy: e.target.value })}
                />
              )}
            </Field>
          </div>

          <div className="ui-field">
            <label htmlFor="article-body" className="ui-label">
              Conteúdo (Markdown)
            </label>
            <div className="rounded-[var(--glass-radius-sm)] border border-[color:color-mix(in_srgb,var(--text-main)_16%,transparent)] overflow-hidden">
              <div
                role="toolbar"
                aria-label="Formatação"
                aria-controls="article-body"
                className="flex flex-wrap gap-1 p-1.5 border-b border-[color:color-mix(in_srgb,var(--text-main)_10%,transparent)]"
              >
                <button
                  type="button"
                  className={tool}
                  aria-label="Subtítulo"
                  onClick={() => wrap('## ', '', true)}
                >
                  <Heading2 size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={tool}
                  aria-label="Negrito"
                  onClick={() => wrap('**', '**')}
                >
                  <Bold size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={tool}
                  aria-label="Itálico"
                  onClick={() => wrap('_', '_')}
                >
                  <Italic size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={tool}
                  aria-label="Lista"
                  onClick={() => wrap('- ', '', true)}
                >
                  <List size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={tool}
                  aria-label="Aviso (citação)"
                  onClick={() => wrap('> ', '', true)}
                >
                  <Quote size={16} aria-hidden="true" />
                </button>
              </div>
              <textarea
                id="article-body"
                ref={bodyRef}
                value={draft.body}
                onChange={(e) => set({ body: e.target.value })}
                disabled={loadingBody}
                placeholder={
                  loadingBody
                    ? 'Carregando o conteúdo publicado…'
                    : 'Escreva o conteúdo do artigo em Markdown…'
                }
                className="w-full p-4 min-h-[420px] bg-transparent resize-y focus:outline-none text-text-main leading-relaxed font-mono text-sm"
              />
            </div>
          </div>
        </div>

        <section aria-labelledby="md-preview" className="glass-card p-5 sm:p-7 min-w-0">
          <h2 id="md-preview" className="ui-label">
            Arquivo gerado
          </h2>
          <p className="mt-1 text-xs text-text-muted break-all">{path}</p>
          <pre className="mt-4 max-h-[640px] overflow-auto rounded-2xl bg-[color:color-mix(in_srgb,var(--text-main)_5%,transparent)] p-4 text-xs leading-relaxed text-text-body whitespace-pre-wrap break-words">
            {markdown}
          </pre>
        </section>
      </div>

      <Dialog
        open={confirmDeleteOpen}
        onClose={() => !isDeleting && setConfirmDeleteOpen(false)}
        title="Excluir este artigo?"
        description="Esta ação remove o artigo permanentemente do banco de dados PostgreSQL."
        footer={
          <>
            <Button onClick={() => setConfirmDeleteOpen(false)} disabled={isDeleting}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              loading={isDeleting}
              loadingText="Excluindo…"
              onClick={() => void handleConfirmDelete()}
            >
              Confirmar exclusão
            </Button>
          </>
        }
      >
        <p className="text-sm text-text-muted">
          Deseja mesmo excluir “{draft.title}”?
        </p>
      </Dialog>
    </div>
  );
}
