import { NextResponse, type NextRequest } from 'next/server';

export interface AccessDecision {
  readonly allowed: boolean;
  readonly reason: 'public-route' | 'stub-session-present' | 'auth-required';
  readonly redirectPath?: string;
}

const PROTECTED_PREFIXES = ['/account', '/api/private'] as const;

/**
 * Wave 0 temporary stub matching the planned @ca/auth checkAccess contract.
 * Replace with `checkAccess` from `@ca/auth` once C2 publishes INTERFACE @ca/auth v1.
 */
export function checkAccessStub(pathname: string, hasSession: boolean): AccessDecision {
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isProtected) {
    if (!hasSession) {
      return {
        allowed: false,
        reason: 'auth-required',
        redirectPath: '/login',
      };
    }

    return {
      allowed: true,
      reason: 'stub-session-present',
    };
  }

  return {
    allowed: true,
    reason: 'public-route',
  };
}

export function middleware(request: NextRequest): NextResponse {
  const hasSession = Boolean(request.cookies.get('ca_session')?.value);
  const decision = checkAccessStub(request.nextUrl.pathname, hasSession);

  if (!decision.allowed && decision.redirectPath) {
    const loginUrl = new URL(decision.redirectPath, request.url);
    loginUrl.searchParams.set('next', request.nextUrl.pathname);
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.next();
  response.headers.set('x-ca-access-mode', decision.reason);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
