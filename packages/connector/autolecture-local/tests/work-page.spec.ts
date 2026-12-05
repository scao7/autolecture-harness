/** `/workpage-local`: which folder it asks al-mcp for, what it answers, and the address the browser half reads back. */

import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, it, onTestFinished, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import type { CommandInvocation } from '@deepseek-ai/dsh-commands'
import { askOpenCanvas, type CanvasAnswer } from '../src/open-canvas.ts'
import { workPageAddress } from '../src/shared.ts'
import { fromHome, workPageCommand } from '../src/work-page.ts'

it('finds the work page address in what open_canvas answers', () => {
  expect(workPageAddress('the canvas of demo is open at http://127.0.0.1:52978/ — on this computer only; Server pid 7.')).toBe('http://127.0.0.1:52978/')
  expect(workPageAddress('Work page of demo: http://127.0.0.1:8123/')).toBe('http://127.0.0.1:8123/')
  expect(workPageAddress('open_canvas: no folder at /nowhere')).toBeUndefined()
  expect(workPageAddress('see https://example.com/')).toBeUndefined()
  // The result of the other AutoLecture plugin's `/workpage` names a film and no address.
  expect(workPageAddress('Work page of 试片 is open beside the conversation.')).toBeUndefined()
})

it('writes a path that starts at the home folder in full', () => {
  expect(fromHome('~')).toBe(homedir())
  expect(fromHome('~/al-mcp/.venv/bin/al-mcp')).toBe(join(homedir(), 'al-mcp/.venv/bin/al-mcp'))
  expect(fromHome('al-mcp')).toBe('al-mcp')
  expect(fromHome('/opt/al-mcp')).toBe('/opt/al-mcp')
  expect(fromHome('~other/al-mcp')).toBe('~other/al-mcp')
})

/** Run `/workpage-local` in a conversation whose folder is `cwd`, with al-mcp answering `answer`. */
function command(answer: CanvasAnswer) {
  const ask = vi.fn(async (_folder: string, _signal: AbortSignal) => answer)
  const definition = workPageCommand(ask)
  const signal = new AbortController().signal
  const run = (rawInput: string, cwd: string | undefined) =>
    definition.handler({ agent: { session: { header: { cwd } } }, rawInput, signal } as CommandInvocation)
  return { ask, definition, signal, run }
}

const OPEN: CanvasAnswer = { state: 'said', text: 'the canvas of demo-film is open at http://127.0.0.1:52978/ — on this computer only' }

it('opens the conversation\'s folder, or the folder typed after the command', async () => {
  const c = command(OPEN)
  expect(c.definition).toMatchObject({ name: 'workpage-local', input: { hint: '[folder]' } })
  const films = resolve('/films/demo-film')
  expect(await c.run(' ', films)).toEqual({ kind: 'success', text: 'Work page of demo-film: http://127.0.0.1:52978/' })
  expect(c.ask).toHaveBeenLastCalledWith(films, c.signal)
  expect(await c.run(' ../second-film ', films)).toEqual({ kind: 'success', text: 'Work page of second-film: http://127.0.0.1:52978/' })
  expect(c.ask).toHaveBeenLastCalledWith(resolve('/films/second-film'), c.signal)
  expect(await c.run(' ~/films/third-film', films)).toMatchObject({ kind: 'success', text: 'Work page of third-film: http://127.0.0.1:52978/' })
  expect(c.ask).toHaveBeenLastCalledWith(join(homedir(), 'films/third-film'), c.signal)
  // A conversation without a folder reads a typed relative path from the home folder.
  expect(await c.run(' films/fourth-film', undefined)).toMatchObject({ kind: 'success' })
  expect(c.ask).toHaveBeenLastCalledWith(join(homedir(), 'films/fourth-film'), c.signal)
})

it('says what to type when the conversation has no folder, without asking al-mcp', async () => {
  const c = command(OPEN)
  expect(await c.run('', undefined)).toEqual({
    kind: 'error',
    text: 'This conversation has no folder.\nType the film\'s folder after the command, for example /workpage-local ~/films/my-film',
  })
  expect(c.ask).not.toHaveBeenCalled()
})

