import { NextResponse, type NextRequest } from 'next/server';
import { buildLoginRedirect } from '@/features/auth/redirect';

/**
 * Função utilitária para interceptação e teste de redirecionamento de login.
 * A proteção definitiva é exercida no servidor via requireSession().
 */
export function proxy(request: NextRequest) {
  const cookieName = process.env.AUTH_ACCESS_COOKIE_NAME?.trim();
  if (!cookieName || !request.cookies.has(cookieName)) {
    const { pathname, searchParams } = request.nextUrl;
    return NextResponse.redirect(new URL(buildLoginRedirect(pathname, searchParams), request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/conta', '/conta/:path*', '/artigos', '/artigo/:path*', '/minha-lista'],
};

