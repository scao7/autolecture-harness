/** The account's model list: read from OpenAI's answer, kept beside the sign-in, and asked for once per stored token. */
import { Context } from '@deepseek-ai/cordis'
import { expect, it, onTestFinished, vi } from 'vitest'
import { AccountModels, listedModels, requestCatalog } from '../src/models.ts'
import { ANSWER, catalog, GRANT, host, LISTED, MODELS, RECORD } from './fixture.ts'

const token = (expires: number, access = 'stand-in-access') => ({ kind: 'grant', payload: { ...GRANT.payload, access, expires } }) as const

/** A list that follows the store of a Host and asks a stand-in for OpenAI's catalog; the clock stands at 1000. */
async function bench(answer: unknown = ANSWER) {
  const ctx = await host()
  const openai = { answer, asked: [] as string[], signal: undefined as AbortSignal | undefined }
  const models = new AccountModels(ctx, (access, signal) => {
    openai.asked.push(access)
    openai.signal = signal
    if (openai.answer instanceof Error) return Promise.reject(openai.answer)
    return openai.answer instanceof Promise ? openai.answer : Promise.resolve(openai.answer)
  }, () => 1000)
  const changes = vi.fn()
  models.observe(changes)
  return { ctx, models, openai, changes }
}

it('reads the listed models out of OpenAI\'s answer, in its order, with what it states about each', () => {
  expect(listedModels(ANSWER)).toEqual(LISTED)
  expect(listedModels({
    models: [
      null,
      'gpt-text',
      { slug: 'gpt-hidden', visibility: 'hide' },
      { visibility: 'list' },
      { slug: '', visibility: 'list' },
      { slug: 'gpt-bare', visibility: 'list' },
      // A model named twice is kept once, as first described.
      { slug: 'gpt-bare', display_name: 'Again', visibility: 'list' },
      { slug: 'gpt-odd', display_name: '', visibility: 'list', context_window: 0, input_modalities: ['text', 7], supported_reasoning_levels: ['low', { effort: 'high' }, {}, null] },
      { slug: 'gpt-half', display_name: 'Half', visibility: 'list', context_window: 1.5, input_modalities: 'text' },
    ],
  })).toEqual([
    { id: 'gpt-bare', name: 'gpt-bare', input: [], efforts: [] },
    { id: 'gpt-odd', name: 'gpt-odd', input: ['text'], efforts: ['low', 'high'] },
    { id: 'gpt-half', name: 'Half', input: [], efforts: [] },
  ])
})

it('refuses an answer without a models array and names what it holds instead', () => {
  expect(() => listedModels({ data: [], object: 'list' })).toThrow('no "models" array (it has: data, object)')
  expect(() => listedModels({ models: {} })).toThrow('(it has: models)')
  expect(() => listedModels('gateway timeout')).toThrow('(it has: string)')
  expect(() => listedModels(null)).toThrow('(it has: object)')
})

it('asks OpenAI for the catalog of the account that owns the token', async () => {
  const openai = catalog()
  const signal = new AbortController().signal
  await expect(requestCatalog('stand-in-access', signal)).resolves.toEqual(ANSWER)
  expect(openai).toMatchObject({ calls: 1, authorization: 'Bearer stand-in-access', signal })

  openai.answer = new Response('{"error":"expired"}', { status: 401 })
  await expect(requestCatalog('stand-in-access', signal)).rejects.toThrow('answered with status 401')
})

it('knows no list without a sign-in, and removes one kept from an earlier sign-in', async () => {
  const { ctx, models, openai } = await bench()
  await ctx.credentials.modifyRecord(MODELS, () => Promise.resolve({ kind: 'grant', payload: ANSWER }))
  await models.sync()
  expect(models.list()).toBeUndefined()
  expect(models.missing()).toBe(true)
  expect(openai.asked).toEqual([])
  await expect(ctx.credentials.readRecord(MODELS)).resolves.toBeUndefined()

  // An API key in the sign-in's record is no sign-in, and nothing is left to remove.
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve({ kind: 'api-key', key: 'stand-in-key' }))
  await models.sync()
  expect(models.list()).toBeUndefined()
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve({ kind: 'grant', payload: { access: 'stand-in-access' } }))
  await models.sync()
  expect(models.list()).toBeUndefined()
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve({ kind: 'grant', payload: 'not a sign-in' }))
  await models.sync()
  expect(openai.asked).toEqual([])
})