it('says where to look when al-mcp is not running, and gives back what al-mcp said when there is no page', async () => {
  expect(await command({ state: 'offline' }).run('', '/films/demo-film')).toEqual({
    kind: 'error',
    text: 'AutoLecture did not start on this computer, so the work page did not open.\nThe AutoLecture (this computer) plugin page in Plugins says why and what to change.',
  })
  expect(await command({ state: 'refused', text: 'no folder at /films/demo-film' }).run('', '/films/demo-film')).toEqual({
    kind: 'error', text: 'The work page did not open:\nno folder at /films/demo-film',
  })
  expect(await command({ state: 'said', text: 'the canvas is ready' }).run('', '/films/demo-film')).toEqual({
    kind: 'error', text: 'The work page did not open:\nal-mcp answered without an address: the canvas is ready',
  })
})

type Block = { type: 'text'; text: string } | { type: 'image'; data: string }
type Result = { isError: false; content: Block[] } | { isError: true; content: Block[]; error: { message: string } }

/** A context whose MCP manager lists al-mcp in `state` and whose tool registry answers with `result`. */
function world(state: string | undefined, result?: Result) {
  const ctx = new Context()
  onTestFinished(() => ctx.fiber.dispose())
  const execute = vi.fn(async (_batch: { calls: Array<{ id: string; name: string; arguments: string }>; signal: AbortSignal }) => (
    { results: result === undefined ? [] : [{ result }] }
  ))
  // The AutoLecture server being connected says nothing about al-mcp on this computer.
  const servers = [{ name: 'autolecture', status: { state: 'connected' } }, ...state === undefined ? [] : [{ name: 'autolecture-local', status: { state } }]]
  ctx.provide('mcpManager', { list: () => servers })
  ctx.provide('tools', { execute })
  return { ctx, execute, signal: new AbortController().signal }
}

it('asks open_canvas on the running al-mcp outside any turn, and nothing while al-mcp is not running', async () => {
  for (const state of [undefined, 'connecting', 'failed']) {
    const offline = world(state, { isError: false, content: [] })
    expect(await askOpenCanvas(offline.ctx, '/films/demo-film', offline.signal)).toEqual({ state: 'offline' })
    expect(offline.execute).not.toHaveBeenCalled()
  }
  const w = world('connected', { isError: false, content: [{ type: 'text', text: 'first' }, { type: 'image', data: 'AAAA' }, { type: 'text', text: 'second' }] })
  expect(await askOpenCanvas(w.ctx, '/films/demo-film', w.signal)).toEqual({ state: 'said', text: 'first\nsecond' })
  const call = w.execute.mock.calls[0]?.[0].calls[0]
  expect(call).toMatchObject({ type: 'tool-call', name: 'mcp__autolecture-local__open_canvas', arguments: '{"folder":"/films/demo-film"}' })
  expect(call?.id).toMatch(/^autolecture-local-work-page-[0-9a-f-]{36}$/)
  expect(w.execute.mock.calls[0]?.[0].signal).toBe(w.signal)
  const none = world('connected')
  expect(await askOpenCanvas(none.ctx, '/films/demo-film', none.signal)).toEqual({ state: 'offline' })
})

it('gives back al-mcp\'s own sentence when open_canvas refuses, and stops when the wait ended', async () => {
  const content: Block[] = [{ type: 'text', text: 'open_canvas: nothing to show in /films/empty' }]
  const named = world('connected', { isError: true, content, error: { message: 'Error: Error executing tool open_canvas: open_canvas: no folder at /nowhere' } })
  expect(await askOpenCanvas(named.ctx, '/nowhere', named.signal)).toEqual({ state: 'refused', text: 'no folder at /nowhere' })
  const unnamed = world('connected', { isError: true, content, error: { message: '' } })
  expect(await askOpenCanvas(unnamed.ctx, '/films/empty', unnamed.signal)).toEqual({ state: 'refused', text: 'nothing to show in /films/empty' })
  const ended = world('connected', { isError: false, content })
  const leaving = new AbortController()
  ended.execute.mockImplementationOnce(async () => {
    leaving.abort(new Error('the request ended'))
    return { results: [] }
  })
  await expect(askOpenCanvas(ended.ctx, '/films/demo-film', leaving.signal)).rejects.toThrow('the request ended')
})
