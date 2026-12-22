import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Redirects visitors without a session cookie to /login. The real access check is done by
// vytrix-api on every call (RBAC + second factor); this only avoids showing empty pages.
export function proxy(req: NextRequest) {
  if (!req.cookies.get('vx_token')?.value) {
    return NextResponse.redirect(new URL('/login', req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*']
};
