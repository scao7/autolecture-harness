// @vitest-environment jsdom
/** The AutoLecture Cloud plugin's browser half: the work page tab, and the film a `/workpage` run opens in it. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'
import { makeTranslate } from '@deepseek-ai/dsh-client-test-runtime'
import { SlotRegistry } from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {
  PaneId, SidebarRightTabActions, SidebarRightTabDefinition, SidebarRightTabInfo,
} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { apply, inject } from '../src/client/index.ts'
import { de, en, es, fr, ja, pt, ru, zh } from '../src/client/locales.ts'
import { WorkPageTab, type WorkPageTabProps } from '../src/client/WorkPageTab.tsx'
import { workPageResource } from '../src/shared.ts'

const S1 = 'session-one' as SessionId
const S2 = 'session-two' as SessionId
const VIEW = 'https://mcp.example.test/v/sealed-part/%E8%AF%95%E7%89%87/'

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

async function bench(sidebar: 'running' | 'absent' = 'running') {
  const ctx = new Context()
  onTestFinished(() => ctx.fiber.dispose())
  await ctx.plugin(SlotRegistry).await()
  ctx.slots.register({ name: 'root', children: { 'sidebar.right.pane.tab': { kind: 'keyed', scope: 'session' } } } as never, () => null)
  ctx.provide('locale', new LocaleRuntime(ctx))
  ctx.locale.setLocale('en')
  const withdrawType = vi.fn()
  const register = vi.fn((_type: SidebarRightTabDefinition) => withdrawType)
  const mounted = { session: S1 as SessionId | undefined }
  const openResource = vi.fn()
  if (sidebar === 'running') {
    ctx.provide('sidebarRightTabs', { register })
    ctx.provide('sidebarRight', { openResource, mounted: { getSnapshot: () => mounted.session, subscribe: () => () => {} } })
  }
  const fiber = ctx.plugin({ inject: [...inject], apply })
  await fiber.await()
  return { ctx, fiber, register, withdrawType, mounted, openResource }
}

it('ships the tab\'s text in the eight languages of the product', () => {
  for (const dictionary of [zh, ja, es, fr, de, ru, pt]) expect(Object.keys(dictionary)).toEqual(Object.keys(en))
})

it('registers the work page tab while the right Sidebar runs, titled by the film, and withdraws it with the plugin', async () => {
  const b = await bench()
  expect(inject).toEqual(['slots', 'locale'])
  const type = b.register.mock.calls[0]![0]
  expect(type).toMatchObject({ id: '@autolecture/dsh-autolecture', kind: 'autolecture-work-page', patterns: ['dsh-resource://autolecture-work-page/**'] })
  expect(type.canOpen?.(workPageResource('试片'))).toBe(true)
  expect(type.canOpen?.('dsh-resource://autolecture-work-page/elsewhere')).toBe(false)
  expect(type.title(workPageResource('试片'))).toBe('试片')
  expect(type.title(workPageResource(''))).toBe(en['workPage.films'])
  const tab = b.ctx.slots.entries('sidebar.right.pane.tab')
  expect(tab).toHaveLength(1)
  expect(tab[0]).toMatchObject({ component: WorkPageTab, options: { key: '@autolecture/dsh-autolecture' }, locale: 'autolecture' })
  await b.fiber.dispose()
  expect(b.withdrawType).toHaveBeenCalledOnce()
  expect(b.ctx.slots.entries('sidebar.right.pane.tab')).toHaveLength(0)
})

it('opens the film a successful /workpage names beside the conversation that ran it, and follows no other command', async () => {
  const b = await bench()
  const film = 'Work page of 试片 is open beside the conversation.'
  b.ctx.emit('command/executed', S1, 'workpage-local', { kind: 'success', text: 'Work page of demo-film: http://127.0.0.1:52978/' })
  b.ctx.emit('command/executed', S1, 'export', { kind: 'success', text: film })
  b.ctx.emit('command/executed', S1, 'workpage', { kind: 'error', text: 'AutoLecture is not connected, so the work page did not open.' })
  b.ctx.emit('command/executed', S1, 'workpage', { kind: 'success' })
  b.ctx.emit('command/executed', S1, 'workpage', { kind: 'success', text: 'Work page of demo-film: http://127.0.0.1:52978/' })
  // The right Sidebar shows another conversation.
  b.ctx.emit('command/executed', S2, 'workpage', { kind: 'success', text: film })
  expect(b.openResource).not.toHaveBeenCalled()
  b.ctx.emit('command/executed', S1, 'workpage', { kind: 'success', text: film })
  expect(b.openResource).toHaveBeenLastCalledWith('dsh-resource://autolecture-work-page/film/%E8%AF%95%E7%89%87')
  b.mounted.session = S2
  b.ctx.emit('command/executed', S2, 'workpage', { kind: 'success', text: 'Your films are open beside the conversation.' })
  expect(b.openResource).toHaveBeenLastCalledWith('dsh-resource://autolecture-work-page/films')
  expect(b.openResource).toHaveBeenCalledTimes(2)
})

it('registers no tab and opens nothing while the right Sidebar does not run', async () => {
  const b = await bench('absent')
  expect(b.register).not.toHaveBeenCalled()
  expect(b.ctx.slots.entries('sidebar.right.pane.tab')).toHaveLength(0)
  b.ctx.emit('command/executed', S1, 'workpage', { kind: 'success', text: 'Your films are open beside the conversation.' })
  expect(b.openResource).not.toHaveBeenCalled()
})

/** Mount the tab body on `address`; `answers` are what the Host route gives, one for each time the body asks. */
function tab(address: string, ...answers: Array<() => Response | Promise<Response>>) {
  const asked: Array<{ url: string; init: RequestInit | undefined }> = []
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    asked.push({ url, init })
    const answer = answers[asked.length - 1]
    if (answer === undefined) throw new Error('the route was asked more often than the test expects')
    return await answer()
  }))
  const commands: { refresh?: () => void } = {}
  const unbind = vi.fn()
  const actions: SidebarRightTabActions = {
    bindCommands: vi.fn((bound: { refresh?: () => void }) => {
      Object.assign(commands, bound)
      return unbind
    }),
    openResource: vi.fn(), openTab: vi.fn(), close: vi.fn(),
  }
  const info = (revision: number) => ({
    sidebar: { expanded: true, fullscreen: false },
    panel: { id: 'pane-1' as PaneId, isFloating: false },
    tab: { id: 'tab1', kind: 'autolecture-work-page', contentId: address, title: '', navigation: { address, params: undefined, revision }, actions },
  } as SidebarRightTabInfo)
  const props = (revision: number) => ({ useTabInfo: () => info(revision), t: makeTranslate(en) } as WorkPageTabProps)
  const rendered = render(<WorkPageTab {...props(1)} />)
  return { asked, commands, unbind, rendered, navigate: (revision: number) => { rendered.rerender(<WorkPageTab {...props(revision)} />) } }
}

