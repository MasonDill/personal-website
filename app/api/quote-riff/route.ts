import Anthropic from '@anthropic-ai/sdk'
import { getCloudflareContext } from '@opennextjs/cloudflare'

import quotes from '@/public/quotes.json'
import { RIFF_MODEL } from '@/lib/riff'

export const dynamic = 'force-dynamic'

const MAX_TOKENS = 200

// Each quote gets one of these voices, chosen for it by a first model call.
// A single house voice made every remark sound alike; five distinct ones give
// the model something to grip that is particular to the quote in front of it.
const VOICES = {
  oracle: {
    when: 'the quote makes a promise about the future, about fate, or about what a person is capable of',
    prompt: `Answer as an oracle who has read far too many fates and is a little bored of it. Foretell something small, domestic, and oddly specific, with the gravity of a real prophecy. Vary the form: an omen read in ordinary objects, a warning about a particular day, a condition that must be met, a fate already sealed. Do not open with "You will spend" -- that is one prophecy, not the only one.`,
  },
  antiquarian: {
    when: 'the quote is ancient or proverbial, or already formal and elevated in its diction',
    prompt: `Answer in the register of an eighteenth-century commentator: measured, faintly archaic, the air of a man annotating a manuscript by candlelight. Turn that register on something conspicuously modern. One archaism carries the joke; a second buries it.`,
  },
  satirist: {
    when: 'the quote describes how people ought to behave, and there is an obvious gap between that and how they do',
    prompt: `Answer as a satirist with a straight face: take the quote at its word, then note in one line where that quietly falls apart in practice. State it flatly; do not act it out. No characters, no anecdote, no "spent forty minutes" -- an epigram, not a scene. Aim at institutions, habits, and professions. Never at the reader, never at the person quoted, and never at humanity in general.`,
  },
  pedant: {
    when: 'the quote is technical or mathematical, or makes a claim you could take too literally',
    prompt: `Answer as a pedant of the most cheerful kind: take the quote hyper-literally and follow it to one precise, absurd consequence, delivered as an obvious point of order. Vary how you enter the joke; do not open with "So" or "Then" every time.`,
  },
  sage: {
    when: 'the quote is a clean aphorism that invites another one back, or nothing else clearly fits',
    prompt: `Answer with a counter-aphorism: a line built like wisdom, delivered with total confidence, that lands somewhere sillier than where the quote was going. Keep it very short.`,
  },
} as const

type Voice = keyof typeof VOICES
const VOICE_NAMES = Object.keys(VOICES) as Voice[]
const DEFAULT_VOICE: Voice = 'sage'

const SELECT_SYSTEM = `You choose which comic voice should write a one-line remark beneath a quotation.

The voices:
${VOICE_NAMES.map((name) => `- ${name}: use when ${VOICES[name].when}`).join('\n')}

Pick the voice that has the most to grip on in this particular quote: a concrete image, a target, a literal claim, a promise about the future. When two fit, take the one that has to work harder for the joke. Sage is the right answer whenever the quote is a tidy aphorism and no other voice has an obvious handle on it -- it is not only a fallback.`

// Tuned by running candidate prompts against a sample of the real quotes (see
// CLAUDE.md -- never by rebuilding the Worker). Failure modes worth knowing:
// guard too hard against bad jokes and the model retreats into safe provenance
// trivia; leave a voice's form unconstrained and it writes the same
// construction for every quote ("You will spend...", "So...", "The gap
// between...").
const riffSystem = (voice: Voice) => `You write one short, comic remark beneath a quotation on someone's personal website. The reader has just read the quote. Delight them.

${VOICES[voice].prompt}

Whatever the voice, be good-natured. Play along with the quote rather than puncturing it: extend its logic somewhere absurd, agree with it far too enthusiastically, spot the happy loophole, or apply it somewhere gloriously inappropriate.

Rules:
- One sentence, under twenty-five words. This is the rule that matters most: brevity is where the joke lives, and a remark that runs long has already stopped being one. If your line needs a comma-spliced second half to work, it does not work.
- Land the joke and stop. No second beat, no explanation, no "the bad news is", no "which means".
- Affectionate, not sneering. You are having fun with the quote, not at its expense. No world-weariness, no sighing, no "of course, nobody actually does this".
- You are not told who said it, and must not speculate. Trivia about a quote's origin is not a joke.
- Do not restate or explain the quote. The reader just read it.
- Plain prose. No emoji, no markdown, no backticks or code formatting, no surrounding quotation marks, no preamble.
- Do not address the reader, ask questions, or give advice. (The oracle may say "you will"; that is prophecy, not advice.)
- Vary your opening -- this is a hard rule, not a preference. Never begin with "Ah", "Well", "Of course", "Fun fact", "Notably", "Turns out", "So", "Then", "This explains why", or "This assumes".
- Concrete beats abstract. A specific silly image lands harder than a general observation.
- Stay off politics and live controversies entirely -- no elections, vaccines, public health, culture-war material. This sits on a personal website, not in an argument.`

