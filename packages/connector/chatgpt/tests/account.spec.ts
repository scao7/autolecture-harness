/** The ChatGPT account follows the stored sign-in, runs sign-in and sign-out through the seams, and shows the section. */
import { createServer, type AddressInfo, type Server } from 'node:net'
import { Context } from '@deepseek-ai/cordis'
import type { AuthorizationSession } from '@deepseek-ai/dsh-authorization'
import type { ConnectorOperationId } from '@deepseek-ai/dsh-client-ui-connector-account/types'
import type { CredentialRecordInfo } from '@deepseek-ai/dsh-credentials'
import type { LocalizedText } from '@deepseek-ai/dsh-package-manifest'
import { expect, it, onTestFinished, vi } from 'vitest'
import { ChatGptAccount, COPY, present, type ChatGptAccountView } from '../src/account.ts'
import { browserFlow, flow, GRANT, host, INSTALLATION, RECORD, SIGN_IN_PAGE } from './fixture.ts'

const OPERATION = 'operation-1' as ConnectorOperationId
const SIGN_IN = 'Sign in with ChatGPT'
const CONNECT = { kind: 'start', operation: 'connect' }
/** Matches the section's text by the languages a case names. */
const text = (languages: Readonly<Record<string, string>>): LocalizedText => expect.objectContaining(languages) as LocalizedText

/** An account that follows the store of a Host; port 0 asks the system for a free callback port. */
async function bench(callbackPort = 0) {
  const ctx = await host()
  const account = new ChatGptAccount(ctx, callbackPort)
  const changes = vi.fn()
  account.observe(changes)
  onTestFinished(account.follow())
  await shows(account, { account: 'absent' })
  return { ctx, account, changes }
}

async function shows(account: ChatGptAccount, expected: Partial<ChatGptAccountView> | object): Promise<void> {
  await vi.waitFor(() => { expect(account.snapshot()).toMatchObject(expected) })
}

/** Hold a loopback port the way another program's sign-in does. */
async function occupied(): Promise<Server & { port: number }> {
  const server = createServer()
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve) })
  onTestFinished(() => { server.close() })
  return Object.assign(server, { port: (server.address() as AddressInfo).port })
}

it('shows checking until the store answers, then the sign-in button with what signing in means', () => {
  expect(present({ account: undefined })).toEqual({ phase: 'checking', status: text({ en: 'Checking sign-in', zh: '正在检查登录状态' }), buttons: [], notes: [] })
  const signedOut = present({ account: 'absent' })
  expect(signedOut).toMatchObject({ phase: 'disconnected', status: { en: 'Not signed in' }, badge: { zh: '未登录' }, connect: CONNECT, notes: [] })
  // OpenAI's button name is the same string in every language.
  expect(signedOut.buttons).toEqual([{ label: SIGN_IN, command: CONNECT, variant: 'primary' }])
  expect(COPY.activation.connect).toBe(SIGN_IN)
  for (const said of [signedOut.detail, COPY.activation.body]) {
    expect(said).toMatchObject({ en: expect.stringContaining('counts against that plan') as string, zh: expect.stringContaining('用量计入该套餐') as string })
    expect(said).toMatchObject({ en: expect.stringContaining('one installation ID to OpenAI') as string, zh: expect.stringContaining('向 OpenAI 发送本安装的一个标识符') as string })
  }
  expect(signedOut.failure).toBeUndefined()
  expect(COPY).toMatchObject({ title: { en: 'ChatGPT account' }, hint: { en: 'Sign-in must be completed in a browser on the computer running this app.' } })
})

it('shows a stored sign-in with Sign out behind a confirmation, and a store that cannot be read as unavailable', () => {
  const signedIn = present({ account: 'stored' })
  expect(signedIn).toMatchObject({ phase: 'connected', status: { en: 'Signed in' }, badge: { zh: '已登录' }, detail: { en: expect.stringContaining('counts against your ChatGPT plan') as string } })
  expect(signedIn.buttons).toEqual([{
    label: text({ en: 'Sign out', zh: '退出登录' }), command: { kind: 'start', operation: 'sign-out' },
    confirm: { title: text({ en: 'Sign out of ChatGPT?' }), body: text({ en: expect.stringContaining('deletes the ChatGPT sign-in saved on this computer') as string }), label: text({ en: 'Sign out' }) },
  }])
  expect(signedIn.connect).toBeUndefined()
  expect(present({ account: 'unreadable' })).toMatchObject({ phase: 'unavailable', status: { en: 'Cannot check sign-in right now' }, badge: { en: 'Unavailable' }, buttons: [] })
})

