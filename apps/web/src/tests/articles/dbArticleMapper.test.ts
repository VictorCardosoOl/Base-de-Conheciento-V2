import { describe, it, expect } from 'vitest';
import { canUserManageArticle } from '@/features/articles/db-article-mapper';

describe('canUserManageArticle RBAC multi-tenant', () => {
  it('Super Admin (companyId = null) pode gerenciar artigos globais e de qualquer empresa', () => {
    expect(canUserManageArticle('admin', null, null)).toBe(true);
    expect(canUserManageArticle('admin', null, 'comp-1')).toBe(true);
  });

  it('Admin de empresa só gerencia artigos do próprio tenant (não globais nem de outra empresa)', () => {
    expect(canUserManageArticle('admin', 'comp-1', 'comp-1')).toBe(true);
    expect(canUserManageArticle('admin', 'comp-1', 'comp-2')).toBe(false);
    expect(canUserManageArticle('admin', 'comp-1', null)).toBe(false);
  });

  it('Editor só gerencia artigos do mesmo escopo de empresa (ou globais se também for global)', () => {
    expect(canUserManageArticle('editor', 'comp-1', 'comp-1')).toBe(true);
    expect(canUserManageArticle('editor', 'comp-1', 'comp-2')).toBe(false);
    expect(canUserManageArticle('editor', null, null)).toBe(true);
    expect(canUserManageArticle('editor', null, 'comp-1')).toBe(false);
  });

  it('Leitor comum (user) ou papel ausente nunca gerencia artigos', () => {
    expect(canUserManageArticle('user', 'comp-1', 'comp-1')).toBe(false);
    expect(canUserManageArticle(undefined, null, null)).toBe(false);
  });
});
