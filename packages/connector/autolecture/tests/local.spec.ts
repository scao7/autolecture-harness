/** What the Plugins page shows for al-mcp on this computer, and the work page address. */

import { expect, it } from 'vitest'
import { present, startFailure } from '../src/local.ts'
import { workPageAddress, type LocalServer } from '../src/shared.ts'

const server: LocalServer = { shown: '~/al-mcp/.venv/bin/al-mcp', command: '/home/me/al-mcp/.venv/bin/al-mcp', args: [], env: {} }
const blank: LocalServer = { shown: '', command: '', args: [], env: {} }
const closed = { closeConfirmed: true }

it('says how many tools a running server gives', () => {
  const display = present({ status: { state: 'connected', toolCount: 44, connectedAt: 1 }, lastError: undefined }, server)
  expect(display.phase).toBe('connected')
  expect(display.status).toEqual({ zh: '运行中 · 44 个工具', en: 'Running · 44 tools' })
  expect(display.failure).toBeUndefined()
  expect(display.buttons.map(button => button.command)).toEqual([{ kind: 'start', operation: 'restart' }])
})

it('shows a first start as starting and a repeated one with the reason it is repeated', () => {
  expect(present({ status: { state: 'connecting', attempt: 0 }, lastError: undefined }, server).phase).toBe('connecting')
  const again = present({ status: { state: 'connecting', attempt: 2 }, lastError: 'mcp-client(autolecture): startup: Error: spawn al-mcp ENOENT' }, server)
  expect(again.phase).toBe('unavailable')
  expect(again.failure?.details).toEqual(['mcp-client(autolecture): startup: Error: spawn al-mcp ENOENT'])
})

it('names the command and what to change for each way a start fails', () => {
  const text = (lastError: string | undefined, of: LocalServer = server) => {
    const failure = startFailure(of, lastError).text
    return typeof failure === 'string' ? failure : failure.en
  }
  expect(text(undefined, blank)).toMatch(/^No command is set\./)
  expect(text('startup: Error: spawn x ENOENT')).toMatch(/^This computer has no program ~\/al-mcp\/\.venv\/bin\/al-mcp\. Install al-mcp/)
  expect(text('startup: Error: spawn x EACCES')).toMatch(/is not allowed to run/)
  expect(text('startup: SdkError: Connection closed')).toMatch(/ran but did not answer as AutoLecture\. Run ~\/al-mcp\/\.venv\/bin\/al-mcp --version/)
  expect(startFailure(server, 'startup: SdkError: Connection closed').details).toEqual(['startup: SdkError: Connection closed'])
})

it('offers Retry only where a restart can help', () => {
  const retry = (display: ReturnType<typeof present>) => display.buttons.length === 1
  expect(retry(present({ status: undefined, lastError: undefined }, blank))).toBe(false)
  expect(retry(present({ status: { state: 'failed', reason: 'gave-up', lastError: 'x' }, lastError: 'x' }, server))).toBe(true)
  expect(retry(present({ status: { state: 'closed', result: closed }, lastError: undefined }, server))).toBe(true)
  expect(retry(present({ status: { state: 'failed', reason: 'cleanup', result: closed }, lastError: undefined }, server))).toBe(false)
})

it('finds the work page address in what open_canvas answers', () => {
  expect(workPageAddress('the canvas of demo is open at http://127.0.0.1:52978/ — on this computer only; Server pid 7.')).toBe('http://127.0.0.1:52978/')
  expect(workPageAddress('Work page of demo: http://127.0.0.1:8123/')).toBe('http://127.0.0.1:8123/')
  expect(workPageAddress('open_canvas: no folder at /nowhere')).toBeUndefined()
  expect(workPageAddress('see https://example.com/')).toBeUndefined()
})
