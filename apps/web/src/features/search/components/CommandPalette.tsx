import React, { useEffect, useState, useRef } from 'react';
import { Command } from 'cmdk';
import {
  Search,
} from 'lucide-react';
import { FAQItem, Category } from '@/features/articles/types';
import { FAQ_DATA } from '@/features/articles/catalog';
import { useSearch } from '@/features/search/use-search';
import { ReadingExperienceService } from '@/features/reading/reading-experience-service';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useDebounce } from '@/hooks/use-debounce';
import { AnimatePresence, motion } from 'motion/react';
import { useLenis } from '@/context/ScrollContext';
import { SPRING_SHEET_ENTER, TWEEN_SHEET_EXIT, usePrefersReducedMotion } from '@/lib/motion';

// Fora do componente: um objeto novo a cada render refaria o índice de busca inteiro.
const PALETTE_SEARCH = { keys: ['question', 'tags', 'answer', 'category', 'searchText'], threshold: 0.4 };

const PALETTE_STRINGS = {
  LIBRARY: ['Biblioteca Completa', 'Todos os documentos'],
  QUEUE: ['Minha Lista de Leitura', 'Artigos salvos'],
  THEME: ['Alternar para Modo', 'Tema', 'Claro', 'Escuro'],
};

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectArticle: (article: FAQItem) => void;
  onToggleTheme: () => void;
  isDarkMode: boolean;
  onSelectCategory: (cat: Category | null) => void;
  onSelectQueue: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelectArticle,
  onToggleTheme,
  isDarkMode,
  onSelectCategory,
  onSelectQueue,
}) => {
  const [inputValue, setInputValue] = useState('');
  const reduced = usePrefersReducedMotion();
  const { stop, start } = useLenis();

  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  useFocusTrap(modalRef, isOpen);

  // Fuzzy Search for Articles
  const filteredArticles = useSearch(FAQ_DATA, inputValue, PALETTE_SEARCH);

  // Manual filter helpers for static items
  const isMatch = (text: string) =>
    text.toLowerCase().includes(inputValue.toLowerCase());
  
  const showLibrary = !inputValue || PALETTE_STRINGS.LIBRARY.some(isMatch);
  const showQueue = !inputValue || PALETTE_STRINGS.QUEUE.some(isMatch);
  const showTheme = !inputValue || PALETTE_STRINGS.THEME.some(isMatch);

  // Reset input and focus when opening
  useEffect(() => {
    if (isOpen) {
      const rafId = window.requestAnimationFrame(() => {
        inputRef.current?.focus();
      });
      return () => window.cancelAnimationFrame(rafId);
    }
  }, [isOpen]);

  const debouncedInput = useDebounce(inputValue, 600);

  // Buscas recentes (só neste aparelho), gravadas em segundo plano.
  useEffect(() => {
    if (!debouncedInput || debouncedInput.trim().length < 2) return;
    
    const safeInput = debouncedInput.trim().slice(0, 100); // Sanitização básica de tamanho

    const logSearchTask = () => {
      ReadingExperienceService.addRecentSearch(safeInput);
    };

    if ('requestIdleCallback' in window) {
      window.requestIdleCallback(logSearchTask);
    } else {
      setTimeout(logSearchTask, 0);
    }
  }, [debouncedInput]);

  // Lock Body Scroll, pause main Lenis & Handle ESC
  useEffect(() => {
    if (isOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      stop();
      const handleEsc = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleEsc);
      return () => {
        document.body.style.overflow = prevOverflow;
        start();
        window.removeEventListener('keydown', handleEsc);
      };
    }
  }, [isOpen, onClose, stop, start]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4 sm:px-6"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.25, ease: 'easeInOut' }}
            className="fixed inset-0 bg-stone-900/40 dark:bg-black/80 will-change-[opacity]"
            onClick={onClose}
          />

          {/* Modal Content */}
          <motion.div
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Comandos e Busca"
            initial={reduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              transition: reduced ? { duration: 0 } : SPRING_SHEET_ENTER,
            }}
            exit={{
              opacity: 0,
              scale: 0.97,
              y: 8,
              transition: reduced ? { duration: 0 } : TWEEN_SHEET_EXIT,
            }}
            className="w-full max-w-2xl relative will-change-transform"
          >
        <Command
          className="w-full bg-transparent outline-none flex flex-col gap-4"
          loop
          shouldFilter={false} // We handle filtering manually via useSearch
        >
          {/* Campo de Busca Superior */}
          <div className="flex items-center px-6 py-3.5 bg-white dark:bg-[#151A21] rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:shadow-[0_12px_40px_rgb(0,0,0,0.45)] border border-stone-200/50 dark:border-white/10 relative">
            <Search
              className="w-5 h-5 text-stone-400 dark:text-stone-500 mr-3 shrink-0"
              strokeWidth={2}
            />
            <Command.Input
              ref={inputRef}
              value={inputValue}
              onValueChange={setInputValue}
              placeholder="O que você procura?"
              className="flex-1 bg-transparent outline-none text-base sm:text-lg text-stone-800 dark:text-[#F2F0EB] placeholder:text-stone-300 dark:placeholder:text-stone-500 font-sans font-light"
            />
          </div>

          {/* Lista de Resultados */}
          <div className="bg-white dark:bg-[#151A21] rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] dark:shadow-[0_12px_40px_rgb(0,0,0,0.45)] border border-stone-200/50 dark:border-white/10 overflow-hidden">
            <Command.List
              data-lenis-prevent
              className="max-h-[50vh] overflow-y-auto overscroll-contain p-4 scroll-py-2 no-scrollbar"
              aria-live="polite"
              aria-atomic="true"
            >
              <Command.Empty className="py-12 px-6 flex flex-col items-center text-center">
                <p className="font-serif text-lg text-stone-800 dark:text-[#F2F0EB] mb-2">
                  Nenhum resultado para &quot;{inputValue}&quot;
                </p>
                <p className="text-sm text-stone-500 dark:text-stone-400 mb-6 max-w-sm">
                  Não encontrou o que procurava? Sugira este tópico para que possamos adicioná-lo à nossa base de conhecimento.
                </p>
                <button 
                  onClick={() => {
                    window.location.href = `mailto:suporte@basesst.br?subject=Sugestão de Artigo: ${encodeURIComponent(inputValue)}`;
                  }}
                  className="px-5 py-2.5 bg-stone-900 dark:bg-[#2E665A] text-white rounded-full text-sm font-medium hover:opacity-90 transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                >
                  Solicitar artigo sobre &quot;{inputValue.substring(0, 20)}{inputValue.length > 20 ? '...' : ''}&quot;
                </button>
              </Command.Empty>

              {!inputValue && (
                <div className="px-3 pt-1 pb-2 text-[10px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">
                  Navegação & Atalhos
                </div>
              )}

              {(showLibrary || showQueue) && (
                <Command.Group heading="" className="space-y-1">
                  {showLibrary && (
                    <Command.Item
                      onSelect={() => {
                        onSelectCategory(null);
                        onClose();
                      }}
                      className="flex items-center gap-4 px-4 py-3 rounded-2xl cursor-pointer text-stone-800 dark:text-[#F2F0EB] hover:bg-stone-50 dark:hover:bg-white/5 transition-colors duration-150 group aria-selected:bg-stone-50 dark:aria-selected:bg-white/5"
                    >
                      <Search className="w-4 h-4 text-stone-400 shrink-0 group-hover:text-stone-600 dark:group-hover:text-stone-300 transition-colors" strokeWidth={2} />
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="font-sans text-base font-normal text-stone-400 dark:text-stone-400">
                          {inputValue ? <><span className="text-stone-400">{inputValue}</span> <span className="text-stone-800 dark:text-[#F2F0EB]">em Biblioteca Completa</span></> : <span className="text-stone-800 dark:text-[#F2F0EB]">Biblioteca Completa</span>}
                        </span>
                      </div>
                    </Command.Item>
                  )}

                  {showQueue && (
                    <Command.Item
                      onSelect={() => {
                        onSelectQueue();
                        onClose();
                      }}
                      className="flex items-center gap-4 px-4 py-3 rounded-2xl cursor-pointer text-stone-800 dark:text-[#F2F0EB] hover:bg-stone-50 dark:hover:bg-white/5 transition-colors duration-150 group aria-selected:bg-stone-50 dark:aria-selected:bg-white/5"
                    >
                      <Search className="w-4 h-4 text-stone-400 shrink-0 group-hover:text-stone-600 dark:group-hover:text-stone-300 transition-colors" strokeWidth={2} />
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="font-sans text-base font-normal text-stone-400 dark:text-stone-400">
                           {inputValue ? <><span className="text-stone-400">{inputValue}</span> <span className="text-stone-800 dark:text-[#F2F0EB]">na Minha Lista</span></> : <span className="text-stone-800 dark:text-[#F2F0EB]">Minha Lista de Leitura</span>}
                        </span>
                      </div>
                    </Command.Item>
                  )}
                </Command.Group>
              )}

              {filteredArticles.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="px-3 pt-2 pb-2 text-[10px] font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500">
                    Sugestões
                  </div>
                  {filteredArticles.slice(0, 15).map((item) => (
                    <Command.Item
                      key={item.id}
                      onSelect={() => {
                        onSelectArticle(item);
                        onClose();
                      }}
                      className="flex items-center justify-between gap-4 px-4 py-3 rounded-2xl hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer text-stone-800 dark:text-[#F2F0EB] transition-colors duration-150 group aria-selected:bg-stone-50 dark:aria-selected:bg-white/5"
                    >
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <Search className="w-4 h-4 text-stone-400 shrink-0 group-hover:text-stone-600 dark:group-hover:text-stone-300 transition-colors" strokeWidth={2} />
                        <span className="font-sans text-base font-normal truncate">
                          <span className="text-stone-800 dark:text-[#F2F0EB]">{item.question}</span>
                        </span>
                      </div>
                    </Command.Item>
                  ))}
                </div>
              )}

              {showTheme && (
                <div className="mt-2 border-t border-stone-100 dark:border-white/10 pt-2 space-y-1">
                  <Command.Item
                    onSelect={() => {
                      onToggleTheme();
                      onClose();
                    }}
                    className="flex items-center gap-4 px-4 py-3 rounded-2xl hover:bg-stone-50 dark:hover:bg-white/5 cursor-pointer transition-colors duration-150 aria-selected:bg-stone-50 dark:aria-selected:bg-white/5 group"
                  >
                    <Search className="w-4 h-4 text-stone-400 shrink-0 group-hover:text-stone-600 dark:group-hover:text-stone-300 transition-colors" strokeWidth={2} />
                    <span className="font-sans text-base font-normal text-stone-800 dark:text-[#F2F0EB]">
                      Alternar para Modo {isDarkMode ? 'Claro' : 'Escuro'}
                    </span>
                  </Command.Item>
                </div>
              )}
            </Command.List>
          </div>
        </Command>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
