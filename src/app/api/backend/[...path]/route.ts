import { backendFetch } from '@/lib/backend';

// Same-origin proxy to vytrix-api `/api/v1/admin/*`: the browser never sees the token.
async function proxy(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const url = new URL(req.url);
  const hasBody = !['GET', 'HEAD'].includes(req.method);
  const upstream = await backendFetch(`${path.join('/')}${url.search}`, {
    method: req.method,
    headers: { 'Content-Type': req.headers.get('content-type') ?? 'application/json' },
    body: hasBody ? await req.arrayBuffer() : undefined
  });
  return new Response(upstream.body, {
    status: upstream.status,
    headers: { 'Content-Type': upstream.headers.get('content-type') ?? 'application/json' }
  });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
