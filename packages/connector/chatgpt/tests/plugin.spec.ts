/** The ChatGPT plugin over the real account registry and pi-ai adapter: its Plugins page account and its `openai` route. */
import type { Context } from '@deepseek-ai/cordis'
import ConnectorAccounts from '@deepseek-ai/dsh-client-ui-connector-account'
import type { ConnectorAccountEntry } from '@deepseek-ai/dsh-client-ui-connector-account/types'
import LlmRuntime, { LlmAdapter } from '@deepseek-ai/dsh-llm'
import * as LlmPiAi from '@deepseek-ai/dsh-llm-pi-ai'
import { expect, it, vi } from 'vitest'
import * as ChatGpt from '../src/index.ts'
import { GRANT, host, INSTALLATION, RECORD } from './fixture.ts'

const KEY = '@autolecture/dsh-chatgpt'

class OtherAdapter extends LlmAdapter {
  override async * stream(): AsyncIterable<never> {
    throw new Error('this adapter must never stream')
  }
}

/** A Host with the account registry and the pi-ai adapter, which offers its own OpenAI flow and serves no route yet. */
async function world() {
  const ctx = await host()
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
  // The route names no key, so the adapter authenticates its requests with the stored sign-in.
  await expect(ctx.llm.listModels('openai')).resolves.not.toHaveLength(0)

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
  expect(warned).toHaveBeenCalledWith('chatgpt: the %s route could not be registered with the pi-ai adapter', 'openai')
  expect(routes(ctx)).toEqual(['openai=openai'])

  await ctx.connectorAccounts.start(KEY, 'sign-out')
  expect(await page(ctx)).toMatchObject({ display: { phase: 'disconnected' } })
  expect(routes(ctx)).toEqual(['openai=openai'])
})
