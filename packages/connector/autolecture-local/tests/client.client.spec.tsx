// @vitest-environment jsdom
/** AutoLecture (this computer), browser half: the row page that holds the start command, and the page a `/workpage-local` run opens. */
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, expect, it, onTestFinished, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { LocaleRuntime } from '@deepseek-ai/dsh-client-locale/client'
import { bindSnapshotSelector, stubConfigForm } from '@deepseek-ai/dsh-client-test-runtime'
import { SlotRegistry } from '@deepseek-ai/dsh-client-ui-renderer/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import { CommandForm, type AutoLectureLocalSettings, type CommandFormFace } from '../src/client/command-form.ts'
import { CommandSettings, type CommandSettingsProps } from '../src/client/CommandSettings.tsx'
import { apply, inject } from '../src/client/index.ts'
import { de, en, es, fr, ja, pt, ru, zh } from '../src/client/locales.ts'

const S1 = 'session-one' as SessionId
const S2 = 'session-two' as SessionId
const PAGE = 'http://127.0.0.1:52978/'
const OPENED = `Work page of demo-film: ${PAGE}`

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

it('ships the row page\'s text in the eight languages of the product', () => {
  for (const dictionary of [zh, ja, es, fr, de, ru, pt]) expect(Object.keys(dictionary)).toEqual(Object.keys(en))
})

function mount(scope: ReturnType<typeof stubConfigForm<AutoLectureLocalSettings>>, view: 'page' | 'summary' = 'page') {
  const form = new CommandForm(scope.scope), { hooks, ...actions } = form.inject()
  const props = {
    view, ...actions, useCommandForm: bindSnapshotSelector(hooks.commandForm), t: (key: keyof typeof en) => en[key],
  } as CommandSettingsProps
  return { form, actions, hooks, rendered: render(<CommandSettings {...props} />) }
}

it('names the setting in the row\'s summary', () => {
  const scope = stubConfigForm<AutoLectureLocalSettings>()
  const m = mount(scope, 'summary')
  try {
    expect(m.rendered.container.textContent).toBe(en.summary)
  } finally { m.form.dispose() }
})

it('stages the start command until one explicit save, and puts the default back on reset', async () => {
  const scope = stubConfigForm<AutoLectureLocalSettings>()
  scope.publish({
    status: 'ready', value: { command: '/opt/al-mcp' }, base: { command: 'al-mcp' }, user: { command: '/opt/al-mcp' }, writable: true, revision: 2,
  })
  const m = mount(scope)
  try {
    const field = m.rendered.getByLabelText(en['command.label'])
    expect(field).toHaveProperty('value', '/opt/al-mcp')
    expect(field.getAttribute('placeholder')).toBe('al-mcp')
    expect(m.rendered.getByText(en['command.hint'])).toBeTruthy()
    fireEvent.change(field, { target: { value: '~/al-mcp/.venv/bin/al-mcp' } })
    expect(m.hooks.commandForm.getSnapshot()).toMatchObject({ dirty: true, command: { text: '~/al-mcp/.venv/bin/al-mcp', overridden: true } })
    expect(scope.mutate).not.toHaveBeenCalled()
    fireEvent.click(m.rendered.getByRole('button', { name: en.save }))
    await vi.waitFor(() => {
      expect(scope.mutate).toHaveBeenCalledWith([{ op: 'set', path: ['command'], value: '~/al-mcp/.venv/bin/al-mcp' }], 2)
    })
    fireEvent.click(m.rendered.getByRole('button', { name: en.reset }))
    expect(m.hooks.commandForm.getSnapshot()).toMatchObject({ command: { text: 'al-mcp', overridden: false } })
  } finally {
    m.rendered.unmount()
    m.form.dispose()
  }
  expect(scope.listenerCount()).toBe(0)
})

it('keeps the field closed while the deployment stores settings read-only', () => {
  const scope = stubConfigForm<AutoLectureLocalSettings>()
  scope.publish({ status: 'ready', value: { command: 'al-mcp' } })
  const m = mount(scope)
  try {
    expect(m.rendered.getByText(en.readOnly)).toBeTruthy()
    expect(m.rendered.getByLabelText(en['command.label'])).toHaveProperty('disabled', true)
  } finally { m.form.dispose() }
})

