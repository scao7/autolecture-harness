/** The names the Host and browser halves share, and how al-mcp is started on this computer. */

/** The server's name with the MCP manager; it is also the tool namespace, apart from the AutoLecture server's `autolecture`. */
export const SERVER_NAME = 'autolecture-local'

/** The bundle whose Plugins page carries the section of AutoLecture on this computer. */
export const PACKAGE_NAME = '@autolecture/dsh-autolecture-local'

/** The plugin's row id in the bundle's patch; Settings serves the plugin's `command` under it. */
export const ENTRY_ID = 'autolecture-local'

/**
 * The command that opens a film's work page; the browser half shows the page a successful run names. The AutoLecture
 * plugin owns `/workpage`, and a command name has one owner.
 */
export const WORK_PAGE_COMMAND = 'workpage-local'

/**
 * Find the work page's address in text, as al-mcp's `open_canvas` writes it.
 * @param text - an answer of `open_canvas`, or a `/workpage-local` result.
 * @returns the address on 127.0.0.1, or `undefined` when the text has none.
 */
export function workPageAddress(text: string): string | undefined {
  return /http:\/\/127\.0\.0\.1:\d+\//.exec(text)?.[0]
}

/** The command that starts al-mcp as a stdio MCP server. */
export interface LocalServer {
  /** The command as the user wrote it, for display. */
  readonly shown: string
  /** The command with `~/` expanded; empty when the setting is blank. */
  readonly command: string
  readonly args: readonly string[]
  /** Extra child environment, added after the Host's own without its credential-shaped names. */
  readonly env: Readonly<Record<string, string>>
}
