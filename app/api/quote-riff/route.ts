import Anthropic from '@anthropic-ai/sdk'
import { getCloudflareContext } from '@opennextjs/cloudflare'

import quotes from '@/public/quotes.json'

export const dynamic = 'force-dynamic'

const MODEL = 'claude-haiku-4-5'
const MAX_TOKENS = 200

// Tuned hard against the default failure mode here, which is an eager,
// punchline-hunting assistant voice. Permission to be flat is doing most of
// the work -- a forced joke on every one of these reads worse than a plain
// observation.
const SYSTEM = `You write a single short remark underneath a quotation on someone's personal website.

The quote is usually old and usually earnest. Your job is to say one genuinely interesting thing about it: a dry aside, a counterpoint, a piece of context about who said it, or an observation about how it reads now. Anything that makes the reader glance at the quote a second time.

Rules:
- One or two sentences. Never more.
- Plain prose. No emoji, no markdown, no quotation marks around your reply, no preamble like "Interesting quote" or "Here's a thought".
- Do not restate the quote or explain what it means. The reader just read it.
- Do not address the reader, ask questions, or offer advice.
- Dry beats clever. If nothing genuinely good comes to mind, make a flat factual observation instead of forcing a joke. A boring true remark is better than a strained funny one.
- Never open with "Ah", "Well", "Of course", "Fun fact", or "Notably".`

// Keyed by content hash rather than array index: removing or reordering a
// quote would otherwise leave every cached riff after it attached to the
// wrong quote.
async function cacheKeyFor(quote: string, source: string) {
  const data = new TextEncoder().encode(`${source}\u0000${quote}`)
  const digest = await crypto.subtle.digest('SHA-256', data)
  const hex = Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return `riff:v2:${hex.slice(0, 32)}`
}

function buildPrompt(quote: string, source: string) {
  return `Quote: "${quote}"\nAttributed to: ${source}`
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const index = Number(searchParams.get('i'))

  if (!Number.isInteger(index) || index < 0 || index >= quotes.length) {
    return new Response('Unknown quote', { status: 400 })
  }

  const { quote, source } = quotes[index]
  const cacheKey = await cacheKeyFor(quote, source)

  // Bindings are typed in cloudflare-env.d.ts (regenerate with `pnpm run
  // cf-typegen`). They are absent under `next dev`, so both are optional here.
  const { env } = getCloudflareContext()
  const kv = env.QUOTE_RIFFS as KVNamespace | undefined
  const limiter = env.RIFF_LIMITER as RateLimit | undefined

  // Cache hit: no model call, no rate limit consumed.
  const cached = await kv?.get(cacheKey)
  if (cached) {
    return new Response(cached, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Riff-Cache': 'hit' },
    })
  }

  // Only misses can cost money, so the limiter guards this side only.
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
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      temperature: 1,
      system: SYSTEM,
      messages: [{ role: 'user', content: buildPrompt(quote, source) }],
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
              full += event.delta.text
              controller.enqueue(encoder.encode(event.delta.text))
            }
          }

          const message = await stream.finalMessage()
          // Only cache a clean completion -- a truncated or refused reply
          // would otherwise be pinned for that quote forever.
          if (message.stop_reason === 'end_turn' && full.trim()) {
            await kv?.put(cacheKey, full.trim())
          }
        } catch (error) {
          console.error('Error streaming riff:', error)
        } finally {
          controller.close()
        }
      },
    })

    return new Response(body, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Riff-Cache': 'miss' },
    })
  } catch (error) {
    console.error('Error generating riff:', error)
    return new Response('Not available right now.', { status: 503 })
  }
}
