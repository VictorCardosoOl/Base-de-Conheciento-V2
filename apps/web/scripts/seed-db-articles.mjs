import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_ROOT = path.resolve(__dirname, '..');
const CONTENT_DIR = path.join(WEB_ROOT, 'src', 'content', 'artigos');

function getFiles(dir, filesList = []) {
  if (!fs.existsSync(dir)) return filesList;
  const files = fs.readdirSync(dir).sort((a, b) => a.localeCompare(b));
  for (const file of files) {
    const full = path.join(dir, file);
    if (fs.statSync(full).isDirectory()) {
      getFiles(full, filesList);
    } else if (full.endsWith('.md')) {
      filesList.push(full);
    }
  }
  return filesList;
}

function sqlDollarQuote(value, idx) {
  const str = String(value ?? '');
  let tag = `s${idx}`;
  while (str.includes(`$${tag}$`)) {
    tag += 'x';
  }
  return `$${tag}$${str}$${tag}$`;
}

function estimateReadingMinutes(markdownText) {
  const words = (markdownText.match(/\w+/g) || []).length;
  return Math.max(1, Math.ceil(words / 180));
}

function buildPlainText(content) {
  return content
    .replaceAll(/`{3}[\s\S]*?`{3}/g, ' ')
    .replaceAll(/!\[.*?\]\(.*?\)/g, ' ')
    .replaceAll(/\[([^\]]+)\]\(.*?\)/g, '$1')
    .replaceAll(/<[^>]*>/g, ' ')
    .replaceAll(/#{1,6}\s+/g, ' ')
    .replaceAll(/[*`_~]/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim();
}

function collectArticles() {
  const files = getFiles(CONTENT_DIR);
  const seen = new Set();
  const articles = [];

  for (const filePath of files) {
    const raw = fs.readFileSync(filePath, 'utf-8').replace(/\r\n?/g, '\n');
    const { data, content } = matter(raw.trimStart());
    const fileId = data.id || path.basename(filePath, '.md');
    const slug = path.basename(String(fileId)).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);

    const rawQuestion = data.question || data.title || path.basename(filePath, '.md');
    const title = String(rawQuestion).replace(/_/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 250);

    const plainText = buildPlainText(content);
    let summarySource = plainText;
    if (title && summarySource.toLowerCase().startsWith(title.toLowerCase())) {
      summarySource = summarySource.slice(title.length).replace(/^[\s.:;-]+/, '').trim();
    }
    const fallbackSummary =
      summarySource.slice(0, 160).trim() + (summarySource.length > 160 ? '...' : '');
    const rawAnswer = data.answer ? String(data.answer).trim() : '';
    const isPlaceholder =
      !rawAnswer || rawAnswer.toLowerCase().includes('artigo importado automaticamente');
    let summary = (isPlaceholder ? fallbackSummary : rawAnswer).slice(0, 500).trim();
    if (summary.length < 5) summary = title.slice(0, 500);

    const body = content.trim() || `${title}\n\n${summary}`;
    const category = String(data.category || 'Informações').trim().slice(0, 60);
    const complexity = ['facil', 'intermediario', 'avancado'].includes(data.complexity)
      ? data.complexity
      : 'intermediario';
    const tags = Array.isArray(data.tags)
      ? data.tags.map((t) => String(t).trim().slice(0, 50)).filter(Boolean)
      : [];

    articles.push({
      slug,
      title,
      summary,
      contentMarkdown: body,
      category,
      complexity,
      estimatedReadingMinutes: estimateReadingMinutes(body),
      tags,
    });
  }

  return articles;
}

function buildSql(articles) {
  const lines = ['BEGIN;'];
  articles.forEach((art, idx) => {
    const slugSql = sqlDollarQuote(art.slug, idx);
    const titleSql = sqlDollarQuote(art.title, idx);
    const summarySql = sqlDollarQuote(art.summary, idx);
    const bodySql = sqlDollarQuote(art.contentMarkdown, idx);
    const catSql = sqlDollarQuote(art.category, idx);
    const compSql = sqlDollarQuote(art.complexity, idx);
    const tagsSql =
      art.tags.length > 0
        ? `ARRAY[${art.tags.map((t, j) => sqlDollarQuote(t, `${idx}_${j}`)).join(', ')}]::varchar(50)[]`
        : `ARRAY[]::varchar(50)[]`;

    lines.push(`
INSERT INTO app_auth.db_articles (
  id, company_id, author_id, slug, title, summary, content_markdown,
  category, complexity, estimated_reading_minutes, is_published,
  allowed_role_ids, tags, created_at, updated_at
)
SELECT
  gen_random_uuid(), NULL, NULL, ${slugSql}, ${titleSql}, ${summarySql}, ${bodySql},
  ${catSql}, ${compSql}, ${art.estimatedReadingMinutes}, TRUE,
  ARRAY[]::uuid[], ${tagsSql}, NOW(), NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM app_auth.db_articles WHERE company_id IS NULL AND slug = ${slugSql}
);`);
  });
  lines.push('COMMIT;');
  return lines.join('\n');
}

const articles = collectArticles();
const sql = buildSql(articles);

const databaseUrl = process.env.DATABASE_URL?.trim();
const containerName = process.env.DB_CONTAINER_NAME?.trim() || 'api-db-1';

const result = databaseUrl
  ? spawnSync('psql', ['-v', 'ON_ERROR_STOP=1', databaseUrl], {
      input: sql,
      encoding: 'utf-8',
    })
  : spawnSync(
      'docker',
      [
        'exec',
        '-i',
        containerName,
        'sh',
        '-c',
        'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"',
      ],
      {
        input: sql,
        encoding: 'utf-8',
      }
    );

if (result.status !== 0) {
  console.error('Failed to seed db_articles:', result.stderr || result.stdout);
  process.exit(result.status ?? 1);
}

console.log(`Seeded check complete for ${articles.length} Markdown articles.`);
