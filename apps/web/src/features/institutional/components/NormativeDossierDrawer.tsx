/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  ArrowUpRight,
  CheckSquare,
  Square,
  FileText,
} from 'lucide-react';
import {
  NORMATIVE_DOSSIERS,
  getNormativeDossierByCode,
  formatNormativeCitation,
} from '../utils/sstCalculations';
import { useClipboardCopy, useModalEscape } from '../hooks/useInteractiveHooks';
import { useLenis } from '@/context/ScrollContext';
import { SPRING_SHEET_ENTER, TWEEN_SHEET_EXIT } from '@/lib/motion';
import { Magnetic } from '@/components/ui/Magnetic';

const DOSSIER_SLUG_MAP: Record<string, string> = {
  'S-2210': 'evento-s2210-comunicacao-cat',
  'S-2220': 'evento-s2220-monitoramento-saude',
  'S-2221': 'evento-s2221-exame-toxicologico',
  'S-2240': 'evento-s2240-condicoes-ambientais',
  'NR-01': 'intro-sst',
  'NR-07': 'pcmso',
  'NR-15': 'diferenca-li-lp',
  'NR-16': 'diferenca-li-lp',
  'LTCAT': 'ltcat',
  'PPP': 'ppp',
  'e-CAC': 'ecac',
  'STF 555': 'aposentadoria-especial',
};

interface NormativeDossierDrawerProps {
  dossierCode: string | null;
  onClose: () => void;
  onSelectDossierCode: (code: string) => void;
  onOpenCommandPalette: () => void;
}

