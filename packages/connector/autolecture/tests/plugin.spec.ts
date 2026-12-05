/** AutoLecture Cloud plugin over a real MCP manager profile and a loopback OAuth MCP server. */

import { expect, it, vi } from 'vitest'
import ConnectorAccounts from '@deepseek-ai/dsh-client-ui-connector-account'
import type { ConnectorAccountsView } from '@deepseek-ai/dsh-client-ui-connector-account/types'
import type { CommandDefinition, CommandInvocation } from '@deepseek-ai/dsh-commands'
import { parseCredentialKey } from '@deepseek-ai/dsh-credentials'
import { ToolCallId } from '@deepseek-ai/dsh-llm'
import McpAccounts from '@deepseek-ai/dsh-mcp-account'
import type { McpManagedServerStatus } from '@deepseek-ai/dsh-mcp-manager'
import McpResources from '@deepseek-ai/dsh-mcp-resources'
import { renderPrompt } from '@deepseek-ai/dsh-system-prompt'
import { executeToolFixture } from '@deepseek-ai/dsh-tool-testkit'
import { callback, oauthWorld, phase } from '../../../mcp/mcp-client/tests/oauth-fixture.ts'
import { managerProfile } from '../../../mcp/mcp-manager/tests/profile-fixture.ts'
import { COPY } from '../src/locales.ts'
import * as AutoLecture from '../src/index.ts'

// Verbatim pin of the model-visible guidance in src/index.ts.
const GUIDANCE = 'Tools named `mcp__autolecture__*` come from the AutoLecture Cloud plugin and run on the AutoLecture server.'
  + ' In user-facing replies, call it AutoLecture, not MCP.'
  + ' Their files live in the user\'s folder on that server, and every path given to them is written from the top of that folder, not as a path on this computer.'
  + ' The user sees a film\'s work page beside the conversation by typing /workpage and the film\'s folder name, or /workpage alone for the list of their films; suggest that when they want to look at a film.'
  + ' Do not call `mcp__autolecture__open_canvas` with `embed` yourself: the address it gives lets anyone who has it look at the user\'s films, and it must not go into a message.'
  + ' If no `mcp__autolecture__*` tool appears in your tool list, the user\'s AutoLecture account is not connected yet; when a task needs these tools, ask the user to connect it on the AutoLecture Cloud plugin page in Plugins.'

const NOT_CONNECTED = 'AutoLecture is not connected, so the work page did not open.\nConnect your AutoLecture account on the AutoLecture Cloud plugin page in Plugins.'

async function fixture(servers: Record<string, unknown> = {}) {
  const world = await oauthWorld()
  await world.ctx.plugin(McpResources)
  await managerProfile(world.ctx, { base: { servers } })
  const view = () => world.ctx.mcpManager.list().find(entry => entry.name === 'autolecture')
  const state = async (expected: McpManagedServerStatus['state']) => {
    await vi.waitFor(() => { expect(view()?.status.state).toBe(expected) }, { timeout: 5000 })
  }
  const mount = (config: Partial<AutoLecture.Config> = {}) => world.ctx.plugin(AutoLecture, { url: world.origin + '/mcp', ...config })
  const prompt = async () => renderPrompt(await world.ctx.systemPrompt.assemble())
  const ping = () => executeToolFixture(world.ctx, {
    callId: ToolCallId('autolecture-ping'), name: 'mcp__autolecture__ping', arguments: {}, signal: new AbortController().signal,
  })
  const grant = async () => (await world.ctx.credentials.describeRecord(parseCredentialKey('mcp-client/autolecture'))).configured
  const authorize = async () => {
    await world.ctx.mcpManager.startAuthorization('autolecture')
    expect(await callback(await phase(() => view()?.authorization, 'waiting-browser'))).toBe(200)
    await state('connected')
  }
  return { ...world, view, state, mount, prompt, ping, grant, authorize }
}

it('defaults to the hosted AutoLecture endpoint, with every tool sent to each agent', () => {
  expect(AutoLecture.Config({})).toEqual({ url: 'https://mcp.autolecture.ai/mcp', toolLoading: 'eager' })
  expect(AutoLecture.inject).toEqual(['mcpManager', 'systemPrompt'])
  expect(AutoLecture.name).toBe('autolecture')
})

