/** The ChatGPT plugin over the real account registry and pi-ai adapter: its Plugins page account and its `openai` route. */
import type { Context } from '@deepseek-ai/cordis'
import ConnectorAccounts from '@deepseek-ai/dsh-client-ui-connector-account'
import type { ConnectorAccountEntry } from '@deepseek-ai/dsh-client-ui-connector-account/types'
import LlmRuntime, { LlmAdapter } from '@deepseek-ai/dsh-llm'
import * as LlmPiAi from '@deepseek-ai/dsh-llm-pi-ai'
import { expect, it, vi } from 'vitest'
import * as ChatGpt from '../src/index.ts'
import { ANSWER, catalog, GRANT, host, INSTALLATION, MODELS, RECORD } from './fixture.ts'

const KEY = '@autolecture/dsh-chatgpt'

class OtherAdapter extends LlmAdapter {
  override async * stream(): AsyncIterable<never> {
    throw new Error('this adapter must never stream')
  }
}

/**
 * A Host with the account registry and the pi-ai adapter, which offers its own OpenAI flow and serves no route yet,
 * and OpenAI's catalog answering for the stand-in account.
 */
async function world() {
  const ctx = await host()
  catalog()
  await ctx.plugin(ConnectorAccounts)
  await ctx.plugin(LlmRuntime)
  await ctx.plugin(LlmPiAi, { providers: {} })
  return ctx
}

/** The account as the Plugins page receives it now. */
async function page(ctx: Context): Promise<ConnectorAccountEntry | undefined> {
  const stream = ctx.connectorAccounts.watch(new AbortController().signal)[Symbol.asyncIterator]()
  const next = await stream.next()
  await stream.return?.()
  if (next.done === true) throw new Error('the registry stream ended')
  return next.value.accounts.find(entry => entry.key === KEY)
}

const routes = (ctx: Context): string[] => ctx.llm.listProviders().map(provider => `${provider.id}=${provider.name}`)

it('declares the services it runs on and the flow it starts', async () => {
  expect(ChatGpt.name).toBe('chatgpt')
  expect(ChatGpt.inject).toEqual(['authorization', 'connectorAccounts', 'credentials', 'piAiProviders'])
  const ctx = await world()
  // The adapter offers Sign in with ChatGPT for the record this plugin follows, under the method it starts.
  expect(ctx.authorization.describe(RECORD)?.methods).toContainEqual({ id: 'oauth', label: 'Sign in with ChatGPT' })
})

it('shows the ChatGPT account on its bundle page and withdraws it with the plugin', async () => {
  const ctx = await world()
  const plugin = ctx.plugin(ChatGpt)
  await plugin
  await vi.waitFor(async () => {
    expect(await page(ctx)).toMatchObject({
      key: KEY, packageName: KEY,
      copy: { title: { en: 'ChatGPT account', zh: 'ChatGPT 账号' }, activation: { connect: 'Sign in with ChatGPT' } },
      display: { phase: 'disconnected', connect: { kind: 'start', operation: 'connect' }, buttons: [{ label: 'Sign in with ChatGPT' }] },
    })
  })
  await expect(ctx.connectorAccounts.start(KEY, 'retry')).rejects.toThrow(`${KEY} has no page operation retry`)
  await plugin.dispose()
  expect(await page(ctx)).toBeUndefined()
})

it('serves the openai route exactly while a ChatGPT sign-in is stored, and signs out from the page', async () => {
  const ctx = await world()
  await ctx.credentials.modifyRecord(INSTALLATION, () => Promise.resolve({ kind: 'grant', payload: { id: 'installation' } }))
  const plugin = ctx.plugin(ChatGpt)
  await plugin
  await vi.waitFor(async () => { expect(await page(ctx)).toMatchObject({ display: { phase: 'disconnected' } }) })
  expect(routes(ctx)).toEqual([])

  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(GRANT))
  await vi.waitFor(() => { expect(routes(ctx)).toEqual(['openai=OpenAI (ChatGPT)']) })
  expect(await page(ctx)).toMatchObject({ display: { phase: 'connected', badge: { en: 'Signed in' } } })
  // The route names no key, so the adapter authenticates its requests with the stored sign-in. It serves the models
  // OpenAI lists for the account and no other model of the adapter's catalog.
  await expect(ctx.llm.listModels('openai')).resolves.toEqual([
    { provider: 'openai', id: 'gpt-6.1-sol', name: 'GPT-6.1-Sol', inputModalities: ['text', 'image'] },
    { provider: 'openai', id: 'gpt-7-next', name: 'GPT-7 Next', inputModalities: ['text', 'image'] },
  ])
  // What the list states about a model reaches the adapter, for one its catalog knows and for a newer one alike; an
  // effort the adapter has no level for is left out.
  await expect(ctx.llm.resolveModelInfo('openai', 'gpt-6.1-sol')).resolves.toMatchObject({
    inputModalities: ['text', 'image'], context: { contextWindow: 500_000 }, reasoning: { efforts: [{ id: 'low' }, { id: 'high' }] },
  })
  await expect(ctx.llm.resolveModelInfo('openai', 'gpt-7-next')).resolves.toMatchObject({
    inputModalities: ['text', 'image'], context: { contextWindow: 600_000 }, reasoning: { efforts: [{ id: 'medium' }] },
  })

  const signedOut = await ctx.connectorAccounts.start(KEY, 'sign-out')
  expect(routes(ctx)).toEqual([])
  expect(await page(ctx)).toMatchObject({
    display: { phase: 'disconnected' }, result: { id: signedOut, notice: { en: 'Signed out of ChatGPT', zh: '已退出 ChatGPT 登录' } },
  })
  await expect(ctx.credentials.listRecords()).resolves.toEqual([{ key: INSTALLATION, kind: 'grant' }])

  // A sign-in stored again brings the route back, and the plugin takes it away when it unloads.
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(GRANT))
  await vi.waitFor(() => { expect(routes(ctx)).toEqual(['openai=OpenAI (ChatGPT)']) })
  await plugin.dispose()
  expect(routes(ctx)).toEqual([])
  await expect(ctx.credentials.readRecord(RECORD)).resolves.toEqual(GRANT)
})