it('follows a running sign-in with its page and Cancel', () => {
  const running = (phase: 'starting' | 'waiting-browser' | 'exchanging') =>
    present({ account: 'absent', operation: { id: OPERATION, kind: 'connect', phase, cancellable: true } })
  expect(running('waiting-browser')).toMatchObject({ phase: 'connecting', status: { zh: '等待你在浏览器中登录' }, badge: { en: 'Signing in' }, detail: { en: expect.stringContaining('OpenAI sign-in page is open') as string } })
  expect(running('waiting-browser').buttons).toEqual([
    { label: text({ en: 'Open sign-in page' }), command: { kind: 'open' }, variant: 'primary' },
    { label: text({ en: 'Cancel' }), command: { kind: 'cancel' }, variant: 'ghost' },
  ])
  for (const phase of ['starting', 'exchanging'] as const) {
    expect(running(phase)).toMatchObject({ phase: 'connecting', status: { en: 'Signing in' }, detail: { en: 'Finishing sign-in with OpenAI.' }, buttons: [{ command: { kind: 'cancel' } }] })
  }
})

it('explains a busy callback port in each language and reports any other failure with its diagnostic', () => {
  const failed = (failure: NonNullable<ChatGptAccountView['result']>['failure']) =>
    present({ account: 'absent', result: { id: OPERATION, kind: 'connect', outcome: 'failed', ...failure === undefined ? {} : { failure } } })
  expect(failed({ reason: 'port-busy' }).failure).toEqual({
    text: text({ en: expect.stringContaining('Port 1455 on this computer is in use') as string, zh: expect.stringContaining('1455 端口正被占用') as string }),
  })
  expect(failed({ reason: 'port-busy' }).failure?.text).toMatchObject({ en: expect.stringContaining('Codex CLI') as string })
  expect(failed({ reason: 'flow', message: 'OAuth state mismatch' }).failure).toEqual({
    text: text({ en: 'Sign-in was not completed. Try again.', zh: '登录未完成，请重试。' }), details: ['OAuth state mismatch'],
  })
  // A failed attempt leaves the button in place for the next one.
  expect(failed({ reason: 'port-busy' })).toMatchObject({ phase: 'disconnected', buttons: [{ label: SIGN_IN }] })
  expect(present({ account: 'absent', result: { id: OPERATION, kind: 'connect', outcome: 'cancelled' } }).failure).toBeUndefined()
})

it('follows a sign-in stored or removed elsewhere, and does not take an API key in the same record for one', async () => {
  const { ctx, account, changes } = await bench()
  changes.mockClear()
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(GRANT))
  await shows(account, { account: 'stored' })
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve({ kind: 'api-key', key: 'stand-in-key' }))
  await shows(account, { account: 'absent' })
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(GRANT))
  await shows(account, { account: 'stored' })
  await ctx.credentials.deleteRecord(RECORD)
  await shows(account, { account: 'absent' })
  expect(changes).toHaveBeenCalledTimes(4)
  // Another record's change is not this account's.
  await ctx.credentials.modifyRecord(INSTALLATION, () => Promise.resolve({ kind: 'grant', payload: { id: 'installation' } }))
  expect(changes).toHaveBeenCalledTimes(4)
})

it('signs in through the flow: reports its page, leaves its question unanswered, and stores the sign-in once the callback arrives', async () => {
  const { ctx, account } = await bench()
  const openai = browserFlow(ctx)
  const phases: (string | undefined)[] = []
  account.observe(() => { phases.push(account.snapshot().operation?.phase) })

  const id = await account.start('connect')
  await shows(account, { account: 'absent', operation: { id, kind: 'connect', phase: 'waiting-browser', cancellable: true, authorizationUrl: SIGN_IN_PAGE } })
  expect(account.snapshot().result).toBeUndefined()
  expect(openai.seen).toMatchObject({ method: 'oauth', question: 'asked', released: false })
  // A second press joins the sign-in that runs.
  await expect(account.start('connect')).resolves.toBe(id)
  expect(openai.attempts.runs).toBe(1)

  openai.callback()
  await shows(account, { account: 'stored', result: { id, kind: 'connect', outcome: 'succeeded' } })
  expect(account.snapshot().operation).toBeUndefined()
  // The notice before the page changes nothing; the one after it is the exchange, which no longer has a page to open.
  expect(phases).toEqual(['starting', 'waiting-browser', 'exchanging', 'exchanging', undefined])
  expect(openai.seen).toMatchObject({ question: 'withdrawn', released: true })
  await expect(ctx.credentials.readRecord(RECORD)).resolves.toEqual(GRANT)
})