it('asks once per stored token and keeps the list in the fields of OpenAI\'s answer', async () => {
  const { ctx, models, openai, changes } = await bench()
  onTestFinished(models.follow())
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(60_000)))
  await vi.waitFor(() => { expect(models.list()).toEqual(LISTED) })
  expect(models.missing()).toBe(false)
  expect(openai.asked).toEqual(['stand-in-access'])
  // The request and the arrival of its answer are each published.
  expect(changes).toHaveBeenCalledTimes(2)
  await expect(ctx.credentials.readRecord(MODELS)).resolves.toEqual({
    kind: 'grant', payload: { models: ANSWER.models.slice(0, 2) },
  })

  // The same token does not ask again.
  await models.sync()
  expect(openai.asked).toHaveLength(1)

  // A refreshed token does; the same answer rewrites nothing.
  const written = vi.spyOn(ctx.credentials, 'modifyRecord')
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(70_000, 'refreshed-access')))
  await vi.waitFor(() => { expect(openai.asked).toEqual(['stand-in-access', 'refreshed-access']) })
  await models.sync()
  expect(written).toHaveBeenCalledTimes(1)

  openai.answer = { models: [ANSWER.models[1]] }
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(80_000)))
  await vi.waitFor(() => { expect(models.list()).toEqual([LISTED[1]]) })
  await expect(ctx.credentials.readRecord(MODELS)).resolves.toEqual({ kind: 'grant', payload: { models: [ANSWER.models[1]] } })

  // Another record's change is not the sign-in's.
  await ctx.credentials.modifyRecord(MODELS, current => Promise.resolve(current))
  expect(openai.asked).toHaveLength(3)
})

it('uses the kept list while the stored token has expired, and asks nothing with it', async () => {
  const { ctx, models, openai } = await bench()
  await ctx.credentials.modifyRecord(MODELS, () => Promise.resolve({ kind: 'grant', payload: { models: ANSWER.models.slice(0, 2) } }))
  // The clock stands at 1000: a token expiring within the margin is left for the adapter to refresh.
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(1000 + 29_999)))
  await models.sync()
  expect(models.list()).toEqual(LISTED)
  expect(openai.asked).toEqual([])
})

it('knows no list when the token has expired and nothing usable is kept', async () => {
  const { ctx, models } = await bench()
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(1)))
  await models.sync()
  expect(models.list()).toBeUndefined()
  expect(models.missing()).toBe(true)

  for (const kept of [{ kind: 'api-key', key: 'stand-in-key' }, { kind: 'grant', payload: { id: 'something else' } }] as const) {
    await ctx.credentials.modifyRecord(MODELS, () => Promise.resolve(kept))
    await models.sync()
    expect(models.list()).toBeUndefined()
  }
})

it('keeps the list it knows when OpenAI does not answer, and asks again at the next look', async () => {
  const { ctx, models, openai } = await bench(new Error('the network is unreachable'))
  const warned = vi.spyOn(ctx.logger, 'warn')
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(60_000)))
  await models.sync()
  expect(models.list()).toBeUndefined()
  expect(models.missing()).toBe(true)
  expect(warned).toHaveBeenCalledWith('chatgpt: OpenAI did not list the account\'s models; the list known so far stays')

  openai.answer = ANSWER
  await models.sync()
  expect(models.list()).toEqual(LISTED)

  // An answer that cannot be read leaves the list as it was.
  openai.answer = { data: [] }
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(70_000)))
  await models.sync()
  expect(models.list()).toEqual(LISTED)
  expect(openai.asked).toHaveLength(3)
})

it('counts a list being asked for as not missing, and ends the request when it stops following', async () => {
  const { ctx, models, openai, changes } = await bench(new Promise(() => undefined))
  const stop = models.follow()
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(token(60_000)))
  await vi.waitFor(() => { expect(openai.asked).toHaveLength(1) })
  expect(models.missing()).toBe(false)
  expect(openai.signal?.aborted).toBe(false)

  stop()
  expect(openai.signal?.aborted).toBe(true)
  // A listener that left hears nothing more.
  const unobserve = models.observe(changes)
  unobserve()
  changes.mockClear()
  models.observe(changes)()
  expect(changes).not.toHaveBeenCalled()
})

it('reports a store it cannot read and stays as it was', async () => {
  const ctx = new Context()
  onTestFinished(async () => { await ctx.fiber.dispose() })
  ctx.provide('credentials', { readRecord: () => Promise.reject(new Error('the credentials document is not valid YAML')) })
  const warned = vi.spyOn(ctx.logger, 'warn')
  const models = new AccountModels(ctx)
  await models.sync()
  expect(models.list()).toBeUndefined()
  expect(warned).toHaveBeenCalledWith('chatgpt: the account\'s model list could not be brought up to date')
})
