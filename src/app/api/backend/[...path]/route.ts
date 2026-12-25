import { ApiTimeoutError, backendFetch, isAllowed } from '@/lib/backend';

const PASSED_HEADERS = ['content-type', 'content-disposition', 'x-content-type-options'];

// Same-origin proxy: /api/backend/api/v1/admin/* -> vytrix-api /api/v1/admin/*, plus the routes
// of the sign-in codes. Everything else is refused.
// The browser never sees the token.
async function proxy(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const escapes = path.some((part) => part === '.' || part === '..' || /[/\\]/.test(part));
  if (escapes || !isAllowed(`${path.join('/')}/`, req.method)) {
    return Response.json({ detail: 'Not found' }, { status: 404 });
  }
  const hasBody = !['GET', 'HEAD'].includes(req.method);
  // Django routes end with a slash, which Next.js drops from `path`.
  const target = `${path.map(encodeURIComponent).join('/')}/${new URL(req.url).search}`;
  let upstream: Response;
  try {
    upstream = await backendFetch(target, {
      method: req.method,
      headers: { 'Content-Type': req.headers.get('content-type') ?? 'application/json' },
      body: hasBody ? await req.arrayBuffer() : undefined
    });
  } catch (err) {
    if (err instanceof ApiTimeoutError) {
      // A write may still have gone through: the staff member must look before trying again.
      const detail = hasBody
        ? 'Le serveur Vytrix tarde à répondre. Vérifiez le résultat avant de recommencer.'
        : 'Le serveur Vytrix ne répond pas.';
      return Response.json({ detail }, { status: 504 });
    }
    return Response.json({ detail: 'Le serveur Vytrix est injoignable.' }, { status: 502 });
  }
  // Staff data (identity documents included) is never cached by the browser or a CDN.
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  for (const name of PASSED_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
