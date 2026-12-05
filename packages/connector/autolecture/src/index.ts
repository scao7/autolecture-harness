/**
 * AutoLecture Cloud plugin: registers the hosted AutoLecture MCP server as `autolecture` with the shared MCP manager for
 * this plugin's lifetime. The manager owns connection, OAuth authorization, saved grants, and sign-out. The plugin
 * tells the model that these tools keep their files on the AutoLecture server, shows the account on its Plugins page
 * while the account registry runs, and registers `/workpage`, which opens a film's work page beside the conversation.
 * AutoLecture on this computer is a plugin of its own, `@autolecture/dsh-autolecture-local`.
 * @module @autolecture/dsh-autolecture
 */

import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/dsh-commands'
import type {} from '@deepseek-ai/dsh-mcp-account'
import type {} from '@deepseek-ai/dsh-mcp-manager'
import type {} from '@deepseek-ai/dsh-system-prompt'
import { askCloudWorkPage, cloudWorkPageCommand, serveCloudWorkPage, type AskWorkPage } from './cloud-work-page.ts'
import { COPY } from './locales.ts'
import { PACKAGE_NAME, SERVER_NAME } from './shared.ts'

export const name = 'autolecture'
export const inject = ['mcpManager', 'systemPrompt']

// A fixed credential key lets a reinstalled plugin reuse its saved grant.
const CREDENTIAL_KEY = 'mcp-client/autolecture'

// True whether or not the AutoLecture Local plugin is on beside this one.
const GUIDANCE = 'Tools named `mcp__autolecture__*` come from the AutoLecture Cloud plugin and run on the AutoLecture server.'
  + ' In user-facing replies, call it AutoLecture, not MCP.'
  + ' Their files live in the user\'s folder on that server, and every path given to them is written from the top of that folder, not as a path on this computer.'
  + ' The user sees a film\'s work page beside the conversation by typing /workpage and the film\'s folder name, or /workpage alone for the list of their films; suggest that when they want to look at a film.'
  + ' Do not call `mcp__autolecture__open_canvas` with `embed` yourself: the address it gives lets anyone who has it look at the user\'s films, and it must not go into a message.'
  + ' If no `mcp__autolecture__*` tool appears in your tool list, the user\'s AutoLecture account is not connected yet; when a task needs these tools, ask the user to connect it on the AutoLecture Cloud plugin page in Plugins.'

/** AutoLecture MCP endpoint and tool loading for the managed server entry. */
export interface Config {
  /** Streamable HTTP MCP endpoint; defaults to the hosted AutoLecture server. */
  url: string
  /** `eager` (default) sends every AutoLecture tool to each agent; `on-demand` keeps them hidden until an agent loads them. */
  toolLoading: 'eager' | 'on-demand'
}

/* jscpd:ignore-start -- deliberate twin of dsh-notion and dsh-linear: the same MCP server and guidance registrations. */
/** Runtime configuration schema for the AutoLecture Cloud plugin. */
export const Config: z<Partial<Config>, Config> = z.object({
  url: z.string().default('https://mcp.autolecture.ai/mcp'),
  toolLoading: z.union(['eager', 'on-demand']).default('eager'),
})

/**
 * Register the AutoLecture server, its guidance, and, while their services run, its Plugins page account, `/workpage`,
 * and the route that gives the work page's address to the tab that shows it; all are withdrawn when the plugin unloads.
 * @param ctx - Context carrying the MCP manager and system prompt.
 * @param config - AutoLecture endpoint and tool loading.
 * @throws when another configured or registered server already uses the `autolecture` name or credential key.
 */
export function apply(ctx: Context, config: Config): void {
  ctx.mcpManager.register(SERVER_NAME, {
    transport: 'streamable-http',
    url: config.url,
    oauth: { credentialKey: CREDENTIAL_KEY },
    toolLoading: config.toolLoading,
  })
  // Sections at one order sort by name, so `autolecture` precedes every `mcp…` server section.
  ctx.systemPrompt.section({
    name: SERVER_NAME,
    order: ctx.systemPrompt.getSectionOrder('MCP_SERVERS'),
    text: GUIDANCE,
  })
  ctx.inject(['mcpAccounts'], (scope) => {
    scope.effect(() => scope.mcpAccounts.register({ server: SERVER_NAME, packageName: PACKAGE_NAME, copy: COPY }), 'autolecture: Plugins page account')
  })
  /* jscpd:ignore-end */
  const ask = (scope: Context): AskWorkPage => (film, signal) => askCloudWorkPage(scope, config.url, film, signal)
  ctx.inject(['commands', 'tools'], (scope) => {
    scope.effect(() => scope.commands.register(cloudWorkPageCommand(ask(scope))), 'autolecture: /workpage')
  })
  ctx.inject(['connection', 'tools'], (scope) => {
    scope.effect(() => serveCloudWorkPage(scope, ask(scope)), 'autolecture: work page address')
  })
}
