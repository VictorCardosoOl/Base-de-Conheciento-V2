'use client';

import React from 'react';

/**
 * Assinatura gráfica minimalista em 3 micro-pontos (6px) com verdes escuros do projeto.
 */
export function ArchivalMicroDots({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 shrink-0 ${className}`} aria-hidden="true">
      <span className="w-1.5 h-1.5 rounded-full bg-[#132E29]" />
      <span className="w-1.5 h-1.5 rounded-full bg-[#1C4E46]" />
      <span className="w-1.5 h-1.5 rounded-full bg-[#3E685E]" />
    </span>
  );
}

/**
 * Divisória de seção editorial no formato `01 — NOME DA SEÇÃO` com linha hairline horizontal.
 */
export function ArchivalSectionDivider({
  index,
  label,
  className = '',
}: {
  index: string;
  label: string;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-3 w-full ${className}`}>
      <ArchivalMicroDots />
      <span className="font-tabular text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--text-secondary)] whitespace-nowrap">
        {index} — {label}
      </span>
      <span className="h-px flex-1 bg-[var(--border-hairline)]" aria-hidden="true" />
    </div>
  );
}
