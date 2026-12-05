/**
 * A Host with the real credential store and authorization seam, and stand-ins for the pi-ai adapter's OpenAI sign-in
 * flow and for OpenAI's model catalog.
 */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import AuthorizationService from '@deepseek-ai/dsh-authorization'
import type { AuthorizationSession } from '@deepseek-ai/dsh-authorization'
import { credentialKey } from '@deepseek-ai/dsh-credentials'
import LocalCredentialProvider from '@deepseek-ai/dsh-credentials-local'
import { onTestFinished, vi } from 'vitest'

/** The record a ChatGPT sign-in is stored in, and the record that names the installation to OpenAI. */
export const RECORD = credentialKey('llm-pi-ai', 'openai')
export const INSTALLATION = credentialKey('llm-pi-ai-installation', 'openai')

export const SIGN_IN_PAGE = 'https://auth.openai.com/api/accounts/authorize?state=stand-in'

/** A ChatGPT sign-in as the adapter stores it, with values that are no one's tokens and a token that has not expired. */
export const GRANT = {
  kind: 'grant', payload: { type: 'oauth', access: 'stand-in-access', refresh: 'stand-in-refresh', expires: 4_102_444_800_000 },
} as const

/** The record the account's model list is kept in. */
export const MODELS = credentialKey('chatgpt', 'models')

/** OpenAI's answer for the stand-in account: a model the adapter's catalog knows, a newer one, and one it does not list. */
export const ANSWER = {
  models: [
    {
      slug: 'gpt-6.1-sol', display_name: 'GPT-6.1-Sol', visibility: 'list', context_window: 500_000,
      input_modalities: ['text', 'image'], supported_reasoning_levels: [{ effort: 'low' }, { effort: 'high' }, { effort: 'ultra' }],
    },
    {
      slug: 'gpt-7-next', display_name: 'GPT-7 Next', visibility: 'list', context_window: 600_000,
      input_modalities: ['text', 'image'], supported_reasoning_levels: [{ effort: 'medium' }],
    },
    { slug: 'gpt-reserve', display_name: 'Reserve', visibility: 'hide', context_window: 272_000, input_modalities: ['text'], supported_reasoning_levels: [] },
  ],
}

/** The models of {@link ANSWER} as the plugin reads them. */
export const LISTED = [
  { id: 'gpt-6.1-sol', name: 'GPT-6.1-Sol', contextWindow: 500_000, input: ['text', 'image'], efforts: ['low', 'high', 'ultra'] },
  { id: 'gpt-7-next', name: 'GPT-7 Next', contextWindow: 600_000, input: ['text', 'image'], efforts: ['medium'] },
]

/**
 * Stand in for OpenAI's model catalog until the case ends; a request to any other address fails the case.
 * @param answer - what the catalog answers first: a body, a whole response, or the failure of the request.
 * @returns the answer to give, which a case may replace, and what the requests carried.
 */
export function catalog(answer: unknown = ANSWER) {
  const seen = {
    answer, calls: 0, authorization: undefined as string | null | undefined, signal: undefined as AbortSignal | null | undefined,
  }
  vi.stubGlobal('fetch', async (url: string | URL, init?: RequestInit) => {
    if (String(url) !== 'https://api.openai.com/v1/models') throw new Error(`a case asked ${String(url)}, which has no stand-in`)
    seen.calls += 1
    seen.authorization = new Headers(init?.headers).get('authorization')
    seen.signal = init?.signal
    if (seen.answer instanceof Error) throw seen.answer
    return seen.answer instanceof Response ? seen.answer : Response.json(seen.answer)
  })
  onTestFinished(() => { vi.unstubAllGlobals() })
  return seen
}

/** @returns a Host context with a credential store in a temporary directory and the authorization seam. */
export async function host(): Promise<Context> {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-chatgpt-'))
  const ctx = new Context()
  onTestFinished(async () => {
    await ctx.fiber.dispose()
    await rm(dir, { recursive: true, force: true })
  })
  await ctx.plugin(LocalCredentialProvider, { path: join(dir, '.credentials.yaml'), watch: false })
  await ctx.plugin(AuthorizationService)
  return ctx
}

/**
 * Register a stand-in for the OpenAI flow under its record.
 * @param ctx - the Host context.
 * @param run - what one attempt does.
 * @returns the count of attempts that ran.
 */
export function flow(ctx: Context, run: (session: AuthorizationSession) => Promise<void>): { runs: number } {
  const seen = { runs: 0 }
  ctx.authorization.registerFlow({
    key: RECORD, label: 'OpenAI', methods: [{ id: 'oauth', label: 'Sign in with ChatGPT' }, { id: 'api-key', label: 'API key' }],
    run: (session) => {
      seen.runs += 1
      return run(session)
    },
  })
  return seen
}

/**
 * Register a stand-in shaped like the library's flow: it reports the sign-in page, asks for the redirect URL while it
 * waits for the browser's callback, and commits a sign-in once the callback arrives.
 * @param ctx - the Host context.
 * @returns the callback trigger and what the flow observed.
 */
export function browserFlow(ctx: Context) {
  const seen = {
    method: undefined as string | undefined,
    /** How the question ended: the surface must neither answer nor decline it. */
    question: 'asked' as 'asked' | 'answered' | 'withdrawn',
    /** Whether the flow stopped waiting, which is when the library closes its callback port. */
    released: false,
    session: undefined as AuthorizationSession | undefined,
  }
  let arrive = Promise.withResolvers<undefined>()
  const attempts = flow(ctx, async (session) => {
    seen.session = session
    seen.method = session.method
    seen.question = 'asked'
    seen.released = false
    arrive = Promise.withResolvers<undefined>()
    session.notify({ message: 'Preparing the sign-in.' })
    session.notify({ message: 'Complete sign-in in your browser.', url: SIGN_IN_PAGE })
    const manual = new AbortController()
    const typed = session.prompt({
      kind: 'text', message: 'Paste the final redirect URL here:', signal: AbortSignal.any([manual.signal, session.signal]),
    }).then(
      () => { seen.question = 'answered' },
      (error: unknown) => {
        seen.question = 'withdrawn'
        throw error
      },
    )
    try {
      await Promise.race([arrive.promise, typed])
      session.notify({ message: 'Exchanging authorization code for tokens...' })
      await session.commit(GRANT)
    } finally {
      manual.abort()
      // The losing question rejects after the race is decided.
      await typed.catch(() => undefined)
      seen.released = true
    }
  })
  return {
    seen,
    attempts,
    /** The browser reached the local callback. */
    callback: () => { arrive.resolve(undefined) },
  }
}