it('cancels a running sign-in, which ends the flow\'s wait so its callback port is released', async () => {
  const { ctx, account } = await bench()
  const openai = browserFlow(ctx)
  const id = await account.start('connect')
  await shows(account, { operation: { phase: 'waiting-browser' } })

  // Another operation's identity cancels nothing.
  await account.cancel(OPERATION)
  expect(account.snapshot().operation).toMatchObject({ id })

  await account.cancel(id)
  expect(account.snapshot()).toEqual({ account: 'absent', result: { id, kind: 'connect', outcome: 'cancelled' } })
  await vi.waitFor(() => { expect(openai.seen).toMatchObject({ question: 'withdrawn', released: true }) })
  await expect(ctx.credentials.describeRecord(RECORD)).resolves.toMatchObject({ configured: false })

  // What a cancelled attempt's flow still reports reaches no attempt.
  const before = account.snapshot()
  openai.seen.session?.notify({ message: 'Too late.', url: 'https://auth.openai.com/late' })
  expect(account.snapshot()).toEqual(before)

  // The next sign-in is a new operation.
  const next = await account.start('connect')
  expect(next).not.toBe(id)
  await shows(account, { operation: { id: next, phase: 'waiting-browser' } })
  expect(account.snapshot().result).toBeUndefined()
  await account.cancel(next)
})

it('reports a busy callback port without starting the flow, and signs in once the port is free', async () => {
  const other = await occupied()
  const { ctx, account } = await bench(other.port)
  const openai = browserFlow(ctx)

  const id = await account.start('connect')
  await shows(account, { account: 'absent', result: { id, kind: 'connect', outcome: 'failed', failure: { reason: 'port-busy' } } })
  expect(openai.attempts.runs).toBe(0)

  await new Promise<void>((resolve) => { other.close(() => { resolve() }) })
  const retry = await account.start('connect')
  await shows(account, { operation: { id: retry, phase: 'waiting-browser' } })
  openai.callback()
  await shows(account, { account: 'stored', result: { id: retry, outcome: 'succeeded' } })
})

it('reports a flow that fails with its diagnostic on one line, cut to a length the section can show', async () => {
  const { ctx, account } = await bench()
  let failure: unknown = new Error(`OpenAI OAuth token request failed (400):\n  {"error":"invalid_grant"}${' x'.repeat(400)}`)
  flow(ctx, async () => {
    await Promise.resolve()
    throw failure
  })

  const id = await account.start('connect')
  await shows(account, { result: { id, kind: 'connect', outcome: 'failed', failure: { reason: 'flow' } } })
  const first = account.snapshot().result?.failure
  expect(first).toMatchObject({
    message: expect.stringMatching(/^OpenAI OAuth token request failed \(400\): \{"error":"invalid_grant"\} x x/u) as string,
  })
  expect(first?.reason === 'flow' ? first.message.length : 0).toBe(300)

  // Whatever a flow rejects with is reported, error or not.
  failure = 'refused'
  await account.start('connect')
  await shows(account, { result: { failure: { reason: 'flow', message: 'refused' } } })
})

it('reports a callback port that cannot be probed as a failed sign-in', async () => {
  // Above the port range, so binding throws instead of reporting the port in use.
  const { ctx, account } = await bench(65536)
  const openai = browserFlow(ctx)
  await account.start('connect')
  await shows(account, { result: { outcome: 'failed', failure: { reason: 'flow', message: expect.stringContaining('65536') as string } } })
  expect(openai.attempts.runs).toBe(0)
})

it('leaves a question without its own signal unanswered until the attempt is cancelled, and rejects one already withdrawn', async () => {
  const { ctx, account } = await bench()
  const asked: string[] = []
  const settle = (name: string, session: AuthorizationSession, signal?: AbortSignal): Promise<void> =>
    session.prompt({ kind: 'text', message: name, ...signal === undefined ? {} : { signal } }).then(
      () => { asked.push(`${name}: answered`) },
      (error: unknown) => { asked.push(`${name}: ${error instanceof Error ? error.constructor.name : 'not an error'}`) },
    )
  flow(ctx, async (session) => {
    await settle('withdrawn', session, AbortSignal.abort())
    session.notify({ message: 'Open the page.', url: SIGN_IN_PAGE })
    await settle('open', session)
    session.signal.throwIfAborted()
  })

  const id = await account.start('connect')
  await shows(account, { operation: { phase: 'waiting-browser' } })
  // A plain error, not a decline: the seam would settle a declined attempt as cancelled by the person.
  expect(asked).toEqual(['withdrawn: Error'])
  await account.cancel(id)
  await vi.waitFor(() => { expect(asked).toEqual(['withdrawn: Error', 'open: Error']) })
  expect(account.snapshot().result).toMatchObject({ outcome: 'cancelled' })
})

