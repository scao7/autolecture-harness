/**
 * AutoLecture plugin: registers the hosted AutoLecture MCP server with the
 * shared MCP manager for this plugin's lifetime, tells the model to call it
 * the AutoLecture plugin, and shows the account on the Plugins page while the
 * account registry runs. The manager owns connection, OAuth authorization
 * (dynamic client registration + PKCE), saved grants, and sign-out; once a
 * grant exists, the server's `mcp__autolecture__*` tools reach the model.
 * @module @autolecture/dsh-autolecture
 */

import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/dsh-mcp-account'
import type {} from '@deepseek-ai/dsh-mcp-manager'
import type {} from '@deepseek-ai/dsh-system-prompt'
import { COPY } from './locales.ts'

export const name = 'autolecture'
export const inject = ['mcpManager', 'systemPrompt']

// A fixed server name keeps tool names stable and a fixed credential key lets
// a reinstalled plugin reuse its saved grant.
const SERVER_NAME = 'autolecture'
const CREDENTIAL_KEY = 'mcp-client/autolecture'
const GUIDANCE = 'Tools named `mcp__autolecture__*` come from the AutoLecture plugin. In user-facing replies, call it AutoLecture, not MCP.'
  + ' If no `mcp__autolecture__*` tool appears in your tool list, AutoLecture is not connected yet; ask the user to connect it on the AutoLecture plugin page in Plugins.'

/** AutoLecture MCP endpoint and tool loading for the managed server entry. */
export interface Config {
  /** Streamable HTTP MCP endpoint; defaults to the hosted AutoLecture server. */
  url: string
  /** `eager` (default) sends every AutoLecture tool to each agent; `on-demand` keeps them hidden until an agent loads them. */
  toolLoading: 'eager' | 'on-demand'
}

/** Runtime configuration schema for the AutoLecture plugin. */
export const Config: z<Partial<Config>, Config> = z.object({
  url: z.string().default('https://mcp.autolecture.ai/mcp'),
  toolLoading: z.union(['eager', 'on-demand']).default('eager'),
})

/**
 * Register the AutoLecture server, its naming guidance, and, while the account registry runs, its Plugins page
 * account; all are withdrawn when the plugin unloads.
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
  ctx.systemPrompt.section({
    name: SERVER_NAME,
    order: ctx.systemPrompt.getSectionOrder('MCP_SERVERS'),
    text: GUIDANCE,
  })
  ctx.inject(['mcpAccounts'], (scope) => {
    scope.effect(() => scope.mcpAccounts.register({ server: SERVER_NAME, packageName: '@autolecture/dsh-autolecture', copy: COPY }), 'autolecture: Plugins page account')
  })
}
