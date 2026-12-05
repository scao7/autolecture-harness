/**
 * AutoLecture (this computer) plugin over a real MCP manager profile and a real stdio MCP server standing in for
 * al-mcp, alone and beside the AutoLecture plugin on a loopback OAuth MCP server.
 */

import { fileURLToPath } from 'node:url'
import { expect, it, onTestFinished, vi } from 'vitest'
import { Context } from '@deepseek-ai/cordis'
import { updateVolatile } from '@deepseek-ai/cosmokit'
import ConnectorAccounts from '@deepseek-ai/dsh-client-ui-connector-account'
import type { ConnectorAccountsView } from '@deepseek-ai/dsh-client-ui-connector-account/types'
import type { CommandDefinition, CommandInvocation } from '@deepseek-ai/dsh-commands'
import { ToolCallId } from '@deepseek-ai/dsh-llm'
import McpAccounts from '@deepseek-ai/dsh-mcp-account'
import type { McpManagedServerStatus } from '@deepseek-ai/dsh-mcp-manager'
import McpResources from '@deepseek-ai/dsh-mcp-resources'
import { renderPrompt } from '@deepseek-ai/dsh-system-prompt'
import { executeToolFixture } from '@deepseek-ai/dsh-tool-testkit'
import { callback, captureLogs, oauthWorld, phase } from '../../../mcp/mcp-client/tests/oauth-fixture.ts'
import { managerProfile } from '../../../mcp/mcp-manager/tests/profile-fixture.ts'
import * as AutoLecture from '../../autolecture/src/index.ts'
import * as Local from '../src/index.ts'

// A stdio MCP server with six tools and no `open_canvas`, started the way the plugin starts al-mcp.
const FIXTURE = fileURLToPath(new URL('../../../mcp/mcp-client/tests/fixture-server.ts', import.meta.url))
const STAND_IN = { command: process.execPath, args: [FIXTURE] }

// Verbatim pin of the model-visible guidance in src/index.ts.
const GUIDANCE = 'Tools named `mcp__autolecture-local__*` come from the AutoLecture (this computer) plugin, which runs al-mcp on this computer.'
  + ' In user-facing replies, call it AutoLecture on this computer, not MCP.'
  + ' These tools read and write files on this computer, so give them absolute paths (or paths that start with ~), and read a picture a tool made from the path it names.'
  + ' `mcp__autolecture-local__open_canvas` answers with the http://127.0.0.1 address of a film\'s work page; give that address to the user as a link, which opens beside the conversation.'
  + ' The user can also open it without you by typing /workpage-local.'
  + ' If no `mcp__autolecture-local__*` tool appears in your tool list, al-mcp did not start on this computer; ask the user to look at the AutoLecture (this computer) plugin page in Plugins.'
  + ' When `mcp__autolecture__*` tools are also in your tool list, the two keep separate files: a film lives either in a folder on this computer or in the user\'s folder on the AutoLecture server, and the tools of one cannot read the files of the other.'
  + ' Start new work on this computer unless the user asks for the cloud.'

async function fixture() {
  const world = await oauthWorld()
  await world.ctx.plugin(McpResources)
  await managerProfile(world.ctx, { base: { servers: {} } })
  const view = (name = 'autolecture-local') => world.ctx.mcpManager.list().find(entry => entry.name === name)
  const state = async (expected: McpManagedServerStatus['state'], name = 'autolecture-local') => {
    await vi.waitFor(() => { expect(view(name)?.status.state).toBe(expected) }, { timeout: 20_000 })
  }
  const mount = (config: Parameters<typeof Local.Config>[0] = STAND_IN) => world.ctx.plugin(Local, config)
  /** Save a new start command the way the Plugins page does. */
  const setCommand = (plugin: ReturnType<typeof mount>, command: string) => {
    updateVolatile((plugin.effectiveConfig as Local.Config).command, Local.Config({ command }).command)
    plugin.ctx.emit('loader/volatile-update', [['command']])
  }
  const prompt = async () => renderPrompt(await world.ctx.systemPrompt.assemble())
  const call = (name: string, input: object) => executeToolFixture(world.ctx, {
    callId: ToolCallId(`call-${name}`), name, arguments: input, signal: new AbortController().signal,
  })
  const tools = (prefix: string) => world.ctx.tools.getAll().map(tool => tool.name).filter(name => name.startsWith(prefix)).sort()
  const commands: CommandDefinition[] = []
  const withdrawCommand = vi.fn()
  const serveCommands = () => {
    world.ctx.provide('commands', { register: (definition: CommandDefinition) => {
      commands.push(definition)
      return () => {
        commands.splice(commands.indexOf(definition), 1)
        withdrawCommand()
      }
    } })
  }
  return { ...world, view, state, mount, setCommand, prompt, call, tools, commands, withdrawCommand, serveCommands }
}

