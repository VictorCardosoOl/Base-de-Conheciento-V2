import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';
import {
  buildArticleExcerpt,
  sanitizeArticleId,
  stripMarkdownToPlainText,
} from './article-text';

/**
 * Leitura dos artigos .md direto do disco, no servidor (build e SSR de /artigo/[id]).
 *
 * O restante do site usa o catálogo pré-gerado (scripts/generate-catalog.js → src/data).
 * Os dois caminhos repetem a varredura e o cálculo de id/resumo, com pequenas diferenças
 * no texto puro (ver docs/ARQUITETURA.md, "Problemas conhecidos").
 */
const CONTENT_DIR = path.join(process.cwd(), 'src', 'content', 'artigos');

/** Artigo como lido do arquivo (não é o FAQItem do catálogo: `category` é texto livre). */
export interface ArticleFile {
  id: string;
  question: string;
  answer: string;
  category: string;
  tags?: string[];
  date?: string;
  lastReviewed?: string;
  validityMonths?: number;
  verifiedBy?: string;
  author?: string;
  content?: string;
  excerpt?: string;
  searchText?: string;
}

function getFiles(dir: string, filesList: string[] = []) {
  if (!fs.existsSync(dir)) return filesList;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const name = path.join(dir, file);
    if (fs.statSync(name).isDirectory()) {
      getFiles(name, filesList);
    } else if (name.endsWith('.md')) {
      filesList.push(name);
    }
  }
  return filesList;
}

async function getFilesAsync(dir: string, filesList: string[] = []): Promise<string[]> {
  try {
    await fs.promises.access(dir);
  } catch {
    return filesList;
  }
  const files = await fs.promises.readdir(dir);
  for (const file of files) {
    const name = path.join(dir, file);
    const stat = await fs.promises.stat(name);
    if (stat.isDirectory()) {
      await getFilesAsync(name, filesList);
    } else if (name.endsWith('.md')) {
      filesList.push(name);
    }
  }
  return filesList;
}

let cachedCatalog: ArticleFile[] | null = null;
let cachedById: Map<string, ArticleFile> | null = null;
let cachedAt = 0;
const IS_PROD = process.env.NODE_ENV === 'production';
const DEV_CACHE_TTL_MS = 15_000;

function parseMarkdownArticle(filePath: string, fileContent: string): ArticleFile {
  const { data, content } = matter(fileContent.trimStart());

  const fileId = String(data.id || path.basename(filePath, '.md'));
  const rawQuestion =
    data.question || data.title || path.basename(filePath, '.md');
  const question =
    typeof rawQuestion === 'string' && rawQuestion.includes('_')
      ? rawQuestion.replace(/_/g, ' ').replace(/\s+/g, ' ').trim()
      : rawQuestion;

  const plainText = stripMarkdownToPlainText(content);
  const sanitizedId = sanitizeArticleId(path.basename(fileId));
  const excerpt = buildArticleExcerpt(
    plainText,
    [String(rawQuestion || ''), String(question || '')],
    162
  );

  const rawAnswer = typeof data.answer === 'string' ? data.answer.trim() : '';
  const isAutoImportPlaceholder = rawAnswer
    .toLowerCase()
    .includes('artigo importado automaticamente');

  return {
    ...data,
    id: sanitizedId,
    question,
    content,
    excerpt,
    searchText: plainText,
    answer: rawAnswer && !isAutoImportPlaceholder ? rawAnswer : excerpt,
    category: data.category || 'Geral',
  } as ArticleFile;
}

/** Em produção o conteúdo é imutável; em dev reutiliza cache por 15s para evitar I/O repetido. */
export function getAllArticles(): ArticleFile[] {
  const now = Date.now();
  if (cachedCatalog && (IS_PROD || now - cachedAt < DEV_CACHE_TTL_MS)) {
    return cachedCatalog;
  }
  const catalog = readCatalogFromDisk();
  cachedCatalog = catalog;
  cachedById = new Map(catalog.map((a) => [a.id, a]));
  cachedAt = now;
  return catalog;
}

/** Versão assíncrona não-bloqueante para SSR. */
export async function getAllArticlesAsync(): Promise<ArticleFile[]> {
  const now = Date.now();
  if (cachedCatalog && (IS_PROD || now - cachedAt < DEV_CACHE_TTL_MS)) {
    return cachedCatalog;
  }
  const files = await getFilesAsync(CONTENT_DIR);
  const contents = await Promise.all(
    files.map(async (filePath) => ({
      filePath,
      fileContent: await fs.promises.readFile(filePath, 'utf-8'),
    }))
  );
  const catalog = contents.map(({ filePath, fileContent }) =>
    parseMarkdownArticle(filePath, fileContent)
  );
  cachedCatalog = catalog;
  cachedById = new Map(catalog.map((a) => [a.id, a]));
  cachedAt = Date.now();
  return catalog;
}

function readCatalogFromDisk(): ArticleFile[] {
  const files = getFiles(CONTENT_DIR);
  return files.map((filePath) => {
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    return parseMarkdownArticle(filePath, fileContent);
  });
}

/**
 * Mapa de compatibilidade para slugs legados (URLs antigas com hífens duplos),
 * preservando links externos e favoritos sem retornar 404.
 */
export const LEGACY_ARTICLE_SLUG_ALIASES: Record<string, string> = {
  'eventos-de-sst-no--mbito-dos--rg-os-p-blicos': 'eventos-sst-orgaos-publicos',
  'introdu--o-aos-eventos': 'introducao-aos-eventos',
  'funcion-rios-e-declarantes-no-esocial---regras-de-identifica--o':
    'funcionarios-declarantes-regras-identificacao',
  'introdu--o---sst--conclu-do': 'introducao-sst',
  'entendendo-o-mundo-jur-dico---conclu-do': 'entendendo-mundo-juridico',
  'informa--es-sobre-o-xml': 'informacoes-xml',
  'nrs---conclu-do': 'nrs',
};

export function getArticleById(id: string): ArticleFile | null {
  const canonicalId = LEGACY_ARTICLE_SLUG_ALIASES[id] ?? id;
  const articles = getAllArticles();
  if (cachedById) return cachedById.get(canonicalId) ?? null;
  return articles.find((a) => a.id === canonicalId) ?? null;
}

export async function getArticleByIdAsync(id: string): Promise<ArticleFile | null> {
  const canonicalId = LEGACY_ARTICLE_SLUG_ALIASES[id] ?? id;
  const articles = await getAllArticlesAsync();
  if (cachedById) return cachedById.get(canonicalId) ?? null;
  return articles.find((a) => a.id === canonicalId) ?? null;
}
