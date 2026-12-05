/**
 * AutoLecture plugin: gives conversations AutoLecture's tools as the MCP server `autolecture`, from one of two places.
 * `cloud` registers the hosted server with the shared MCP manager, which owns connection, OAuth authorization, saved
 * grants, and sign-out. `local` has the manager start al-mcp on this computer as a stdio server. Both use the one
 * server name, so tool names stay `mcp__autolecture__*` and only one of them runs. The plugin tells the model where
 * files live in the mode that is on, shows that mode on its Plugins page while the account registry runs, and
 * registers `/workpage`, which opens a film's work page beside the conversation.
 * @module @autolecture/dsh-autolecture
 */

import type { Context, Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/cordis-plugin-loader'
import type {} from '@deepseek-ai/dsh-client-ui-connector-account'
import type {} from '@deepseek-ai/dsh-commands'
import type {} from '@deepseek-ai/dsh-mcp-account'
import type {} from '@deepseek-ai/dsh-mcp-manager'
import type {} from '@deepseek-ai/dsh-system-prompt'
import { askCloudWorkPage, cloudWorkPageCommand, serveCloudWorkPage, type AskWorkPage } from './cloud-work-page.ts'
import { localAccount } from './local.ts'
import { askOpenCanvas } from './open-canvas.ts'
import { COPY } from './locales.ts'
import { PACKAGE_NAME, SERVER_NAME, type LocalServer } from './shared.ts'
import { fromHome, workPageCommand } from './work-page.ts'

export const name = 'autolecture'
export const inject = ['mcpManager', 'systemPrompt']

// A fixed credential key lets a reinstalled plugin reuse its saved grant.
const CREDENTIAL_KEY = 'mcp-client/autolecture'

const NAMING = 'Tools named `mcp__autolecture__*` come from the AutoLecture plugin. In user-facing replies, call it AutoLecture, not MCP.'
const GUIDANCE = {
  cloud: `${NAMING} AutoLecture runs on the AutoLecture server here: files live in the user's folder on that server, and every path is written`
    + ' from the top of that folder, not as a path on this computer.'
    + ' The user sees a film\'s work page beside the conversation by typing /workpage and the film\'s folder name, or /workpage alone for the list of their films; suggest that when they want to look at a film.'
    + ' Do not call `mcp__autolecture__open_canvas` with `embed` yourself: the address it gives lets anyone who has it look at the user\'s films, and it must not go into a message.'
    + ' If no `mcp__autolecture__*` tool appears in your tool list, AutoLecture is not connected yet; ask the user to connect it on the AutoLecture plugin page in Plugins.',
  local: `${NAMING} AutoLecture runs on this computer here: its tools read and write files on this computer, so give them absolute paths`
    + ' (or paths that start with ~), and read a picture a tool made from the path it names.'
    + ' `mcp__autolecture__open_canvas` answers with the http://127.0.0.1 address of a film\'s work page; give that address to the user as a link, which opens beside the conversation.'
    + ' The user can also open it without you by typing /workpage.'
    + ' If no `mcp__autolecture__*` tool appears in your tool list, AutoLecture did not start on this computer; ask the user to look at the AutoLecture plugin page in Plugins.',
}

/** Where AutoLecture's tools run, and how each place is reached. */
export interface Config {
  /** `cloud` (default) uses the hosted AutoLecture server; `local` starts al-mcp on this computer. */
  mode: Volatile<'cloud' | 'local'>
  /** `local`: the program that starts al-mcp as a stdio MCP server, as a name on PATH or a path; `~/` is this user's home. */
  command: Volatile<string>
  /** `local`: arguments passed to the command without shell interpolation. */
  args: string[]
  /** `local`: extra environment for al-mcp, such as `AL_WHISPER_MODEL`. */
  env: Record<string, string>
  /** `cloud`: Streamable HTTP MCP endpoint; defaults to the hosted AutoLecture server. */
  url: string
  /** `eager` (default) sends every AutoLecture tool to each agent; `on-demand` keeps them hidden until an agent loads them. */
  toolLoading: 'eager' | 'on-demand'
}

type ConfigInput = Partial<Omit<Config, 'mode' | 'command'> & { mode: 'cloud' | 'local'; command: string }>

/** Runtime configuration schema for the AutoLecture plugin; Settings exposes `mode` and `command`. */
export const Config = z.object({
  mode: z.union(['cloud', 'local']).default('cloud').volatile(),
  command: z.string().default('al-mcp').volatile(),
  args: z.array(String).default([]),
  env: z.dict(String).default({}),
  url: z.string().default('https://mcp.autolecture.ai/mcp'),
  toolLoading: z.union(['eager', 'on-demand']).default('eager'),
}) as z<ConfigInput, Config>

function* cloud(ctx: Context, config: Config): Generator<() => unknown, void, void> {
  yield ctx.mcpManager.register(SERVER_NAME, {
    transport: 'streamable-http',
    url: config.url,
    oauth: { credentialKey: CREDENTIAL_KEY },
    toolLoading: config.toolLoading,
  })
  const account = ctx.inject(['mcpAccounts'], (scope) => {
    scope.effect(() => scope.mcpAccounts.register({ server: SERVER_NAME, packageName: PACKAGE_NAME, copy: COPY }), 'autolecture: Plugins page account')
  })
  yield () => account.dispose()
  const ask = (scope: Context): AskWorkPage => (film, signal) => askCloudWorkPage(scope, config.url, film, signal)
  const command = ctx.inject(['commands', 'tools'], (scope) => {
    scope.effect(() => scope.commands.register(cloudWorkPageCommand(ask(scope))), 'autolecture: /workpage')
  })
  yield () => command.dispose()
  const route = ctx.inject(['connection', 'tools'], (scope) => {
    scope.effect(() => serveCloudWorkPage(scope, ask(scope)), 'autolecture: work page address')
  })
  yield () => route.dispose()
}

function* local(ctx: Context, config: Config): Generator<() => unknown, void, void> {
  const shown = config.command.get().trim()
  const server: LocalServer = { shown, command: fromHome(shown), args: config.args, env: config.env }
  // A blank command registers no server; the Plugins page says what to set.
  if (server.command !== '') {
    yield ctx.mcpManager.register(SERVER_NAME, {
      transport: 'stdio',
      command: server.command,
      args: [...server.args],
      env: { ...server.env },
      toolLoading: config.toolLoading,
    })
  }
  const account = ctx.inject(['connectorAccounts'], (scope) => {
    scope.effect(() => scope.connectorAccounts.register(localAccount(scope, server)), 'autolecture: Plugins page status')
  })
  yield () => account.dispose()
  const command = ctx.inject(['commands', 'tools'], (scope) => {
    scope.effect(() => scope.commands.register(
      workPageCommand((folder, signal) => askOpenCanvas(scope, { folder }, signal)),
    ), 'autolecture: /workpage')
  })
  yield () => command.dispose()
}

/**
 * Register the AutoLecture server of the mode that is on, the guidance that is true in that mode, and its Plugins
 * page section; a change of `mode` or `command` withdraws all of them, then registers the other mode's. All are
 * withdrawn when the plugin unloads.
 * @param ctx - Context carrying the MCP manager and system prompt.
 * @param config - where AutoLecture runs and how it is reached.
 * @throws when another configured or registered server already uses the `autolecture` name or credential key.
 */
export function apply(ctx: Context, config: Config): void {
  const start = (): () => Promise<void> => ctx.effect(function* () {
    const mode = config.mode.get()
    yield* mode === 'local' ? local(ctx, config) : cloud(ctx, config)
    yield ctx.systemPrompt.section({
      name: SERVER_NAME,
      order: ctx.systemPrompt.getSectionOrder('MCP_SERVERS'),
      text: GUIDANCE[mode],
    })
  }, 'autolecture: server')
  let stop = start()
  // One change at a time: the manager unmounts the old server before the new one registers under the same name.
  let changes = Promise.resolve()
  ctx.on('loader/volatile-update', () => {
    changes = changes.then(async () => {
      await stop()
      stop = start()
    }).catch((error: unknown) => { ctx.logger.warn('autolecture: could not switch servers: %s', String(error)) })
  })
}
