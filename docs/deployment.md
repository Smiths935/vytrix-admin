# Deployment

The back-office runs on Cloudflare Workers through [OpenNext](https://opennext.js.org/cloudflare).

## Cloudflare

- `pnpm cf:preview`: build and run the Worker locally.
- `pnpm cf:deploy`: build and publish it (needs `wrangler login` or `CLOUDFLARE_API_TOKEN`).

Settings are in `wrangler.jsonc` and `open-next.config.ts`. No R2 cache: every page is rendered on demand.

| Variable | When | Purpose |
| --- | --- | --- |
| `API_BASE_URL` | run time (Worker variable) | Public address of vytrix-api, without a trailing slash |
| `NEXT_PUBLIC_FIREBASE_*` | build time | Firebase web configuration (`vytrix_test` or `vytrix`) |
| `NEXT_PUBLIC_SENTRY_*`, `SENTRY_AUTH_TOKEN` | build time | Error tracking; `NEXT_PUBLIC_SENTRY_DISABLED=true` turns it off |

Before the first release:

- The Worker is about 14 MiB uncompressed, far below the [64 MiB limit](https://developers.cloudflare.com/changelog/post/2026-09-04-increased-worker-size-limit/).
- The domain of the back-office must be listed in Firebase, Authentication, Authorized domains.

## Docker

Two production-ready Dockerfiles are included: `Dockerfile` (Node.js) and `Dockerfile.bun` (Bun). Pass `NEXT_PUBLIC_*` variables as `--build-arg` at build time and runtime secrets via `-e` at run time.

Build the image:

```bash
# Node.js
docker build \
  -t shadcn-dashboard .

# OR Bun
docker build -f Dockerfile.bun \
  -t shadcn-dashboard .
```

Run the container:

```bash
docker run -d -p 3000:3000 \
  --restart unless-stopped \
  --name shadcn-dashboard \
  shadcn-dashboard
```
