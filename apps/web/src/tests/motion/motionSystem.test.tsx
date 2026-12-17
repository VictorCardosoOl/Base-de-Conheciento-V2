import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';

const navigationState = vi.hoisted(() => ({
  pathname: '/',
  push: vi.fn(),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => navigationState.pathname,
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: navigationState.push }),
}));

vi.mock('@/features/search/components/HeaderSearch', () => ({
  HeaderSearch: () => null,
}));

const lenisMock = vi.hoisted(() => {
  const instances: Array<{
    options: Record<string, unknown>;
    scroll: number;
    scrollTo: ReturnType<typeof vi.fn>;
    on: ReturnType<typeof vi.fn>;
    off: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    start: ReturnType<typeof vi.fn>;
    raf: ReturnType<typeof vi.fn>;
    destroy: ReturnType<typeof vi.fn>;
  }> = [];

  class MockLenis {
    options: Record<string, unknown>;
    scroll = 0;
    scrollTo = vi.fn();
    on = vi.fn();
    off = vi.fn();
    stop = vi.fn();
    start = vi.fn();
    raf = vi.fn();
    destroy = vi.fn();

    constructor(options: Record<string, unknown> = {}) {
      this.options = options;
      instances.push(this);
    }
  }

  return { MockLenis, instances };
});

vi.mock('lenis', () => ({
  default: lenisMock.MockLenis,
}));

import { ScrollProvider, useLenis } from '@/context/ScrollContext';
import { GrainBackground } from '@/components/motion/GrainBackground';
import { ScrollProgress } from '@/components/motion/ScrollProgress';
import { Reveal } from '@/components/ui/Reveal';
import { Magnetic } from '@/components/ui/Magnetic';
import { FlipLink } from '@/components/ui/FlipLink';
import { Tilt } from '@/components/ui/Tilt';
import { ArchiveLine } from '@/components/ui/ArchiveLine';
import { ContentModal } from '@/components/ui/ContentModal';
import { StaggeredMenu } from '@/components/ui/StaggeredMenu';
import { EditorialGallery, type EditorialGallerySlide } from '@/components/ui/EditorialGallery';
import { Field } from '@/components/ui/Field';
import { Tabs } from '@/components/ui/Tabs';
import { AuthSplitLayout } from '@/features/auth/components/AuthSplitLayout';
import { AppHeader } from '@/features/navigation/components/AppHeader';
import { LENIS_EASING } from '@/lib/motion';