async function bench(sidebar: 'browser' | 'no-browser' | 'absent' = 'browser') {
  const ctx = new Context()
  onTestFinished(() => ctx.fiber.dispose())
  await ctx.plugin(SlotRegistry).await()
  ctx.slots.register({ name: 'root', children: { 'plugins.row.config': { kind: 'keyed', scope: 'root' } } } as never, () => null)
  ctx.provide('locale', new LocaleRuntime(ctx))
  ctx.locale.setLocale('en')
  const form = stubConfigForm<AutoLectureLocalSettings>()
  // The settings service mounts a row page only while the Host serves the row's settings.
  const served = { now: false, sync: () => {} }
  ctx.provide('configForms', {
    get: (entry: string) => {
      if (entry !== 'autolecture-local') throw new Error(`no form expected for the entry ${entry}`)
      return form.scope
    },
    whileServed: (entries: readonly string[], register: (served: ReadonlySet<string>) => () => void) => {
      let off: (() => void) | undefined
      served.sync = () => {
        if (served.now && off === undefined) off = register(new Set(entries))
        else if (!served.now && off !== undefined) {
          off()
          off = undefined
        }
      }
      served.sync()
      return () => {
        served.sync = () => {}
        off?.()
      }
    },
  })
  const mounted = { session: S1 as SessionId | undefined }
  const openTab = vi.fn()
  if (sidebar !== 'absent') {
    ctx.provide('sidebarRight', { openTab, mounted: { getSnapshot: () => mounted.session, subscribe: () => () => {} } })
    ctx.provide('sidebarRightTabs', { get: (kind: string) => sidebar === 'browser' && kind === 'browser' ? { kind } : undefined })
  }
  const popup = vi.spyOn(window, 'open').mockReturnValue(null)
  const fiber = ctx.plugin({ inject: [...inject], apply })
  await fiber.await()
  const serve = (now: boolean) => {
    served.now = now
    served.sync()
  }
  return { ctx, fiber, form, serve, mounted, openTab, popup }
}

it('mounts the row page over the plugin\'s own settings while the Host serves them', async () => {
  const b = await bench()
  expect(inject).toEqual(['slots', 'locale', 'configForms'])
  const rows = () => b.ctx.slots.entries('plugins.row.config')
  expect(rows()).toHaveLength(0)
  b.serve(true)
  expect(rows()).toHaveLength(1)
  expect(rows()[0]).toMatchObject({
    component: CommandSettings, options: { key: '@autolecture/dsh-autolecture-local#autolecture-local' }, locale: 'autolecture-local',
  })
  const face: Partial<CommandFormFace> = rows()[0]!.inject!()
  const shown = () => face.hooks?.commandForm.getSnapshot()
  b.form.publish({ status: 'ready', value: { command: 'al-mcp' }, base: { command: 'al-mcp' }, user: {}, writable: true })
  expect(shown()).toMatchObject({ available: true, dirty: false, command: { text: 'al-mcp', overridden: false } })
  act(() => { face.edit?.('command', '/opt/al-mcp') })
  expect(shown()).toMatchObject({ dirty: true, command: { text: '/opt/al-mcp' } })
  b.serve(false)
  expect(rows()).toHaveLength(0)
  b.serve(true)
  expect(rows()).toHaveLength(1)
  await b.fiber.dispose()
  expect(rows()).toHaveLength(0)
  expect(b.form.listenerCount()).toBe(0)
})

it('opens the page a successful /workpage-local names in the Browser beside the conversation that ran it, and follows no other command', async () => {
  const b = await bench()
  b.ctx.emit('command/executed', S1, 'workpage', { kind: 'success', text: 'Work page of 试片 is open beside the conversation.' })
  b.ctx.emit('command/executed', S1, 'workpage', { kind: 'success', text: OPENED })
  b.ctx.emit('command/executed', S1, 'workpage-local', { kind: 'error', text: `AutoLecture did not start on this computer. ${PAGE}` })
  b.ctx.emit('command/executed', S1, 'workpage-local', { kind: 'success' })
  b.ctx.emit('command/executed', S1, 'workpage-local', { kind: 'success', text: 'no address here' })
  expect(b.openTab).not.toHaveBeenCalled()
  expect(b.popup).not.toHaveBeenCalled()
  b.ctx.emit('command/executed', S1, 'workpage-local', { kind: 'success', text: OPENED })
  expect(b.openTab).toHaveBeenLastCalledWith('browser', { params: { url: PAGE } })
  expect(b.popup).not.toHaveBeenCalled()
  // The right Sidebar shows another conversation: the page opens in a browser tab of its own.
  b.ctx.emit('command/executed', S2, 'workpage-local', { kind: 'success', text: OPENED })
  expect(b.openTab).toHaveBeenCalledOnce()
  expect(b.popup).toHaveBeenLastCalledWith(PAGE, '_blank', 'noopener,noreferrer')
})

it('opens the page in a browser tab of its own while the Browser or the right Sidebar does not run', async () => {
  const without = await bench('no-browser')
  without.ctx.emit('command/executed', S1, 'workpage-local', { kind: 'success', text: OPENED })
  expect(without.openTab).not.toHaveBeenCalled()
  expect(without.popup).toHaveBeenCalledExactlyOnceWith(PAGE, '_blank', 'noopener,noreferrer')
  without.popup.mockClear()
  const absent = await bench('absent')
  absent.ctx.emit('command/executed', S1, 'workpage-local', { kind: 'success', text: OPENED })
  expect(absent.popup).toHaveBeenCalledExactlyOnceWith(PAGE, '_blank', 'noopener,noreferrer')
})
