/**
 * AutoLecture (this computer) plugin: has the shared MCP manager start al-mcp on this computer as the stdio MCP server
 * `autolecture-local`, with no sign-in. The plugin tells the model that these tools read and write files on this
 * computer, shows on its Plugins page whether al-mcp started while the account registry runs, and registers
 * `/workpage-local`, which opens the work page of a film's folder beside the conversation. The hosted AutoLecture
 * server is a plugin of its own, `@autolecture/dsh-autolecture`; both can be on, and their tool names differ by the
 * server name.
 * @module @autolecture/dsh-autolecture-local
 */

import type { Context, Volatile } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/cordis-plugin-loader'
import type {} from '@deepseek-ai/dsh-client-ui-connector-account'
import type {} from '@deepseek-ai/dsh-commands'
import type {} from '@deepseek-ai/dsh-mcp-manager'
import type {} from '@deepseek-ai/dsh-system-prompt'
import { localAccount } from './account.ts'
import { askOpenCanvas } from './open-canvas.ts'
import { SERVER_NAME, type LocalServer } from './shared.ts'
import { fromHome, workPageCommand } from './work-page.ts'

export const name = 'autolecture-local'
export const inject = ['mcpManager', 'systemPrompt']

// The last two sentences apply only while the AutoLecture plugin is on beside this one; the rest is true either way.
const GUIDANCE = 'Tools named `mcp__autolecture-local__*` come from the AutoLecture (this computer) plugin, which runs al-mcp on this computer.'
  + ' In user-facing replies, call it AutoLecture on this computer, not MCP.'
  + ' These tools read and write files on this computer, so give them absolute paths (or paths that start with ~), and read a picture a tool made from the path it names.'
  + ' `mcp__autolecture-local__open_canvas` answers with the http://127.0.0.1 address of a film\'s work page; give that address to the user as a link, which opens beside the conversation.'
  + ' The user can also open it without you by typing /workpage-local.'
  + ' If no `mcp__autolecture-local__*` tool appears in your tool list, al-mcp did not start on this computer; ask the user to look at the AutoLecture (this computer) plugin page in Plugins.'
  + ' When `mcp__autolecture__*` tools are also in your tool list, the two keep separate files: a film lives either in a folder on this computer or in the user\'s folder on the AutoLecture server, and the tools of one cannot read the files of the other.'
  + ' Start new work on this computer unless the user asks for the cloud.'

/** How al-mcp is started on this computer. */
export interface Config {
  /** The program that starts al-mcp as a stdio MCP server, as a name on PATH or a path; `~/` is this user's home. */
  command: Volatile<string>
  /** Arguments passed to the command without shell interpolation. */
  args: string[]
  /** Extra environment for al-mcp, such as `AL_WHISPER_MODEL`. */
  env: Record<string, string>
  /** `eager` (default) sends every al-mcp tool to each agent; `on-demand` keeps them hidden until an agent loads them. */
  toolLoading: 'eager' | 'on-demand'
}

type ConfigInput = Partial<Omit<Config, 'command'> & { command: string }>

/** Runtime configuration schema for the AutoLecture (this computer) plugin; Settings exposes `command`. */
export const Config = z.object({
  command: z.string().default('al-mcp').volatile(),
  args: z.array(String).default([]),
  env: z.dict(String).default({}),
  toolLoading: z.union(['eager', 'on-demand']).default('eager'),
}) as z<ConfigInput, Config>

function* serve(ctx: Context, config: Config): Generator<() => unknown, void, void> {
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
    scope.effect(() => scope.connectorAccounts.register(localAccount(scope, server)), 'autolecture-local: Plugins page status')
  })
  yield () => account.dispose()
  const command = ctx.inject(['commands', 'tools'], (scope) => {
    scope.effect(() => scope.commands.register(
      workPageCommand((folder, signal) => askOpenCanvas(scope, folder, signal)),
    ), 'autolecture-local: /workpage-local')
  })
  yield () => command.dispose()
}

/**
 * Register al-mcp as a server, the guidance, the Plugins page section, and `/workpage-local`; a change of `command`
 * withdraws the server, the section, and the command, then registers them for the new command. All are withdrawn when
 * the plugin unloads.
 * @param ctx - Context carrying the MCP manager and system prompt.
 * @param config - how al-mcp is started.
 * @throws when another configured or registered server already uses the `autolecture-local` name.
 */
export function apply(ctx: Context, config: Config): void {
  // Sections at one order sort by name, so `autolecture-local` follows `autolecture` and precedes every `mcp…` server section.
  ctx.systemPrompt.section({
    name: SERVER_NAME,
    order: ctx.systemPrompt.getSectionOrder('MCP_SERVERS'),
    text: GUIDANCE,
  })
  const start = (): () => Promise<void> => ctx.effect(() => serve(ctx, config), 'autolecture-local: server')
  let stop = start()
  // One change at a time: the old server, section and command are withdrawn before the new ones register. The manager
  // itself finishes unmounting the old server before it mounts the new one under the same name.
  let changes = Promise.resolve()
  ctx.on('loader/volatile-update', () => {
    changes = changes.then(async () => {
      await stop()
      stop = start()
    }).catch((error: unknown) => { ctx.logger.warn('autolecture-local: could not restart al-mcp with the new command: %s', String(error)) })
  })
}
