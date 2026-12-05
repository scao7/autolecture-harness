/**
 * Which address the cloud work page accepts, what `/workpage` and the address route answer, and that the command's
 * text and the tab's address carry only the film's name.
 */

import { expect, it, onTestFinished, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import type { CommandInvocation } from '@deepseek-ai/dsh-commands'
import { askCloudWorkPage, cloudWorkPageCommand, pickWorkPage, serveCloudWorkPage } from '../src/cloud-work-page.ts'
import { askOpenCanvas } from '../src/open-canvas.ts'
import { cloudWorkPageFilm, cloudWorkPageText, workPageFilm, workPageResource } from '../src/shared.ts'

const SERVER = 'https://mcp.example.test/mcp'
const VIEW = 'https://mcp.example.test/v/sealed-part/%E8%AF%95%E7%89%87/'
const FILMS = 'https://mcp.example.test/v/sealed-part/'
const NOT_OFFERED = 'The AutoLecture server does not offer a work page that can be shown here yet.'

it('takes the film\'s view address from the answer, not the list that follows it', () => {
  const said = `the canvas of 试片, to show inside this app: ${VIEW}\nIt opens with no sign-in.\nThe list of the user's films: ${FILMS}\n`
  expect(pickWorkPage(said, SERVER, '试片')).toEqual({ url: VIEW })
  expect(pickWorkPage(`the user's films, to show inside this app: ${FILMS}\n`, SERVER, '')).toEqual({ url: FILMS })
})

it('says the server does not offer the page when the answer is the signed-in address', () => {
  const said = 'the canvas of 试片: https://mcp.example.test/me/c/%E8%AF%95%E7%89%87/ — the user opens it in a browser, signed in'
  const answer = pickWorkPage(said, SERVER, '试片')
  expect(answer).toEqual({
    refused: `${NOT_OFFERED}\nOpen it in your own browser, signed in: https://mcp.example.test/me/c/%E8%AF%95%E7%89%87/`,
  })
  expect(pickWorkPage('the canvas of .: https://mcp.example.test/me/c/./ — signed in', SERVER, '')).toEqual({ refused: NOT_OFFERED })
})

it('refuses a view address on another server, and every address when the endpoint is not an address', () => {
  const answer = pickWorkPage('to show inside this app: https://elsewhere.example.test/v/sealed-part/film/\n', SERVER, 'film')
  expect('refused' in answer).toBe(true)
  expect(JSON.stringify(answer)).not.toContain('sealed-part')
  expect(pickWorkPage(`to show inside this app: ${VIEW} and http://[broken`, 'not an address', '试片')).toEqual({ refused: NOT_OFFERED })
  expect(pickWorkPage('no address at all', SERVER, '试片')).toEqual({ refused: NOT_OFFERED })
})

it('names the film, and no address, in the command text and the tab address', () => {
  for (const film of ['试片', 'my films/second film', '']) {
    expect(cloudWorkPageFilm(cloudWorkPageText(film))).toBe(film)
    expect(workPageFilm(workPageResource(film))).toBe(film)
    expect(cloudWorkPageText(film)).not.toContain('http')
    expect(workPageResource(film)).not.toContain('http')
  }
  // The result of the other AutoLecture plugin's `/workpage-local` is not this plugin's.
  expect(cloudWorkPageFilm('Work page of demo-film: http://127.0.0.1:52978/')).toBeUndefined()
  expect(workPageFilm('dsh-resource://file/session/s1/notes.md')).toBeUndefined()
  expect(workPageFilm('dsh-resource://autolecture-work-page/film/')).toBeUndefined()
  expect(workPageFilm('dsh-resource://autolecture-work-page/film/a/b')).toBeUndefined()
  expect(workPageFilm('dsh-resource://autolecture-work-page/film/%E0%A4%A')).toBeUndefined()
})

type Block = { type: 'text'; text: string } | { type: 'image'; data: string }
type Result = { isError: false; content: Block[] } | { isError: true; content: Block[]; error: { message: string } }

/** A context whose MCP manager lists the AutoLecture server in `state` and whose tool registry answers with `result`. */
function world(state: string | undefined, result?: Result) {
  const ctx = new Context()
  onTestFinished(() => ctx.fiber.dispose())
  const execute = vi.fn(async (_batch: { calls: Array<{ id: string; name: string; arguments: string }>; signal: AbortSignal }) => (
    { results: result === undefined ? [] : [{ result }] }
  ))
  const servers = state === undefined ? [{ name: 'other', status: { state: 'connected' } }] : [{ name: 'autolecture', status: { state } }]
  ctx.provide('mcpManager', { list: () => servers })
  ctx.provide('tools', { execute })
  return { ctx, execute, signal: new AbortController().signal }
}

it('asks open_canvas on the connected AutoLecture server outside any turn, and nothing while it is not connected', async () => {
  for (const state of [undefined, 'waiting-authorization', 'connecting']) {
    const offline = world(state, { isError: false, content: [] })
    expect(await askOpenCanvas(offline.ctx, { folder: '.' }, offline.signal)).toEqual({ state: 'offline' })
    expect(offline.execute).not.toHaveBeenCalled()
  }
  const w = world('connected', { isError: false, content: [{ type: 'text', text: 'first' }, { type: 'image', data: 'AAAA' }, { type: 'text', text: 'second' }] })
  expect(await askOpenCanvas(w.ctx, { folder: '试片', embed: true }, w.signal)).toEqual({ state: 'said', text: 'first\nsecond' })
  const call = w.execute.mock.calls[0]?.[0].calls[0]
  expect(call).toMatchObject({ type: 'tool-call', name: 'mcp__autolecture__open_canvas', arguments: '{"folder":"试片","embed":true}' })
  expect(call?.id).toMatch(/^autolecture-work-page-[0-9a-f-]{36}$/)
  expect(w.execute.mock.calls[0]?.[0].signal).toBe(w.signal)
  const none = world('connected')
  expect(await askOpenCanvas(none.ctx, { folder: '.' }, none.signal)).toEqual({ state: 'offline' })
})

it('gives back the server\'s own sentence when open_canvas refuses, and stops when the wait ended', async () => {
  const content: Block[] = [{ type: 'text', text: 'open_canvas: no folder named 试片' }]
  const named = world('connected', { isError: true, content, error: { message: 'Error: Error executing tool open_canvas: open_canvas: no folder at 试片' } })
  expect(await askOpenCanvas(named.ctx, { folder: '试片' }, named.signal)).toEqual({ state: 'refused', text: 'no folder at 试片' })
  const unnamed = world('connected', { isError: true, content, error: { message: '' } })
  expect(await askOpenCanvas(unnamed.ctx, { folder: '试片' }, unnamed.signal)).toEqual({ state: 'refused', text: 'no folder named 试片' })
  const ended = world('connected', { isError: false, content })
  const leaving = new AbortController()
  ended.execute.mockImplementationOnce(async () => {
    leaving.abort(new Error('the tab closed'))
    return { results: [] }
  })
  await expect(askOpenCanvas(ended.ctx, { folder: '.' }, leaving.signal)).rejects.toThrow('the tab closed')
})

it('says where to connect, why the server refused, or which address to show', async () => {
  const offline = world('waiting-authorization')
  expect(await askCloudWorkPage(offline.ctx, SERVER, '试片', offline.signal)).toEqual({
    refused: 'AutoLecture is not connected, so the work page did not open.\nConnect your AutoLecture account on the AutoLecture plugin page in Plugins.',
  })
  const refused = world('connected', { isError: true, content: [], error: { message: 'open_canvas: no folder at 试片' } })
  expect(await askCloudWorkPage(refused.ctx, SERVER, '试片', refused.signal)).toEqual({ refused: 'The work page did not open:\nno folder at 试片' })
  const film = world('connected', { isError: false, content: [{ type: 'text', text: `to show inside this app: ${VIEW}` }] })
  expect(await askCloudWorkPage(film.ctx, SERVER, '试片', film.signal)).toEqual({ url: VIEW })
  expect(film.execute.mock.calls[0]?.[0].calls[0]?.arguments).toBe('{"folder":"试片","embed":true}')
  const films = world('connected', { isError: false, content: [{ type: 'text', text: `to show inside this app: ${FILMS}` }] })
  expect(await askCloudWorkPage(films.ctx, SERVER, '', films.signal)).toEqual({ url: FILMS })
  expect(films.execute.mock.calls[0]?.[0].calls[0]?.arguments).toBe('{"folder":".","embed":true}')
})

it('answers /workpage with the film\'s name and never the address, or with the sentence that says why there is no page', async () => {
  const ask = vi.fn(async (film: string, _signal: AbortSignal) => (
    film === 'missing' ? { refused: 'The work page did not open:\nno folder at missing' } : { url: VIEW }
  ))
  const command = cloudWorkPageCommand(ask)
  expect(command).toMatchObject({ name: 'workpage', input: { hint: '[film]' } })
  const signal = new AbortController().signal
  const run = (rawInput: string) => command.handler({ rawInput, signal } as CommandInvocation)
  expect(await run('  试片 ')).toEqual({ kind: 'success', text: 'Work page of 试片 is open beside the conversation.' })
  expect(ask).toHaveBeenLastCalledWith('试片', signal)
  expect(await run('')).toEqual({ kind: 'success', text: 'Your films are open beside the conversation.' })
  expect(await run(' missing')).toEqual({ kind: 'error', text: 'The work page did not open:\nno folder at missing' })
})

it('serves the address to the tab on the authenticated route, uncached', async () => {
  const ctx = new Context()
  onTestFinished(() => ctx.fiber.dispose())
  const withdraw = vi.fn()
  const register = vi.fn((_route: { path: string; methods: string[]; fetch: (request: Request) => Promise<Response> }) => withdraw)
  ctx.provide('connection', { fetch: { register } })
  const ask = vi.fn(async (film: string, _signal: AbortSignal) => film === '' ? { url: FILMS } : { refused: 'no' })
  expect(serveCloudWorkPage(ctx, ask)).toBe(withdraw)
  const route = register.mock.calls[0]![0]
  expect(route).toMatchObject({ path: '/api/autolecture/work-page', methods: ['GET'], requestBody: 'buffered' })
  const films = await route.fetch(new Request('http://127.0.0.1:3000/api/autolecture/work-page'))
  expect(films.headers.get('cache-control')).toBe('no-store')
  expect(await films.json()).toEqual({ url: FILMS })
  const request = new Request('http://127.0.0.1:3000/api/autolecture/work-page?film=%E8%AF%95%E7%89%87')
  expect(await (await route.fetch(request)).json()).toEqual({ refused: 'no' })
  expect(ask).toHaveBeenLastCalledWith('试片', request.signal)
})
