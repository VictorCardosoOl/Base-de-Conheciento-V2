'use client';

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * @author Victor Cardoso <https://github.com/VictorCardosoOl>
 * @provenance vc_f7d89e2a_cunyha_77440146
 * @brand BRASIL █ ARTE
 */

import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Highlighter,
  Send,
  Copy,
  Check,
  BookOpen,
} from 'lucide-react';
import { InstitutionalNavbar } from './InstitutionalNavbar';
import ScrollExpand from './ScrollExpand';
import { InstitutionalFooter } from './InstitutionalFooter';
import ScrollStack, { ScrollStackItem } from './ScrollStack';
import { NotFoundPage } from './NotFoundPage';
import { SplitTextReveal } from './AwwwardsMotion';
import { FloatingCtaButton } from './FloatingCtaButton';
import { Preloader } from '@/components/motion/Preloader';
import { ArchivalMicroDots, ArchivalSectionDivider } from '@/components/ui/ArchivalMarkers';
import { Reveal } from '@/components/ui/Reveal';
import { Magnetic } from '@/components/ui/Magnetic';
import { Tilt } from '@/components/ui/Tilt';
import {
  EditorialGallery,
  type EditorialGallerySlide,
} from '@/components/ui/EditorialGallery';
import {
  calculateOccupationalAddition,
  SECTION_GSAP_CHOREOGRAPHIES,
  HERO_ARCHITECTURAL_PLATES,
  isValidCorporateEmail,
  sanitizeTextInput,
  resolveInstitutionalRoute,
} from '../utils/sstCalculations';
import {
  ESOCIAL_EVENTS,
  MZIA_PILLARS,
  RESEARCH_MATRIX_12,
  FOUNDATION_THESES,
  type EsocialEventCode,
  type NormativeLabTabId,
} from '../data/sstCatalogData';
import { useClipboardCopy } from '../hooks/useInteractiveHooks';
import { AnalyticsService } from '@/features/analytics/analytics-service';

const CommandPaletteModal = lazy(() =>
  import('./CommandPaletteModal').then((m) => ({ default: m.CommandPaletteModal }))
);
const FaqAccordionSection = lazy(() =>
  import('./FaqAccordionSection').then((m) => ({ default: m.FaqAccordionSection }))
);
const NormativeDossierDrawer = lazy(() =>
  import('./NormativeDossierDrawer').then((m) => ({ default: m.NormativeDossierDrawer }))
);
const EsocialComplianceAnalytics = lazy(() =>
  import('./EsocialComplianceAnalytics').then((m) => ({
    default: m.EsocialComplianceAnalytics,
  }))
);

const GALLERY_SLIDES: readonly EditorialGallerySlide[] = HERO_ARCHITECTURAL_PLATES.map(
  (plate) => ({
    id: plate.id,
    src: plate.imageSrc,
    alt: plate.label,
    code: plate.accessionCode,
    title: plate.label,
    caption: plate.caption,
  })
);

gsap.registerPlugin(ScrollTrigger);
gsap.config({ force3D: true });
ScrollTrigger.config({ ignoreMobileResize: true });

const ACTIVE_SECTION_IDS = [
  'hero',
  'ideia',
  'modulos',
  'tecnologia',
  'criadores',
  'faq',
  'sobre',
] as const;

