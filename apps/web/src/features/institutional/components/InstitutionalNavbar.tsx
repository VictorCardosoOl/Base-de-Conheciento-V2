'use client';

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Smart Navbar / Auto-Hiding Navbar:
 * - Oculta suavemente na rolagem para baixo (translateY(-100%), opacity-0)
 * - Reaparece na rolagem para cima ou por proximidade do mouse no topo (clientY <= 80)
 * - Transparência limpa mantendo apenas o botão Entrar e flip tipográfico nos links
 * - Menu gaveta escalonado em dupla camada (<StaggeredMenu />)
 */

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { SunburstEmblem } from './SunburstEmblem';
import { ArchivalMicroDots } from '@/components/ui/ArchivalMarkers';
import { FlipLink } from '@/components/ui/FlipLink';
import { StaggeredMenu } from '@/components/ui/StaggeredMenu';
import { usePageTransition } from '@/components/motion/PageTransition';
import { evaluateSmartNavbarScroll } from '../utils/sstCalculations';

export interface InstitutionalNavbarProps {
  activeSection?: string;
  themeMode?: 'alabaster' | 'noir';
  onToggleTheme?: () => void;
  onOpenLogin?: () => void;
  onOpenSearch?: () => void;
  isNotFoundView?: boolean;
  onNavigateHome?: (targetHash?: string) => void;
}

const NAV_LINKS = [
  { label: 'A Ideia', href: '#ideia', id: 'ideia', isSection: true },
  { label: 'Módulos', href: '#modulos', id: 'modulos', isSection: true },
  { label: 'Plataforma', href: '#tecnologia', id: 'tecnologia', isSection: true },
  { label: 'Equipe', href: '#criadores', id: 'criadores', isSection: true },
  { label: 'Dúvidas', href: '#faq', id: 'faq', isSection: true },
  { label: 'Artigos', href: '/artigos', id: 'artigos', isSection: false },
  { label: 'Sobre', href: '/sobre', id: 'sobre-page', isSection: false },
] as const;

