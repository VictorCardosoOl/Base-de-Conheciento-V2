/**
 * Utilitários compartilhados de normalização textual e extração de resumo para artigos Markdown/DB.
 */

export function sanitizeArticleId(rawId: string): string {
  const base = rawId.split(/[/\\]/).pop() ?? rawId;
  return base.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function stripMarkdownToPlainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/#{1,6}\s+/g, ' ')
    .replace(/[*`_~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildArticleExcerpt(
  plainText: string,
  prefixes: string[] = [],
  maxLength = 160
): string {
  let cleaned = plainText
    .replace(/^[#=*-\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim();

  for (const prefix of prefixes) {
    if (prefix && cleaned.toLowerCase().startsWith(prefix.toLowerCase())) {
      cleaned = cleaned.slice(prefix.length).replace(/^[\s:=\-–—]+/, '').trim();
    }
  }
  cleaned = cleaned.replace(/^[A-Za-zÀ-ÿ0-9\s()/,-]{3,70}==+\s*/, '').trim();

  const source = cleaned || plainText;
  return source.substring(0, maxLength).trim() + (source.length > maxLength ? '...' : '');
}
