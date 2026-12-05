/** What the Plugins page shows for al-mcp on this computer, and how the section follows the MCP manager. */

import { expect, it, onTestFinished, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import type { McpManagedServerStatus, McpManagedServerView } from '@deepseek-ai/dsh-mcp-manager/types'
import { localAccount, present, startFailure } from '../src/account.ts'
import { LOCAL } from '../src/locales.ts'
import type { LocalServer } from '../src/shared.ts'

const server: LocalServer = { shown: '~/al-mcp/.venv/bin/al-mcp', command: '/home/me/al-mcp/.venv/bin/al-mcp', args: [], env: {} }
const blank: LocalServer = { shown: '', command: '', args: [], env: {} }
const closed = { closeConfirmed: true }
const ENOENT = 'mcp-client(autolecture-local): startup: Error: spawn al-mcp ENOENT'

it('says how many tools a running server gives, and how to open the work page', () => {
  const display = present({ status: { state: 'connected', toolCount: 44, connectedAt: 1 }, lastError: undefined }, server)
  expect(display.phase).toBe('connected')
  expect(display.status).toEqual({ zh: '运行中 · 44 个工具', en: 'Running · 44 tools' })
  const started = /^Started by ~\/al-mcp\/\.venv\/bin\/al-mcp\. .* type \/workpage-local /
  expect(display.detail).toMatchObject({ en: expect.stringMatching(started) as string })
  expect(display.failure).toBeUndefined()
  expect(display.buttons.map(button => button.command)).toEqual([{ kind: 'start', operation: 'restart' }])
})

it('shows checking until the manager lists the server, a first start as starting, and a repeated one with its reason', () => {
  expect(present({ status: undefined, lastError: undefined }, server)).toEqual({ phase: 'checking', status: LOCAL.status.checking, buttons: [], notes: [] })
  const first = present({ status: { state: 'connecting', attempt: 0 }, lastError: undefined }, server)
  expect(first).toMatchObject({ phase: 'connecting', detail: { en: 'Starting it with ~/al-mcp/.venv/bin/al-mcp.' }, buttons: [] })
  const again = present({ status: { state: 'connecting', attempt: 2 }, lastError: ENOENT }, server)
  expect(again.phase).toBe('unavailable')
  expect(again.failure?.details).toEqual([ENOENT])
  const waiting = present({ status: { state: 'reconnecting', attempt: 1, maxAttempts: 3, nextRetryAtMs: 0, lastError: ENOENT }, lastError: undefined }, server)
  expect(waiting).toMatchObject({ phase: 'unavailable', status: LOCAL.status.stopped, badge: LOCAL.badge.stopped, failure: { details: [ENOENT] } })
})

it('names the command and what to change for each way a start fails', () => {
  const text = (lastError: string | undefined, of: LocalServer = server) => {
    const failure = startFailure(of, lastError).text
    return typeof failure === 'string' ? failure : failure.en
  }
  expect(text(undefined, blank)).toMatch(/^No command is set\. Open AutoLecture \(this computer\) under Components below/)
  expect(text('startup: Error: spawn x ENOENT')).toMatch(/^This computer has no program ~\/al-mcp\/\.venv\/bin\/al-mcp\. Install al-mcp/)
  expect(text('startup: Error: spawn x EACCES')).toMatch(/is not allowed to run/)
  expect(text('startup: Error: spawn x EPERM')).toMatch(/is not allowed to run/)
  expect(text('startup: SdkError: Connection closed')).toMatch(/ran but did not answer as AutoLecture\. Run ~\/al-mcp\/\.venv\/bin\/al-mcp --version/)
  expect(text(undefined)).toMatch(/ran but did not answer as AutoLecture/)
  expect(startFailure(server, 'startup: SdkError: Connection closed').details).toEqual(['startup: SdkError: Connection closed'])
  expect(startFailure(server, '')).not.toHaveProperty('details')
  expect(startFailure(server, undefined)).not.toHaveProperty('details')
  expect(startFailure(blank, 'ignored')).toEqual({ text: LOCAL.failure.blank })
  // The command is written as the user wrote it, whatever characters it has.
  expect(text('ENOENT', { ...server, shown: '/opt/$&/al-mcp' })).toMatch(/^This computer has no program \/opt\/\$&\/al-mcp\. /)
})

it('offers Retry only where a restart can help, with the reason each status carries', () => {
  const shown = (status: McpManagedServerStatus | undefined, of: LocalServer = server) => {
    const display = present({ status, lastError: undefined }, of)
    return { phase: display.phase, retry: display.buttons.map(button => button.label), details: display.failure?.details }
  }
  const retry = [LOCAL.action.retry]
  expect(shown(undefined, blank)).toEqual({ phase: 'unavailable', retry: [], details: undefined })
  expect(shown({ state: 'failed', reason: 'gave-up', lastError: 'x' })).toEqual({ phase: 'unavailable', retry, details: ['x'] })
  expect(shown({ state: 'failed', reason: 'reconnect-disabled', lastError: 'y' })).toEqual({ phase: 'unavailable', retry, details: ['y'] })
  expect(shown({ state: 'failed', reason: 'load', lastError: 'z' })).toEqual({ phase: 'unavailable', retry, details: ['z'] })
  expect(shown({ state: 'failed', reason: 'unclosed-generation', lastError: 'u' })).toEqual({ phase: 'unavailable', retry: [], details: ['u'] })
  expect(shown({ state: 'failed', reason: 'cleanup', result: { ...closed, cleanupError: 'c' } })).toEqual({ phase: 'unavailable', retry: [], details: ['c'] })
  expect(shown({ state: 'closed', result: closed })).toEqual({ phase: 'unavailable', retry, details: undefined })
  expect(shown({ state: 'waiting-credentials', lastError: 'w' })).toEqual({ phase: 'unavailable', retry, details: ['w'] })
  expect(shown({ state: 'waiting-authorization', reason: 'missing', lastError: 'a' })).toEqual({ phase: 'unavailable', retry, details: undefined })
  expect(shown({ state: 'disabled' })).toEqual({ phase: 'unavailable', retry, details: undefined })
})

it('follows the manager\'s status for its own server, keeps the last reason while it tries again, and restarts it for the page', async () => {
  const ctx = new Context()
  onTestFinished(async () => { await ctx.fiber.dispose() })
  const manager = { servers: [] as McpManagedServerView[], list: () => manager.servers, restart: vi.fn(async (_name: string) => {}) }
  ctx.provide('mcpManager', manager)
  const account = localAccount(ctx, server)
  expect(account).toMatchObject({
    key: '@autolecture/dsh-autolecture-local', packageName: '@autolecture/dsh-autolecture-local', operations: [{ kind: 'restart' }],
    copy: { title: LOCAL.title, hint: LOCAL.hint, activation: LOCAL.activation },
  })
  const { source } = account
  const changed = vi.fn()
  const off = source.observe(changed)
  expect(source.snapshot()).toEqual({ account: { status: undefined, lastError: undefined } })
  const report = async (status: McpManagedServerStatus, name = 'autolecture-local') => {
    manager.servers = [{ name, configured: true, status }]
    await ctx.parallel('mcp-manager/status', name, status)
  }

  // The AutoLecture server's status is the other plugin's.
  await report({ state: 'waiting-authorization', reason: 'missing', lastError: 'no grant' }, 'autolecture')
  expect(changed).not.toHaveBeenCalled()
  expect(source.snapshot().account).toEqual({ status: undefined, lastError: undefined })

  await report({ state: 'reconnecting', attempt: 1, maxAttempts: 3, nextRetryAtMs: 0, lastError: ENOENT })
  expect(changed).toHaveBeenCalledTimes(1)
  await report({ state: 'connecting', attempt: 1 })
  expect(source.snapshot().account).toEqual({ status: { state: 'connecting', attempt: 1 }, lastError: ENOENT })
  expect(account.present(source.snapshot())).toMatchObject({
    phase: 'unavailable', failure: { text: { en: expect.stringMatching(/^This computer has no program/) as string }, details: [ENOENT] },
  })

  source.refresh()
  const id = await source.start('restart')
  expect(manager.restart).toHaveBeenCalledWith('autolecture-local')
  expect(source.snapshot()).toEqual({ account: { status: { state: 'connecting', attempt: 1 }, lastError: undefined }, result: { id, kind: 'restart', outcome: 'succeeded' } })
  expect(changed).toHaveBeenCalledTimes(3)
  await source.cancel(id)

  await report({ state: 'failed', reason: 'gave-up', lastError: 'x' })
  await report({ state: 'connected', toolCount: 44, connectedAt: 1 })
  expect(source.snapshot().account).toEqual({ status: { state: 'connected', toolCount: 44, connectedAt: 1 }, lastError: undefined })
  expect(account.present(source.snapshot()).phase).toBe('connected')
  off()
  await report({ state: 'closed', result: closed })
  expect(changed).toHaveBeenCalledTimes(5)
})
