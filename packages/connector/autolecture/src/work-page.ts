/**
 * `/workpage [folder]`: open the work page of a film's folder without a model call. The work page is al-mcp's canvas,
 * a page on 127.0.0.1 that shows every picture, clip, sound and cut the folder holds. The command asks al-mcp's
 * `open_canvas` tool for it through a second, short-lived al-mcp process, because a managed server's tools are
 * callable only from an agent turn; the canvas server that tool starts keeps running after that process exits.
 */
import { homedir } from 'node:os'
import { basename, resolve } from 'node:path'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import type { CommandDefinition } from '@deepseek-ai/dsh-commands'
import { expandHomePath } from '@deepseek-ai/dsh-home-paths'
import { scrubbedParentEnv } from '@deepseek-ai/dsh-subprocess'
import { WORK_PAGE_COMMAND, workPageAddress, type LocalServer } from './shared.ts'

/** How long al-mcp may take to start and answer; its own wait for the canvas server is five seconds. */
const OPEN_TIMEOUT_MS = 30_000

const NO_FOLDER = 'This conversation has no folder. Type the film\'s folder after the command, for example /workpage ~/films/my-film'
const NOT_STARTED = 'AutoLecture did not start on this computer, so the work page did not open. The AutoLecture plugin page in Plugins says why and what to change.'

/** al-mcp answered and refused, such as for a folder that does not exist; the message is al-mcp's own sentence. */
class WorkPageRefused extends Error {}

/**
 * Ask al-mcp for the work page of one folder.
 * @param server - the command that starts al-mcp.
 * @param folder - absolute path of the film's folder.
 * @param signal - ends the wait.
 * @returns the page's address on 127.0.0.1.
 * @throws {WorkPageRefused} when al-mcp refuses, and the transport's error when al-mcp did not start or answer in time.
 */
export async function openWorkPage(server: LocalServer, folder: string, signal: AbortSignal): Promise<string> {
  const client = new Client({ name: 'autolecture-work-page', version: '0.0.1' }, { capabilities: {} })
  const transport = new StdioClientTransport({
    command: server.command, args: [...server.args], env: { ...scrubbedParentEnv(), ...server.env }, stderr: 'ignore',
  })
  const budget = { signal: AbortSignal.any([signal, AbortSignal.timeout(OPEN_TIMEOUT_MS)]), timeout: OPEN_TIMEOUT_MS }
  try {
    await client.connect(transport, budget)
    const result = await client.callTool({ name: 'open_canvas', arguments: { folder } }, budget)
    const said = result.content.flatMap(block => block.type === 'text' ? [block.text] : []).join('\n')
    // al-mcp's refusal reads "Error executing tool open_canvas: open_canvas: no folder at …"; the last part is the sentence.
    if (result.isError === true) throw new WorkPageRefused(said.replace(/^Error executing tool open_canvas:\s*/, '').replace(/^open_canvas:\s*/, ''))
    const url = workPageAddress(said)
    if (url === undefined) throw new WorkPageRefused(`al-mcp answered without an address: ${said}`)
    return url
  } finally {
    await client.close()
  }
}

/**
 * The `/workpage` command for conversations while AutoLecture runs on this computer.
 * @param server - the command that starts al-mcp.
 * @returns the command definition for `ctx.commands`.
 */
export function workPageCommand(server: LocalServer): CommandDefinition {
  return {
    name: WORK_PAGE_COMMAND,
    description: 'Open the work page of this conversation\'s folder, or of the folder you type',
    input: { hint: '[folder]' },
    handler: async ({ agent, rawInput, signal }) => {
      const typed = rawInput.trim()
      const cwd = agent.session.header.cwd
      const folder = typed === '' ? cwd : resolve(cwd ?? homedir(), expandHomePath(typed))
      if (folder === undefined) return { kind: 'error', text: NO_FOLDER }
      if (server.command === '') return { kind: 'error', text: NOT_STARTED }
      try {
        return { kind: 'success', text: `Work page of ${basename(folder)}: ${await openWorkPage(server, folder, signal)}` }
      } catch (error) {
        signal.throwIfAborted()
        return { kind: 'error', text: error instanceof WorkPageRefused ? `The work page did not open: ${error.message}` : NOT_STARTED }
      }
    },
  }
}
