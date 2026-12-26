# Deployment

The back-office runs on [Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs), built with `pnpm build`.

## Vercel

Settings are in `vercel.json`:

- `regions`: functions run in Frankfurt (`fra1`). Keep it next to vytrix-api: every page calls it.
- `git.deploymentEnabled`: `main` and `dev` are never deployed.

| Branch | Vercel environment | Firebase project |
| --- | --- | --- |
| `staging` | Production | `vytrix` |
| `staging_yvan` | Preview | `vytrix-test` |

In the project settings, set the production branch to `staging`.

| Variable | When | Purpose |
| --- | --- | --- |
| `API_BASE_URL` | run time | Public address of vytrix-api, without a trailing slash |
| `NEXT_PUBLIC_APP_ENV` | build time | `production` for the Production environment only |
| `NEXT_PUBLIC_FIREBASE_*` | build time | Firebase web configuration of the `vytrix` project. Required in production; leave empty in dev and preview, which use `vytrix-test` |
| `NEXT_PUBLIC_SENTRY_*`, `SENTRY_AUTH_TOKEN` | build time | Error tracking; `NEXT_PUBLIC_SENTRY_DISABLED=true` turns it off |

A change to a build time variable needs a new deployment.

Good to know:

- The repository is private: Vercel only deploys a commit whose [author belongs to the team](https://vercel.com/docs/deployments/troubleshoot-project-collaboration).
- A request body is limited to [4.5 MB](https://vercel.com/docs/functions/limitations#request-body-size). Files sent back by vytrix-api are streamed by the `/api/backend` proxy, so that limit does not apply to them.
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

## Two-factor authentication (required for staff)

vytrix-api refuses staff who signed in without a second factor (`STAFF_REQUIRE_2FA`, on by default in production). At their first sign-in, the login page shows a QR code to link an authenticator app, then asks for a new code.

Before the first sign-in, once per Firebase project:

1. Upgrade the project to Firebase Authentication with Identity Platform.
2. Turn on TOTP multi-factor authentication. The Firebase console has no switch for it: use the Admin SDK (`projectConfigManager().updateProjectConfig`) as described in https://firebase.google.com/docs/auth/web/totp-mfa.
3. Add the domain of the back office to the authorized domains, and make sure e-mail/password sign-in is on.

Staff need a verified e-mail address. If it is not verified, the login page asks for the six-digit code that vytrix-api sends by e-mail. "Forgot your password" uses such a code too: Firebase sends no e-mail. vytrix-api therefore needs `FIREBASE_SERVICE_ACCOUNT_JSON` and a working `EMAIL_TRANSPORT`. The texts are edited in the Emails page (`setting.manage`).