function mockMatchMedia(reduced: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reduced : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function LenisConsumer({ target }: { target?: number }) {
  const { scrollTo, stop, start } = useLenis();
  return (
    <div>
      <button type="button" onClick={() => scrollTo(target ?? 250)}>
        Scrollar
      </button>
      <button type="button" onClick={stop}>
        Parar
      </button>
      <button type="button" onClick={start}>
        Retomar
      </button>
    </div>
  );
}

describe('Heavy Luxury Motion Design System', () => {
  beforeEach(() => {
    lenisMock.instances.length = 0;
    navigationState.pathname = '/';
    mockMatchMedia(false);
    vi.clearAllMocks();
  });

  afterEach(() => {
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
  });

  it('LENIS_EASING segue Exponential Out até 1', () => {
    expect(LENIS_EASING(0)).toBeCloseTo(0, 2);
    expect(LENIS_EASING(0.5)).toBeGreaterThan(0.9);
    expect(LENIS_EASING(1)).toBe(1);
  });

  it('ScrollProvider & useLenis: fallback seguro fora do provider, inicialização e cleanup', () => {
    const windowScrollSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { unmount: unmountFallback } = render(<LenisConsumer target={120} />);
    fireEvent.click(screen.getByRole('button', { name: 'Scrollar' }));
    expect(windowScrollSpy).toHaveBeenCalledWith({ top: 120, left: 0, behavior: 'smooth' });
    unmountFallback();
    windowScrollSpy.mockRestore();

    const { unmount } = render(
      <ScrollProvider>
        <LenisConsumer target={400} />
      </ScrollProvider>
    );

    expect(lenisMock.instances).toHaveLength(1);
    expect(lenisMock.instances[0].options.duration).toBe(1.5);
    expect(lenisMock.instances[0].options.wheelMultiplier).toBe(0.9);
    expect(lenisMock.instances[0].options.touchMultiplier).toBe(1.5);

    fireEvent.click(screen.getByRole('button', { name: 'Parar' }));
    expect(lenisMock.instances[0].stop).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Retomar' }));
    expect(lenisMock.instances[0].start).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Scrollar' }));
    expect(lenisMock.instances[0].scrollTo).toHaveBeenCalledWith(400, {
      duration: undefined,
      immediate: undefined,
      force: undefined,
      offset: undefined,
    });

    unmount();
    expect(lenisMock.instances[0].destroy).toHaveBeenCalledTimes(1);
  });

  it('ScrollProvider respeita prefers-reduced-motion e não instancia Lenis', () => {
    mockMatchMedia(true);
    render(
      <ScrollProvider>
        <LenisConsumer />
      </ScrollProvider>
    );
    expect(lenisMock.instances).toHaveLength(0);
  });

  it('Reveal renderiza todas as 4 variantes e preserva texto acessível em chars', () => {
    render(
      <div>
        <Reveal variant="translate">Bloco Translate</Reveal>
        <Reveal variant="clip">Bloco Clip</Reveal>
        <Reveal variant="blur">Bloco Blur</Reveal>
        <Reveal variant="chars" delay={80}>
          Texto Editorial
        </Reveal>
      </div>
    );

    expect(screen.getByText('Bloco Translate')).toBeTruthy();
    expect(screen.getByText('Bloco Clip')).toBeTruthy();
    expect(screen.getByText('Bloco Blur')).toBeTruthy();
    expect(screen.getByText('Texto Editorial')).toBeTruthy();
    expect(document.querySelectorAll('[data-reveal-char]').length).toBeGreaterThan(5);
  });

  it('Magnetic, FlipLink, Tilt, ArchiveLine, ScrollProgress e GrainBackground (sem feTurbulence)', () => {
    render(
      <div>
        <GrainBackground />
        <ScrollProgress />
        <Magnetic strength={0.3}>
          <button type="button">Ação Magnética</button>
        </Magnetic>
        <a href="#modulos">
          <FlipLink>Módulos</FlipLink>
        </a>
        <Tilt maxAngle={10}>
          <div>Card 3D</div>
        </Tilt>
        <ArchiveLine index="01" label="Domínios SST" />
      </div>
    );

    const grain = screen.getByTestId('grain-background');
    expect(grain.innerHTML).not.toContain('feTurbulence');
    expect(screen.getByTestId('scroll-progress-bar')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ação Magnética' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Módulos' })).toBeTruthy();
    expect(screen.getByText('Card 3D')).toBeTruthy();
    expect(screen.getByTestId('archive-line-01').textContent).toContain('Domínios SST');
  });

  it('ContentModal usa portal no body, data-lenis-prevent e fecha via Escape e backdrop', () => {
    const onClose = vi.fn();
    render(
      <ContentModal isOpen onClose={onClose} ariaLabel="Modal de Teste">
        <div>Conteúdo do Modal</div>
      </ContentModal>
    );

    const dialog = screen.getByRole('dialog', { name: 'Modal de Teste' });
    expect(dialog.parentElement).toBe(document.body);
    expect(dialog.querySelector('[data-lenis-prevent]')).not.toBeNull();
    expect(screen.getByText('Conteúdo do Modal')).toBeTruthy();

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('content-modal-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('StaggeredMenu exibe links escalonados e aciona callback de fechamento', () => {
    const onClose = vi.fn();
    render(
      <StaggeredMenu
        isOpen
        onClose={onClose}
        links={[
          { id: 'ideia', label: 'A Ideia', href: '#ideia', isSection: true },
          { id: 'artigos', label: 'Artigos', href: '/artigos', isSection: false },
        ]}
      />
    );

    const dialog = screen.getByRole('dialog', { name: 'Menu de navegação móvel' });
    expect(dialog).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Fechar menu de navegação' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('EditorialGallery alterna lâminas por setas e miniaturas', () => {
    const slides: EditorialGallerySlide[] = [
      {
        id: 's1',
        src: '/img1.webp',
        alt: 'Lâmina 1',
        code: '01',
        title: 'Primeiro Dossiê',
        caption: 'Descrição 1',
      },
      {
        id: 's2',
        src: '/img2.webp',
        alt: 'Lâmina 2',
        code: '02',
        title: 'Segundo Dossiê',
        caption: 'Descrição 2',
      },
    ];

    render(<EditorialGallery slides={slides} />);
    expect(screen.getByText('Primeiro Dossiê')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Próxima lâmina' }));
    expect(screen.getByText('Segundo Dossiê')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Lâmina anterior' }));
    expect(screen.getByText('Primeiro Dossiê')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Segundo Dossiê/ }));
    expect(screen.getByText('Segundo Dossiê')).toBeTruthy();
  });

  it('AppHeader revela ao aproximar o ponteiro do topo (clientY <= 80)', async () => {
    render(
      <AppHeader
        drawerId="nav-drawer"
        drawerOpen={false}
        onToggleDrawer={vi.fn()}
        toggleRef={React.createRef()}
        queueCount={0}
        isDarkMode={false}
        onToggleTheme={vi.fn()}
        onAlerts={vi.fn()}
        onHome={vi.fn()}
        accountSlot={null}
      />
    );

    const header = screen.getByRole('banner');
    Object.defineProperty(window, 'scrollY', { value: 400, configurable: true });
    fireEvent(window, new Event('scroll'));
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    expect(header.hasAttribute('data-hidden')).toBe(true);

    fireEvent(window, new MouseEvent('mousemove', { clientY: 40 }));
    expect(header.hasAttribute('data-hidden')).toBe(false);
  });

  it('Field renderiza sublinhado progressivo preservando label, ajuda e erro acessíveis', () => {
    render(
      <Field label="Email corporativo" hint="Use seu email de trabalho" error="Campo obrigatório">
        {(control) => <input type="email" {...control} />}
      </Field>
    );

    const input = screen.getByLabelText('Email corporativo');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toContain('-hint');
    expect(input.getAttribute('aria-describedby')).toContain('-error');
    expect(document.querySelector('.ui-input-underline')).not.toBeNull();
  });

  it('Tabs mantém navegação por teclado e indicador ativo', () => {
    const onChange = vi.fn();
    render(
      <Tabs
        label="Seções de teste"
        idPrefix="motion-tabs"
        value="a"
        onChange={onChange}
        items={[
          { id: 'a', label: 'Aba A' },
          { id: 'b', label: 'Aba B', count: 2 },
        ]}
      />
    );

    const [tabA, tabB] = screen.getAllByRole('tab');
    expect(tabA.getAttribute('aria-selected')).toBe('true');
    expect(tabB.getAttribute('aria-selected')).toBe('false');
    fireEvent.keyDown(tabA, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('b');
  });

  it('AuthSplitLayout renderiza formulário e moldura visual sem quebrar estrutura', () => {
    render(
      <AuthSplitLayout>
        <form aria-label="Formulário de teste">
          <button type="submit">Entrar</button>
        </form>
      </AuthSplitLayout>
    );

    expect(screen.getByRole('form', { name: 'Formulário de teste' })).toBeTruthy();
    const visual = screen.getByTestId('auth-visual');
    expect(visual.querySelector('img')).not.toBeNull();
  });
});
