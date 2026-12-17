import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { renderMarkdownToSafeHtml } from '@/features/articles/markdown';
import { getArticleById } from '@/features/articles/article-files';

const WEB_ROOT = process.cwd();

describe('Integridade do acervo, glossário e SEO/PWA', () => {
  it('renderMarkdownToSafeHtml injeta tooltips do glossário evitando <code>, <pre> e <a>, e preserva imagens extraídas', async () => {
    const md = [
      'O PGR e o evento S-2240 são essenciais.',
      '',
      'Veja `[codigo PGR]` em `PGR` e [manual S-2240](https://www.gov.br/esocial).',
      '',
      '```text',
      'PGR e S-2240 em bloco pre',
      '```',
      '',
      '![Tabela SST](/assets/artigos/eventos-sst-orgaos-publicos.png)',
    ].join('\n');

    const html = await renderMarkdownToSafeHtml(md);

    expect(html).toContain('<span class="glossary-term" data-tooltip="Programa de Gerenciamento de Riscos');
    expect(html).toContain('<span class="glossary-term" data-tooltip="Evento do eSocial de Condições Ambientais');
    expect(html).toContain('<code>PGR</code>');
    expect(html).toContain('<a href="https://www.gov.br/esocial">manual S-2240</a>');
    expect(html).toContain('<pre><code class="language-text">PGR e S-2240 em bloco pre');
    expect(html).toContain('src="/assets/artigos/eventos-sst-orgaos-publicos.png"');
  });

  it('getArticleById resolve tanto slugs limpos quanto aliases legados sem retornar 404', () => {
    const cleanCases: Array<[string, string]> = [
      ['informacoes-xml', 'informa--es-sobre-o-xml'],
      ['nrs', 'nrs---conclu-do'],
      ['eventos-sst-orgaos-publicos', 'eventos-de-sst-no--mbito-dos--rg-os-p-blicos'],
      ['introducao-sst', 'introdu--o---sst--conclu-do'],
      ['entendendo-mundo-juridico', 'entendendo-o-mundo-jur-dico---conclu-do'],
      ['introducao-aos-eventos', 'introdu--o-aos-eventos'],
      [
        'funcionarios-declarantes-regras-identificacao',
        'funcion-rios-e-declarantes-no-esocial---regras-de-identifica--o',
      ],
    ];

    for (const [cleanSlug, legacySlug] of cleanCases) {
      const fromClean = getArticleById(cleanSlug);
      const fromLegacy = getArticleById(legacySlug);
      expect(fromClean).not.toBeNull();
      expect(fromLegacy).not.toBeNull();
      expect(fromClean?.id).toBe(cleanSlug);
      expect(fromLegacy?.id).toBe(cleanSlug);
      expect(fromClean?.content).not.toContain('data:image/');
    }
  });

  it('robots.txt, sitemap.xml e manifest.json não contêm placeholders e usam URLs válidas', () => {
    const robots = fs.readFileSync(path.join(WEB_ROOT, 'public', 'robots.txt'), 'utf8');
    expect(robots).not.toContain('[SEU_DOMINIO_AQUI');
    expect(robots).toContain('Sitemap: https://basesst.com.br/sitemap.xml');
    expect(robots).toContain('Disallow: /admin');
    expect(robots).toContain('Disallow: /artigo/');
    expect(robots).toContain('User-agent: GPTBot');
    expect(robots).toContain('User-agent: ClaudeBot');
    expect(robots).toContain('User-agent: Google-Extended');

    const sitemap = fs.readFileSync(path.join(WEB_ROOT, 'public', 'sitemap.xml'), 'utf8');
    expect(sitemap).not.toContain('[SEU_DOMINIO_AQUI');
    expect(sitemap).toContain('<loc>https://basesst.com.br/</loc>');
    expect(sitemap).toContain('<loc>https://basesst.com.br/sobre</loc>');
    expect(sitemap).toContain('<loc>https://basesst.com.br/termos</loc>');
    expect(sitemap).toContain('<loc>https://basesst.com.br/privacidade</loc>');
    expect(sitemap).toContain('<loc>https://basesst.com.br/cookies</loc>');
    expect(sitemap).not.toContain('<loc>https://basesst.com.br/artigos</loc>');
    expect(sitemap).not.toContain('<loc>https://basesst.com.br/artigo/');

    const manifest = JSON.parse(
      fs.readFileSync(path.join(WEB_ROOT, 'public', 'manifest.json'), 'utf8')
    ) as {
      name: string;
      start_url: string;
      icons: Array<{ src: string }>;
    };
    expect(manifest.name).toContain('Base SST');
    expect(manifest.start_url).toBe('/');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
    for (const icon of manifest.icons) {
      expect(icon.src.startsWith('/')).toBe(true);
    }

    const llms = fs.readFileSync(path.join(WEB_ROOT, 'public', 'llms.txt'), 'utf8');
    expect(llms).not.toContain('[SEU_DOMINIO_AQUI');
    expect(llms).toContain('Base SST');
    expect(llms).toContain('eSocial');
    expect(llms).toContain('S-2240');
    expect(llms).toContain('https://basesst.com.br');
  });
});