export const NormativeDossierDrawer: React.FC<NormativeDossierDrawerProps> = ({
  dossierCode,
  onClose,
  onSelectDossierCode,
  onOpenCommandPalette,
}) => {
  const [largeReadingMode, setLargeReadingMode] = useState(false);
  const [checkedAuditIndices, setCheckedAuditIndices] = useState<number[]>([0]);
  const { copiedKey, copyText } = useClipboardCopy(2600);

  const [prevDossierCode, setPrevDossierCode] = useState(dossierCode);

  if (dossierCode !== prevDossierCode) {
    setPrevDossierCode(dossierCode);
    setCheckedAuditIndices([0]);
  }

  useModalEscape(Boolean(dossierCode), onClose);

  const { stop: stopMainLenis, start: startMainLenis } = useLenis();
  const dossier = dossierCode ? getNormativeDossierByCode(dossierCode) : null;

  useEffect(() => {
    if (!dossier) return;
    stopMainLenis();
    return () => {
      startMainLenis();
    };
  }, [dossier, startMainLenis, stopMainLenis]);
  const currentIndex = dossier
    ? NORMATIVE_DOSSIERS.findIndex((d) => d.code === dossier.code)
    : -1;
  const prevDossier =
    currentIndex >= 0
      ? NORMATIVE_DOSSIERS[(currentIndex - 1 + NORMATIVE_DOSSIERS.length) % NORMATIVE_DOSSIERS.length]
      : NORMATIVE_DOSSIERS[0];
  const nextDossier =
    currentIndex >= 0
      ? NORMATIVE_DOSSIERS[(currentIndex + 1) % NORMATIVE_DOSSIERS.length]
      : NORMATIVE_DOSSIERS[0];
  const copiedCitation = dossier ? copiedKey === dossier.code : false;

  const handleCopyCitation = () => {
    if (!dossier) return;
    const text = formatNormativeCitation(dossier.code, dossier.title, dossier.normativeRef);
    void copyText(text, dossier.code);
  };

  const handleToggleChecklist = (idx: number) => {
    setCheckedAuditIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  return (
    <AnimatePresence>
      {dossier ? (
        <motion.div
          key="dossier-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.3, ease: 'easeOut' } }}
          exit={{ opacity: 0, transition: TWEEN_SHEET_EXIT }}
          className="fixed inset-0 z-[9998] flex justify-end bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Dossiê Normativo ${dossier.code} — ${dossier.title}`}
          data-testid="normative-dossier-drawer"
        >
        <motion.div
          key={dossier.code}
          data-lenis-prevent
          initial={{ x: '100%', opacity: 0.6 }}
          animate={{ x: 0, opacity: 1, transition: SPRING_SHEET_ENTER }}
          exit={{ x: '100%', opacity: 0, transition: TWEEN_SHEET_EXIT }}
          className="w-full max-w-2xl h-full bg-[var(--bg-canvas)] border-l border-[var(--border-hairline)] flex flex-col justify-between overflow-y-auto shadow-2xl will-change-transform"
        >
          {/* Top Curatorial Utility Bar */}
          <div className="sticky top-0 z-20 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-b border-[var(--border-hairline)] px-4 sm:px-10 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] font-tabular text-[var(--text-secondary)] min-w-0">
              <span className="text-[var(--accent-editorial)] font-semibold truncate">BASE DE CONHECIMENTO</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{dossier.accessionNumber}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-pressed={largeReadingMode}
                onClick={() => setLargeReadingMode((prev) => !prev)}
                className="min-h-[44px] px-3.5 py-2 rounded-lg text-[10px] font-tabular uppercase tracking-[0.16em] border border-[var(--border-hairline)] hover:border-[var(--accent-editorial)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
              >
                {largeReadingMode ? 'Tipografia Padrão' : 'Ampliar Leitura'}
              </button>

              <Magnetic strength={0.25}>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar dossiê normativo"
                  className="group min-w-[44px] min-h-[44px] rounded-full border border-[var(--border-hairline)] hover:border-[var(--accent-editorial)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4 transition-transform duration-300 group-hover:rotate-90" />
                </button>
              </Magnetic>
            </div>
          </div>

          {/* Main Monograph Content */}
          <div className="p-6 sm:p-10 space-y-8 flex-1">
            {/* Editorial Header */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs font-tabular text-[var(--text-muted)]">
                <span className="text-[var(--accent-editorial)] uppercase tracking-[0.18em]">{dossier.domain}</span>
                <span aria-hidden="true">·</span>
                <span>{dossier.normativeRef}</span>
                <span aria-hidden="true">·</span>
                <span>{dossier.readingTime}</span>
              </div>

              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-editorial text-3xl sm:text-4xl font-normal text-[var(--text-primary)] leading-[1.12] [text-wrap:balance]">
                  {dossier.title}
                </h2>
                <span className="font-editorial text-3xl sm:text-4xl font-light text-[var(--accent-editorial)] shrink-0">
                  {dossier.code}
                </span>
              </div>
            </div>

            {/* Archival Plate Image */}
            <div className="group aspect-[16/9] w-full overflow-hidden border border-[var(--border-hairline)] bg-[#0A0F15] relative">
              <img
                src={dossier.imageSrc}
                alt={`${dossier.code} — ${dossier.title}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover editorial-photo editorial-media-zoom"
              />
              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[10px] font-tabular uppercase tracking-[0.2em] text-slate-200 bg-[#080C11]/75 px-3 py-1.5 border border-white/10">
                <span>FIG. {String(currentIndex + 1).padStart(2, '0')} · ACERVO TÉCNICO SST</span>
                <span className="text-[var(--accent-editorial)]">{dossier.code}</span>
              </div>
            </div>

            {/* Museum Accession Metadata Grid (dl) */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 border-t border-b border-[var(--border-hairline)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)] text-xs">
              <div className="py-3 pr-3 space-y-1">
                <dt className="text-[10px] font-tabular uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  CÓDIGO
                </dt>
                <dd className="font-tabular font-semibold text-[var(--text-primary)]">
                  {dossier.code}
                </dd>
              </div>
              <div className="py-3 sm:px-3 space-y-1">
                <dt className="text-[10px] font-tabular uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  DOMÍNIO
                </dt>
                <dd className="text-[var(--accent-editorial)] font-medium">{dossier.domain}</dd>
              </div>
              <div className="py-3 sm:px-3 space-y-1">
                <dt className="text-[10px] font-tabular uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  CURADORIA
                </dt>
                <dd className="text-[var(--text-primary)]">Victor Cardoso</dd>
              </div>
              <div className="py-3 sm:pl-3 space-y-1">
                <dt className="text-[10px] font-tabular uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  STATUS
                </dt>
                <dd className="font-tabular text-[var(--accent-fjord)]">Homologado S-1.3</dd>
              </div>
            </dl>

            {/* Pull Quote */}
            <div className="py-4 border-b border-[var(--border-hairline)]">
              <p className="font-editorial italic text-xl sm:text-2xl text-[var(--text-primary)] leading-relaxed [text-wrap:balance]">
                &ldquo;{dossier.pullQuote}&rdquo;
              </p>
            </div>

            {/* Drop-Cap Synthesis Prose */}
            <div className="space-y-4">
              <div className="text-[10px] font-tabular uppercase tracking-[0.22em] text-[var(--accent-editorial)]">
                SÍNTESE NORMATIVA &amp; ENGENHARIA DE CONFORMIDADE
              </div>
              <p
                className={`${
                  largeReadingMode ? 'text-base leading-[1.9]' : 'text-xs sm:text-sm leading-[1.85]'
                } text-[var(--text-secondary)] max-w-prose first-letter:text-4xl first-letter:font-editorial first-letter:text-[var(--text-primary)] first-letter:float-left first-letter:mr-3 first-letter:leading-none`}
              >
                {dossier.synthesis}
              </p>
            </div>

            {/* Interactive Technical Audit Checklist */}
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)]/60 p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-tabular uppercase tracking-[0.22em] text-[var(--accent-editorial)]">
                  PROTOCOLO DE VERIFICAÇÃO EM AUDITORIA ({checkedAuditIndices.length}/
                  {dossier.auditChecklist.length})
                </span>
                <span className="text-[10px] font-tabular text-[var(--text-muted)]">
                  INTERATIVO
                </span>
              </div>

              <div className="space-y-2.5" role="group" aria-label="Checklist de auditoria normativa">
                {dossier.auditChecklist.map((point, idx) => {
                  const isChecked = checkedAuditIndices.includes(idx);
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="checkbox"
                      aria-checked={isChecked}
                      onClick={() => handleToggleChecklist(idx)}
                      className="w-full text-left flex items-start gap-3 py-1.5 group"
                    >
                      {isChecked ? (
                        <CheckSquare className="w-4 h-4 text-[var(--accent-editorial)] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-editorial)] shrink-0 mt-0.5" />
                      )}
                      <span
                        className={`text-xs leading-relaxed transition-colors ${
                          isChecked
                            ? 'text-[var(--text-primary)] font-medium'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {point}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Citation & Cross-Search Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                href={`/artigo/${DOSSIER_SLUG_MAP[dossier.code] || 'esocial-sst'}`}
                onClick={onClose}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-white bg-[var(--accent-editorial)] hover:opacity-90 shadow-sm transition-all"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Ler Artigo Técnico Completo</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyCitation}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-tabular uppercase tracking-[0.16em] border border-[var(--border-hairline)] hover:border-[var(--accent-editorial)] text-[var(--text-primary)] hover:text-[var(--accent-editorial)] transition-colors whitespace-nowrap"
                >
                  {copiedCitation ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[var(--accent-editorial)]" />
                      <span className="text-[var(--accent-editorial)]">Citação Copiada</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[var(--accent-editorial)]" />
                      <span>Copiar Citação</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCommandPalette();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-tabular uppercase tracking-[0.16em] text-[var(--accent-fjord)] hover:text-[var(--accent-editorial)] underline underline-offset-4 whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Acervo (⌘K)</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bottom Prev / Next Dossier Navigation Bar */}
          <div className="sticky bottom-0 z-20 bg-[var(--bg-canvas)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] grid grid-cols-2 divide-x divide-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => onSelectDossierCode(prevDossier.code)}
              className="p-4 text-left hover:bg-[var(--bg-elevated)] transition-colors flex items-center gap-3 group"
            >
              <ChevronLeft className="w-4 h-4 text-[var(--accent-editorial)] shrink-0" />
              <div className="overflow-hidden">
                <div className="text-[10px] font-tabular uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  ANTERIOR · {prevDossier.code}
                </div>
                <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                  {prevDossier.title}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectDossierCode(nextDossier.code)}
              className="p-4 text-right hover:bg-[var(--bg-elevated)] transition-colors flex items-center justify-end gap-3 group"
            >
              <div className="overflow-hidden">
                <div className="text-[10px] font-tabular uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  PRÓXIMO · {nextDossier.code}
                </div>
                <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                  {nextDossier.title}
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--accent-editorial)] shrink-0" />
            </button>
          </div>
        </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};
