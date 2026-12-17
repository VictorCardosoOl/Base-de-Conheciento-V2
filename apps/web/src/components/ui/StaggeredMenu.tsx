'use client';

import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, X } from 'lucide-react';
import { EASE_CINEMATIC, EASE_EDITORIAL } from '@/lib/motion';
import { Magnetic } from '@/components/ui/Magnetic';

export interface StaggeredMenuLink {
  id: string;
  label: string;
  href: string;
  isSection?: boolean;
}

interface StaggeredMenuProps {
  id?: string;
  isOpen: boolean;
  onClose: () => void;
  links: readonly StaggeredMenuLink[];
  onSectionClick?: (e: React.MouseEvent<HTMLAnchorElement>, href: string) => void;
  isHomeRoute?: boolean;
}

/**
 * Menu Gaveta em Dupla Camada Escalonada ("Heavy Luxury"):
 * - Backdrop blur
 * - Painel traseiro (#111111) seguido 0.1s depois pelo painel principal (#0B0D10)
 * - Links tipográficos entrando por overflow-hidden com stagger escalonado
 */
export function StaggeredMenu({
  id = 'smart-navbar-mobile-drawer',
  isOpen,
  onClose,
  links,
  onSectionClick,
  isHomeRoute = false,
}: StaggeredMenuProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          id={id}
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação móvel"
          className="fixed inset-0 z-[9960] xl:hidden"
        >
          {/* Backdrop */}
          <motion.div
            key="staggered-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm"
          />

          {/* Camada decorativa traseira (drag visual de 2 camadas) */}
          <motion.div
            key="staggered-prelayer"
            aria-hidden="true"
            initial={{ x: '100%' }}
            animate={{ x: '0%' }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.6, ease: EASE_CINEMATIC }}
            className="fixed inset-y-0 right-0 w-full max-w-md bg-[#111111]"
          />

          {/* Painel principal */}
          <motion.div
            key="staggered-panel"
            initial={{ x: '100%' }}
            animate={{ x: '0%' }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.6, delay: 0.1, ease: EASE_CINEMATIC }}
            className="fixed inset-y-0 right-0 w-full max-w-md bg-[#0B0D10] text-[#F4F2ED] flex flex-col justify-between p-6 sm:p-10 shadow-2xl overflow-y-auto"
            style={{ paddingBottom: 'max(2rem, env(safe-area-inset-bottom))' }}
          >
            {/* Header da Gaveta */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#D9A44E]">
                Base SST &middot; Navegação
              </span>
              <Magnetic strength={0.25}>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Fechar menu de navegação"
                  className="group w-11 h-11 rounded-full border border-white/15 flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4 transition-transform duration-300 group-hover:rotate-90" />
                </button>
              </Magnetic>
            </div>

            {/* Links Tipográficos Escalonados */}
            <nav aria-label="Links principais" className="my-auto py-8 flex flex-col gap-1">
              {links.map((link, idx) => {
                const isSection = Boolean(link.isSection || link.href.startsWith('#'));
                const resolvedHref = isSection && !isHomeRoute ? `/${link.href}` : link.href;
                const indexCode = String(idx + 1).padStart(2, '0');

                const innerContent = (
                  <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: '0%' }}
                    exit={{ y: '100%' }}
                    transition={{
                      delay: 0.3 + idx * 0.08,
                      duration: 0.8,
                      ease: EASE_EDITORIAL,
                    }}
                    className="group relative flex items-center justify-between py-1.5 font-editorial text-white/40 hover:text-white transition-all duration-700 hover:pl-8 md:hover:pl-12"
                    style={{ fontSize: 'clamp(1.85rem, 5.2vh, 3.25rem)', lineHeight: 1.15 }}
                  >
                    <span
                      aria-hidden="true"
                      className="font-mono text-xs tracking-widest text-[#D9A44E] opacity-0 group-hover:opacity-100 transition-opacity duration-500 absolute left-0"
                    >
                      {indexCode}
                    </span>
                    <span>{link.label}</span>
                    <ArrowUpRight className="w-5 h-5 opacity-40 group-hover:opacity-100 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all shrink-0" />
                  </motion.div>
                );

                return (
                  <div key={link.id} className="overflow-hidden">
                    {isSection ? (
                      <a
                        href={resolvedHref}
                        onClick={(e) => {
                          onClose();
                          onSectionClick?.(e, link.href);
                        }}
                        className="block focus-visible:outline-none"
                      >
                        {innerContent}
                      </a>
                    ) : (
                      <Link href={link.href} onClick={onClose} className="block focus-visible:outline-none">
                        {innerContent}
                      </Link>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Ação de Acesso */}
            <div className="pt-4 border-t border-white/10">
              <Link
                href="/login"
                onClick={onClose}
                className="group w-full min-h-[48px] py-3 px-6 rounded-full text-center text-xs font-semibold uppercase tracking-[0.16em] bg-[#F4F2ED] text-[#11151A] hover:bg-white flex items-center justify-center gap-2 transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
              >
                <span>Entrar</span>
                <ArrowUpRight className="w-4 h-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
