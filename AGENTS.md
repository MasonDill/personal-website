# CLAUDE.md

Personal website for Mason Dill. Next.js 16 App Router, deployed to **Cloudflare
Workers** via `@opennextjs/cloudflare`. Serves `masondill.com`,
`www.masondill.com`, `dill.digital` and `www.dill.digital`.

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

## Local-first release workflow

Implement, verify, and show features and fixes on localhost by default. Keep
the development or preview server running long enough for Mason to inspect the
result, and report the local URL. Do not commit, push, or deploy changes to
production unless Mason explicitly asks for that release action. Approval to
implement a change is not approval to publish it, even when earlier changes in
the same conversation were deployed.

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

Lint is deliberately not a build gate so a cosmetic rule cannot take the site
down. Next 16 no longer lints during `next build` at all, and `next lint` is
gone: `pnpm lint` runs the ESLint CLI against the flat config in
`eslint.config.mjs`. Run it explicitly. The React Compiler rules that arrived
with `eslint-config-next@16` flag the setState-in-effect calls that read
`localStorage` after mount; those are deliberate (see the era and
`projects-view` notes) and were left failing rather than rewritten.

## Favicon

Ship **both** `app/icon.svg` and `app/favicon.ico`. The SVG alone is not
enough: browsers request `/favicon.ico` implicitly regardless of the `<link>`
tag, and Safari has never reliably rendered SVG favicons, so an SVG-only setup
leaves those clients following a 404.

The `.ico` is generated from the SVG (`qlmanage -t` to rasterize, `sips` to
resize, then assembled as a multi-size PNG-in-ICO). Note `sharp` is present in
`node_modules` but unusable — pnpm skipped its build scripts.

Favicons cache extremely aggressively. After changing one, expect to still see
the old icon; hitting `/favicon.ico` directly and reloading clears it. Verify
with `curl`, not by eye.

## Prerendered pages need an incremental cache

Statically prerendered HTML is **not** written to `.open-next/assets`. It is
read back through an incremental cache, configured in `open-next.config.ts`
(`staticAssetsIncrementalCache`, since this site has no ISR).

Without it every static route 404s in production while API routes keep working
— and it passes locally, because `wrangler dev` falls back to reading
`.open-next/cache/` off disk. `pnpm deploy` runs `populateCache` to copy those
entries into the uploaded assets.

## The "Scry for wisdom" feature

