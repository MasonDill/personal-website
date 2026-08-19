# personal-website

Professional website for Mason Dill — self-hosted from a MacBook and exposed via Cloudflare Tunnel.

## Why a tunnel

The host runs on T-Mobile Home Internet, which is behind CGNAT: there is no routable
public IP and no port forwarding. Inbound connections are impossible. Instead,
`cloudflared` holds an **outbound** connection to Cloudflare's edge, and Cloudflare
proxies traffic back down it.

```
visitor --> Cloudflare edge (TLS terminates here) --> tunnel --> 127.0.0.1:3000
```

Next.js binds to loopback only, so nothing is reachable on the LAN or the WAN
except through the tunnel.

## Setup

Requires Node 20 (see `.nvmrc`) and pnpm.

```bash
nvm use
pnpm install
```

Copy each config template and fill in real values. `config/` is gitignored apart
from the `*.example.json` templates, so secrets never get committed.

```bash
for f in config/*.example.json; do cp "$f" "${f/.example/}"; done
```

| File | Contains |
|---|---|
| `config/email.json` | SMTP credentials for the contact form |
| `config/captcha.json` | hCaptcha **site** key (public; ships to the browser) |
| `config/captcha-secret.json` | hCaptcha **secret** key (server-only — never put this in `captcha.json`) |
| `config/github.json` | GitHub PAT, `public_repo` scope |

> The site and secret keys live in separate files on purpose. `app/contact/page.tsx`
> is a client component that default-imports `captcha.json`, which bundles the whole
> file into the browser payload. A secret in that file would be published.

## Running

```bash
pnpm build
pnpm start          # foreground, port 3000
```

Linting is deliberately not a build gate (`eslint.ignoreDuringBuilds` in
`next.config.mjs`) so a cosmetic rule can't take the site down. Run it directly:

```bash
pnpm lint
```

## Services

Two LaunchAgents keep the site up and restart it on failure or reboot-then-login.

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/digital.dill.website.plist
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.cloudflare.cloudflared.plist
```

Common operations:

```bash
launchctl print gui/$(id -u)/digital.dill.website   # status
launchctl kickstart -k gui/$(id -u)/digital.dill.website   # restart after a rebuild
launchctl bootout gui/$(id -u)/digital.dill.website        # stop
```

Logs are in `~/Library/Logs/personal-website/`.

## Deploying a change

```bash
git pull && pnpm install && pnpm build
launchctl kickstart -k gui/$(id -u)/digital.dill.website
```

## Caveats

These are LaunchAgents, not daemons — they start on **login**, not at boot. After a
reboot the site stays down until someone logs in. Sleep is disabled on AC power, but
closing the lid still sleeps the machine unless an external display is attached.