export const InstitutionalNavbar: React.FC<InstitutionalNavbarProps> = ({
  activeSection = 'hero',
  isNotFoundView = false,
  onNavigateHome,
}) => {
  const pathname = usePathname();
  const router = useRouter();
  const isHomeRoute = pathname === '/';
  const { navigateToSection } = usePageTransition();

  const [isHidden, setIsHidden] = useState(false);
  const [isElevated, setIsElevated] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const lastScrollYRef = useRef(0);
  const isHiddenRef = useRef(false);
  const isElevatedRef = useRef(false);
  const mobileMenuOpenRef = useRef(false);

  // Trava a ocultação da navbar quando o menu mobile está aberto
  useEffect(() => {
    mobileMenuOpenRef.current = mobileMenuOpen;
    if (mobileMenuOpen && isHiddenRef.current) {
      isHiddenRef.current = false;
      setIsHidden(false);
    }
  }, [mobileMenuOpen]);

  // Teclado (Escape fecha o menu) e resize fecha drawer no desktop
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpenRef.current) {
        setMobileMenuOpen(false);
      }
    };
    const handleResize = () => {
      if (window.innerWidth >= 1280 && mobileMenuOpenRef.current) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Detector inteligente de rolagem + gatilho de proximidade do mouse (clientY <= 80)
  useEffect(() => {
    let rafId = 0;

    const updateOnScroll = () => {
      rafId = 0;
      const currentY =
        typeof window !== 'undefined'
          ? Math.max(
              0,
              window.pageYOffset ??
                window.scrollY ??
                document.documentElement?.scrollTop ??
                document.body?.scrollTop ??
                0
            )
          : 0;

      const nextState = evaluateSmartNavbarScroll({
        currentScrollY: currentY,
        prevScrollY: lastScrollYRef.current,
        prevHidden: isHiddenRef.current,
        mobileMenuOpen: mobileMenuOpenRef.current,
        threshold: 6,
        topOffset: 16,
      });

      lastScrollYRef.current = nextState.lastScrollY;

      if (nextState.isHidden !== isHiddenRef.current) {
        isHiddenRef.current = nextState.isHidden;
        setIsHidden(nextState.isHidden);
      }
      if (nextState.isElevated !== isElevatedRef.current) {
        isElevatedRef.current = nextState.isElevated;
        setIsElevated(nextState.isElevated);
      }
    };

    const handleScroll = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(updateOnScroll);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (e.clientY <= 80 && isHiddenRef.current) {
        isHiddenRef.current = false;
        setIsHidden(false);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    document.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    updateOnScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('scroll', handleScroll);
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  const effectiveHidden = isHidden && !mobileMenuOpen;

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    setMobileMenuOpen(false);
    if (href.startsWith('#')) {
      e.preventDefault();
      if (isNotFoundView && onNavigateHome) {
        onNavigateHome(href);
        return;
      }
      if (!isHomeRoute) {
        router.push(href === '#hero' ? '/' : `/${href}`);
        return;
      }
      navigateToSection(href);
    }
  };

  return (
    <>
      <header
        data-testid="smart-navbar"
        data-navbar-state={effectiveHidden ? 'hidden' : isElevated ? 'elevated' : 'top'}
        className={`fixed top-0 left-0 right-0 z-50 will-change-transform transition-[transform,opacity,background-color,border-color,padding] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          effectiveHidden
            ? '-translate-y-full opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        } ${
          isElevated || mobileMenuOpen
            ? 'bg-[#F4F3F0]/95 py-3 sm:py-3.5 2xl:py-4 border-b border-[var(--border-hairline)]'
            : 'bg-transparent py-3.5 sm:py-4 2xl:py-5 border-b border-transparent shadow-none'
        }`}
      >
        <nav
          role="navigation"
          aria-label="Navegação Institucional"
          className="w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-4 sm:px-8 lg:px-16 2xl:px-24 3xl:px-32 4xl:px-44 flex items-center justify-between gap-4 lg:gap-6"
        >
          {/* Marca Editorial com o Ícone Oficial do Círculo Dourado (SunburstEmblem) */}
          <a
            href={isHomeRoute ? '#hero' : '/'}
            onClick={(e) => handleLinkClick(e, '#hero')}
            data-testid="brand-wordmark"
            className="font-editorial text-lg sm:text-xl 2xl:text-2xl font-semibold tracking-[-0.03em] text-[var(--text-primary)] whitespace-nowrap shrink-0 min-h-[44px] inline-flex items-center gap-2.5 transition-opacity hover:opacity-85"
          >
            <SunburstEmblem size={24} strokeColor="#1C4E46" dotColor="#132E29" />
            <span>
              Base <span className="italic font-semibold text-[#1C4E46]">SST</span>
            </span>
            <ArchivalMicroDots className="hidden sm:inline-flex" />
          </a>

          {/* Links Centrais de Navegação com Flip Tipográfico */}
          <ul className="hidden xl:flex items-center gap-5 2xl:gap-7 text-[13px] 2xl:text-sm font-normal list-none m-0 p-0">
            {NAV_LINKS.map((link) => {
              const isSectionLink = link.href.startsWith('#');
              const isActive = isSectionLink
                ? isHomeRoute && !isNotFoundView && activeSection === link.id
                : pathname === link.href;
              const resolvedHref = isSectionLink && !isHomeRoute ? `/${link.href}` : link.href;

              return (
                <li key={link.id}>
                  {isSectionLink ? (
                    <a
                      href={resolvedHref}
                      onClick={(e) => handleLinkClick(e, link.href)}
                      aria-current={isActive ? 'location' : undefined}
                      className={`relative min-h-[44px] inline-flex items-center py-1 transition-colors duration-300 whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'text-[var(--text-primary)] font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <FlipLink>{link.label}</FlipLink>
                      {isActive && (
                        <span className="absolute bottom-1.5 left-0 right-0 h-[1px] bg-[var(--text-primary)]" />
                      )}
                    </a>
                  ) : (
                    <Link
                      href={link.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={`relative min-h-[44px] inline-flex items-center py-1 transition-colors duration-300 whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'text-[var(--text-primary)] font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <FlipLink>{link.label}</FlipLink>
                      {isActive && (
                        <span className="absolute bottom-1.5 left-0 right-0 h-[1px] bg-[var(--text-primary)]" />
                      )}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>

          {/* Ações Restritas: Entrar + Botão Mobile em cápsula (PillNav aesthetic, 44x44px touch target) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/login"
              aria-current={pathname === '/login' ? 'page' : undefined}
              className={`inline-flex items-center justify-center min-h-[44px] px-5 py-2 rounded-full text-xs font-medium transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                pathname === '/login'
                  ? 'bg-[#0B0B0C] text-[#FFFFFF] border border-[#0B0B0C] font-semibold'
                  : 'bg-[#FFFFFF]/90 backdrop-blur-md text-[#0B0B0C] border border-[rgba(11,11,12,0.14)] hover:bg-[#EAE8E2] hover:border-[rgba(11,11,12,0.25)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.06)]'
              }`}
            >
              <span>Entrar</span>
            </Link>

            <button
              type="button"
              data-testid="mobile-menu-toggle"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="xl:hidden group flex items-center justify-center min-w-[44px] min-h-[44px] px-3 rounded-full bg-[#FFFFFF]/90 backdrop-blur-md border border-[rgba(11,11,12,0.14)] text-[#0B0B0C] hover:bg-[#EAE8E2] hover:border-[rgba(11,11,12,0.25)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
              aria-label={mobileMenuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
              aria-expanded={mobileMenuOpen}
              aria-controls="smart-navbar-mobile-drawer"
            >
              <span
                className={`inline-flex items-center justify-center w-6 h-6 transition-transform duration-300 ${
                  mobileMenuOpen ? 'rotate-90' : 'rotate-0'
                }`}
              >
                {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Menu Gaveta em Dupla Camada Escalonada */}
      <StaggeredMenu
        id="smart-navbar-mobile-drawer"
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        links={NAV_LINKS}
        onSectionClick={handleLinkClick}
        isHomeRoute={isHomeRoute}
      />
    </>
  );
};
