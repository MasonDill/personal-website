# CLAUDE.md

Personal website for Mason Dill. Next.js 15 App Router, deployed to **Cloudflare
Workers** via `@opennextjs/cloudflare`. Serves `dill.digital` and
`www.dill.digital`.

Requires **Node 22+** (wrangler enforces this) and pnpm. `nvm use` picks it up
from `.nvmrc`.

```bash
pnpm dev        # Next dev server
pnpm build      # next build
pnpm start      # serve the production build locally
pnpm preview    # build + run the real Worker locally via workerd
pnpm run deploy # build + deploy to Cloudflare
pnpm lint
```

## Workers constraints — read before adding a dependency

The runtime is a V8 isolate, not Node. Two limits have already caused rewrites
here:

- **No raw TCP sockets.** SMTP cannot complete a handshake, so nodemailer and
  every other SMTP library fails at the transport layer. Mail goes out through
  Resend's HTTP API in `app/api/contact/route.ts`. Do not reintroduce SMTP.
- **No filesystem.** `fs` calls fail at runtime. `app/api/slideshow/route.ts`
  was deleted for calling `fs.readdirSync`. Anything needing to enumerate files
  must do it at build time or use R2.

Prefer libraries that only need `fetch`.

## Environment variables — the sharp edge

**Anything in `.env.local` is compiled into the deployed Worker.** OpenNext
reads `.env*` at build time and emits `.open-next/cloudflare/next-env.mjs`,
which ships inside the bundle. A secret placed there is published, visible in
the dashboard's Worker source, and cannot be rotated without a rebuild.

| File | Contents | Fate |
|---|---|---|
| `.env.local` | `NEXT_PUBLIC_*` only | **bundled into the Worker** |
| `.dev.vars` | runtime secrets, local `wrangler dev` | never bundled |
| `wrangler secret put` | runtime secrets, production | encrypted, injected as bindings |

**`next dev` and `next start` cannot see runtime secrets.** They read `.env*`,
which by design holds none. `/api/projects` and `/api/contact` will fail
locally under `pnpm dev` or `pnpm start` — that is expected, not a bug. Use
`pnpm preview`, which runs the real Worker and loads `.dev.vars`.

`.env.example` documents all of them. Non-secret config
(`CONTACT_FROM_EMAIL`, `CONTACT_TO_EMAIL`) lives in `wrangler.jsonc` under
`vars`.

`NEXT_PUBLIC_*` is build-time and inlined into client JS. Changing the hCaptcha
site key needs a rebuild and redeploy; setting it as a Workers secret does
nothing.

## Secrets in client components

`app/projects/page.tsx` once passed `config/github.json` to Octokit inside a
`'use client'` component, compiling a GitHub PAT into the public bundle. A
default JSON import bundles the **whole file**, not just the key you read — so
never keep a secret in a JSON file that a client component imports.

Anything needing a credential belongs in a route handler under `app/api/`.
After touching this area, verify:

```bash
grep -rl "<secret-value>" .open-next/assets .next/static
```

## Styling

shadcn/ui components depend on the full design-token set. `tailwind.config.ts`
maps every token to a `hsl(var(--x))` CSS variable defined in
`app/globals.css` (light, plus a `prefers-color-scheme: dark` block).

Use tokens, not palette colors: `text-muted-foreground`, not `text-gray-600`.
Hardcoded `gray-*` breaks dark mode. Both were previously undefined no-ops, so
Cards rendered with no background and Buttons with no fill.

Do not set `font-family` on `body` in `globals.css` — it overrides the Inter
font loaded in `app/layout.tsx`.

Lint is deliberately not a build gate (`eslint.ignoreDuringBuilds` in
`next.config.mjs`) so a cosmetic rule cannot take the site down. Run
`pnpm lint` explicitly.

## Prerendered pages need an incremental cache

Statically prerendered HTML is **not** written to `.open-next/assets`. It is
read back through an incremental cache, configured in `open-next.config.ts`
(`staticAssetsIncrementalCache`, since this site has no ISR).

Without it every static route 404s in production while API routes keep working
— and it passes locally, because `wrangler dev` falls back to reading
`.open-next/cache/` off disk. `pnpm deploy` runs `populateCache` to copy those
entries into the uploaded assets.

## DNS

`dill.digital` and `www` are served by Workers **routes** (`wrangler.jsonc`),
not custom domains. Both hostnames serve the same Worker: no redirect, no
separate deployment.

The apex and `www` records are still CNAMEs left over from a since-deleted
`cloudflared` tunnel. They are harmless because the routes match `/*` and
intercept before any origin lookup, but they are dangling. Attaching proper
custom domains requires deleting those records first; Cloudflare otherwise
rejects it with error `100117`.

## Verifying changes

Several bugs here were invisible locally and only appeared once deployed. Two
traps worth knowing:

- **The dev server's CSS URL is a stub.** `/_next/static/css/app/layout.css`
  returns ~1 byte in dev because Next injects styles via JS. You cannot check
  styling by fetching it. Use `pnpm build && pnpm start`, which serves a real
  stylesheet, or `pnpm preview` for the actual Worker runtime.
- **After deploying, test the deployed URL**, not localhost. The prerender-404
  and bundled-secrets bugs both passed every local check.
- **Deploy with `pnpm run deploy`, never `pnpm deploy`.** The latter is a
  built-in pnpm command and does not run the script. And never call
  `opennextjs-cloudflare deploy` on its own: it does not build, it ships
  whatever is already in `.open-next`. `pnpm build` only refreshes `.next`, so
  deploying that way silently publishes a stale bundle. After deploying,
  confirm a string you just changed is actually present at the deployed URL.

## Versions

`@opennextjs/cloudflare` requires `next >=15.5.21 <16`. Next 14 support was
dropped at adapter 1.16.0, so the framework and adapter versions move together.

## Writing copy

Site prose is the owner's voice, not marketing copy. Prior feedback, worth
honoring:

- No keyword lists. "Instrument racks, test fixtures, device drivers" reads as
  resume filler.
- Plain declarative sentences. Avoid a punchline at the end of every paragraph,
  rule-of-three lists, sentence fragments for effect, and heavy em-dash use —
  these read as AI-generated.
- Write like an engineer, not a blogger.
- The paragraph on mastering skills, lifelong learning, and passion surpassing
  talent is the owner's own writing. Leave it alone.