it('registers AutoLecture for the plugin lifetime and reuses the saved grant after reloading', async () => {
  const b = await fixture()
  const first = b.mount()
  await first.await()
  await b.state('waiting-authorization')
  expect(b.view()?.status).toMatchObject({ reason: 'missing' })
  expect(await b.prompt()).toContain(GUIDANCE)
  expect(await b.ping()).toMatchObject({ isError: true })

  await b.authorize()
  expect(await b.ping()).toMatchObject({ isError: false })

  await first.dispose()
  expect(b.view()).toBeUndefined()
  expect(await b.prompt()).not.toContain(GUIDANCE)
  expect(await b.ping()).toMatchObject({ isError: true })
  expect(await b.grant()).toBe(true)

  await b.mount().await()
  await b.state('connected')
  expect(await b.ping()).toMatchObject({ isError: false })
  expect(b.registrations()).toBe(1)
})

/** Read the account stream until a view satisfies the predicate. */
async function until(
  stream: AsyncIterator<ConnectorAccountsView>, predicate: (view: ConnectorAccountsView) => boolean,
): Promise<ConnectorAccountsView> {
  for (;;) {
    const next = await stream.next()
    if (next.done === true) throw new Error('account stream ended')
    if (predicate(next.value)) return next.value
  }
}

it('shows the AutoLecture account on the Plugins page while the account registry runs, and withdraws it with the plugin', async () => {
  const b = await fixture()
  await b.ctx.plugin(ConnectorAccounts)
  await b.ctx.plugin(McpAccounts)
  const stream = b.ctx.connectorAccounts.watch(new AbortController().signal)[Symbol.asyncIterator]()
  const plugin = b.mount()
  await plugin.await()
  const shown = await until(stream, view => view.accounts[0]?.display.phase === 'disconnected')
  expect(shown.accounts).toHaveLength(1)
  expect(shown.accounts[0]).toMatchObject({
    key: 'mcp:autolecture', packageName: '@autolecture/dsh-autolecture',
    copy: { title: COPY.title, activation: { connect: COPY.connect } }, display: { phase: 'disconnected' },
  })
  await plugin.dispose()
  await until(stream, view => view.accounts.length === 0)
})

it('registers /workpage and the address route while their services run, and both say where to connect', async () => {
  const b = await fixture()
  const commands: CommandDefinition[] = []
  const withdrawCommand = vi.fn()
  b.ctx.provide('commands', { register: (definition: CommandDefinition) => {
    commands.push(definition)
    return withdrawCommand
  } })
  const routes: Array<{ path: string; fetch: (request: Request) => Promise<Response> }> = []
  const withdrawRoute = vi.fn()
  b.ctx.provide('connection', { fetch: { register: (route: { path: string; fetch: (request: Request) => Promise<Response> }) => {
    routes.push(route)
    return withdrawRoute
  } } })
  const plugin = b.mount()
  await plugin.await()
  await b.state('waiting-authorization')
  expect(commands.map(command => command.name)).toEqual(['workpage'])
  expect(routes.map(route => route.path)).toEqual(['/api/autolecture/work-page'])
  const signal = new AbortController().signal
  const run = (rawInput: string) => commands[0]!.handler({ rawInput, signal } as CommandInvocation)
  expect(await run(' 试片')).toEqual({ kind: 'error', text: NOT_CONNECTED })
  const asked = await routes[0]!.fetch(new Request(`${b.origin}/api/autolecture/work-page?film=%E8%AF%95%E7%89%87`))
  expect(await asked.json()).toEqual({ refused: NOT_CONNECTED })

  // The fixture server is connected now, and has no open_canvas: the refusal is given back as it is.
  await b.authorize()
  const refused = await run('')
  expect(refused.kind).toBe('error')
  expect(refused.text).toMatch(/^The work page did not open:\n.*open_canvas/)

  await plugin.dispose()
  expect(withdrawCommand).toHaveBeenCalledOnce()
  expect(withdrawRoute).toHaveBeenCalledOnce()
})

it('refuses to load when a configured server already uses the AutoLecture name', async () => {
  const b = await fixture({ autolecture: { transport: 'streamable-http', url: 'https://autolecture.example/mcp', enabled: false } })
  await expect(b.mount().await()).rejects.toThrow('server "autolecture" is already configured or registered')
  expect(await b.prompt()).not.toContain(GUIDANCE)
})
