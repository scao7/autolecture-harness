/** A Host with the real credential store and authorization seam, and stand-ins for the pi-ai adapter's OpenAI sign-in flow. */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import AuthorizationService from '@deepseek-ai/dsh-authorization'
import type { AuthorizationSession } from '@deepseek-ai/dsh-authorization'
import { credentialKey } from '@deepseek-ai/dsh-credentials'
import LocalCredentialProvider from '@deepseek-ai/dsh-credentials-local'
import { onTestFinished } from 'vitest'

/** The record a ChatGPT sign-in is stored in, and the record that names the installation to OpenAI. */
export const RECORD = credentialKey('llm-pi-ai', 'openai')
export const INSTALLATION = credentialKey('llm-pi-ai-installation', 'openai')

export const SIGN_IN_PAGE = 'https://auth.openai.com/api/accounts/authorize?state=stand-in'

/** A ChatGPT sign-in as the adapter stores it, with values that are no one's tokens. */
export const GRANT = { kind: 'grant', payload: { type: 'oauth', access: 'stand-in-access', refresh: 'stand-in-refresh', expires: 1 } } as const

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
