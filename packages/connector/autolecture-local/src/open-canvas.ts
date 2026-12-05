/**
 * Ask al-mcp's `open_canvas` tool outside any turn, through the connection the MCP manager already holds. The call is
 * standalone, with no Agent and no Session log, so its answer is written nowhere.
 */
/* jscpd:ignore-start -- deliberate twin of dsh-autolecture: the same standalone tool call, to the other server. */
import { randomUUID } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import { brandString } from '@deepseek-ai/dsh-brand'
import type { ToolCallId } from '@deepseek-ai/dsh-llm/types'
import type {} from '@deepseek-ai/dsh-mcp-manager'
import type {} from '@deepseek-ai/dsh-tools'
import { SERVER_NAME } from './shared.ts'

const OPEN_CANVAS = `mcp__${SERVER_NAME}__open_canvas`

/** What the tool said, al-mcp's own sentence when it refused, or no running al-mcp to ask. */
export type CanvasAnswer =
  | { readonly state: 'said'; readonly text: string }
  | { readonly state: 'refused'; readonly text: string }
  | { readonly state: 'offline' }

/**
 * Call `open_canvas` once on the running al-mcp.
 * @param ctx - the context carrying the MCP manager and the tool registry.
 * @param folder - the film's folder on this computer.
 * @param signal - ends the wait.
 * @returns the tool's answer.
 */
export async function askOpenCanvas(ctx: Context, folder: string, signal: AbortSignal): Promise<CanvasAnswer> {
  if (ctx.mcpManager.list().find(view => view.name === SERVER_NAME)?.status.state !== 'connected') return { state: 'offline' }
  const batch = await ctx.tools.execute({
    calls: [{
      type: 'tool-call', id: brandString<ToolCallId>(`autolecture-local-work-page-${randomUUID()}`), name: OPEN_CANVAS,
      arguments: JSON.stringify({ folder }),
    }],
    signal,
  })
  signal.throwIfAborted()
  const result = batch.results[0]?.result
  if (result === undefined) return { state: 'offline' }
  const said = result.content.flatMap(block => block.type === 'text' ? [block.text] : []).join('\n')
  if (!result.isError) return { state: 'said', text: said }
  // The refusal reads "Error executing tool open_canvas: open_canvas: no folder at …"; the last part is the sentence.
  const why = (result.error.message === '' ? said : result.error.message)
    .replace(/^(Error:\s*)?Error executing tool open_canvas:\s*/, '').replace(/^open_canvas:\s*/, '')
  return { state: 'refused', text: why }
}
/* jscpd:ignore-end */
