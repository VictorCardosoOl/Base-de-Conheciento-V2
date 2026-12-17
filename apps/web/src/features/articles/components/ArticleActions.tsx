'use client';
import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bookmark, BookmarkCheck, Check, Pencil, Printer, Share2, Trash2 } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { useReadingQueue } from '@/features/reading/use-reading-queue';
import { useShare } from '@/hooks/use-share';
import { Magnetic } from '@/components/ui/Magnetic';
import { deleteDbArticle } from '@/features/articles/articles-browser-client';
import { recordClientAuditEvent } from '@/features/audit/audit-client';

function useSafeRouter() {
  try {
    return useRouter();
  } catch {
    return null;
  }
}

/**
 * Ações sobre o artigo, perto do título: salvar na Minha Lista, compartilhar o link,
 * gerar PDF e (quando autorizado pelo RBAC) editar ou excluir do banco de dados.
 */
export function ArticleActions({
  articleId,
  title,
  summary,
  dbId,
  canManage = false,
  onDeleted,
}: {
  articleId: string;
  title: string;
  summary: string;
  dbId?: string;
  canManage?: boolean;
  onDeleted?: () => void;
}) {
  const router = useSafeRouter();
  const toast = useToast();
  const { queue, toggleQueue } = useReadingQueue();
  const { shareContent, shareFeedback } = useShare();
  const saved = queue.includes(articleId);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirmDelete = async () => {
    if (!dbId) return;
    setIsDeleting(true);
    const result = await deleteDbArticle(dbId);
    setIsDeleting(false);

    if (!result.ok) {
      toast.show({
        tone: 'danger',
        title: 'Não foi possível excluir',
        message: result.message,
      });
      setConfirmDeleteOpen(false);
      return;
    }

    recordClientAuditEvent({
      action: 'article.deleted',
      severity: 'warning',
      targetType: 'article',
      targetId: articleId,
      summary: `Artigo excluído: "${title}" (${articleId}).`,
    });
    toast.show({
      tone: 'success',
      title: 'Artigo excluído',
      message: `“${title}” foi removido do banco de dados.`,
    });
    setConfirmDeleteOpen(false);
    if (onDeleted) {
      onDeleted();
      router?.refresh();
    } else {
      router?.push('/artigos');
      router?.refresh();
    }
  };

  return (
    <>
      <div role="toolbar" aria-label="Ações do artigo" className="flex flex-wrap gap-2 no-print">
        <Magnetic strength={0.2}>
          <Button
            size="sm"
            variant={saved ? 'primary' : 'secondary'}
            aria-pressed={saved}
            onClick={() => {
              toggleQueue(articleId);
              toast.show({
                tone: saved ? 'info' : 'success',
                title: saved ? 'Removido da Minha Lista' : 'Salvo na Minha Lista',
              });
            }}
          >
            {saved ? <BookmarkCheck size={15} aria-hidden="true" /> : <Bookmark size={15} aria-hidden="true" />}
            {saved ? 'Salvo' : 'Salvar'}
          </Button>
        </Magnetic>
        <Button
          size="sm"
          onClick={() => shareContent(title, summary, `${window.location.origin}/artigo/${articleId}`)}
        >
          {shareFeedback ? <Check size={15} aria-hidden="true" /> : <Share2 size={15} aria-hidden="true" />}
          <span aria-live="polite">{shareFeedback ? 'Link copiado' : 'Compartilhar'}</span>
        </Button>
        <Button size="sm" variant="ghost" onClick={() => window.print()}>
          <Printer size={15} aria-hidden="true" /> PDF
        </Button>

        {canManage && (
          <>
            <ButtonLink
              href={`/admin/editor?artigo=${encodeURIComponent(articleId)}`}
              size="sm"
              variant="secondary"
            >
              <Pencil size={14} aria-hidden="true" /> Editar
            </ButtonLink>
            {dbId && (
              <Button
                size="sm"
                variant="danger"
                onClick={() => setConfirmDeleteOpen(true)}
                aria-label={`Excluir artigo ${title}`}
              >
                <Trash2 size={14} aria-hidden="true" /> Excluir
              </Button>
            )}
          </>
        )}
      </div>

      <Dialog
        open={confirmDeleteOpen}
        onClose={() => !isDeleting && setConfirmDeleteOpen(false)}
        title="Excluir artigo permanentemente?"
        description={`O artigo "${title}" será removido do banco de dados e deixará de aparecer no catálogo.`}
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
          Esta operação é auditada pelo controle de acesso (RBAC) e não pode ser desfeita automaticamente.
        </p>
      </Dialog>
    </>
  );
}