const json = (body: unknown, status = 200) => () => Response.json(body, { status })

it('asks the Host for the film\'s page each time it draws, and frames it with nothing but its own scripts', async () => {
  const t = tab(workPageResource('试片'), json({ url: VIEW }), json({ url: `${VIEW}?second` }), json({ url: `${VIEW}?third` }))
  expect(screen.getByText(en['workPage.asking'])).toBeTruthy()
  const frame = await screen.findByTitle(en['workPage.frame'])
  expect(frame.getAttribute('src')).toBe(VIEW)
  expect(frame.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin')
  expect(frame.getAttribute('referrerpolicy')).toBe('no-referrer')
  expect(t.asked[0]).toMatchObject({ url: 'api/autolecture/work-page?film=%E8%AF%95%E7%89%87', init: { cache: 'no-store' } })

  // The tab's own refresh, and another `/workpage` for the same film, each get a new address.
  act(() => { t.commands.refresh?.() })
  await vi.waitFor(() => { expect(screen.getByTitle(en['workPage.frame']).getAttribute('src')).toBe(`${VIEW}?second`) })
  t.navigate(2)
  await vi.waitFor(() => { expect(screen.getByTitle(en['workPage.frame']).getAttribute('src')).toBe(`${VIEW}?third`) })
  expect(t.asked).toHaveLength(3)
  expect(t.asked[0]?.init?.signal?.aborted).toBe(true)
  expect(t.asked[2]?.init?.signal?.aborted).toBe(false)
  t.rendered.unmount()
  expect(t.asked[2]?.init?.signal?.aborted).toBe(true)
  expect(t.unbind).toHaveBeenCalled()
})

it('says why there is no page in the Host\'s words, and asks again on Retry', async () => {
  const t = tab('dsh-resource://autolecture-work-page/elsewhere', json({ refused: 'AutoLecture is not connected, so the work page did not open.' }), json({ url: VIEW }))
  expect(await screen.findByText('AutoLecture is not connected, so the work page did not open.')).toBeTruthy()
  // An address this tab does not own shows the list of films.
  expect(t.asked[0]?.url).toBe('api/autolecture/work-page?film=')
  fireEvent.click(screen.getByRole('button', { name: en['workPage.retry'] }))
  expect((await screen.findByTitle(en['workPage.frame'])).getAttribute('src')).toBe(VIEW)
})

it('says the page is unavailable when the route fails or answers with neither an address nor a reason', async () => {
  const offline = () => Promise.reject(new TypeError('Failed to fetch'))
  const t = tab(workPageResource(''), json({ error: 'unauthorized' }, 401), json({ neither: true }), json({ url: 7, refused: 7 }), json('text'), json(null), offline)
  for (let round = 1; round <= 6; round += 1) {
    expect(await screen.findByText(en['workPage.unavailable'])).toBeTruthy()
    expect(t.asked).toHaveLength(round)
    if (round < 6) {
      fireEvent.click(screen.getByRole('button', { name: en['workPage.retry'] }))
      await vi.waitFor(() => { expect(t.asked).toHaveLength(round + 1) })
    }
  }
})

it('keeps asking quietly when it is closed before the Host answers', async () => {
  const pending = Promise.withResolvers<Response>()
  const t = tab(workPageResource('试片'), () => pending.promise)
  await vi.waitFor(() => { expect(t.asked).toHaveLength(1) })
  t.rendered.unmount()
  pending.reject(new DOMException('The tab closed.', 'AbortError'))
  await Promise.resolve()
  expect(t.asked[0]?.init?.signal?.aborted).toBe(true)
})
