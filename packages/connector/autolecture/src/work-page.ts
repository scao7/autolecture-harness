/**
 * `/workpage [folder]` while AutoLecture runs on this computer: open the work page of a film's folder without a model
 * call. The work page is al-mcp's canvas, a page on 127.0.0.1 that shows every picture, clip, sound and cut the
 * folder holds. The running al-mcp is asked for it; the canvas server it starts keeps running afterwards.
 */
import { homedir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import type { CommandDefinition } from '@deepseek-ai/dsh-commands'
import type { CanvasAnswer } from './open-canvas.ts'
import { WORK_PAGE_COMMAND, workPageAddress } from './shared.ts'

// A conversation row shows one line and opens in full only when its text has more than one, so each sentence that is
// more than a row long starts its own line.
const NO_FOLDER = 'This conversation has no folder.\nType the film\'s folder after the command, for example /workpage ~/films/my-film'
const NOT_STARTED = 'AutoLecture did not start on this computer, so the work page did not open.\nThe AutoLecture plugin page in Plugins says why and what to change.'

/**
 * Write a path that starts at the home folder in full.
 * @param path - a path as a person types it, such as `~/films/my-film`.
 * @returns the path with `~` replaced by the home folder.
 */
export function fromHome(path: string): string {
  if (path === '~') return homedir()
  return path.startsWith('~/') ? join(homedir(), path.slice(2)) : path
}

/**
 * The `/workpage` command for conversations while AutoLecture runs on this computer.
 * @param ask - asks the running al-mcp for the work page of one folder.
 * @returns the command definition for `ctx.commands`.
 */
export function workPageCommand(ask: (folder: string, signal: AbortSignal) => Promise<CanvasAnswer>): CommandDefinition {
  return {
    name: WORK_PAGE_COMMAND,
    description: 'Open the work page of this conversation\'s folder, or of the folder you type',
    input: { hint: '[folder]' },
    handler: async ({ agent, rawInput, signal }) => {
      const typed = rawInput.trim()
      const cwd = agent.session.header.cwd
      const folder = typed === '' ? cwd : resolve(cwd ?? homedir(), fromHome(typed))
      if (folder === undefined) return { kind: 'error', text: NO_FOLDER }
      const answer = await ask(folder, signal)
      if (answer.state === 'offline') return { kind: 'error', text: NOT_STARTED }
      if (answer.state === 'refused') return { kind: 'error', text: `The work page did not open:\n${answer.text}` }
      const url = workPageAddress(answer.text)
      if (url === undefined) return { kind: 'error', text: `The work page did not open:\nal-mcp answered without an address: ${answer.text}` }
      return { kind: 'success', text: `Work page of ${basename(folder)}: ${url}` }
    },
  }
}