it('signs out by deleting the ChatGPT sign-in and nothing else', async () => {
  const { ctx, account } = await bench()
  const installation = { kind: 'grant', payload: { id: '5d0c3d5e-58a5-4be0-9f0f-6d0a3f1f0e11' } } as const
  await ctx.credentials.modifyRecord(INSTALLATION, () => Promise.resolve(installation))
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(GRANT))
  await shows(account, { account: 'stored' })

  const id = await account.start('sign-out')
  expect(account.snapshot()).toEqual({ account: 'absent', result: { id, kind: 'sign-out', outcome: 'succeeded' } })
  await expect(ctx.credentials.describeRecord(RECORD)).resolves.toMatchObject({ configured: false })
  await expect(ctx.credentials.readRecord(INSTALLATION)).resolves.toEqual(installation)

  // An API key in the same record is not a ChatGPT sign-in, so signing out leaves it.
  const key = { kind: 'api-key', key: 'stand-in-key' } as const
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(key))
  await account.start('sign-out')
  await expect(ctx.credentials.readRecord(RECORD)).resolves.toEqual(key)
})

it('stops following and cancels a running sign-in when its disposer runs', async () => {
  const ctx = await host()
  const openai = browserFlow(ctx)
  const account = new ChatGptAccount(ctx, 0)
  const stop = account.follow()
  const id = await account.start('connect')
  await shows(account, { operation: { phase: 'waiting-browser' } })

  stop()
  await shows(account, { account: 'absent', result: { id, outcome: 'cancelled' } })
  await vi.waitFor(() => { expect(openai.seen.released).toBe(true) })
  await ctx.credentials.modifyRecord(RECORD, () => Promise.resolve(GRANT))
  expect(account.snapshot().account).toBe('absent')
  // Disposing with no sign-in running only stops following.
  account.follow()()
})

/** A credential store stand-in whose reads the case settles one by one. */
function store() {
  const reads: PromiseWithResolvers<CredentialRecordInfo>[] = []
  const ctx = new Context()
  onTestFinished(async () => { await ctx.fiber.dispose() })
  ctx.provide('credentials', {
    describeRecord: () => {
      const read = Promise.withResolvers<CredentialRecordInfo>()
      reads.push(read)
      return read.promise
    },
  })
  const account = new ChatGptAccount(ctx, 0)
  const changes = vi.fn()
  account.observe(changes)
  return { ctx, account, changes, reads }
}

it('shows a store that cannot be read as unreadable, and reads it again when a page asks', async () => {
  const { account, reads, changes } = store()
  onTestFinished(account.follow())
  reads[0]?.reject(new Error('the credentials document is not valid YAML'))
  await shows(account, { account: 'unreadable' })
  expect(changes).toHaveBeenCalledTimes(1)

  account.refresh()
  expect(reads).toHaveLength(2)
  reads[1]?.resolve({ configured: true, kind: 'grant', writable: true })
  await shows(account, { account: 'stored' })

  // A read that finds nothing new publishes nothing.
  account.refresh()
  reads[2]?.resolve({ configured: true, kind: 'grant', writable: true })
  await vi.waitFor(() => { expect(reads).toHaveLength(3) })
  expect(changes).toHaveBeenCalledTimes(2)
})

it('answers with the latest read when a change arrives during an earlier one', async () => {
  const { account, reads, changes } = store()
  account.refresh()
  account.refresh()
  reads[1]?.resolve({ configured: false, writable: true })
  await shows(account, { account: 'absent' })
  // The earlier read saw the record before it was removed.
  reads[0]?.resolve({ configured: true, kind: 'grant', writable: true })
  await Promise.resolve()
  await Promise.resolve()
  expect(account.snapshot().account).toBe('absent')
  expect(changes).toHaveBeenCalledTimes(1)
})

it('does not read the store for a page while a sign-in runs', async () => {
  const { ctx, account } = await bench()
  browserFlow(ctx)
  const describe = vi.spyOn(Object.getPrototypeOf(ctx.credentials) as { describeRecord: () => unknown }, 'describeRecord')
  const id = await account.start('connect')
  await shows(account, { operation: { phase: 'waiting-browser' } })
  describe.mockClear()
  account.refresh()
  expect(describe).not.toHaveBeenCalled()
  await account.cancel(id)
  account.refresh()
  expect(describe).toHaveBeenCalled()
})
