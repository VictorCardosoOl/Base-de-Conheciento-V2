import { ArticleSkeleton } from '@/features/articles/components/ArticleSkeleton';

export default function ModalArticleLoading() {
  return (
    <div
      className="fixed inset-0 z-[9998] bg-black/90 flex items-end justify-center"
      aria-busy="true"
      aria-label="Carregando dossiê técnico"
    >
      <div className="article-sheet w-full max-w-[2000px] 4xl:max-w-[2400px] h-[96vh] rounded-t-2xl border-t border-x border-[var(--border-hairline)] bg-[var(--bg-island)] overflow-hidden">
        <div className="w-full flex justify-center pt-2.5 pb-1">
          <span className="w-12 h-1 rounded-full bg-text-main/20" aria-hidden="true" />
        </div>
        <div className="px-6 sm:px-10 md:px-14 lg:px-16 py-8">
          <div className="h-4 w-36 rounded-full bg-black/[0.06] mb-6" />
          <div className="h-10 w-3/4 max-w-2xl rounded-xl bg-black/[0.08] mb-4" />
          <div className="h-5 w-1/2 max-w-xl rounded-lg bg-black/[0.05] mb-10" />
          <ArticleSkeleton />
        </div>
      </div>
    </div>
  );
}
