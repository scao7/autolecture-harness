/**
 * ChatGPT plugin: shows a ChatGPT account on the Plugins page, where Sign in with ChatGPT runs the pi-ai adapter's
 * OpenAI sign-in flow through the authorization seam, and adds the `openai` provider route to that adapter for as
 * long as a ChatGPT sign-in is stored, with the models OpenAI lists for the signed-in account. The adapter
 * authenticates the route's requests with the stored sign-in and refreshes it; signing out deletes the sign-in, which
 * withdraws the route.
 * @module @autolecture/dsh-chatgpt
 */

import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-connector-account'
import type { PiAiModality, PiAiModelProfile, PiAiProviderRegistration, PiAiReasoningEfforts } from '@deepseek-ai/dsh-llm-pi-ai'
import { ChatGptAccount, COPY, present } from './account.ts'
import { text } from './locales.ts'
import type { AccountModel } from './models.ts'

export const name = 'chatgpt'
export const inject = ['authorization', 'connectorAccounts', 'credentials', 'piAiProviders']

const PACKAGE = '@autolecture/dsh-chatgpt'
/** The pi-ai catalog route a ChatGPT sign-in authenticates, and the name selectors show for it. */
const ROUTE = 'openai'
const ROUTE_NAME = 'OpenAI (ChatGPT)'
/** The kinds of input and the reasoning efforts the adapter knows; OpenAI's list spells them the same way. */
const MODALITIES: readonly PiAiModality[] = ['text', 'image']
const EFFORTS = ['minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const satisfies readonly (keyof PiAiReasoningEfforts)[]

/**
 * One model of the account's list as an entry of the route's model list. What OpenAI states for the account is
 * declared; what it leaves out stays with the adapter's catalog entry of the same id, or with the route's defaults for
 * a model newer than that catalog.
 * @param model - the model as OpenAI describes it.
 * @returns the route's entry for it.
 */
function entryOf(model: AccountModel): PiAiModelProfile {
  const input = MODALITIES.filter(modality => model.input.includes(modality))
  const efforts = EFFORTS.filter(effort => model.efforts.includes(effort))
  return {
    id: model.id,
    name: model.name,
    ...model.contextWindow === undefined ? {} : { contextWindow: model.contextWindow },
    ...input.length === 0 ? {} : { input },
    ...efforts.length === 0 ? {} : { reasoningEfforts: Object.fromEntries(efforts.map(effort => [effort, effort])) },
  }
}

/**
 * Keep the `openai` route registered with the pi-ai adapter exactly while a ChatGPT sign-in is stored and its account
 * lists models, serving those models and no others: the route's own model list replaces the adapter's catalog, which
 * holds every OpenAI model an API key can call. The route names no key: the adapter falls back to the stored sign-in.
 * This row follows the adapter's in the composed entry list, so the route replaces an `openai` entry of the adapter's
 * own dict until the sign-in is gone.
 * @param ctx - the plugin's context, carrying the adapter's provider registry.
 * @param account - the stored sign-in and its account's models to follow.
 * @returns a disposer that stops following and withdraws the route.
 */
function serveRoute(ctx: Context, account: ChatGptAccount): () => void {
  let registration: PiAiProviderRegistration | undefined
  let served = ''
  const sync = (): void => {
    const models = account.models().map(entryOf)
    const next = JSON.stringify(models)
    if (next === served) return
    try {
      if (models.length === 0) {
        registration?.()
        registration = undefined
      } else if (registration === undefined) registration = ctx.piAiProviders.register(ROUTE, { displayName: ROUTE_NAME, models })
      else registration.replace({ displayName: ROUTE_NAME, models })
      served = next
    } catch (error) {
      // The adapter refuses a route another adapter owns, and a list it cannot apply; what it served before stays.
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
 * Follow the stored ChatGPT sign-in, show its account on the Plugins page, and serve the `openai` route with the
 * account's models while it is stored; all three are withdrawn when the plugin unloads, which also cancels a running
 * sign-in.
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
