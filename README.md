# personal-website

Professional website for Mason Dill. Next.js 15 (App Router) deployed to
Cloudflare Workers via [OpenNext](https://opennext.js.org/cloudflare).

## Requirements

Node 22+ (see `.nvmrc`; wrangler requires it) and pnpm.

```bash
nvm use
pnpm install
```

## Configuration

All configuration is environment variables. Nothing sensitive lives in the repo.
Copy the template and fill it in:

```bash
cp .env.example .env.local && cp .env.local .dev.vars
```

| Variable | Where it's used | Notes |
|---|---|---|
| `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` | contact form widget | Public. Inlined into the client bundle at **build** time. |
| `HCAPTCHA_SECRET_KEY` | `/api/contact` | Secret. Verifies tokens against hCaptcha siteverify. |
| `RESEND_API_KEY` | `/api/contact` | Secret. |
| `GITHUB_TOKEN` | `/api/projects` | Secret. Needs `public_repo` scope only. |
| `ANTHROPIC_API_KEY` | `/api/quote-riff` | Secret. Powers the "Claude's take" button. |
| `CONTACT_FROM_EMAIL` | `/api/contact` | Not secret; set in `wrangler.jsonc`. Must be a Resend-verified sender. |
| `CONTACT_TO_EMAIL` | `/api/contact` | Not secret; set in `wrangler.jsonc`. |

**`.env.local` is build-time and gets compiled into the deployed Worker.** Put
nothing secret in it — only `NEXT_PUBLIC_*`. OpenNext writes every value it
finds there into `.open-next/cloudflare/next-env.mjs`, which ships with the
bundle.

Runtime secrets belong in `.dev.vars` (local `wrangler dev` only, never bundled)
and as Workers secrets in production. Both files are gitignored.

In production the three secrets are Workers secrets, set once:

```bash
pnpm exec wrangler secret put RESEND_API_KEY
pnpm exec wrangler secret put HCAPTCHA_SECRET_KEY
pnpm exec wrangler secret put GITHUB_TOKEN
```

> `NEXT_PUBLIC_*` is build-time, not runtime. Changing the site key requires a
> rebuild and redeploy — setting it as a Workers secret does nothing.

## Development

```bash
pnpm dev        # Next dev server, http://localhost:3000
pnpm preview    # build + run the actual Worker locally via workerd
pnpm lint
```

`pnpm preview` is the one that matters before deploying. It runs the real
Workers runtime, so it catches anything that works in Node but not on Workers,
and it is the only local command that loads runtime secrets (from `.dev.vars`).

`pnpm dev` and `pnpm start` read `.env*`, which holds no secrets by design, so
`/api/projects` and `/api/contact` fail under them. That is expected.

## Deploying

```bash
pnpm run deploy   # opennextjs-cloudflare build && deploy
```

Both `dill.digital` and `www.dill.digital` serve this same Worker via the
routes in `wrangler.jsonc`. They are not decoupled -- no redirect, identical
content on each.

### Known wart: the DNS records

The apex and `www` records are still CNAMEs left over from the old cloudflared
tunnel, which no longer exists. They are harmless because the Worker routes
match `/*` and intercept at the edge before any origin lookup, but they are
dangling.

The tidy fix is to delete both records in the Cloudflare dashboard and switch
`wrangler.jsonc` from `routes` to custom domains:

```jsonc
"routes": [
  { "pattern": "dill.digital", "custom_domain": true },
  { "pattern": "www.dill.digital", "custom_domain": true }
]
```

Wrangler then manages the DNS itself. This cannot be done from the CLI while
the old records exist -- Cloudflare rejects it with error 100117.

## Workers constraints

Two things bit this project and will bite again:

- **No raw TCP sockets**, so SMTP is impossible. Mail goes out over Resend's
  HTTP API. Do not reintroduce nodemailer or any SMTP library.
- **No filesystem.** `fs` calls fail at runtime. Anything that needs to
  enumerate files must do it at build time or use R2.

## Architecture notes

- `/api/projects` proxies the GitHub API server-side. The token must never move
  into a client component — doing so compiles it into the public JS bundle.
- `/api/contact` verifies the hCaptcha token **before** sending mail. Without
  that check the endpoint is an open mail relay.
