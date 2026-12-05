/**
 * ChatGPT plugin: shows a ChatGPT account on the Plugins page, where Sign in with ChatGPT runs the pi-ai adapter's
 * OpenAI sign-in flow through the authorization seam, and adds the `openai` provider route to that adapter for as
 * long as a ChatGPT sign-in is stored. The adapter authenticates the route's requests with the stored sign-in and
 * refreshes it; signing out deletes the sign-in, which withdraws the route.
 * @module @autolecture/dsh-chatgpt
 */

import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-connector-account'
import type { PiAiProviderRegistration } from '@deepseek-ai/dsh-llm-pi-ai'
import { ChatGptAccount, COPY, present } from './account.ts'
import { text } from './locales.ts'

export const name = 'chatgpt'
export const inject = ['authorization', 'connectorAccounts', 'credentials', 'piAiProviders']

const PACKAGE = '@autolecture/dsh-chatgpt'
/** The pi-ai catalog route a ChatGPT sign-in authenticates, and the name selectors show for it. */
const ROUTE = 'openai'
const ROUTE_NAME = 'OpenAI (ChatGPT)'

/**
 * Keep the `openai` route registered with the pi-ai adapter exactly while a ChatGPT sign-in is stored, so selectors
 * offer OpenAI models only while a request can authenticate with it. The route names no key: the adapter falls back
 * to the stored sign-in. This row follows the adapter's in the composed entry list, so the route replaces an `openai`
 * entry of the adapter's own dict until the sign-in is gone.
 * @param ctx - the plugin's context, carrying the adapter's provider registry.
 * @param account - the stored sign-in to follow.
 * @returns a disposer that stops following and withdraws the route.
 */
function serveRoute(ctx: Context, account: ChatGptAccount): () => void {
  let registration: PiAiProviderRegistration | undefined
  const sync = (): void => {
    const stored = account.snapshot().account === 'stored'
    if (stored === (registration !== undefined)) return
    if (registration !== undefined) {
      registration()
      registration = undefined
      return
    }
    try {
      registration = ctx.piAiProviders.register(ROUTE, { displayName: ROUTE_NAME })
    } catch (error) {
      // The adapter refuses a route another adapter owns; the account stays usable for signing out.
      ctx.logger.warn('chatgpt: the %s route could not be registered with the pi-ai adapter', ROUTE)
      ctx.logger.warn(error)
    }
  }
  const stop = account.observe(sync)
  sync()
  return () => {
    stop()
    registration?.()
  }
}

/**
 * Follow the stored ChatGPT sign-in, show its account on the Plugins page, and serve the `openai` route while it is
 * stored; all three are withdrawn when the plugin unloads, which also cancels a running sign-in.
 * @param ctx - Context carrying the authorization seam, the connector account registry, the credentials service, and
 *   the pi-ai adapter's provider registry.
 */
export function apply(ctx: Context): void {
  const account = new ChatGptAccount(ctx)
  ctx.effect(() => account.follow(), 'chatgpt: stored sign-in')
  ctx.effect(() => ctx.connectorAccounts.register({
    key: PACKAGE, packageName: PACKAGE, source: account, copy: COPY, present,
    operations: [{ kind: 'connect', notice: text('notice.signedIn') }, { kind: 'sign-out', notice: text('notice.signedOut') }],
  }), 'chatgpt: Plugins page account')
  ctx.effect(() => serveRoute(ctx, account), 'chatgpt: openai route')
}