it('defaults to the al-mcp on PATH, with every tool sent to each agent', () => {
  const config = Local.Config({})
  expect(config.command.get()).toBe('al-mcp')
  expect(config).toMatchObject({ args: [], env: {}, toolLoading: 'eager' })
  expect(Local.inject).toEqual(['mcpManager', 'systemPrompt'])
  expect(Local.name).toBe('autolecture-local')
})

it('starts al-mcp for the plugin lifetime, with no sign-in, and tells the model where its files are', async () => {
  const b = await fixture()
  const plugin = b.mount()
  await plugin.await()
  await b.state('connected')
  expect(b.tools('mcp__autolecture-local__')).toHaveLength(6)
  expect(await b.call('mcp__autolecture-local__add', { a: 1, b: 2 })).toMatchObject({ isError: false, value: { content: [{ type: 'text', text: '3' }] } })
  expect(await b.prompt()).toContain(GUIDANCE)

  await plugin.dispose()
  expect(b.view()).toBeUndefined()
  expect(b.tools('mcp__autolecture-local__')).toEqual([])
  expect(await b.prompt()).not.toContain(GUIDANCE)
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

it('shows on the Plugins page whether al-mcp started, and starts the command the page saves without a Host restart', async () => {
  const b = await fixture()
  await b.ctx.plugin(ConnectorAccounts)
  const stream = b.ctx.connectorAccounts.watch(new AbortController().signal)[Symbol.asyncIterator]()
  const plugin = b.mount({ command: '/nowhere/al-mcp', args: STAND_IN.args })
  await plugin.await()
  const missing = await until(stream, view => view.accounts[0]?.display.failure?.details !== undefined)
  expect(missing.accounts).toHaveLength(1)
  expect(missing.accounts[0]).toMatchObject({
    key: '@autolecture/dsh-autolecture-local', packageName: '@autolecture/dsh-autolecture-local',
    display: { phase: 'unavailable', failure: { text: { en: expect.stringMatching(/^This computer has no program \/nowhere\/al-mcp\. Install al-mcp/) as string } } },
  })
  expect(b.tools('mcp__autolecture-local__')).toEqual([])

  // A blank command registers no server, and the page says what to enter.
  b.setCommand(plugin, '  ')
  const blank = await until(stream, view => view.accounts[0]?.display.buttons.length === 0 && view.accounts[0].display.phase === 'unavailable')
  expect(blank.accounts[0]?.display.failure).toMatchObject({ text: { en: expect.stringMatching(/^No command is set\./) as string } })
  await vi.waitFor(() => { expect(b.view()).toBeUndefined() })

  b.setCommand(plugin, STAND_IN.command)
  const running = await until(stream, view => view.accounts[0]?.display.phase === 'connected')
  expect(running.accounts[0]?.display).toMatchObject({ status: { en: 'Running · 6 tools' }, detail: { en: expect.stringContaining(`Started by ${STAND_IN.command}.`) as string } })
  expect(b.tools('mcp__autolecture-local__')).toHaveLength(6)

  await plugin.dispose()
  await until(stream, view => view.accounts.length === 0)
})

it('registers /workpage-local while commands run, and withdraws it with the server it asks', async () => {
  const b = await fixture()
  b.serveCommands()
  const plugin = b.mount()
  await plugin.await()
  await b.state('connected')
  expect(b.commands.map(command => command.name)).toEqual(['workpage-local'])
  const run = (rawInput: string) => b.commands[0]!.handler({
    agent: { session: { header: { cwd: '/films/demo-film' } } }, rawInput, signal: new AbortController().signal,
  } as CommandInvocation)
  // The stand-in has no open_canvas: the refusal is given back as it is.
  const refused = await run('')
  expect(refused.kind).toBe('error')
  expect(refused.text).toMatch(/^The work page did not open:\n.*open_canvas/)

  b.setCommand(plugin, '/nowhere/al-mcp')
  await vi.waitFor(() => { expect(b.withdrawCommand).toHaveBeenCalledOnce() })
  await vi.waitFor(() => { expect(b.commands.map(command => command.name)).toEqual(['workpage-local']) })
  await vi.waitFor(async () => {
    expect(await run('')).toEqual({
      kind: 'error',
      text: 'AutoLecture did not start on this computer, so the work page did not open.\nThe AutoLecture (this computer) plugin page in Plugins says why and what to change.',
    })
  })
  await plugin.dispose()
  expect(b.commands).toEqual([])
})

it('runs beside the AutoLecture plugin: each server has its own tool names, guidance, account and command', async () => {
  const b = await fixture()
  await b.ctx.plugin(ConnectorAccounts)
  await b.ctx.plugin(McpAccounts)
  b.serveCommands()
  const cloud = b.ctx.plugin(AutoLecture, { url: b.origin + '/mcp' })
  await cloud.await()
  const local = b.mount()
  await local.await()
  await b.state('connected')
  await b.state('waiting-authorization', 'autolecture')

  // Not signed in to the cloud: this computer's tools are there, the cloud's are not.
  expect(b.tools('mcp__autolecture-local__')).toHaveLength(6)
  expect(b.tools('mcp__autolecture__')).toEqual([])
  expect(b.commands.map(command => command.name).sort()).toEqual(['workpage', 'workpage-local'])

  await b.ctx.mcpManager.startAuthorization('autolecture')
  expect(await callback(await phase(() => b.view('autolecture')?.authorization, 'waiting-browser'))).toBe(200)
  await b.state('connected', 'autolecture')
  expect(b.tools('mcp__autolecture__')).toEqual(['mcp__autolecture__ping', 'mcp__autolecture__reject'])
  expect(b.tools('mcp__autolecture-local__')).toEqual(expect.arrayContaining([
    'mcp__autolecture-local__add', 'mcp__autolecture-local__crash', 'mcp__autolecture-local__fail', 'mcp__autolecture-local__greet',
    'mcp__autolecture-local__image',
  ]))
  expect(b.tools('mcp__autolecture-local__')).toHaveLength(6)
  expect(await b.call('mcp__autolecture__ping', {})).toMatchObject({ isError: false, value: { content: [{ type: 'text', text: 'pong' }] } })
  expect(await b.call('mcp__autolecture-local__greet', { name: 'film' })).toMatchObject({ isError: false, value: { content: [{ type: 'text', text: 'Hello, film!' }] } })

  // The cloud section comes first, and this plugin's section says how the two differ.
  const prompt = await b.prompt()
  const cloudAt = prompt.indexOf('Tools named `mcp__autolecture__*` come from the AutoLecture plugin')
  expect(cloudAt).toBeGreaterThanOrEqual(0)
  expect(prompt.indexOf(GUIDANCE)).toBeGreaterThan(cloudAt)

  const accounts = b.ctx.connectorAccounts.watch(new AbortController().signal)[Symbol.asyncIterator]()
  const shown = await until(accounts, view => view.accounts.length === 2 && view.accounts.every(account => account.display.phase === 'connected'))
  expect(shown.accounts.map(account => [account.key, account.packageName]).sort()).toEqual([
    ['@autolecture/dsh-autolecture-local', '@autolecture/dsh-autolecture-local'], ['mcp:autolecture', '@autolecture/dsh-autolecture'],
  ])

  // Turning one off leaves the other as it was.
  await cloud.dispose()
  expect(b.tools('mcp__autolecture__')).toEqual([])
  expect(b.tools('mcp__autolecture-local__')).toHaveLength(6)
  expect(b.commands.map(command => command.name)).toEqual(['workpage-local'])
  expect(await b.prompt()).toContain(GUIDANCE)
})

it('keeps the plugin loaded when a new command cannot be started, and starts the next one', async () => {
  const ctx = new Context()
  onTestFinished(() => ctx.fiber.dispose())
  const logs = captureLogs(ctx)
  const registered: string[] = []
  ctx.provide('systemPrompt', { section: () => () => {}, getSectionOrder: () => 0 })
  ctx.provide('mcpManager', {
    list: () => [],
    register: (_name: string, entry: { command: string }) => {
      if (entry.command === 'taken') throw new Error('server "autolecture-local" is already configured or registered')
      registered.push(entry.command)
      return () => { registered.splice(registered.indexOf(entry.command), 1) }
    },
  })
  const plugin = ctx.plugin(Local, { command: 'al-mcp' })
  await plugin.await()
  expect(registered).toEqual(['al-mcp'])
  const setCommand = (command: string) => {
    updateVolatile((plugin.effectiveConfig as Local.Config).command, Local.Config({ command }).command)
    plugin.ctx.emit('loader/volatile-update', [['command']])
  }
  setCommand('taken')
  await vi.waitFor(() => {
    expect(logs.join('\n')).toContain('autolecture-local: could not restart al-mcp with the new command: Error: server "autolecture-local" is already configured or registered')
  })
  expect(registered).toEqual([])
  setCommand('~/al-mcp/.venv/bin/al-mcp')
  await vi.waitFor(() => { expect(registered).toHaveLength(1) })
  expect(registered[0]).toMatch(/[\\/]al-mcp[\\/]\.venv[\\/]bin[\\/]al-mcp$/)
  expect(registered[0]).not.toContain('~')
})