export const InstitutionalLandingPage: React.FC = () => {
  const router = useRouter();
  const pageRef = useRef<HTMLDivElement>(null);
  const heroHeadlineLayerRef = useRef<HTMLDivElement>(null);
  const [activeSection, setActiveSection] = useState('hero');
  const themeMode = 'alabaster' as const;
  const [reducedMotion, setReducedMotion] = useState(false);

  // Hero Interactive Plate & Monograph States
  const [activeDossierCode, setActiveDossierCode] = useState<string | null>(null);

  // Gleam Editorial Essay Carousel State

  // MZIA Interactive Console States
  const [activeLabTab, setActiveLabTab] = useState<NormativeLabTabId>('esocial');
  const [selectedEvent, setSelectedEvent] = useState<EsocialEventCode>('S-2240');
  const [baseSalary, setBaseSalary] = useState(4200);
  const [insalGrade, setInsalGrade] = useState<10 | 20 | 40>(20);
  const [protocolCode, setProtocolCode] = useState<'200' | '401' | '162'>('200');
  const [activeFeatureTab, setActiveFeatureTab] = useState<'search' | 'zen' | 'collab'>('search');
  const [highlightActive, setHighlightActive] = useState(true);

  // Modals & Notifications
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Lead Capture Form
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactCompany, setContactCompany] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Catch-All 404 Routing State
  const [routeState, setRouteState] = useState({
    isNotFound: false,
    normalizedPath: '/',
    normalizedHash: '',
    attemptedTarget: '/',
  });

  const creatorsWalkPhoto = '/assets/aistudio/consultoria-auditoria-sst_fd37d9f7.webp';

  const { copiedKey, copyText } = useClipboardCopy(2200);
  const copiedXml = copiedKey === 'xml';

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Synchronize Catch-All 404 Route Resolution on URL / Hash changes & Intercept Unmapped Links
  useEffect(() => {
    let hashScrollTimer: number | undefined;

    const syncRouteFromLocation = () => {
      const nextRoute = resolveInstitutionalRoute(
        window.location.pathname,
        window.location.hash
      );
      setRouteState(nextRoute);
      if (window.location.hash && window.location.hash !== '#hero') {
        const id = window.location.hash.slice(1);
        window.clearTimeout(hashScrollTimer);
        hashScrollTimer = window.setTimeout(() => {
          const el = document.getElementById(id);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 120);
      }
    };
    syncRouteFromLocation();

    const handleDelegatedAnchorClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a');
      if (!anchor) return;
      const rawHref = anchor.getAttribute('href');
      if (!rawHref || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

      try {
        const parsed = new URL(rawHref, window.location.origin);
        if (parsed.origin !== window.location.origin) return;
        // Permite navegacao natural para rotas da aplicacao fora da landing page
        if (parsed.pathname !== '/' && parsed.pathname !== '' && parsed.pathname !== '/index.html') {
          return;
        }
        const check = resolveInstitutionalRoute(parsed.pathname, parsed.hash);
        if (check.isNotFound) {
          e.preventDefault();
          window.history.pushState({}, '', `${parsed.pathname}${parsed.hash}`);
          setRouteState(check);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      } catch {
        // Ignore malformed URLs
      }
    };

    window.addEventListener('popstate', syncRouteFromLocation);
    window.addEventListener('hashchange', syncRouteFromLocation);
    document.addEventListener('click', handleDelegatedAnchorClick);
    return () => {
      window.clearTimeout(hashScrollTimer);
      window.removeEventListener('popstate', syncRouteFromLocation);
      window.removeEventListener('hashchange', syncRouteFromLocation);
      document.removeEventListener('click', handleDelegatedAnchorClick);
    };
  }, []);

  const handleReturnHome = (targetHash?: string) => {
    const cleanHash =
      targetHash && targetHash.startsWith('#') ? targetHash : '';
    const nextUrl = cleanHash ? `/${cleanHash}` : '/';
    window.history.pushState({}, '', nextUrl);
    setRouteState(resolveInstitutionalRoute('/', cleanHash));
    window.requestAnimationFrame(() => {
      if (cleanHash && cleanHash !== '#hero') {
        const el = document.getElementById(cleanHash.slice(1));
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  const activeSectionRef = useRef('hero');

  useEffect(() => {
    if (typeof IntersectionObserver !== 'function') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.id;
            if (id && activeSectionRef.current !== id) {
              activeSectionRef.current = id;
              setActiveSection(id);
            }
          }
        }
      },
      { rootMargin: '-30% 0px -60% 0px', threshold: 0 }
    );

    for (const sectionId of ACTIVE_SECTION_IDS) {
      const el = document.getElementById(sectionId);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  // ===========================================================================
  // GSAP + SCROLLTRIGGER COHESIVE EDITORIAL CHOREOGRAPHY
  // ===========================================================================
  useEffect(() => {
    if (reducedMotion || typeof window.matchMedia !== 'function') return;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      // 1. SEÇÃO I — HERO HORIZON BANNER:
      //    Revelação por transform + opacidade (GPU-only) + parallax desktop em matchMedia
      gsap.fromTo(
        '.gsap-hero-horizon-wrap',
        { y: 20, opacity: 0.9 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          ease: 'expo.out',
          clearProps: 'transform,opacity',
        }
      );

      mm.add('(min-width: 768px)', () => {
        gsap.fromTo(
          '.gsap-hero-horizon-img',
          { yPercent: -6 },
          {
            yPercent: 10,
            ease: 'none',
            scrollTrigger: {
              trigger: '#hero',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          }
        );

        gsap.fromTo(
          '.gsap-etienne-photo',
          { yPercent: -8 },
          {
            yPercent: 8,
            ease: 'none',
            scrollTrigger: {
              trigger: '#criadores',
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      });

      // 2. SEÇÃO II — A IDEIA (Pilares Operacionais):
      gsap.utils.toArray<HTMLElement>('.gsap-foundation-item').forEach((row, idx) => {
        gsap.fromTo(
          row,
          { y: 18, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            delay: idx * 0.05,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: row,
              start: 'top 90%',
              once: true,
              fastScrollEnd: true,
            },
          }
        );
      });

      // 3. SEÇÃO V — ENGENHARIA & MATRIZ:
      gsap.fromTo(
        '.gsap-research-tile',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          stagger: 0.035,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.gsap-research-grid',
            start: 'top 86%',
            once: true,
            fastScrollEnd: true,
          },
        }
      );

      // 4. SEÇÃO VI — SOBRE & OS CRIADORES (GPU-only sem clip-path):
      gsap.fromTo(
        '.gsap-etienne-frame',
        { y: 24, opacity: 0.9 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '#criadores',
            start: 'top 85%',
            once: true,
            fastScrollEnd: true,
          },
        }
      );

      gsap.fromTo(
        '.gsap-etienne-col',
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.07,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.gsap-etienne-strip',
            start: 'top 88%',
            once: true,
            fastScrollEnd: true,
          },
        }
      );

      // 5. SEÇÃO VII — CREDENCIAMENTO & DIÁLOGO ("SOBRE"):
      gsap.fromTo(
        ['.gsap-sobre-left', '.gsap-sobre-right'],
        { y: 20, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '#sobre',
            start: 'top 84%',
            once: true,
            fastScrollEnd: true,
          },
        }
      );

      gsap.utils.toArray<HTMLElement>('.gsap-blueprint-line').forEach((line, idx) => {
        gsap.fromTo(
          line,
          { scaleX: 0, transformOrigin: 'left center' },
          {
            scaleX: 1,
            duration: 0.8,
            delay: 0.08 + idx * 0.08,
            ease: 'expo.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: '#sobre',
              start: 'top 80%',
              once: true,
              fastScrollEnd: true,
            },
          }
        );
      });

      const refreshTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 280);

      return () => {
        window.clearTimeout(refreshTimer);
      };
    }, pageRef);

    return () => {
      mm.revert();
      ctx.revert();
    };
  }, [reducedMotion]);



  // Smooth GSAP Laboratory Transition when switching Normative Lab tabs
  useEffect(() => {
    if (reducedMotion || !pageRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.gsap-lab-panel',
        { y: 10, opacity: 0.4 },
        { y: 0, opacity: 1, duration: 0.48, ease: 'power3.out', overwrite: 'auto' }
      );
    }, pageRef);
    return () => ctx.revert();
  }, [activeLabTab, selectedEvent, reducedMotion]);

  const additionCalc = calculateOccupationalAddition(baseSalary, insalGrade);
  const activeEvtData = ESOCIAL_EVENTS[selectedEvent];

  const handleOpenLogin = () => {
    router.push('/login');
  };

  const handleOpenRegister = () => {
    router.push('/cadastro');
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setContactError('');
    const sanitizedName = sanitizeTextInput(contactName, 120);
    const sanitizedEmail = sanitizeTextInput(contactEmail, 160);
    const sanitizedCompany = sanitizeTextInput(contactCompany, 140);

    if (!sanitizedName) {
      setContactError('Por favor, informe seu nome completo.');
      return;
    }
    if (!isValidCorporateEmail(sanitizedEmail)) {
      setContactError('Por favor, informe um e-mail corporativo válido.');
      return;
    }
    if (!sanitizedCompany) {
      setContactError('Por favor, informe a razão social ou instituição.');
      return;
    }
    setContactName(sanitizedName);
    setContactEmail(sanitizedEmail);
    setContactCompany(sanitizedCompany);
    setContactSubmitted(true);
    AnalyticsService.trackEvent('lead_submitted', {
      hasOrganization: Boolean(sanitizedCompany),
    });
  };

  const prefilledRegisterHref = `/cadastro?${new URLSearchParams({
    ...(contactName ? { name: contactName } : {}),
    ...(contactEmail ? { email: contactEmail } : {}),
    ...(contactCompany ? { org: contactCompany } : {}),
  }).toString()}`;

  return (
    <div
      ref={pageRef}
      data-theme-mode={themeMode}
      className="relative min-h-screen bg-transparent text-[var(--text-primary)] editorial-grain"
    >
      <Preloader />
      <FloatingCtaButton />

      {/* Smart Auto-Hiding Institutional Navbar */}
      <InstitutionalNavbar
        activeSection={activeSection}
        onOpenLogin={handleOpenLogin}
        isNotFoundView={routeState.isNotFound}
        onNavigateHome={handleReturnHome}
      />

      {routeState.isNotFound ? (
        <div className="relative z-10">
          <NotFoundPage
            attemptedPath={routeState.attemptedTarget}
            themeMode={themeMode}
            onReturnHome={() => handleReturnHome('#hero')}
            onOpenSearch={() => setCommandPaletteOpen(true)}
            onSelectDossierCode={(code) => setActiveDossierCode(code)}
          />
          <InstitutionalFooter
            onOpenLogin={handleOpenLogin}
            onOpenRegister={handleOpenRegister}
            onOpenSearch={() => setCommandPaletteOpen(true)}
            onSelectDossierCode={(code) => setActiveDossierCode(code)}
            isNotFoundView={true}
            onNavigateHome={handleReturnHome}
          />
        </div>
      ) : (
        <div className="relative z-10">
        {/* ===================================================================== */}
        {/* SEÇÃO I — HERO ("BANGRAIN SURYA" CLEAN TYPOGRAPHY + HORIZON BANNER)   */}
        {/* ===================================================================== */}
        <section
          id="hero"
          aria-labelledby="hero-heading"
          data-testid="hero-parallax-section"
          data-gsap-archetype={SECTION_GSAP_CHOREOGRAPHIES.hero.archetype}
          data-parallax-x={0}
          data-parallax-y={0}
          className="relative min-h-screen flex flex-col justify-between border-b border-[var(--border-hairline)] archival-hero-aura overflow-x-clip pt-20 sm:pt-24 2xl:pt-28"
        >
          {/* Upper Editorial Area: Centered Display Headline + Subtitle */}
          <div className="flex-1 flex flex-col justify-center w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-4 sm:px-8 lg:px-16 2xl:px-24 3xl:px-32 4xl:px-44 relative z-10 py-6 lg:py-10 2xl:py-14">
            {/* Centerpiece Display Typography */}
            <div
              ref={heroHeadlineLayerRef}
              data-testid="hero-typography-parallax"
              className="my-auto text-center max-w-5xl 2xl:max-w-6xl 3xl:max-w-7xl mx-auto py-4 sm:py-5 will-change-transform"
            >
              <div className="mb-4 inline-flex items-center gap-2.5">
                <ArchivalMicroDots />
                <span className="font-tabular text-[11px] uppercase tracking-[0.16em] text-[var(--text-secondary)]">
                  Base Editorial SST · Leiaute S-1.3
                </span>
              </div>
              <h1
                id="hero-heading"
                aria-label="CONSTRUÍMOS BASES QUE VÃO MUITO ALÉM DA FORMA LEGAL"
                className="font-editorial flex flex-col items-center justify-center gap-1 sm:gap-1.5 text-[clamp(2.1rem,4.9vw,4.35rem)] font-bold tracking-[-0.038em] text-[var(--text-primary)] leading-[1.05]"
              >
                {/* Line 1: CONSTRUÍMOS BASES */}
                <span className="block">
                  <SplitTextReveal
                    as="span"
                    charStagger={0.014}
                    text="CONSTRUÍMOS BASES"
                    className="inline-block"
                  />
                </span>

                {/* Line 2: QUE VÃO MUITO ALÉM */}
                <span className="block">
                  <SplitTextReveal
                    as="span"
                    delay={0.08}
                    charStagger={0.014}
                    text="QUE VÃO MUITO ALÉM"
                    className="inline-block"
                  />
                </span>

                {/* Line 3: DA FORMA LEGAL (itálico na mesma família) */}
                <span className="block">
                  <SplitTextReveal
                    as="span"
                    delay={0.16}
                    charStagger={0.014}
                    text="DA FORMA"
                    highlightText="LEGAL"
                    highlightClassName="italic font-semibold text-[#1C4E46]"
                    className="inline-block"
                  />
                </span>
              </h1>

              {/* Centered Subtitle directly below headline */}
              <p className="mt-4 sm:mt-5 2xl:mt-6 text-[15px] sm:text-[17px] text-[var(--text-secondary)] max-w-2xl mx-auto leading-[1.68] tracking-[-0.008em] font-normal">
                Portal unificado de procedimentos operacionais, eventos de SST no eSocial (S-2210,
                S-2220, S-2221 e S-2240), Gestão de Riscos Ocupacionais (PGR, PCMSO, LTCAT) e
                padronização de atendimento técnico.
              </p>

              {/* Direct Navigation Action Row (Cápsulas Obsidiana #0B0B0C + Secundário #FFFFFF) */}
              <div className="mt-6 sm:mt-7 flex flex-wrap items-center justify-center gap-3">
                <Magnetic strength={0.28}>
                  <Link
                    href="/login"
                    className="group min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-medium bg-[#0B0B0C] text-[#FFFFFF] hover:bg-[#222226] shadow-[0_2px_10px_-2px_rgba(11,11,12,0.22)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95 whitespace-nowrap cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>Acessar Plataforma Corporativa</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
                  </Link>
                </Magnetic>
                <Link
                  href="#modulos"
                  className="min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-medium bg-[#FFFFFF]/95 text-[#0B0B0C] border border-[rgba(11,11,12,0.14)] hover:bg-[#EAE8E2] hover:border-[rgba(11,11,12,0.25)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.06)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95 whitespace-nowrap cursor-pointer"
                >
                  <span>Conhecer os Módulos</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Bottom Full-Bleed Atmospheric Horizon Banner */}
          <figure className="gsap-hero-horizon-wrap relative m-0 w-full h-[40vh] sm:h-[42vh] 2xl:h-[46vh] 3xl:h-[50vh] 4xl:h-[54vh] min-h-[260px] 2xl:min-h-[320px] 3xl:min-h-[380px] 4xl:min-h-[440px] max-h-[480px] 2xl:max-h-[580px] 3xl:max-h-[680px] 4xl:max-h-[780px] shrink-0 overflow-hidden border-t border-[var(--border-hairline)] bg-[#0B0F14]">
            <img
              src="/assets/aistudio/canteiro-obras-engenharia_6dfcef7e.webp"
              alt="Engenharia de Segurança do Trabalho e ambiente operacional em conformidade com SST e eSocial"
              width={1920}
              height={1080}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              className="gsap-hero-horizon-img w-full h-[120%] -mt-[6%] object-cover object-center contrast-105 will-change-transform"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080C11]/85 via-[#080C11]/25 to-black/10"
            />

            {/* Clean Editorial Caption (No Switchers or Buttons) */}
            <figcaption className="absolute inset-x-0 bottom-4 sm:bottom-5 z-20 w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-4 sm:px-8 lg:px-16 2xl:px-24 3xl:px-32 4xl:px-44">
              <div className="inline-flex items-center gap-2 text-xs text-white/90 bg-[#0B0D10]/85 border border-white/10 px-4 py-2 rounded-full">
                <span className="font-medium text-white">Ambiente Operacional</span>
                <span aria-hidden="true" className="text-white/40">·</span>
                <span className="text-white/75">Vigilância e conformidade em Saúde e Segurança do Trabalho</span>
              </div>
            </figcaption>
          </figure>
        </section>

        {/* ===================================================================== */}
        {/* SEÇÃO II — DE PROCESSOS DISPERSOS A UMA BASE AUDITÁVEL               */}
        {/* ===================================================================== */}
        <section
          id="ideia"
          aria-labelledby="ideia-heading"
          data-gsap-archetype={SECTION_GSAP_CHOREOGRAPHIES.ideia.archetype}
          className="relative border-b border-[var(--border-hairline)] mesh-gradient-bento pt-16 lg:pt-24 2xl:pt-32"
        >
          {/* Ambient Chromatic Orbs */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="ambient-glass-orb-sage absolute top-28 right-[14%] w-[460px] h-[460px] rounded-full" />
            <div className="ambient-glass-orb-fjord absolute bottom-20 left-[10%] w-[520px] h-[520px] rounded-full" />
          </div>

          <div className="relative z-10 w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-6 sm:px-10 lg:px-16 2xl:px-24 pb-14 lg:pb-18 space-y-10">
            <ArchivalSectionDivider index="01" label="GOVERNANÇA E PROCESSOS" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
              {/* Coluna Esquerda: Texto Conciso e Objetivo */}
              <div className="lg:col-span-5 space-y-5">
                <SplitTextReveal
                  id="ideia-heading"
                  as="h2"
                  text="De processos dispersos a uma base"
                  highlightText="viva e auditável."
                  highlightClassName="italic font-semibold text-[#1C4E46]"
                  className="font-editorial text-3xl sm:text-4xl lg:text-[2.85rem] font-semibold text-[var(--text-primary)] leading-[1.08] tracking-[-0.03em]"
                />

                <Reveal variant="translate" delay={80}>
                  <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                    Substituímos o repasse verbal e regras fragmentadas por procedimentos padronizados, com busca instantânea e ciclo anual de revisão técnica.
                  </p>
                </Reveal>

                <Reveal variant="translate" delay={140}>
                  <blockquote className="m-0 border-l-2 border-[var(--accent-ochre)] pl-4 py-1">
                    <p className="font-editorial italic text-base sm:text-lg text-[var(--text-primary)] leading-snug">
                      Consulta rápida de eventos eSocial, modelos de PGR/PCMSO e prazos legais em um só ambiente.
                    </p>
                  </blockquote>
                </Reveal>
              </div>

              {/* Coluna Direita: Linhas Editoriais Interativas */}
              <div className="lg:col-span-7 divide-y divide-[var(--border-hairline)]">
                {FOUNDATION_THESES.slice(0, 4).map((item) => (
                  <div
                    key={item.num}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveDossierCode(item.dossierCode)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveDossierCode(item.dossierCode);
                      }
                    }}
                    className="gsap-foundation-item group py-4 px-3 -mx-3 first:pt-2 last:pb-2 cursor-pointer transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-black/[0.025] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-editorial)] rounded-lg"
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <div className="flex items-baseline gap-3">
                        <span className="font-editorial text-lg sm:text-xl font-light text-[var(--accent-ochre)] shrink-0">
                          {item.num}
                        </span>
                        <div>
                          <span className="text-[10px] font-mono tracking-wider uppercase text-[var(--text-muted)] block">
                            {item.domain}
                          </span>
                          <p className="font-editorial text-base sm:text-lg text-[var(--text-primary)] leading-snug group-hover:italic group-hover:text-[var(--accent-ochre)] transition-all duration-300">
                            {item.thesis}
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--text-muted)] group-hover:text-[var(--text-primary)] shrink-0 transition-colors">
                        <span>{item.dossierCode}</span>
                        <span className="w-6 h-6 rounded-full border border-[var(--border-hairline)] group-hover:bg-[var(--text-primary)] group-hover:text-[var(--bg-canvas)] group-hover:border-[var(--text-primary)] inline-flex items-center justify-center transition-colors duration-300">
                          <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-300" />
                        </span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Galeria Editorial Interativa com Swipe e Blur */}
            <div className="mt-14 lg:mt-18">
              <EditorialGallery slides={GALLERY_SLIDES} />
            </div>
          </div>

          {/* Integração ScrollExpand React Bits: Palco Imersivo com Role para Expandir */}
          <div className="relative z-10 w-full">
            <ScrollExpand
              src="/assets/aistudio/consultoria-auditoria-sst_fd37d9f7.webp"
              alt="Auditoria técnica e padronização operacional de eventos de SST no eSocial"
              title="Operação eSocial em Padrão Auditável"
              scrollHint="Role para expandir"
              startWidth={40}
              startHeight={56}
              startRadius={20}
              endRadius={0}
              mediaZoom={1.3}
              scrollDistance={1.1}
              holdDistance={0.25}
              smoothing={0}
              overlayScrim={0.5}
              useWindowScroll
            >
              <div className="max-w-2xl mx-auto px-6 text-center space-y-4">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-black/70 border border-white/20 text-[11px] font-mono tracking-widest text-white uppercase">
                  NR-01 &middot; S-2210 &middot; S-2220 &middot; S-2240
                </span>
                <h3 className="font-editorial text-2xl sm:text-4xl text-white font-normal leading-tight">
                  Toda a rotina operacional em um acervo homologado
                </h3>
                <p className="text-xs sm:text-sm text-white/90 max-w-lg mx-auto leading-relaxed">
                  Fluxos validados para mensageria, eventos previdenciários e resposta rápida a fiscalizações trabalhistas.
                </p>
              </div>
            </ScrollExpand>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* SEÇÃO IV — OS 4 DOMÍNIOS (<ScrollStack /> FULL-BLEED STAGE BANNERS)   */}
        {/* ===================================================================== */}
        <section
          id="modulos"
          aria-labelledby="modulos-heading"
          data-gsap-archetype={SECTION_GSAP_CHOREOGRAPHIES.modulos.archetype}
          className="relative border-b border-[var(--border-hairline)] mesh-gradient-bento pt-28 lg:pt-40 2xl:pt-48 3xl:pt-60 4xl:pt-72 pb-10 lg:pb-14"
        >
          {/* Ambient Chromatic Orbs for Frosted Glass Refraction */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="ambient-glass-orb-sage absolute top-32 left-[8%] w-[520px] h-[520px] rounded-full" />
            <div className="ambient-glass-orb-fjord absolute top-[45%] right-[10%] w-[540px] h-[540px] rounded-full" />
          </div>

          {/* Centered Editorial Section Header */}
          <div className="relative z-10 w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-6 sm:px-10 lg:px-16 2xl:px-24 3xl:px-32 4xl:px-44">
            <ArchivalSectionDivider index="02" label="QUATRO DOMÍNIOS TÉCNICOS" className="mb-10" />
            <div className="text-center max-w-3xl mx-auto mb-16 lg:mb-24 2xl:mb-28 space-y-4">
              <SplitTextReveal
                id="modulos-heading"
                as="h2"
                text="Quatro domínios técnicos sob"
                highlightText="guarda institucional."
                highlightClassName="italic font-semibold text-[#1C4E46]"
                className="font-editorial text-4xl sm:text-5xl lg:text-6xl 2xl:text-7xl font-semibold text-[var(--text-primary)] leading-[1.08] tracking-[-0.03em]"
              />
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-[1.8] max-w-xl mx-auto">
                Ao autenticar na plataforma, sua operação acessa matrizes homologadas, schemas XSD e
                pareceres previdenciários estruturados em quatro pilares.
              </p>
            </div>
          </div>

          {/* React Bits <ScrollStack /> Full-Bleed Edge-to-Edge Domain Banners */}
          <div className="relative z-10 w-full mb-20 lg:mb-28">
            <ScrollStack
              useWindowScroll
              smoothScroll={false}
              stackPosition={0}
              itemDistance={0}
              itemStackDistance={0}
              itemScale={0}
              baseScale={1}
              dimAmount={0.35}
              holdDistance={0}
            >
              {MZIA_PILLARS.map((pilar, idx) => (
                <ScrollStackItem key={pilar.roman}>
                  <img
                    src={pilar.imgPrimary}
                    alt={`${pilar.title} — ${pilar.subtitle}`}
                    draggable={false}
                    className="scroll-stack-card__media absolute inset-0 w-full h-full object-cover object-center select-none"
                  />

                  {/* Full-Stage Editorial Scrim for High-Contrast Readability */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-[#080C11]/45 via-[#080C11]/62 to-[#080C11]/88"
                  />

                  {/* Centered Stage Legend (Matching the Architecture Section Style) */}
                  <div className="absolute inset-0 z-[2] flex flex-col items-center justify-center text-center px-6 sm:px-10">
                    <div className="max-w-3xl mx-auto space-y-5">
                      <span className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-black/65 border border-white/15 font-tabular text-[11px] uppercase tracking-[0.2em] text-white/90">
                        <span className="text-[#68B2A0] font-semibold">
                          Domínio {pilar.roman}
                        </span>
                        <span aria-hidden="true" className="text-white/35">
                          ·
                        </span>
                        <span>{pilar.subtitle}</span>
                      </span>

                      <h3 className="font-editorial text-3xl sm:text-5xl lg:text-6xl 2xl:text-[4rem] font-normal text-white leading-[1.08] tracking-tight">
                        {pilar.title}
                      </h3>

                      <p className="text-sm sm:text-base text-white/85 max-w-2xl mx-auto leading-relaxed">
                        {pilar.description}
                      </p>

                      <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveLabTab(pilar.tabTarget);
                            document
                              .getElementById('laboratorio-normativo')
                              ?.scrollIntoView({ behavior: 'smooth' });
                          }}
                          className="min-h-[48px] inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#11151A] hover:bg-[#F4F2ED] text-xs font-medium shadow-lg transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                        >
                          <span>Explorar {pilar.title}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Clean Bottom Section-End Bar (Seamless, No Top/Bottom Borders) */}
                  <div className="absolute inset-x-0 bottom-0 z-[2] bg-gradient-to-t from-[#080C11]/90 to-transparent px-4 sm:px-8 lg:px-16 2xl:px-24 py-4 sm:py-5">
                    <div className="max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto flex flex-wrap items-center justify-between gap-2 text-[11px] font-tabular text-white/75">
                      <div className="flex items-center gap-2">
                        <span className="text-[#68B2A0]">0{idx + 1} / 04</span>
                        <span aria-hidden="true" className="text-white/30">
                          ·
                        </span>
                        <span className="font-editorial italic text-white/85 text-xs">
                          {pilar.memoryLabel}
                        </span>
                      </div>
                      <span className="uppercase tracking-[0.18em] text-white/70">
                        {pilar.subtitle}
                      </span>
                    </div>
                  </div>
                </ScrollStackItem>
              ))}
            </ScrollStack>
          </div>

          <div className="relative z-10 w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-6 sm:px-10 lg:px-16 2xl:px-24 3xl:px-32 4xl:px-44 pt-12 lg:pt-16 pb-4">
            {/* CLEAN MODULAR NORMATIVE LABORATORY (No Nested Boxes, Borderless Elegance) */}
            <div id="laboratorio-normativo" className="space-y-10">
              <ArchivalSectionDivider index="03" label="LABORATÓRIO & TELEMETRIA ESOCIAL" />
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[var(--border-hairline)]">
                <div className="space-y-2 max-w-xl">
                  <h3 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-primary)] tracking-[-0.03em] leading-[1.08]">
                    Laboratório de consulta e <span className="italic text-[#1C4E46]">simulação normativa</span>
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Inspecione leiautes XML, compare adicionais de NR-15 e NR-16 ou consulte a jurisprudência pacificada do STF.
                  </p>
                </div>

                {/* Modular Tab Switcher */}
                <div
                  role="tablist"
                  aria-label="Módulos do laboratório normativo"
                  className="flex flex-wrap gap-2 shrink-0"
                >
                  {[
                    { id: 'esocial', label: 'I. Schemas XML' },
                    { id: 'gro', label: 'II. Simulador NR-15 vs NR-16' },
                    { id: 'ti', label: 'III. Diagnóstico e-CAC' },
                    { id: 'juridico', label: 'IV. Tema 555 STF' },
                  ].map((tab) => {
                    const isTabActive = activeLabTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isTabActive}
                        onClick={() => setActiveLabTab(tab.id as NormativeLabTabId)}
                        className={`min-h-[44px] px-5 py-2 rounded-full text-xs font-mono transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
                          isTabActive
                            ? 'bg-[#0B0B0C] text-[#FFFFFF] font-medium shadow-xs'
                            : 'border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[#0B0B0C] hover:border-[var(--border)] bg-[#FFFFFF]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="gsap-lab-panel pt-4">
                {activeLabTab === 'esocial' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                    <div className="lg:col-span-5 space-y-6">
                      <div className="space-y-3">
                        <span className="text-xs font-mono uppercase tracking-widest text-[var(--accent-ochre)] block">
                          {activeEvtData.tableRef}
                        </span>
                        <h4 className="font-editorial text-2xl sm:text-3xl text-[var(--text-primary)] leading-snug">
                          {activeEvtData.title}
                        </h4>
                        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                          {activeEvtData.description}
                        </p>
                      </div>

                      {/* Event Selector as Soft Modular Buttons */}
                      <div className="space-y-2 pt-2">
                        <span className="text-xs text-[var(--text-muted)] block">Selecione o evento:</span>
                        <div
                          role="group"
                          aria-label="Selecionar leiaute de evento do eSocial"
                          className="flex flex-wrap gap-2"
                        >
                          {(['S-2210', 'S-2220', 'S-2221', 'S-2240'] as const).map((evt) => {
                            const isEvtActive = selectedEvent === evt;
                            return (
                              <button
                                key={evt}
                                type="button"
                                aria-pressed={isEvtActive}
                                onClick={() => setSelectedEvent(evt)}
                                className={`min-h-[44px] px-5 py-2 rounded-full text-xs font-mono transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
                                  isEvtActive
                                    ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)] font-semibold shadow-sm'
                                    : 'border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--text-secondary)] bg-white/70'
                                }`}
                              >
                                {evt}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Clean Code Viewer */}
                    <div className="lg:col-span-7 min-w-0 rounded-lg bg-[#0B0B0C] border border-[var(--border-hairline)] p-5 sm:p-7 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono border-b border-white/10 pb-3.5">
                        <span className="text-[var(--accent-ochre)] font-medium">
                          SCHEMA OFICIAL &middot; {activeEvtData.code}
                        </span>
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="text-slate-400 text-[11px]">{activeEvtData.deadline}</span>
                          <button
                            type="button"
                            onClick={() => {
                              void copyText(activeEvtData.xmlPreview, 'xml');
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-white/15 hover:border-[var(--accent-ochre)] text-xs text-slate-300 hover:text-white transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                          >
                            {copiedXml ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[var(--accent-ochre)]" />
                                <span className="text-[var(--accent-ochre)] font-medium">Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copiar XML</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                      <pre className="text-xs font-mono text-[#D6DEE7] overflow-x-auto max-w-full leading-relaxed max-h-[320px]">
                        <code>{activeEvtData.xmlPreview}</code>
                      </pre>
                    </div>
                  </div>
                )}

                {activeLabTab === 'gro' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                    <div className="lg:col-span-6 space-y-7">
                      <div className="space-y-3">
                        <div className="flex justify-between items-baseline text-sm">
                          <label htmlFor="salary-slider" className="text-[var(--text-secondary)]">
                            Salário Base do Colaborador:
                          </label>
                          <strong className="font-editorial text-2xl text-[var(--text-primary)]">
                            R$ {baseSalary.toLocaleString('pt-BR')}
                          </strong>
                        </div>
                        <input
                          id="salary-slider"
                          type="range"
                          min={1518}
                          max={10000}
                          step={100}
                          value={baseSalary}
                          onChange={(e) => setBaseSalary(Number(e.target.value))}
                          className="w-full accent-[var(--accent-ochre)] h-1.5 cursor-pointer"
                        />
                      </div>

                      <div className="space-y-2">
                        <span className="text-xs text-[var(--text-muted)] block">Grau de Insalubridade (NR-15):</span>
                        <div className="flex gap-2.5">
                          {([10, 20, 40] as const).map((grade) => (
                            <button
                              key={grade}
                              type="button"
                              onClick={() => setInsalGrade(grade)}
                              className={`min-h-[44px] px-5 py-2 rounded-full text-xs font-mono transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
                                insalGrade === grade
                                  ? 'bg-[var(--accent-ochre)] text-white font-semibold shadow-sm'
                                  : 'border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-white/70'
                              }`}
                            >
                              {grade}%
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Open Typography Comparison (No nested boxed card) */}
                    <div className="lg:col-span-6 space-y-6 pt-2">
                      <div className="grid grid-cols-2 gap-8 pb-6 border-b border-[var(--border-hairline)]">
                        <div className="space-y-1">
                          <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                            Insalubridade (NR-15)
                          </span>
                          <div className="font-editorial text-3xl sm:text-4xl text-[var(--text-primary)] font-semibold tracking-[-0.03em] tabular-nums">
                            R$ {additionCalc.insalubrityAmount.toFixed(2)}
                          </div>
                        </div>
                        <div className="space-y-1">
                          <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] block">
                            Periculosidade (NR-16)
                          </span>
                          <div className="font-editorial text-3xl sm:text-4xl text-[var(--accent-ochre)] font-semibold tracking-[-0.03em] tabular-nums">
                            R$ {additionCalc.periculosityAmount.toFixed(2)}
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        Vedada a cumulatividade (CLT Art. 193 &sect; 2&ordm;). Opção legalmente recomendada:{' '}
                        <strong className="uppercase text-[var(--text-primary)] font-semibold">
                          {additionCalc.recommendedOption}
                        </strong>{' '}
                        (Diferença de R$ {additionCalc.legalDifference.toFixed(2)}/mês ao trabalhador).
                      </p>
                    </div>
                  </div>
                )}

                {activeLabTab === 'ti' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                    <div className="lg:col-span-5 space-y-5">
                      <h4 className="font-editorial text-2xl sm:text-3xl text-[var(--text-primary)] leading-snug">
                        Diagnóstico de Retorno Webservice e-CAC
                      </h4>
                      <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                        Inspecione os protocolos de resposta SOAP/HTTPS e tratativas de assinatura
                        digital ICP-Brasil A1/A3.
                      </p>
                      <div className="flex gap-2.5 pt-2">
                        {(['200', '401', '162'] as const).map((code) => (
                          <button
                            key={code}
                            type="button"
                            onClick={() => setProtocolCode(code)}
                            className={`min-h-[44px] px-5 py-2 rounded-full text-xs font-mono transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer ${
                              protocolCode === code
                                ? 'bg-[var(--accent-ochre)] text-white font-semibold shadow-sm'
                                : 'border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-white/70'
                            }`}
                          >
                            Código {code}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="lg:col-span-7 p-6 rounded-2xl bg-[#11151A]  border border-[var(--border-hairline)] text-xs font-mono text-[#EEF2F5] leading-relaxed shadow-lg">
                      {protocolCode === '200' && (
                        <span className="text-[var(--accent-ochre)]">
                          [200 OK] Lote processado com sucesso. Protocolo de recepção:
                          1.2.202610.00948123-1
                        </span>
                      )}
                      {protocolCode === '401' && (
                        <span className="text-[#F26A36]">
                          [401 ALERTA] Certificado ICP-Brasil A1 expirado ou cadeia TLS ICP-Brasil v5
                          ausente no servidor SMTP/SOAP.
                        </span>
                      )}
                      {protocolCode === '162' && (
                        <span className="text-slate-300">
                          [162 CONFLITO] Evento duplicado na base nacional. Transmita com indRetif=2 e
                          nrRecibo original.
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {activeLabTab === 'juridico' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
                    <div className="lg:col-span-5 space-y-3">
                      <span className="text-xs font-mono uppercase tracking-widest text-[var(--accent-ochre)] block">
                        STF &middot; Repercussão Geral (Tema 555)
                      </span>
                      <h4 className="font-editorial text-2xl sm:text-3xl text-[var(--text-primary)] leading-snug">
                        Exposição ao Ruído &amp; Aposentadoria Especial
                      </h4>
                    </div>
                    <blockquote className="lg:col-span-7 m-0 p-6 sm:p-8 rounded-2xl bg-[var(--bg-paper)]  border border-[var(--border-hairline)] text-sm sm:text-base text-[var(--text-secondary)] leading-[1.8] font-editorial italic">
                      &ldquo;Para exposição ao agente físico ruído acima dos limites legais de tolerância
                      (85 dB(A) conforme NHO-01 da Fundacentro e NR-15), a simples declaração de
                      eficácia do EPI no PPP Eletrônico não descaracteriza o tempo especial para aposentadoria
                      nem isenta a alíquota adicional do SAT/RAT.&rdquo;
                    </blockquote>
                  </div>
                )}
              </div>
            </div>

            {/* Recharts eSocial Compliance Analytics Observatory (Lazy Below-the-Fold) */}
            <Suspense fallback={<div className="min-h-[360px]" aria-hidden="true" />}>
              <EsocialComplianceAnalytics />
            </Suspense>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* SEÇÃO V — ENGENHARIA & MATRIZ DE PESQUISA ("PLURA PART TWO" REF)      */}
        {/* ===================================================================== */}
        <section
          id="tecnologia"
          aria-labelledby="tecnologia-heading"
          data-gsap-archetype={SECTION_GSAP_CHOREOGRAPHIES.tecnologia.archetype}
          className="relative border-b border-[var(--border-hairline)] bg-[var(--bg-paper)] pt-10 lg:pt-14 pb-20 lg:pb-28 2xl:pb-36 overflow-x-clip"
        >
          <div className="relative z-10 w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-6 sm:px-10 lg:px-16 2xl:px-24 3xl:px-32 4xl:px-44">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 2xl:gap-20 items-start relative z-10">
              {/* Left Column: Split-Screen Fixo em Desktop (5 Columns) */}
              <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-7">
                <div className="space-y-3 max-w-prose">
                  <SplitTextReveal
                    id="tecnologia-heading"
                    as="h2"
                    text="Recursos reais para a rotina"
                    highlightText="operacional de SST."
                    className="font-editorial text-3xl sm:text-4xl 2xl:text-5xl font-normal text-[var(--text-primary)] leading-[1.12]"
                  />
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    Desenvolvida sobre Next.js e AuthService dedicado, a plataforma combina catálogo
                    editorial em Markdown com busca instantânea, ferramentas de estudo individual e
                    governança colaborativa por perfis de acesso.
                  </p>
                </div>

                {/* Architectural Feature Tabs */}
                <div className="space-y-2.5">
                  {[
                    {
                      id: 'search',
                      code: '01',
                      title: 'Busca instantânea MiniSearch (Ctrl+K)',
                      desc: 'Pesquisa tolerante a erros em todos os 6 módulos (GRO, eSocial, Eventos, Informações, Coletivo e Tecnologia).',
                    },
                    {
                      id: 'zen',
                      code: '02',
                      title: 'Modo Foco, Fonte Lexend & Grifos',
                      desc: 'Ajuste tipográfico para acessibilidade, destaques salvos localmente no navegador e glossário técnico integrado.',
                    },
                    {
                      id: 'collab',
                      code: '03',
                      title: 'Minha Lista, Revisões & Governança RBAC',
                      desc: 'Fila pessoal de leitura, trilhas de onboarding, sugestão de correções e moderação por auditores técnicos.',
                    },
                  ].map((tab) => {
                    const isActive = activeFeatureTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveFeatureTab(tab.id as 'search' | 'zen' | 'collab')}
                        className={`w-full text-left p-4 rounded-lg border transition-all cursor-pointer ${
                          isActive
                            ? 'archival-card-precision text-[#0B0B0C]'
                            : 'border-[var(--border-hairline)] bg-[#FFFFFF] hover:border-[var(--border)]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-xs font-semibold text-[var(--accent-editorial)]">
                            {tab.code}
                          </span>
                          <span className="text-xs font-semibold text-[var(--text-primary)]">
                            {tab.title}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed pl-6">
                          {tab.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Integrated Feature Action Drawer */}
                <div className="p-5 rounded-lg border border-[var(--border-hairline)] bg-[#FFFFFF] space-y-3 shadow-[var(--glass-shadow)]">
                  {activeFeatureTab === 'search' && (
                    <div className="space-y-3">
                      <div className="text-xs font-semibold text-[var(--text-primary)]">
                        Consulta direta ao acervo técnico
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        Pressione <strong className="text-[var(--text-primary)] font-mono">Ctrl+K</strong> em
                        qualquer tela para localizar guias do S-2210, S-2220, S-2240, PGR, LTCAT,
                        e-CAC ou scripts de atendimento.
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => setCommandPaletteOpen(true)}
                          className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-medium bg-[#0B0B0C] text-[#FFFFFF] hover:bg-[#222226] transition-all duration-300 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                        >
                          <span>Abrir busca rápida (Ctrl+K)</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <Link
                          href="/login"
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-[#FFFFFF] border border-[rgba(11,11,12,0.15)] text-[#0B0B0C] hover:bg-[#EAE8E2] hover:border-[rgba(11,11,12,0.25)] transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
                        >
                          <span>Acessar Acervo Completo</span>
                        </Link>
                      </div>
                    </div>
                  )}

                  {activeFeatureTab === 'zen' && (
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[var(--text-primary)]">
                          Leitura Orientada · Grifos Persistidos
                        </span>
                        <button
                          type="button"
                          onClick={() => setHighlightActive((prev) => !prev)}
                          className="inline-flex items-center gap-1.5 text-xs text-[var(--accent-editorial)] hover:underline cursor-pointer"
                        >
                          <Highlighter className="w-3.5 h-3.5" />
                          <span>{highlightActive ? 'Remover grifo' : 'Testar grifo'}</span>
                        </button>
                      </div>
                      <p className="text-[var(--text-secondary)] leading-relaxed">
                        Em cada artigo você pode ativar o Modo Foco, alternar para a fonte Lexend e{' '}
                        <span
                          className={
                            highlightActive
                              ? 'bg-[#2E665A]/20  text-[var(--text-primary)] px-1 rounded border-b border-[var(--accent-editorial)]'
                              : ''
                          }
                        >
                          grifar trechos importantes que ficam salvos automaticamente no seu navegador
                        </span>
                        .
                      </p>
                    </div>
                  )}

                  {activeFeatureTab === 'collab' && (
                    <div className="space-y-3 text-xs">
                      <div className="font-semibold text-[var(--text-primary)]">
                        Governança Técnica &amp; Fila de Leitura
                      </div>
                      <p className="text-[var(--text-secondary)] leading-relaxed">
                        Leitores autenticados organizam trilhas em <strong className="text-[var(--text-primary)]">Minha Lista</strong>,
                        enviam sugestões de correção e acompanham revisões de 12 meses, enquanto
                        Editores moderam o acervo.
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <Link
                          href="/minha-lista"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-spectral-gradient text-white shadow-xs transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
                        >
                          <span>Acessar Minha Lista</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                        <Link
                          href="/sobre"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium border border-[var(--border-hairline)] bg-white text-[var(--text-primary)] hover:border-[var(--accent-editorial)] transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
                        >
                          <span>Conhecer a Arquitetura</span>
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: 12 Technical Dossiers Directory */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] border-b border-[var(--border-hairline)] pb-3">
                  <span className="font-medium text-[var(--text-primary)]">
                    Matriz de dossiês normativos (12 domínios)
                  </span>
                  <span className="text-[var(--text-muted)]">Clique em um tema para abrir o dossiê</span>
                </div>

                <div className="gsap-research-grid grid grid-cols-2 sm:grid-cols-3 gap-3.5 2xl:gap-4">
                  {RESEARCH_MATRIX_12.map((tile, idx) => (
                    <button
                      key={tile.code}
                      type="button"
                      data-testid={`matrix-tile-${tile.code}`}
                      aria-label={`Abrir dossiê normativo ${tile.code}: ${tile.label} (${tile.domain})`}
                      aria-haspopup="dialog"
                      onClick={() => {
                        AnalyticsService.trackEvent('dossier_opened', { code: tile.code });
                        setActiveDossierCode(tile.code);
                      }}
                      className="gsap-research-tile group w-full text-left p-4 rounded-lg border border-[var(--border-hairline)] bg-[#FFFFFF] hover:border-[var(--border)] hover:bg-[#EAE8E2]/50 hover:-translate-y-px transition-[transform,border-color,background-color] duration-200 flex flex-col justify-between min-h-[124px] shadow-[var(--glass-shadow)] cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] font-mono">
                        <span>{String(idx + 1).padStart(2, '0')}</span>
                        <span className="uppercase tracking-wider text-[10px] text-[var(--text-secondary)] font-medium">
                          {tile.domain}
                        </span>
                      </div>

                      <div className="my-1.5">
                        <div className="font-editorial text-2xl font-light text-[var(--text-primary)] group-hover:text-[var(--accent-editorial)] transition-colors leading-tight">
                          {tile.code}
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-1 text-xs text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors">
                        <span className="truncate">{tile.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--text-muted)] group-hover:text-[var(--accent-editorial)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-transform duration-300 shrink-0" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* SEÇÃO VI — SOBRE & OS CRIADORES ("ETIENNE" PANORAMIC WALKING LAYOUT)  */}
        {/* ===================================================================== */}
        <section
          id="criadores"
          aria-labelledby="criadores-heading"
          data-gsap-archetype={SECTION_GSAP_CHOREOGRAPHIES.criadores.archetype}
          className="relative border-b border-[var(--border-hairline)] mesh-gradient-authority py-20 lg:py-32 2xl:py-40 3xl:py-52 4xl:py-64 overflow-hidden"
        >
          {/* Ambient Chromatic Orbs for Frosted Glass Depth */}
          <div
            aria-hidden="true"
            className="ambient-glass-orb-sage absolute top-20 left-[15%] w-[460px] h-[460px] rounded-full"
          />
          <div
            aria-hidden="true"
            className="ambient-glass-orb-fjord absolute bottom-12 right-[15%] w-[480px] h-[480px] rounded-full"
          />

          <div className="relative z-10 w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-6 sm:px-10 lg:px-16 2xl:px-24 3xl:px-32 4xl:px-44 space-y-12 2xl:space-y-16 3xl:space-y-20">
            <ArchivalSectionDivider index="04" label="EQUIPE & CURADORIA TÉCNICA" />
            {/* Top Minimal Header Bar */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2">
              <div className="space-y-1.5">
                <SplitTextReveal
                  id="criadores-heading"
                  as="h2"
                  text="As pessoas por trás da"
                  highlightText="Base SST."
                  highlightClassName="italic font-semibold text-[#1C4E46]"
                  className="font-editorial text-3xl sm:text-4xl 2xl:text-5xl font-semibold text-[var(--text-primary)] tracking-[-0.03em] leading-[1.08]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  href="/sobre"
                  className="min-h-[44px] rounded-full bg-[#FFFFFF] border border-[rgba(11,11,12,0.15)] hover:bg-[#EAE8E2] hover:border-[rgba(11,11,12,0.25)] inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium text-[#0B0B0C] transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
                >
                  <span>Ler História Completa do Projeto</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#1C4E46]" />
                </Link>
              </div>
            </div>

            {/* Pure Clean Panoramic Photo */}
            <figure className="gsap-etienne-frame relative m-0 w-full aspect-[16/9] sm:aspect-[21/9] min-h-[300px] sm:min-h-[420px] 2xl:min-h-[500px] overflow-hidden rounded-lg border border-[var(--border-hairline)]">
              <img
                src={creatorsWalkPhoto}
                alt="Equipe editorial e arquitetura da Base de Conhecimento SST — Victor Cardoso, Sabrina Fraguela e João Sanchez"
                width={1920}
                height={820}
                loading="lazy"
                decoding="async"
                className="gsap-etienne-photo w-full h-[120%] -mt-[8%] object-cover grayscale contrast-105 brightness-95 will-change-transform"
              />

              {/* Subtle Bottom Vignette */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/75 via-black/20 to-transparent"
              />

              {/* Clean Editorial Caption in Bottom-Left */}
              <figcaption className="absolute bottom-5 left-5 sm:left-7 rounded-xl bg-[#0B0D10]/85 border border-white/10 px-4 py-2 flex flex-wrap items-center gap-2 text-xs text-white/90">
                <span className="font-medium">Victor Cardoso</span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span className="text-white/75">
                  Consultoria Técnica: Sabrina Fraguela &amp; João Sanchez
                </span>
              </figcaption>
            </figure>

            {/* 3-Column Signature Cards (Archival Precision Top Accent) */}
            <div className="gsap-etienne-strip grid grid-cols-1 md:grid-cols-3 gap-5 2xl:gap-7">
              {/* Card 1: Victor Cardoso */}
              <Tilt maxAngle={6} className="rounded-lg h-full">
                <article
                  className="gsap-etienne-col archival-card-precision p-6 sm:p-7 2xl:p-8 flex flex-col justify-between space-y-3 h-full"
                >
                  <div className="space-y-2">
                    <h3 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                      Victor Cardoso
                    </h3>
                    <p className="text-[11px] font-tabular uppercase tracking-[0.16em] text-[var(--accent-editorial)]">
                      Idealizador e Arquiteto
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] leading-[1.75] pt-1 max-w-prose">
                      Idealizou o projeto e desenvolveu a arquitetura completa, o design system editorial,
                      o catálogo técnico, os recursos de leitura e a governança da plataforma.
                    </p>
                  </div>
                  <a
                    href="https://victor-cardoso.vercel.app"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/ext inline-flex items-center gap-1.5 text-[11px] font-tabular uppercase tracking-[0.16em] text-[var(--accent-editorial)] hover:underline pt-2"
                  >
                    <span>Portfólio &amp; Contato</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover/ext:-translate-y-0.5 group-hover/ext:translate-x-0.5" />
                  </a>
                </article>
              </Tilt>

              {/* Card 3: Sabrina Fraguela */}
              <Tilt maxAngle={6} className="rounded-lg h-full">
                <article
                  className="gsap-etienne-col archival-card-precision p-6 sm:p-7 2xl:p-8 flex flex-col justify-between space-y-3 h-full"
                >
                  <div className="space-y-2">
                    <h3 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                      Sabrina Fraguela
                    </h3>
                    <p className="text-[11px] font-tabular uppercase tracking-[0.16em] text-[var(--accent-ochre)]">
                      Consultoria Técnica
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] leading-[1.75] pt-1 max-w-prose">
                      Curadoria e revisão do conteúdo operacional publicado na plataforma, garantindo
                      aderência prática aos fluxos de Saúde e Segurança do Trabalho, eSocial e rotinas
                      de atendimento da equipe.
                    </p>
                  </div>
                  <Link
                    href="/sobre"
                    className="group/ext inline-flex items-center gap-1.5 text-[11px] font-tabular uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] pt-2"
                  >
                    <span>Ver governança editorial</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover/ext:-translate-y-0.5 group-hover/ext:translate-x-0.5" />
                  </Link>
                </article>
              </Tilt>

              {/* Card 4: João Sanchez */}
              <Tilt maxAngle={6} className="rounded-lg h-full">
                <article
                  className="gsap-etienne-col archival-card-precision p-6 sm:p-7 2xl:p-8 flex flex-col justify-between space-y-3 h-full"
                >
                  <div className="space-y-2">
                    <h3 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
                      João Sanchez
                    </h3>
                    <p className="text-[11px] font-tabular uppercase tracking-[0.16em] text-[var(--accent-ochre)]">
                      Consultoria Técnica
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] leading-[1.75] pt-1 max-w-prose">
                      Revisão e organização do material técnico, apoiando na precisão dos fluxos
                      operacionais, conferência de prazos normativos, procedimentos de mensageria e
                      padronização documental.
                    </p>
                  </div>
                  <Link
                    href="/login"
                    className="group/ext inline-flex items-center gap-1.5 text-[11px] font-tabular uppercase tracking-[0.16em] text-[var(--text-secondary)] hover:text-[var(--text-primary)] pt-2"
                  >
                    <span>Acessar artigos revisados</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover/ext:-translate-y-0.5 group-hover/ext:translate-x-0.5" />
                  </Link>
                </article>
              </Tilt>
            </div>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* SEÇÃO PERGUNTAS FREQUENTES — ACORDEÃO EDITORIAL SST & ESOCIAL          */}
        {/* ===================================================================== */}
        <Suspense fallback={<div className="min-h-[320px]" aria-hidden="true" />}>
          <FaqAccordionSection
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            onSelectLabTab={(tab) => setActiveLabTab(tab)}
          />
        </Suspense>

        {/* ===================================================================== */}
        {/* SEÇÃO VII — ACESSO, CONTAS & PARTICIPAÇÃO NA PLATAFORMA               */}
        {/* ===================================================================== */}
        <section
          id="sobre"
          aria-labelledby="sobre-heading"
          data-gsap-archetype={SECTION_GSAP_CHOREOGRAPHIES.sobre.archetype}
          className="relative border-b border-[var(--border-hairline)] mesh-gradient-authority py-24 lg:py-32 2xl:py-40 3xl:py-52 4xl:py-64 overflow-hidden"
        >
          {/* Ambient Chromatic Orbs for Frosted Glass Depth */}
          <div
            aria-hidden="true"
            className="ambient-glass-orb-sage absolute top-24 left-[10%] w-[460px] h-[460px] rounded-full"
          />
          <div
            aria-hidden="true"
            className="ambient-glass-orb-fjord absolute bottom-16 right-[12%] w-[520px] h-[520px] rounded-full"
          />

          <div className="relative z-10 w-full max-w-[1920px] 3xl:max-w-[2200px] 4xl:max-w-[2560px] mx-auto px-6 sm:px-10 lg:px-16 2xl:px-24 3xl:px-32 4xl:px-44 space-y-12">
            <ArchivalSectionDivider index="06" label="CREDENCIAMENTO & ACESSO" />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-20 2xl:gap-28 items-start">
              {/* Left Column */}
              <div className="gsap-sobre-left lg:col-span-5 space-y-6">
                <SplitTextReveal
                  id="sobre-heading"
                  as="h2"
                  text="Participe da evolução da"
                  highlightText="Base SST."
                  highlightClassName="italic font-semibold text-[#1C4E46]"
                  className="font-editorial text-4xl sm:text-5xl 2xl:text-6xl font-semibold text-[var(--text-primary)] leading-[1.08] tracking-[-0.03em]"
                />

                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-[1.85] max-w-prose">
                  Plataforma corporativa exclusiva para empresas clientes e suas equipes técnicas.
                  Gerencie POPs, documentações e consulte artigos e fluxos normativos de forma
                  centralizada e segura.
                </p>

                <div
                  className="mzia-frame rounded-lg p-5 sm:p-6 space-y-3 text-xs text-[var(--text-secondary)] max-w-prose"
                >
                  <div>
                    <strong className="text-[var(--text-primary)] font-medium">
                      Acesso Corporativo por Empresa:
                    </strong>{' '}
                    Colaboradores autorizados acessam os manuais e procedimentos específicos da sua organização.
                  </div>
                  <div>
                    <strong className="text-[var(--text-primary)] font-medium">
                      Painel do Supervisor &amp; Gestão:
                    </strong>{' '}
                    Supervisores gerenciam acessos, colaboradores e publicações internas.
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/login"
                    className="min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-medium bg-[#0B0B0C] text-[#FFFFFF] hover:bg-[#222226] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95"
                  >
                    <span>Acessar Plataforma</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    href="#faq"
                    className="min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-medium bg-[#FFFFFF] border border-[rgba(11,11,12,0.15)] text-[#0B0B0C] hover:bg-[#EAE8E2] hover:border-[rgba(11,11,12,0.25)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95"
                  >
                    <span>Dúvidas Frequentes</span>
                  </Link>
                </div>
              </div>

              {/* Right Column: Featured Archival Banner with Soft Forest Grain under White Translucent Overlay */}
              <div
                className="gsap-sobre-right lg:col-span-7 archival-featured-banner p-7 sm:p-10 2xl:p-14"
              >
                <div className="mb-8 space-y-2">
                  <SplitTextReveal
                    as="h3"
                    charStagger={0.012}
                    text="Contato Técnico &"
                    highlightText="Credenciamento"
                    highlightClassName="italic font-semibold text-[#1C4E46]"
                    className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-primary)] tracking-[-0.03em] leading-[1.08]"
                  />
                  <p className="text-xs text-[var(--text-secondary)] max-w-prose">
                    Deseja implantar a Base SST na sua equipe de SST ou falar com os
                    idealizadores? Envie uma mensagem abaixo ou acesse diretamente a tela de cadastro.
                  </p>
                </div>

                {contactSubmitted ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="p-8 rounded-2xl atelier-glass space-y-4 text-center"
                  >
                    <CheckCircle2 className="w-8 h-8 text-[#68B2A0] mx-auto" />
                    <h4 className="font-editorial text-2xl text-[var(--text-primary)]">
                      Dados validados para credenciamento imediato
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                      Registramos o contato de <strong>{contactName}</strong> (<strong>{contactEmail}</strong> · {contactCompany}). Finalize sua conta agora com seus dados já preenchidos:
                    </p>
                    <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                      <Link
                        href={prefilledRegisterHref}
                        onClick={() =>
                          AnalyticsService.trackEvent('cta_register_clicked', {
                            source: 'lead_form_prefill',
                          })
                        }
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs font-semibold bg-[var(--accent-editorial)] text-white hover:opacity-95 shadow-md transition-all duration-300 hover:-translate-y-0.5 active:scale-95"
                      >
                        <span>Concluir Cadastro com Dados Preenchidos</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setContactSubmitted(false)}
                        className="px-5 py-2.5 rounded-full text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline underline-offset-4 cursor-pointer"
                      >
                        Editar dados informados
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleContactSubmit} noValidate className="space-y-6">
                    {contactError && (
                      <div
                        role="alert"
                        aria-live="assertive"
                        className="p-3.5 rounded-lg text-xs text-[#9E2A2B] bg-[#9E2A2B]/8 border border-[#9E2A2B]/25 font-medium"
                      >
                        {contactError}
                      </div>
                    )}

                    <div className="group/field relative">
                      <label
                        htmlFor="lead-name"
                        className="block text-[10px] font-tabular uppercase tracking-[0.2em] text-[var(--text-muted)] group-focus-within/field:text-[var(--text-primary)] transition-colors mb-2"
                      >
                        Nome Completo
                      </label>
                      <input
                        id="lead-name"
                        type="text"
                        autoComplete="name"
                        maxLength={120}
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Eng. Roberto Almeida"
                        className="w-full min-h-[44px] py-3 text-base sm:text-sm text-[var(--text-primary)] bg-transparent focus:outline-none transition-colors"
                      />
                      <div className="relative">
                        <div className="gsap-blueprint-line h-[1px] w-full bg-[var(--border-hairline)]" />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 group-focus-within/field:scale-x-100 bg-[var(--accent-editorial)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        />
                      </div>
                    </div>

                    <div className="group/field relative">
                      <label
                        htmlFor="lead-email"
                        className="block text-[10px] font-tabular uppercase tracking-[0.2em] text-[var(--text-muted)] group-focus-within/field:text-[var(--text-primary)] transition-colors mb-2"
                      >
                        E-mail Corporativo ou Acadêmico
                      </label>
                      <input
                        id="lead-email"
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        maxLength={160}
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="roberto.almeida@instituicao.com.br"
                        className="w-full min-h-[44px] py-3 text-base sm:text-sm text-[var(--text-primary)] bg-transparent focus:outline-none transition-colors"
                      />
                      <div className="relative">
                        <div className="gsap-blueprint-line h-[1px] w-full bg-[var(--border-hairline)]" />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 group-focus-within/field:scale-x-100 bg-[var(--accent-editorial)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        />
                      </div>
                    </div>

                    <div className="group/field relative">
                      <label
                        htmlFor="lead-company"
                        className="block text-[10px] font-tabular uppercase tracking-[0.2em] text-[var(--text-muted)] group-focus-within/field:text-[var(--text-primary)] transition-colors mb-2"
                      >
                        Equipe, Consultoria ou Área de Atuação
                      </label>
                      <input
                        id="lead-company"
                        type="text"
                        autoComplete="organization"
                        maxLength={140}
                        value={contactCompany}
                        onChange={(e) => setContactCompany(e.target.value)}
                        placeholder="Operações SST & Mensageria eSocial"
                        className="w-full min-h-[44px] py-3 text-base sm:text-sm text-[var(--text-primary)] bg-transparent focus:outline-none transition-colors"
                      />
                      <div className="relative">
                        <div className="gsap-blueprint-line h-[1px] w-full bg-[var(--border-hairline)]" />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 group-focus-within/field:scale-x-100 bg-[var(--accent-editorial)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                        />
                      </div>
                    </div>

                    <div className="pt-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-4">
                      <Magnetic strength={0.3}>
                        <button
                          type="submit"
                          className="group w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-3 px-7 py-3.5 rounded-full text-xs uppercase tracking-[0.16em] font-medium text-[#FFFFFF] bg-[#0B0B0C] hover:bg-[#222226] shadow-[0_2px_10px_-2px_rgba(11,11,12,0.22)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 active:scale-95 cursor-pointer"
                        >
                          <span>Enviar Mensagem</span>
                          <Send className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5" />
                        </button>
                      </Magnetic>

                      <Link
                        href="/login"
                        className="min-h-[44px] inline-flex items-center text-xs text-[var(--text-secondary)] hover:text-[var(--accent-editorial)] underline underline-offset-4 cursor-pointer"
                      >
                        Já possui acesso? Entrar na plataforma
                      </Link>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================== */}
        {/* RODAPÉ EDITORIAL MINIMALISTA E INSTITUCIONAL                          */}
        {/* ===================================================================== */}
        <InstitutionalFooter
          onOpenLogin={handleOpenLogin}
          onOpenRegister={handleOpenRegister}
          onOpenSearch={() => setCommandPaletteOpen(true)}
          onSelectDossierCode={(code) => setActiveDossierCode(code)}
          isNotFoundView={false}
          onNavigateHome={handleReturnHome}
        />
      </div>
      )}

      {/* Modals & Interactive Monograph Drawer (Lazy) */}
      <Suspense fallback={null}>
        <NormativeDossierDrawer
          dossierCode={activeDossierCode}
          onClose={() => setActiveDossierCode(null)}
          onSelectDossierCode={(code) => setActiveDossierCode(code)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        />

        <CommandPaletteModal
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          onOpenRegister={handleOpenRegister}
        />
      </Suspense>
    </div>
  );
};

