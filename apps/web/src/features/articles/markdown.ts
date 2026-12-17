import { marked } from 'marked';
import { sanitizeArticleHtml } from './sanitize-html';
import glossaryData from '@/data/glossary.json';

const glossaryEntries = Object.entries(glossaryData || {});
let combinedRegex: RegExp | null = null;
let termToDef: Record<string, string> = {};

if (glossaryEntries.length > 0) {
  const sortedTerms = glossaryEntries
    .map(([t]) => t)
    .sort((a, b) => b.length - a.length);
  const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  combinedRegex = new RegExp(
    `(?![^<]*>)\\b(${sortedTerms.map(escapeRegExp).join('|')})\\b`,
    'gi'
  );

  const escapeHtml = (str: string) =>
    str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  termToDef = Object.fromEntries(
    glossaryEntries.map(([t, d]) => [t.toLowerCase(), escapeHtml(d as string)])
  );
}

const RENDER_CACHE = new Map<string, string>();
const MAX_RENDER_CACHE_ENTRIES = 150;

/**
 * Versão síncrona do renderizador Markdown → HTML sanitizado com glossário.
 * Evita um ciclo extra de microtask/efeito quando o conteúdo já está em memória
 * (abertura instantânea do modal de artigo em 0ms sem flash de esqueleto).
 */
export function renderMarkdownToSafeHtmlSync(markdown: string): string {
  if (!markdown || !markdown.trim()) return '';

  const cached = RENDER_CACHE.get(markdown);
  if (cached !== undefined) {
    return cached;
  }

  let rawHtml = marked.parse(markdown, { async: false }) as string;

  if (combinedRegex) {
    const htmlSegments = rawHtml.split(
      /(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<a\b[\s\S]*?<\/a>)/gi
    );
    rawHtml = htmlSegments
      .map((segment) => {
        if (/^<(pre|code|a)\b/i.test(segment)) return segment;
        return segment.replace(combinedRegex!, (match) => {
          const safeDef = termToDef[match.toLowerCase()];
          return safeDef
            ? `<span class="glossary-term" data-tooltip="${safeDef}">${match}</span>`
            : match;
        });
      })
      .join('');
  }

  const safeHtml = sanitizeArticleHtml(rawHtml);
  if (RENDER_CACHE.size >= MAX_RENDER_CACHE_ENTRIES) {
    const oldestKey = RENDER_CACHE.keys().next().value;
    if (oldestKey !== undefined) RENDER_CACHE.delete(oldestKey);
  }
  RENDER_CACHE.set(markdown, safeHtml);
  return safeHtml;
}

/**
 * Converte Markdown para HTML sanitizado com injeção de glossário e padrão seguro de produção.
 * Ponto único da verdade (SSOT) para renderização de artigos no SSR e no cliente.
 * Utiliza cache em memória para abertura instantânea de artigos já processados.
 */
export async function renderMarkdownToSafeHtml(markdown: string): Promise<string> {
  return renderMarkdownToSafeHtmlSync(markdown);
}
