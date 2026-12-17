'use client';
/* eslint-disable no-console */

/**
 * @author Victor Cardoso <https://github.com/VictorCardosoOl>
 * @provenance vc_f7d89e2a_cunyha_77440146
 * @brand BRASIL █ ARTE
 */

import { useEffect } from 'react';

export interface AuthorFingerprint {
  readonly author: string;
  readonly github: string;
  readonly linkedin: string;
  readonly whatsapp: string;
  readonly signatureHash: string;
  readonly brand: string;
}

export const AUTHOR_FINGERPRINT: AuthorFingerprint = Object.freeze({
  author: 'Victor Cardoso',
  github: 'https://github.com/VictorCardosoOl',
  linkedin: 'https://linkedin.com/in/victorccunha',
  whatsapp: '+55 (11) 97744-0146',
  signatureHash: 'vc_f7d89e2a_cunyha_77440146',
  brand: 'BRASIL █ ARTE',
});

declare global {
  interface Window {
    readonly __AUTHOR_FINGERPRINT__?: AuthorFingerprint;
  }
}

const BLUE_CSS = 'color: #1a36b0; font-family: monospace; font-size: 11px; line-height: 1.05;';
const CIRCLE_CSS =
  'color: #050505; background: #050505; font-family: monospace; font-size: 11px; line-height: 1.05;';
const ASCII_CSS =
  'color: #1a36b0; font-family: monospace; font-size: 10px; line-height: 1.1; font-weight: bold;';
const BANNER_CSS =
  'background: #050505; color: #f4f2ed; border-left: 4px solid #1a36b0; padding: 6px 12px; font-family: monospace; font-size: 12px; font-weight: 700; letter-spacing: 0.08em;';
const QUOTE_CSS =
  'color: #3b4045; font-family: Georgia, serif; font-style: italic; font-size: 12px; padding: 2px 0;';
const LABEL_BADGE_CSS =
  'background: #1a36b0; color: #ffffff; padding: 2px 7px; border-radius: 3px; font-family: monospace; font-size: 10px; font-weight: 700;';
const VALUE_CSS =
  'background: #050505; color: #f4f2ed; padding: 2px 8px; border-radius: 3px; font-family: monospace; font-size: 11px;';

const FLAG_MATRIX_SPEC: ReadonlyArray<{ left: string; circleCount: number; right: string }> = [
  { left: '                                  ███████                                 ', circleCount: 0, right: '' },
  { left: '                            ███████████████████                           ', circleCount: 0, right: '' },
  { left: '                      ███████████████████████████████                     ', circleCount: 0, right: '' },
  { left: '               █████████████████', circleCount: 11, right: '█████████████████              ' },
  { left: '         ████████████████████', circleCount: 17, right: '████████████████████        ' },
  { left: '   █████████████████████████', circleCount: 19, right: '█████████████████████████  ' },
  { left: '   █████████████████████████', circleCount: 19, right: '█████████████████████████  ' },
  { left: '         ████████████████████', circleCount: 17, right: '████████████████████        ' },
  { left: '               █████████████████', circleCount: 11, right: '█████████████████              ' },
  { left: '                      ███████████████████████████████                     ', circleCount: 0, right: '' },
  { left: '                            ███████████████████                           ', circleCount: 0, right: '' },
  { left: '                                  ███████                                 ', circleCount: 0, right: '' },
];

const BRASIL_ARTE_ASCII = [
  '  ██████╗ ██████╗  █████╗ ███████╗██╗██╗       ████    █████╗ ██████╗ ████████╗███████╗',
  '  ██╔══██╗██╔══██╗██╔══██╗██╔════╝██║██║       ████   ██╔══██╗██╔══██╗╚══██╔══╝██╔════╝',
  '  ██████╔╝██████╔╝███████║███████╗██║██║       ████   ███████║██████╔╝   ██║   █████╗  ',
  '  ██╔══██╗██╔══██╗██╔══██║╚════██║██║██║       ████   ██╔══██║██╔══██╗   ██║   ██╔══╝  ',
  '  ██████╔╝██║  ██║██║  ██║███████║██║███████╗  ████   ██║  ██║██║  ██║   ██║   ███████╗',
  '  ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝╚══════╝╚═╝╚══════╝  ████   ╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝   ╚══════╝',
].join('\n');

let hasPrintedSignature = false;

export function resetDevConsoleSignatureForTest(): void {
  hasPrintedSignature = false;
}

function installWindowFingerprint(): void {
  if (typeof window === 'undefined') return;
  if (!Object.prototype.hasOwnProperty.call(window, '__AUTHOR_FINGERPRINT__')) {
    Object.defineProperty(window, '__AUTHOR_FINGERPRINT__', {
      value: AUTHOR_FINGERPRINT,
      writable: false,
      configurable: false,
      enumerable: true,
    });
  }
}

function buildFlagConsoleArgs(): [string, ...string[]] {
  const formatParts: string[] = [];
  const styles: string[] = [];

  FLAG_MATRIX_SPEC.forEach((row, index) => {
    const prefix = index === 0 ? '' : '\n';
    if (row.circleCount > 0) {
      formatParts.push(`${prefix}%c${row.left}%c${'█'.repeat(row.circleCount)}%c${row.right}`);
      styles.push(BLUE_CSS, CIRCLE_CSS, BLUE_CSS);
    } else {
      formatParts.push(`${prefix}%c${row.left}`);
      styles.push(BLUE_CSS);
    }
  });

  return [formatParts.join(''), ...styles];
}

function printConsoleEasterEgg(): void {
  if (hasPrintedSignature || typeof console === 'undefined') return;
  hasPrintedSignature = true;

  const [flagFormat, ...flagStyles] = buildFlagConsoleArgs();
  console.log(flagFormat, ...flagStyles);
  console.log(`%c${BRASIL_ARTE_ASCII}`, ASCII_CSS);
  console.log('%c👁️ BRASIL █ ARTE ── ARQUITETURA & CÓDIGO', BANNER_CSS);
  console.log('%c"Da agulha à tela, do pixel à arquitetura."', QUOTE_CSS);

  const badges: ReadonlyArray<readonly [string, string]> = [
    ['AUTOR', AUTHOR_FINGERPRINT.author],
    ['GITHUB', AUTHOR_FINGERPRINT.github],
    ['LINKEDIN', AUTHOR_FINGERPRINT.linkedin],
    ['WHATSAPP', AUTHOR_FINGERPRINT.whatsapp],
    ['STACK', 'Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · GSAP · FastAPI · PostgreSQL'],
    ['AUTH', AUTHOR_FINGERPRINT.signatureHash],
  ];

  const linesFormat = badges.map(() => '%c%s%c %c%s').join('\n');
  const linesArgs = badges.flatMap(([label, value]) => [
    LABEL_BADGE_CSS,
    label,
    'background: transparent;',
    VALUE_CSS,
    value,
  ]);

  console.log(linesFormat, ...linesArgs);
}

/**
 * Assinatura digital de autoria (Camadas 1 e 2):
 * registra `window.__AUTHOR_FINGERPRINT__` imutável e exibe o Easter Egg
 * "BRASIL █ ARTE" no console do navegador uma única vez por carregamento.
 */
export function DevConsoleSignature() {
  useEffect(() => {
    installWindowFingerprint();
    printConsoleEasterEgg();
  }, []);

  return null;
}