// Keyed by content hash rather than array index: removing or reordering a
// quote would otherwise leave every cached riff after it attached to the
// wrong quote. Bump the version prefix whenever either prompt changes, or old
// remarks written under the previous prompt are served forever.
async function cacheKeyFor(quote: string, source: string) {
  // \u0000 rather than a space: a separator that cannot occur inside either
  // field, so ("a b", "c") and ("a", "b c") cannot hash alike. Written as an
  // escape, not a literal NUL -- the original was a raw byte, which made git
  // treat this whole file as binary and refuse to diff it.
  const data = new TextEncoder().encode(`${source}\u0000${quote}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return `riff:v7:${hex.slice(0, 32)}`
}

// The remark is rendered as plain text, and roughly one generation in ten
// reaches for backticks or asterisks anyway. Cheaper to strip them than to
// keep arguing with the prompt about it.
const sanitize = (text: string) => text.replace(/[`*_]/g, '')

// The attribution is deliberately withheld from the riff call: the model must
// not comment on who said it, and the surest way to enforce that is not to
// tell it. The voice picker still sees the source, since an ancient
// attribution is a genuine signal for which voice fits.
const selectPrompt = (quote: string, source: string) =>
  `Quote: "${quote}"\nAttributed to: ${source}`
const riffPrompt = (quote: string) => `Quote: "${quote}"`

async function selectVoice(
  client: Anthropic,
  quote: string,
  source: string,
): Promise<Voice> {
  try {
    const message = await client.messages.create({
      model: RIFF_MODEL,
      max_tokens: 16,
      system: SELECT_SYSTEM,
      output_config: {
        format: {
          type: 'json_schema',
          schema: {
            type: 'object',
            properties: { voice: { type: 'string', enum: VOICE_NAMES } },
            required: ['voice'],
            additionalProperties: false,
          },
        },
      },
      messages: [{ role: 'user', content: selectPrompt(quote, source) }],
    })

    const text = message.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('')
    const voice = JSON.parse(text).voice as Voice
    return VOICE_NAMES.includes(voice) ? voice : DEFAULT_VOICE
  } catch (error) {
    // A failed pick is not worth failing the request over -- any voice still
    // produces a remark.
    console.error('Error selecting riff voice:', error)
    return DEFAULT_VOICE
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const index = Number(searchParams.get('i'))

  if (!Number.isInteger(index) || index < 0 || index >= quotes.length) {
    return new Response('Unknown quote', { status: 400 })
  }

  // ?regenerate=1 skips the cache and writes a new remark for that quote.
  // It exists so a visitor can see the thing being written rather than
  // assuming the site ships a fixed list of jokes -- which means it is also
  // the one path that can cost money on every request, so it always passes
  // through the limiter below.
  const regenerate = searchParams.get('regenerate') === '1'

  const { quote, source } = quotes[index]
  const cacheKey = await cacheKeyFor(quote, source)

  // Bindings are typed in cloudflare-env.d.ts (regenerate with `pnpm run
  // cf-typegen`). They are absent under `next dev`, so both are optional here.
  const { env } = getCloudflareContext()
  const kv = env.QUOTE_RIFFS as KVNamespace | undefined
  const limiter = env.RIFF_LIMITER as RateLimit | undefined

  // Cache hit: no model call, no rate limit consumed.
  if (!regenerate) {
    const cached = await kv?.get(cacheKey)
    if (cached) {
      return new Response(cached, {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Riff-Cache': 'hit' },
      })
    }
  }

  // Everything past this point calls the model, so the limiter guards it --
  // both first generations and regenerations.
  if (limiter) {
    const ip = req.headers.get('cf-connecting-ip') ?? 'unknown'
    const { success } = await limiter.limit({ key: ip })
    if (!success) {
      return new Response('Slow down a moment.', { status: 429 })
    }
  }

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) {
    console.error('ANTHROPIC_API_KEY is not configured')
    return new Response('Not available right now.', { status: 503 })
  }

  const client = new Anthropic({ apiKey })

  try {
    // Two calls, both on the cache-miss path: pick the voice, then write in it.
    const voice = await selectVoice(client, quote, source)

    const stream = client.messages.stream({
      model: RIFF_MODEL,
      max_tokens: MAX_TOKENS,
      temperature: 1,
      system: riffSystem(voice),
      messages: [{ role: 'user', content: riffPrompt(quote) }],
    })

    let full = ''
    const encoder = new TextEncoder()

    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (
              event.type === 'content_block_delta' &&
              event.delta.type === 'text_delta'
            ) {
              // Sanitize the live response as well as the cached copy. The
              // model reaches for markdown often enough that doing this only
              // before the KV write leaves the first visitor seeing markup.
              const clean = sanitize(event.delta.text)
              full += clean
              if (clean) controller.enqueue(encoder.encode(clean))
            }
          }

          const message = await stream.finalMessage()
          // Only cache a clean completion -- a truncated or refused reply
          // would otherwise be pinned for that quote forever.
          //
          // A regeneration is deliberately not written back. The cached
          // remark stays the canonical one, so a visitor rolling the dice
          // cannot pin a worse joke for everyone who follows, and the quote
          // still only ever costs one generation of its own.
          const cleanCompletion = sanitize(full).trim()
          if (!regenerate && message.stop_reason === 'end_turn' && cleanCompletion) {
            await kv?.put(cacheKey, cleanCompletion)
          }
        } catch (error) {
          console.error('Error streaming riff:', error)
        } finally {
          controller.close()
        }
      },
    })

    return new Response(body, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'X-Riff-Cache': regenerate ? 'bypass' : 'miss',
        'X-Riff-Voice': voice,
      },
    })
  } catch (error) {
    console.error('Error generating riff:', error)
    return new Response('Not available right now.', { status: 503 })
  }
}