`/api/quote-riff` streams a one-line comic remark about the home page's
rotating quote, generated by the model named in `lib/riff.ts` (currently
`claude-haiku-4-5`). That constant is shared with the attribution line rendered
under the remark (styled like the quote's own attribution), so the label cannot
drift from what actually generated the text.

The route makes **two** model calls on a cache miss. The first picks a comic
voice for that quote from a fixed roster — `oracle`, `antiquarian`, `satirist`,
`pedant`, `sage` — returned as a structured-output enum, so an unexpected
string cannot reach the second call. The second writes the remark with that
voice's instructions spliced into the system prompt. A failed pick falls back
to `sage` rather than failing the request, and the chosen voice comes back on
the `x-riff-voice` response header (miss path only — a cache hit no longer
knows which voice wrote it).

One voice for every quote made the remarks sound alike no matter how the prompt
was tuned; a roster gives the model something to grip that is specific to the
quote in front of it.

**The riff call is not told who said the quote.** Only the voice picker sees
the attribution, where an ancient source is a real signal for which voice fits.
The ban on provenance commentary used to be a prompt rule the model broke every
so often; withholding the name makes it structural.

The home page's button label is drawn at random from `SCRY_LABELS` in
`lib/riff.ts` ("Scry for wisdom", "Consult the oracle", "Cast the bones", …),
re-rolled whenever the quote changes. Arrows either side of the quote step
through `public/quotes.json`; stepping clears any remark already on screen,
since it belonged to the previous quote.

Each quote generates **once** into the `QUOTE_RIFFS` KV namespace; every later
click is served from KV with no model call. Ordinary browsing therefore costs
~32 generations in total, however much traffic the page gets.

**`?regenerate=1` is the exception, and it is the thing to watch.** The "Ask
again" control under a remark re-runs the model on demand so a visitor can see
the joke being written rather than assume the site ships a fixed list. That
path deliberately skips the cache, so spend is no longer capped by the number
of quotes — it is capped only by `RIFF_LIMITER` (5/min per IP), which is a
per-IP limit and not a budget. Anyone determined can hold a tab open and spend
5 generations a minute indefinitely, and a modest number of visitors doing it
casually costs more than the entire rest of the feature.

Haiku keeps the blast radius small (a remark is a couple of hundred tokens),
but if this ever shows up on the bill, the levers in order of bluntness are:
lower the `RIFF_LIMITER` rate in `wrangler.jsonc`, cap regenerations per
session client-side, or drop the control. Nothing about the cached path needs
to change.

A regeneration is **not** written back to KV. The cached remark stays
canonical, so a visitor rolling the dice cannot pin a worse joke for everyone
after them, and each quote still only ever costs one generation of its own.

### Rules that are load-bearing

- **Bump the cache prefix on every prompt change.** The key is
  `riff:v<N>:<sha256 of quote+source>`. Change either prompt — the voice
  roster counts — without bumping `<N>` and every visitor keeps reading
  remarks written under the old prompt, indefinitely. This has bitten during
  development more than once.
- **Markdown is stripped, not prompted away.** Roughly one generation in ten
  reaches for backticks or asterisks whatever the prompt says, so `sanitize()`
  removes them before the text is streamed to KV. Do not delete it in favour
  of another prompt rule; that was tried and it does not hold.
- **The key hashes content, not the array index.** An earlier version keyed by
  index; deleting one quote shifted every later index and silently attached
  cached remarks to the wrong quotes. Do not "simplify" this back.
- **Only cache a clean completion.** The route checks
  `stop_reason === 'end_turn'` before writing to KV, so a truncated or refused
  reply is not pinned to that quote forever.
- **An empty stream means failure.** A stream that errors mid-flight still
  closes cleanly, so the client treats an empty body as an error. Without it
  the UI sits on "Thinking..." whenever the API call fails.

### Two things that look like bugs and are not

- **KV is eventually consistent.** A write can take up to ~60 seconds to
  become readable, and reads in a colo that has not caught up return a miss.
  Requesting the same quote twice in quick succession against production
  therefore shows `x-riff-cache: miss` both times, which looks exactly like a
  broken cache. It is not — wait a minute and re-request before investigating.
  Local `wrangler dev` uses a local KV store with no propagation delay, so this
  only ever appears in production.
- **The model does not obey the prompt every time.** At `temperature: 1`,
  roughly one generation in six ignores a rule outright — usually the ban on
  attribution commentary. Because the first clean completion is cached, a
  violating remark becomes that quote's permanent answer. If you spot one on
  the live site, bump the cache prefix and redeploy to regenerate everything;
  there is no way to invalidate a single entry through the app.

### Tuning the prompt

Do not iterate by editing `riffSystem`/`SELECT_SYSTEM` and rebuilding the Worker — that is a
minute per attempt. Write the candidate prompt to a file and run it directly
against the API over a sample of the real quotes (a throwaway script using the
installed SDK and the key from `.dev.vars` is enough). Seconds per iteration,
and you can hold out quotes to check the prompt generalises rather than fits
the sample.

This prompt has swung between several failure modes across revisions:

- Guard too hard against bad jokes and it retreats into safe provenance trivia
  ("this is often misattributed"), which is not a joke.
- Leave the opening unconstrained and it latches onto one construction for
  every quote — "This explains why...", "This assumes..." — which reads worse
  than any individual remark.
- **Each voice collapses the same way, one level down.** Left unconstrained,
  `oracle` opened "You will spend..." on four generations out of four (two of
  them near-identical), and `pedant` opened "So..." or "Then..." on most of
  its. Every voice's instructions therefore name the construction it is not
  allowed to reuse. Adding a voice means finding its collapse before shipping
  it.
- **The model echoes the wording of its own instructions.** A satirist prompt
  that said "name the gap" produced remarks literally beginning "The gap
  between this and practice...". Describe the shape you want without handing
  it a phrase to borrow.

Run over the whole 32-quote corpus before shipping a change, not a sample —
mode collapse is invisible in five remarks and obvious in thirty, and thirty
generations cost cents. Prompt length is what tuning costs here: the remarks
got sharply shorter and funnier when the length rule was made the first and
most emphatic one, and the sample sizes above are small, so treat any single
comparison as weak evidence.

## DNS

`masondill.com` and `www.masondill.com` are Workers **custom domains**
(`custom_domain: true` in `wrangler.jsonc`), so Cloudflare owns their DNS
records and certificates. They attached cleanly on the first deploy.

`dill.digital` and `www` are served by Workers **routes** (`wrangler.jsonc`),
not custom domains. Both hostnames serve the same Worker: no redirect, no
separate deployment.

The apex and `www` records are still CNAMEs left over from a since-deleted
`cloudflared` tunnel. They are harmless because the routes match `/*` and
intercept before any origin lookup, but they are dangling. Attaching proper
custom domains requires deleting those records first; Cloudflare otherwise
rejects it with error `100117`.

## The home page fits one screen

The landing page is tuned so that everything -- hero, quote, footer -- is
visible on a phone without scrolling, including the worst case: the longest
quote in `public/quotes.json` plus an expanded remark. That is why the spacing
there is littered with `[@media(max-height:700px)]` variants; they are not
decoration, they are the budget.

Two things that eat the budget and must be paid for elsewhere: anything that
narrows the quote column (the prev/next arrows did), and anything that adds a
line. After changing that page, re-measure rather than eyeballing it -- drive a
headless browser at 360x640, 375x667 and 390x844, set the longest quote and a
two-line remark, and check `document.documentElement.scrollHeight` still equals
`window.innerHeight`.

The hero region is `flex-1` and centres itself in whatever the quote block
leaves. That is deliberate and load-bearing: when the reply opens, the quote
grows, the hero region shrinks by exactly as much, and the headline rises. The
page accommodates the generated text without getting taller. Pinning the hero
with a fixed margin instead brings back both the top-heavy phone layout and the
scrolling.

The reply opens by transitioning a grid row from `0fr` to `1fr`, not by
mounting the figure. Height is not a transitionable length, so mounting it
makes the headline jump instead of rise.

### The rotating "passionate about" word

Four separate fixes hold that one line together. Undoing any of them brings
back a specific bug:

- **It has its own line below `md`.** Inline, the long entries wrapped and the
  short ones did not, so the page below jumped 28px every three seconds. Keep
  its height fixed.
- **The hero block is `w-full`.** As a flex item it would otherwise be
  shrink-to-fit, so its width would track the widest line inside it -- the
  rotating word -- and every change of word would resize the block and
  re-centre it, sliding the headline around.
- **The reel's width is measured and set in pixels**, then transitioned, so the
  line re-centres smoothly rather than snapping. An element sized by its
  content cannot transition its width at all.
- **The sizer that width is measured from is `inline-block`.** As a block it
  takes its parent's width, and `scrollWidth` only exceeds that on overflow --
  so a longer word measured correctly and a shorter one reported the box's
  current width, and the reel could only ever grow.

The spin is one animation, not a scroll followed by a settle: the rows travel,
carry past the row they are aiming for, and are pulled back through it twice,
with squash and stretch on the same clock. `SPIN_MS` in `app/page.tsx` must
match the duration on `.reel-spin` in `globals.css`, because the reel is
collapsed back to a single row when it elapses and trimming early cuts the
animation off mid-flight.

**Each era changes the word its own way, and Glass turns a pane.** 1969 does
not travel: the line collapses to a scanline, is cut while it is too thin to
read, and blooms back. 1994 drops a combo box open and steps a highlight down
it. Graphite throws a drum. Glass inherited that drum wholesale, which put
Modern's scroll in the one era whose whole language is panes of glass at
angles in space; it now rotates a single pane about its own horizontal axis,
brightening as it goes edge-on and coming back with the next word on it.

Three things about it follow from that and are load-bearing:

- **`REEL_ROWS.parallax` is 1**, like 1969's. There is no travel, so there is
  one outgoing word and one incoming one and nothing to scroll past.
- **The word is swapped at exactly 50%, where the pane is edge-on**, by a
  hard step in `reel-swap` -- the same trick as 1969's `reel-cut`. Move the
  step off the edge-on frame and you can read the change happening.
- **The rotation carries its own `perspective()` in the transform.** The
  `perspective` on `.era-page` cannot reach it: that property only applies to
  an element's direct children, and the reel is many levels down. Without it
  `rotateX` is just a vertical squash, which is 1969's move, not this one.

## The site is dated

Every page renders in one of four eras -- 1969 Unix, 1994 Windows, today's
macOS, and a spatial Parallax treatment -- chosen by a switch that lives in the site header at every width. A
phone renders that same instance as a labelled stepper; from `md` upward it is
a range input with adjacent step buttons. The era is held by `EraProvider` in
`components/era-provider.tsx`, mounted in `app/layout.tsx` so that it wraps the
nav and the footer as well as the page: it is the site that is dated, not one
route.

The site opens in Phosphor. That is deliberate: it is the most distinctive
first impression and the version the site should be remembered by. A choice is
remembered in `localStorage` under `site-era`, so visitors who prefer Plastic,
Modern, or Parallax keep it. The key was renamed from `about-era` when the switch stopped
being the about page's, and the old key is deliberately not read.

There was an opening animation that walked through the eras and it was removed:
without knowing what it is, it reads as the page glitching.

Mobile menu links must carry `site-nav-link` and active links `is-active`,
because the Plastic contrast rules target those hooks rather than Tailwind's muted
text utilities.

`components/era-chrome.tsx` holds the pieces every page builds from -- `Head`
for a panel's title bar, `CommandLine` for the command that opens a page.
`CommandLine` resolves the era itself rather than taking it as a prop, because
`/photos` exports `metadata` and so has to stay a server component.

### Parallax is a rendering system, not a second site

Parallax carries both `era-modern` and `era-parallax`, so it inherits the
complete Modern layout and component semantics before adding spatial paint.
`components/parallax-world.tsx` owns the fixed canvas and pointer physics; it
must not put animation-frame data in React state. The canvas caps device pixel
ratio at 1.5 and bounds stalk, rain and chaff counts by viewport width.

**The horizon is a straight line across the top of the page and the crop fills
everything under it.** There used to be a hill: a curve wandering between 58%
and 87% of the viewport, with the grass planted in a flat band from 64% down.
Up to 111px of it stood in mid-air, and because the curve was normalised to the
viewport its pixel shape changed with every aspect ratio, so the two could
never have been brought into register at all sizes at once. A straight horizon
removes the problem by construction: there is no shape left to keep the crop
aligned with.

**`--horizon` is declared once, in CSS, and read from there.** The sky gradient
has to break at exactly the row the stalks are planted from, so
`parallax-world.tsx` reads `--horizon` off `.era-parallax` through
`getComputedStyle` rather than keeping its own copy. Two copies of that number
would drift, and the drift is what the hill was.

**The scenery is not on the canvas and must not go back onto it.** Sky, horizon
haze and ground are one CSS ramp on `.parallax-world`. It only changes when the
viewport does, and repainting it cost two full-viewport gradient fills every
frame.

**A stalk is a stalk and an ear, and the crop is drawn in six depth bands.**
Everything about a band follows from its depth -- scale, line widths, both
tints, and how many stalks it holds -- so it is worked out once rather than per
frame. Each stalk used to set its own `strokeStyle` and `lineWidth` and take
its own `beginPath`/`stroke`; a band is one of each, twice. The ear is drawn
with a round cap: a short thick stroke with a butt cap is a brick, and the
first pass of this looked like a field of lit matchsticks. Rain is one path and
chaff is four opacity buckets. Chaff is a stroked segment rather than a rotated
`fillRect` because a stroke can join a batch and a transform cannot. Distance
falloffs compare squared distances and only take a square root inside the
radius.

**Cost is very close to linear in stalks -- about 4.6us each -- and density is
the only lever that matters.** Straightening the stalks was measured and saves
nothing (4.15ms against 4.32ms at 900 stalks): the cost is the stroke, not the
curve on it, so the curve is free and worth keeping. Simplifying the far bands
saves about a fifth but takes the ears off most of the field, which is what
makes it grain rather than grass. The count is capped at 700, weighted towards
the bands you can actually see; measured over frames at 1440x900 with the
rasteriser flushed each frame, the whole scene is **about 3ms, against 10.5ms
for the hill-and-grass version it replaced**. If it ever needs to be cheaper,
lower the count -- do not start unpicking the marks.

**There is no blower without a pointer that hovers.** A finger only exists on
the glass while it is doing something else, so on a phone the wind gusted at
whatever the last tap was and the whole page tilted to it. Where
`(hover: hover) and (pointer: fine)` does not match, the pointer listener is
never attached, the blower is parked far off the field -- otherwise the crop is
permanently parted down the middle by a finger that is not there -- and the
flare is hidden in CSS. The field keeps its own wave, which is the half that
was always doing the work. It is a capability question, not a width one: a
small window on a laptop still has a mouse.

**Pointer moves are flushed once a frame, not once an event.** Writing
`--parallax-x/y` invalidates style for every decorated object on the page, and
a high-rate mouse fires several moves per frame. The draw loop is the flush;
reduced motion, which has no loop, schedules a one-shot frame. The
`MutationObserver` that decorates late-arriving repositories is coalesced the
same way -- a streaming reply to the home page's quote mutates the DOM on every
token, and each one was re-querying the whole document.

**Resize does not rebuild the field.** A phone hides its URL bar as you scroll,
which fires resize; regenerating the crop there made the whole field jump
mid-scroll. A stalk is held in field coordinates -- across, depth, and a length
as a fraction of the field's height -- so a resize costs it nothing at all;
rain and chaff are in pixels and are carried across in proportion. Only the
counts are refitted.

**The wind is one wave crossing the field, not each stalk on its own phase.**
Incoherent sway reads as a twitching lawn; a wave with a spatial period reads
as wind, and the ears are what carries it, which is most of the reason the crop
has ears. The wave is raked in depth so it reaches the near rows fractionally
after the far ones -- without that the whole field leans at once, like a
curtain. Everything a stalk does is scaled by its band, so a far stalk barely
moves, which is what distance does to motion and it comes free.

The last five pointer positions form the blower vector. Nearby
stalks bend with that vector, while chaff combines it with a cheap curl
field so its paths suggest vortices without running a fluid simulation.

The DOM half uses `--parallax-x` / `--parallax-y` for reflections and shallow
depth. Leaf surfaces are draggable only when a gesture does not begin on an
interactive control; parent panels containing repositories or biography
fragments are excluded so nested transforms never fight. Objects keep their
layout position, move by a visual transform, carry pointer velocity into
squash/skew on release, then spring home with inertia. **Nothing squashes
while it is held.** Position tracks the pointer exactly under a hand;
distortion belongs to the two moments the object is moving under its own steam,
arriving and springing back after a throw, and a card that deforms while you
are holding it reads as the drag lagging. The velocity is still accumulated
during the drag, because the release needs it. The quote is not draggable because
it owns an existing horizontal swipe gesture. Route changes rerun decoration,
and a `MutationObserver` decorates repositories that arrive from the API after
mount. Reduced-motion mode draws one static canvas frame, removes the
entrance/depth motion and hides the moving flare. `visibilitychange` cancels
the canvas loop while the tab is hidden and restarts it with a fresh clock, so
background tabs neither burn frames nor return with a giant physics delta.

Parallax's `/about` page deliberately has no shell or desktop-window analogue.
Its title bars, prompt lines and prompt typer are chrome and are hidden in that
era. The biography paragraphs share one glass card; the portrait/profile,
Projects and Contact remain separate cards. “About Me is one box” refers to
that biography, never the entire route—a page-sized draggable surface is both
visually blunt and hostile to scrolling. Do not restore Modern's terminal
styling through the inherited `era-modern` class. Text selection is disabled
across Parallax so dragging never creates accidental blue highlights.

Dragging a Parallax panel, biography fragment or repository at least 48px and
dropping it near a sibling changes CSS `order`; never move React-owned DOM
nodes. The drop uses FLIP animation on the independent `translate` property so
it does not overwrite the object's live parallax transform. Items never cross
parents. A shorter movement remains a tactile drag that springs back without
changing the order, and each object's spring owns its own animation-frame ID.

Mouse and pen drags use `touch-action: none`, and the active pointermove handler
is non-passive and prevents the browser default. Touch keeps native `pan-y` and
does not start object dragging: most phone pages are made almost entirely of
cards, so claiming one-finger movement would make them impossible to scroll.
Cancellation still clears drag transforms and state defensively.

Parallax projects are a responsive grid, and every repository is its own glass
card. The more-specific `.era-parallax .page-projects .repo` rules must beat
the inherited Modern list-row treatment; do not collapse them back into the
outer Projects panel.

**`.era-modern .page ...` outspecifies every Parallax glass rule, and the half
that survives is the expensive half.** Parallax's surfaces are written at two
classes (`.era-parallax .panel`); Modern's `.page` resets are written at three
(`.era-modern .page .panel`), and Parallax inherits `era-modern`, so on
/projects, /contact and /photos the background, border, radius and shadow were
stripped while the `backdrop-filter` stayed. What was left was a hard-edged,
square, borderless rectangle of blurred landscape behind the content of three
pages, and opaque black boxes where the form fields should have been glass.
Anything Parallax wants to say about a `.page` has to be said at three classes
too. The container on those pages is deliberately *not* a card -- the objects
there are the repository cards -- so what the rule does is finish taking the
surface off, not put it back.

**`.era-parallax .era-page` must be positioned.** The world is fixed and
therefore paints in the positioned pass, so static page content paints
underneath the sky. `z-index: 1` alone was a no-op on a static element, and the
pages only looked right because every card happened to carry a
`backdrop-filter`, which makes a stacking context by accident. Take the filter
off one -- which the rule above does -- and its text sinks into the landscape.

**Nothing in Parallax may set `touch-action: none`.** A touch pointer never
starts an object drag (the handler returns early), so it buys nothing and costs
the page its scroll. It was `none` on every `.parallax-object` with `pan-y`
restored only under `pointer: coarse` and only for draggables, which left the
quote unscrollable on a phone -- it is an object but not draggable -- and every
card unscrollable on a touchscreen laptop, whose primary pointer is fine.

**A `.page .panel` is not decorated.** It has no surface, so dragging it is
dragging nothing. It also used to be decorated only because the decoration ran
before `/api/projects` answered: the filter excluded panels containing a
`.repo`, there were none yet, and the class stayed on for good afterwards --
so the whole of /projects could be dragged by its background.

**The highlight on /about needs a background, not a glow.** Every other era
gives `.mark` one and either inverts the text or lifts it off the fill.
Parallax had only a glow, on text that was already white on a dark card, so it
did not read as marked at all. It is a lit pane rather than a printed one, but
it is still a pane. No ring: an inset ring closes on both fragments when the
highlight wraps a line, so it reads as two chips rather than one stroke.

**The home page's two Parallax surfaces lose their box below the height
gate.** That page is budgeted to one screen and the budget is measured in
lines; the hero card and the quote card were spending 136px of it, four sides
of padding each plus a wrapped line, because horizontal padding narrows the
quote column. The worst case -- longest quote, reply open -- overflowed by 90px
at 360x640 and 120px at 320x690. Halving the padding was measured and is not
enough; only dropping padding and border fits. The glass paint stays, so the
era still reads.

Modern's page rhythm is consolidated in the
`.era-modern:not(.era-parallax)` block near the Parallax rules: responsive
outer padding, About panel gaps and insets, page-heading spacing, Contact
columns and repository rows. The exclusion is load-bearing because Parallax
inherits `era-modern`; an unqualified polish rule silently changes both themes.
The home page is deliberately not targeted because its one-screen geometry has
its own measured spacing budget.

The switch is one `<input type="range">` in every era -- the arrows either side
step it, they are not a second control -- drawn as the thing that era gave you
to drag: a dashed rule with the block cursor sitting on it in 1969, a scrollbar
with a dithered trough, a bevelled thumb and arrow buttons in 1994, a track and
a round knob today. It is labelled with the shell (`sh`, `COMMAND.COM`, `zsh`)
rather than the operating system, because the shell is what prints the prompt
above it. The years that used to label the ends are gone; the chrome dates
itself.

The markup never changes between eras, only which class sits on the root, so a
paragraph cannot say something in one era it does not say in another. The three
window buttons are the clearest case: chrome in 1994, traffic lights today,
absent in 1969. `lib/era.ts` holds everything that differs -- prompt, the
command that opens each page, the extension a script would carry, labels.

That rule is what shapes the pages rather than the styling. `/projects`
renders one set of elements per repository and lays them out three ways: a
line in a directory listing in 1969, a row in an Explorer details view in
1994, an entry in a GitHub-shaped list today. `/contact` renders one form
whose fields are a ruled line, an inset box or a bordered control. If a change
means adding an element that only one era shows, check first that it is chrome
and not something the other eras would then be failing to say.

Each era gets the furniture it actually had, all of it in every era's markup
and drawn by one: `.win-menu`, `.win-toolbar`, `.win-status`, `.repo-head` and
the folder glyph are 1994's; `.page-title` is today's; `.meter` is 1969's. The
`.page` class marks the three pages that change shape between eras --
`/about` deliberately does not carry it, because its panels and console are
the thing the whole conceit is built on.

**A directory listing is a wide-screen shape, and so is a details view.**
Below `md` 1969's listing and 1994's *details* view lay a repository out the
newest era's way -- name, description, then a line of facts -- while keeping
their own palette, window and prompt. 1969's mode column ate a third of a
390px screen and its entries wrapped into ragged blocks of wildly different
heights (46, 26, 96, 142, 94, 214 for six consecutive rows); 1994's seven
columns are the same problem wearing different chrome. **The icon grid is not
touched**: a grid of small tiles is already a phone shape, so it and its
toolbar stay. All of it is inside a `max-width: 767px` block, so both desktop
layouts are untouched.

**macOS puts its window buttons at the leading edge.** 1994's go on the right;
today's go on the left. Same three spans in the same order in the markup --
only `order` and the head's `justify-content` differ.

**`flex-basis` sets an item's main size, so it overrides `width`.** The folder
in the icon view is a drawn box with a width; giving it `flex: 1 0 100%` to put
it on a line of its own stretched it across the whole tile instead -- 143px
wide where it should have been 32. Only the name asks for a full row now; the
icon is `flex: 0 0 auto` and ends up alone anyway, because the name after it
wraps, with auto margins centring it. Worth remembering the shape of this bug:
it was introduced by a change to a *different* part of the same view (adding
the star and fork counts) and shipped because that view was not re-checked
afterwards.

**Size and Modified in the 1994 details view are real fields** carried through
from the GitHub API (`size`, `updated_at`), not decoration. A column wanting a
value the API does not return is a reason to drop the column, not invent one.

**1994's desktop is teal `#0b7576`.** It is the background beneath the beige
windows on every page, with a 6px checker at 18% shadow over it so the era's
screen-door dither survives high-density displays. The quote uses `#d8f0f0`
against it; no wallpaper layer or text shadow is needed.

**1994's home page is a desktop with a window standing on it.** The hero was
the only thing in that era not in a window -- every other page is one -- which
is exactly why it read as bare teal. The window and the desktop shortcuts are
drawn only at `min-width: 768px` and `min-height: 700px`, the same gate the
quote uses to lift itself out of the flow, because a title bar and a frame are
height a phone does not have.

**1994's rotating passion is always a combo box.** The resting `.reel` has a
white inset field and a separate arrow well; opening the list is an animation
of an already-recognisable control, not bare coloured text suddenly acquiring
a border. Its horizontal padding is outside the measured `--w` content width,
which requires `box-sizing: content-box`; leaving the global border-box model
in place makes the padding and arrow well steal width from the selected text.
The open list uses the field's resulting width without another padding
allowance. The field is a fixed width measured from the widest passion in the
live Plastic font, and the open list shares it. Do not size it from the current or
incoming selection: a Windows combo box does not change geometry when its
value changes, and a longer open option otherwise appears to swallow the arrow
well. `retro-reel-sizer` renders every option invisibly for this measurement;
`ch` is not a substitute because the font is proportional. **It has to be a
zero-sized box that clips its own children**, in every era: absolute
positioning takes it out of flow but an absolutely positioned box still
contributes to its containing block's scrollable overflow, and this one is a
600px stack. It was adding ~150px of empty scroll below the footer on every
page in every era -- invisible against Modern's flat background, obvious in
Parallax, where the landscape is fixed and fills the band, so the footer reads
as floating in the middle of the page. `offsetWidth` on a `max-content` child
is decided by the child's own content, so neither the zero width nor the
clipping changes what is measured. The arrow well is
hidden while `.reel-land` holds the expanded list; leaving the pseudo-element
visible paints it over the options because pseudo-elements sit above the reel's
child content.

**The quote is out of flow at that gate, so the hero region does not know it is
there.** That was harmless while the hero was three lines of text. A window is
tall enough to reach it, and the reply grows the quote *upward* from its pinned
position, so they collided at 768x720 and 1280x760 while both looked fine at
1440x900. `.era-retro .home-main` reserves the band the quote uses. Anything
that makes the 1994 hero taller has to be re-measured against it, with the
reply open, at several heights -- not just a large window.

**1969's home page has a trace running behind it** on a graticule -- the era's
other half, since everything else in it is a machine that prints characters and
this is the one that draws a voltage. It is absolutely positioned behind the
content and costs the one-screen budget nothing. `main` carries `isolate` so
the trace's negative z-index stays inside it rather than sinking behind the
era's own background.

**The trace's loop arithmetic is load-bearing.** The path spans 200 units, the
viewBox spans the same 200, and the element is 200% wide, so one 20-unit period
is exactly 10% of the element -- which is what the keyframe slides. With the
viewBox left at 100 units that slide was half a period and the wave visibly
jumped crest to trough every six seconds. Change any of those numbers and the
others have to follow; the test is that a screenshot at `currentTime = 0` and
one at the duration are pixel-identical.

**The quote can be dragged sideways as well as stepped with the arrows, and it
follows the pointer while you hold it.** Pointer events, so a mouse drag and a
swipe are one path; `touch-action: pan-y` hands horizontal panning to the page
while leaving vertical scrolling alone. A drag starting on a button or a link
is left to that control, and anything under 48px is not a gesture -- otherwise
a tap on the reply button reads as a swipe.

Three things about it are load-bearing:

- **The transform is written straight to the node, not held in state.** A
  pointermove fires every frame, and re-rendering the home page that often to
  move one element is what would make the drag feel worse than not having it.
  React does not clear inline styles it never set, so it survives the re-render
  that stepping the quote causes.
- **It moves `.quote-slide`, a layer that exists only for this.** Every other
  element in that row already carries a transition of its own, and the inline
  transition the drag sets would replace rather than join it.
- **Committing a step writes the entry offset, forces a reflow, then animates
  to zero.** Without the reflow both writes land in one style pass and the new
  quote slides in from whichever side the drag ended on, which is the wrong
  one: dragging left has to pull the next quote in from the right.
- **The arrows go through the same path as the drag**, so clicking one and
  swiping produce the same motion rather than a jump and a slide.
- **The slide is paced to be watched, not to be quick.** 540ms over 170px,
  which is roughly 430ms of visible motion. At 300ms it was over before the
  eye had followed it and read as the quote teleporting. If this is ever
  retuned, measure the offset through the transition rather than trusting the
  declared duration -- most of a decelerating curve is tail.

**1969 gets an analogue instrument where a machine of the decade would have
had one** -- `.meter`, a swept needle, standing in for a spinner while
`/projects` loads and while `/contact` sends. Sparingly: it is a readout that
something is happening, not decoration, and a digital spinner in 1969 is the
anachronism it replaces.

**The contact marks differ by era and stay recognisable.** Each link carries
both its glyph and its name: 1969 prints the name in brackets and hides the
glyph, since a teletype could not draw a logo; 1994 draws both as a labelled
toolbar button; today shows the glyph alone.

**A `.page` needs `w-full` as well as `max-w-5xl mx-auto`.** It is a flex item,
and auto cross-axis margins suppress `align-items: stretch`, so without it the
element is shrink-to-fit. It looked correct for as long as the content happened
to be wide enough to reach the max-width, then collapsed the window to 280px
the moment the 1994 icon view made the content narrow. Same trap as the home
page's hero block.

**The 1994 projects page keeps both of Explorer's views** -- the details view
and the icon grid -- and the toolbar switches between them. The choice is
remembered in `localStorage` under `projects-view`, read after mount so the
server-rendered markup and the first client render agree, the same way the era
itself is. The icon grid has nowhere to put a language or a description and
does not pretend otherwise; that is Explorer's trade, not an omission to fix.

The panel head on `/about` reads `ABOUT.sh | sh` -- the file, then what is
reading it. The extension tracks the era's shell (`sh`, `bat`, `zsh`), so it
comes from `SHELL[era].ext` rather than being written into the page.

The nav and footer rules are two classes deep (`.era-early .site-nav`) because
they have to beat the Tailwind utility already on the element. Tailwind emits
utilities after components, so specificity, not order, is what decides it.

Rules that are load-bearing here:

- **The era class names are written out in `ERA_CLASS`, and `./lib` is in
  tailwind's `content`.** Tailwind strips rules in `@layer components` whose
  class never appears literally in the source, and a template literal like
  `era-${era}` is invisible to that scan. It silently deleted the standalone
  `.era-retro` block holding the beige palette while the compound rules
  survived, so the page came out half-styled rather than unstyled -- which is
  much harder to spot.
- **1969's scan lines cross the lit phosphor, not the background.** One fixed
  `.era-page::after` overlay covers the site: black lines disappear against the
  near-black glass but interrupt every piece of green text. Consoles do not add
  a second overlay, and photos sit above it so they remain clean. The overlay
  and media stay below the sticky nav's `z-50`; otherwise the About portrait
  paints over the open phone menu. Since the nav is above the page overlay, it
  and the expanded menu each carry a local copy of the optical layer.
- **Background colour and image are set separately in every era.** The modern
  gradient ends translucent, so a `background-color` left over from another era
  shows through the bottom of the page.
- **Each era's palette is fixed, not theme-scoped.** They are pictures of
  machines from particular years, not chrome that follows the site.
- **The prose is identical in all three.** Verify it after touching that page:
  strip the tags and diff the text against the previous commit.
- `claude`, `opencode` and `codex` appear in every era's command deck
  unchanged. An easter egg that changes with the decade is not the same joke.
- **The switch's geometry lives in custom properties, not in the pseudo-element
  rules.** `::-webkit-slider-runnable-track` and `::-moz-range-track` cannot
  share a selector list -- an engine that does not recognise one of them drops
  the whole rule -- so each is written out separately and reads `--track-*` /
  `--thumb-*` set once per era. Adding an era is a block of variables; editing
  a value in only one of the four rules is the mistake to watch for.
- **A phone gets a stepper, not the slider**, and the wordmark gets out of
  its way. `.era-pick` and `.era-switch` are both in the markup and exactly
  one of them is ever laid out, so the header from `md` up is byte-for-byte
  what it was. Below `md` the site name is hidden -- every page already says
  whose site this is, and in a 320px bar it was crowding the two controls that
  do something -- so the switch takes the leading edge and the menu button
  keeps the trailing one.
- **The stepper's arrows point the way each machine did.** Today keeps a
  chevron. 1994 gets the browser's Back and Forward: raised toolbar buttons
  that press in. 1969 gets `<---` and `--->`, because a teletype had no glyph
  for an arrow and drew one out of the characters it did have -- the hyphens
  close up into a rule in a monospace face, so it reads as a drawn arrow
  rather than as punctuation.
- **The eras are named for surfaces, not dates.** `SHELL[era].name`: Phosphor,
  Plastic, Graphite, Glass -- the coating that glows, the plastic the beige box
  was moulded from, the metal the next case was milled from, the material the
  panes are cut from. Every one of them is something you could hold. "Modern"
  was a date pretending to be a material, and it dated badly the moment a newer
  era arrived to its right; "Parallax" named an effect rather than a surface;
  "Teal" named a colour, and not even the machine's -- it named the desktop
  behind it. **The teal desktop is still teal** (`#0b7576`, see above): that is
  a fact about the palette, not the era's name, and the two must not be
  conflated when reading these notes. `label` and `year` stay for the screen reader, where
  the concrete referent is useful -- the slider announces "Phosphor — Unix,
  1969". The name appears beside the desktop slider and between the phone's
  arrows. Both name boxes have a fixed width, wide enough for the longest of
  the four, so stepping does not shunt the header around; measured after the
  rename at 80px desktop and 88px phone, unclipped in all four.
  **The ids and class names are deliberately not renamed.** `modern`,
  `parallax`, `.era-modern` and `.era-parallax` stay: the id is the
  `localStorage` value every returning visitor already holds, and changing it
  would silently reset all of them to Phosphor.
- **Plastic's footer is its taskbar.** It stays one compact row at every width:
  Start goes home, the existing GitHub and email links become raised taskbar
  buttons, and the copyright sits in an inset status area at the far edge.
  Below 430px the link labels hide but their accessible names remain, so the
  bar fits without adding a line to the home page's height budget.
- **Phosphor's footer is a terminal status strip.** It shows a glowing
  `tty0 · online` field, bracketed text links and the copyright on one row.
  At 520px and below (wider than the other eras, because the full bracketed
  links need about 490px) the status contracts to its lit square, the links become
  `[git]` and `[mail]`, and the owner's repeated name hides so the strip never
  adds a line to the home page's height budget.
- **All four footers keep the same compact footprint.** Modern uses a blurred
  hairline bar rather than the old generously padded footer. That height is
  part of the home page geometry: a taller footer shrinks the flexible hero
  region and pulls its buttons closer to the quote even though neither
  element's own margin changed. Modern and Parallax hide footer link labels below 430px so
  its bar stays on one row like the other two.
- **One instance, in the header, at every width.** It has been three things:
  a bar fixed to the bottom edge on a phone (which cost 52px of a screen the
  home page has budgeted to one, and which pinned itself to the bottom of the
  header rather than the screen, because the header carries `backdrop-blur`
  and a filtered element is the containing block for its fixed descendants);
  then a labelled row in the phone menu (hidden behind a tap, and read as a
  divider once you got there -- reported as "there is no way to change the era
  on mobile" while it sat there working); and now simply an item in the header
  on every screen. It fits: measured at 320, 360, 390 and 430 in all three
  eras, 181px wide with at least 16px clear of both the wordmark and the menu
  button, and no horizontal overflow.
- **The arrows show in every era at every width.** They step the same range
  input rather than acting as a second control. Modern and Parallax paint them
  as quiet chevrons, Plastic as raised browser buttons, and Phosphor as characters its
  teletype could draw.
- **Phosphor's dashed track is made from literal characters.** An overlay
  behind the transparent range track advances `_` through eight character
  cells from `_ - - - - - - -` to `- - - - - - - _`; a separate, permanently
  visible `>` remains the click target at the right endpoint. The real input
  stays on top so its block cursor and pointer geometry still work. The `>`
  pulses only during the final eighth of the same 1.6-second clock, exactly
  while the underscore occupies the last cell; the button box never moves. Do not
  replace this with a gradient pulse or move the endpoint itself. The fixed
  theme-name box carries an extra half-rem leading margin in every era, so the
  endpoint does not look like it points at the word `Phosphor`; keep that margin
  era-neutral so switching themes cannot change the control's width. The phone
  does not reproduce the track animation in its cramped stepper: its compact
  `-->` pulses as one mark instead. Reduced-motion mode leaves both controls
  still.
- **Only the two ends of the switch pulse an arrow, and only outward.** At an
  endpoint one arrow is dead and the other is the whole of what is left, so a
  nudge tells a visitor the control goes somewhere. In the middle both
  directions are already available and a moving arrow is only noise. Phosphor
  is the near end and pulses its own `>` right; Parallax is the far end, and
  its left arrow shifts left by 2px and picks up a small glow once every 2.4
  seconds, inviting the click without adding copy or changing theme
  automatically. Plastic and Graphite do not pulse at all. The Parallax rule has to
  be written against `.era-parallax`, never `.era-modern` -- Parallax carries
  both, so an `.era-modern` rule pulses in two eras and only one of them is an
  end. That is exactly how Modern acquired a pulsing left arrow. Reduced-motion
  mode disables the animation with the rest of the site's motion.
- **The reel's width transition runs on the same clock as its animation.**
  `--reel-ms` is set per era and used by both; `SPIN_MS` in `app/page.tsx` has
  to match it. Left at a fixed 1400ms it outlasted the two 900ms eras by half
  a second, so the word sat clipped inside a box still on its way to the right
  width. That is what "the 1994 reel is shotty" turned out to be.
- **The interval's cleanup settles the reel from the reel, not from
  `passionCursor`.** The cursor is -1 until the first tick, and this cleanup
  runs well before that: the era arrives from `localStorage` just after mount,
  which changes the effect's dependency, so the first thing it did was write
  `passionOrder[-1]` -- undefined -- into the reel and blank the word for three
  seconds. It must also still run: without it a change caught in flight by an
  era switch never settles, and 1994's list hangs open for good.
- **1994's selection has to land on its row early enough to be read as a
  choice.** The stepping finishes at 58% of the animation, not at 74%: it used
  to arrive on the final row barely a frame before the list began to shut, so
  what a visitor saw selected was whichever row it happened to be passing
  through, and the word left in the box looked like a different one. The
  highlight was landing on the right row the whole time -- checked against the
  settled word over six changes -- which is worth knowing before going looking
  for an off-by-one that is not there.
- **1994 chooses a random new row, not always the last one.** The dropdown
  deals four new options and selects one of those four. `--pick-steps` matches
  the highlight's stepped animation to the chosen row's actual distance; a
  fixed four steps produces fractional-row stops whenever the target is nearer.
- **1994's selection is a second copy of the list.** A Windows highlight is
  white on navy, and there is no way to recolour one row of a list from
  outside it, so the bar is a duplicate of the rows clipped to a single row and
  painted the other way round. Bar and copy move on the same clock in opposite
  directions by the same amount; break that and the bar shows the wrong word.
- **The rotating word on the home page re-measures when the era changes.** It
  is sized in measured pixels and every era sets a different font, so without
  `era` in that effect's dependencies the word is clipped by the width the
  previous era's font was measured at. 1969 is monospace and much wider, so it
  is where this shows.
- **Nothing in the switch may change size or position between eras.** It is a
  control that restyles itself from its own value, so any geometry that moves
  when the era changes feeds back into the value and oscillates. Held at a
  value boundary, the page flickered between two eras at frame rate. Three
  things caused it: a thumb that was a different width in each era (the browser
  maps pointer position to value across `track width - thumb width`, so a
  wider thumb re-maps the drag), bevels adding to that width for want of
  `box-sizing: border-box`, and an earlier `display: none` on the modern era's
  arrows collapsing their boxes and sliding the input sideways. Every thumb is now the
  same 1rem box painted differently -- 1969 draws its narrower block cursor
  inside the box with a gradient and takes its glow from `drop-shadow`, which
  follows the painted shape, rather than `box-shadow`, which follows the border
  box -- and every era keeps both arrow boxes in the layout.
- **The shell label has a fixed width**, measured against `COMMAND.COM`, which
  is far the widest. Left to size itself it resized the bar on every change of
  era, sliding the control out from under the pointer that had just changed it
  -- the same bug as the rotating word on the home page, and the same family as
  the one above.

## Posts under /writing

Posts are MDX under `app/writing/<slug>/post.mdx`, wrapped by a `page.tsx`
beside it that supplies the window: one `.panel.post` with `Head`, 1994's
Notepad menu, a one-line `.console` holding the `CommandLine`, and the post in
`.panel-body.post-body`. MDX is compiled at build time by `@next/mdx`, so
nothing new runs in the Worker. Turbopack takes remark plugins by name
(`[['remark-gfm']]` in `next.config.mjs`), not as imported functions.

- **A post is not a Glass object.** `parallax-world.tsx` skips `.post`, so it
  is never draggable, and `.era-parallax .post` turns text selection back on.
  A page-long draggable surface fights scrolling, and a post people cannot
  copy from is not much use.
- **Diagrams are inline SVG coloured from `--dg-*`,** set per era on `.post`
  in `globals.css`. Box kinds differ by line style as well as colour (model
  solid and heavy, human gate dashed) because 1969 has one colour. The box
  classes are spelled out in `KIND_CLASS` in `components/post-figures.tsx`;
  a template like `dg-${kind}` would let Tailwind drop the rules.
- **Figures keep a 640px minimum width** and scroll sideways on a phone; any
  narrower and their labels are unreadable. Tables are `display: block` with
  their own overflow for the same reason.
- **`<Pending>` marks what a post cannot say yet.** A post does not go in the
  nav with one left in.
- **Unlisted means no nav link and `robots: { index: false }`** in the page's
  metadata. Both change when a post is listed.

`/writing/create-component` is the ds2kicad write-up. It is written as the
story of the work, in order: prototype, design, build, each live run and what
it broke, the fixes, the final run. Keep that shape when it changes. The
opening example and the by-hand comparison are still `<Pending>`. Every number
in it has to come from a recorded run.

## Verifying changes

Several bugs here were invisible locally and only appeared once deployed. Two
traps worth knowing:

- **The dev server's CSS URL is a stub.** `/_next/static/css/app/layout.css`
  returns ~1 byte in dev because Next injects styles via JS. You cannot check
  styling by fetching it. Use `pnpm build && pnpm start`, which serves a real
  stylesheet, or `pnpm preview` for the actual Worker runtime.
- **After deploying, test the deployed URL**, not localhost. The prerender-404
  and bundled-secrets bugs both passed every local check.
- **The HTML can lag a deploy by about a minute.** Immediately after a deploy
  the edge may still serve the previous build's HTML, referencing the previous
  stylesheet hash, while the new assets are already up. Compare the `css`
  filename in the served HTML against `.next/static/css/` before concluding the
  deploy shipped stale.
- **A backgrounded tab pauses CSS transitions and throttles timers.** Measuring
  a transitioned property there returns the value it started from and never
  advances, which looks exactly like a rule that is not applying. This cost an
  afternoon chasing a page background that was correct all along. Disable the
  transition before measuring, or measure a property that is not animated.
- **Deploy with `pnpm run deploy`, never `pnpm deploy`.** The latter is a
  built-in pnpm command and does not run the script. And never call
  `opennextjs-cloudflare deploy` on its own: it does not build, it ships
  whatever is already in `.open-next`. `pnpm build` only refreshes `.next`, so
  deploying that way silently publishes a stale bundle. After deploying,
  confirm a string you just changed is actually present at the deployed URL.

## Versions

`@opennextjs/cloudflare` 1.20.17 requires `next >=15.5.29 <16 || >=16.4.5` and
wrangler `^4.148.0`, so the framework and adapter versions move together.

The adapter refuses to build a Next major that is past its two-year support
window (`Next.js version ... is not supported by the Next.js team`). That is
what forced the move off Next 15 in November 2026: nothing in the code changed,
the calendar did. Expect the same wall for Next 16 in late 2027.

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
- The about page prose is settled and was arrived at slowly. Restyling that
  page must not reword it: diff the rendered text against the previous commit
  afterwards, not just the markup.
- Do not invent detail to fill a layout. A properties row wanting a third field
  is not a reason to write one.

## Outstanding

Carried over and not yet done:

- **`dill.digital` does not resolve.** As of 2026-11-14 it returns NXDOMAIN
  from public resolvers, the `.digital` WHOIS has no record of it, and the
  Cloudflare zone shows `pending`: most likely the registration lapsed. The
  routes still deploy but nothing reaches them. `CONTACT_FROM_EMAIL` and
  `CONTACT_TO_EMAIL` in `wrangler.jsonc` are on that domain too, so mail sent
  to `mason@dill.digital` will not arrive until it is renewed or those move to
  `masondill.com`.
- **Rotate credentials.** The Anthropic key, the GitHub token, and the hCaptcha
  secret were all pasted into a chat transcript. The GitHub one is the urgent
  one: it carries `repo`, `admin:org`, and `workflow` when `/api/projects`
  needs only `public_repo`. Set replacements with
  `pnpm run cf-secret <NAME>`.
- **`RESEND_API_KEY` is unset**, so `/api/contact` returns 500 in production.
  The contact form cannot send until it is set.
- **DNS is untidy.** Apex and `www` are still CNAMEs pointing at a deleted
  cloudflared tunnel. Harmless while the Workers routes match `/*`, but the
  tidy fix is to delete both records and switch to custom domains (see the DNS
  section above).
- **`/photos` is an empty state.** Drop files in `public/photos` and list them
  in the array in `app/photos/page.tsx`.
- **Nothing is pushed.** All work lives on the `workers-migration` branch,
  89 commits ahead of both local and remote `main` after this update, and the
  GitHub remote has none of it. The
  Worker is deployed and current, so production and `main` disagree by the
  whole branch. Verified still true at the time of writing.
- **Spot-check the cached remarks.** Roughly one generation in six violates the
  prompt and then gets cached permanently for that quote (see above). Worth
  clicking through the home page occasionally and bumping the cache prefix if
  a bad one is pinned. "Ask again" does not fix a bad cached remark -- it does
  not write back -- so bumping the prefix is still the only way to replace one.
- **Watch spend on `?regenerate=1`.** It is the only uncapped path in the
  feature (see the "Scry for wisdom" section). Nothing monitors it today.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