it('finds a sign-in stored before it loaded', async () => {
  const ctx = await world()
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(GRANT))
  await ctx.plugin(ChatGpt)
  await vi.waitFor(() => { expect(routes(ctx)).toEqual(['openai=OpenAI (ChatGPT)']) })
})

it('keeps the account for signing out when another adapter owns the openai route', async () => {
  const ctx = await world()
  ctx.llm.registerAdapter(['openai'], new OtherAdapter())
  const warned = vi.spyOn(ctx.logger, 'warn')
  await ctx.plugin(ChatGpt)
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(GRANT))
  await vi.waitFor(async () => { expect(await page(ctx)).toMatchObject({ display: { phase: 'connected' } }) })
  await vi.waitFor(() => {
    expect(warned).toHaveBeenCalledWith('chatgpt: the %s route could not be registered with the pi-ai adapter', 'openai')
  })
  expect(routes(ctx)).toEqual(['openai=openai'])

  await ctx.connectorAccounts.start(KEY, 'sign-out')
  expect(await page(ctx)).toMatchObject({ display: { phase: 'disconnected' } })
  expect(routes(ctx)).toEqual(['openai=openai'])
})

it('serves the models OpenAI lists for the account now, and no route for an account that lists none', async () => {
  const ctx = await world()
  const openai = catalog()
  const token = (expires: number) => ({ ...GRANT, payload: { ...GRANT.payload, expires } })
  await ctx.plugin(ChatGpt)
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(GRANT))
  await vi.waitFor(() => { expect(routes(ctx)).toEqual(['openai=OpenAI (ChatGPT)']) })

  // A refreshed token asks again, and the route follows the answer.
  openai.answer = { models: [ANSWER.models[1]] }
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(GRANT.payload.expires + 1)))
  await vi.waitFor(async () => { expect((await ctx.llm.listModels('openai')).map(model => model.id)).toEqual(['gpt-7-next']) })
  await expect(ctx.credentials.readRecord(MODELS)).resolves.toMatchObject({ kind: 'grant', payload: { models: [{ slug: 'gpt-7-next', visibility: 'list' }] } })

  // A model the list only names is served with the route's defaults.
  openai.answer = { models: [{ slug: 'gpt-bare', visibility: 'list' }] }
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(GRANT.payload.expires + 5)))
  await vi.waitFor(async () => {
    expect(await ctx.llm.listModels('openai')).toEqual([{ provider: 'openai', id: 'gpt-bare', name: 'gpt-bare', inputModalities: ['text'] }])
  })
  await expect(ctx.credentials.readRecord(MODELS)).resolves.toEqual({
    kind: 'grant', payload: { models: [{ slug: 'gpt-bare', display_name: 'gpt-bare', visibility: 'list', input_modalities: [], supported_reasoning_levels: [] }] },
  })

  openai.answer = { models: [] }
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(GRANT.payload.expires + 2)))
  await vi.waitFor(() => { expect(routes(ctx)).toEqual([]) })
  expect(await page(ctx)).toMatchObject({ display: { phase: 'connected', badge: { en: 'No models' } } })

  // Models listed again bring the route back.
  openai.answer = ANSWER
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(GRANT.payload.expires + 3)))
  await vi.waitFor(() => { expect(routes(ctx)).toEqual(['openai=OpenAI (ChatGPT)']) })
  expect(await page(ctx)).toMatchObject({ display: { phase: 'connected', badge: { en: 'Signed in' } } })
})

