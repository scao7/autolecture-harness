/** The names the Host and browser halves share, and how al-mcp is started on this computer. */

/** The server's name with the MCP manager in both modes; it is also the tool namespace. */
export const SERVER_NAME = 'autolecture'

/** The bundle whose Plugins page carries the AutoLecture section. */
export const PACKAGE_NAME = '@autolecture/dsh-autolecture'

/** The plugin's row id in the bundle's patch; Settings serves the plugin's `mode` and `command` under it. */
export const ENTRY_ID = 'autolecture'

/** The command that opens a film's work page; the browser half shows the page a successful run names. */
export const WORK_PAGE_COMMAND = 'workpage'

/**
 * Find the work page's address in text, as al-mcp's `open_canvas` writes it.
 * @param text - an answer of `open_canvas`, or a `/workpage` result.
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

/**
 * The authenticated Host route that answers with the address of the cloud work page. That address lets whoever holds it
 * look at the member's films until it ends, so only the tab that shows the page asks for it, and nothing stores it.
 */
export const WORK_PAGE_PATH = '/api/autolecture/work-page'

/** Browser-relative form of {@link WORK_PAGE_PATH}. */
export const WORK_PAGE_ROUTE = WORK_PAGE_PATH.slice(1)

/** What the route answers: the page's address, or a sentence that says why there is none. */
export type WorkPageAnswer = { readonly url: string } | { readonly refused: string }

const WORK_PAGE_RESOURCE = 'dsh-resource://autolecture-work-page/'

/** The resource addresses the cloud work page tab claims. */
export const WORK_PAGE_PATTERN = `${WORK_PAGE_RESOURCE}**`

/**
 * The tab address of a film's cloud work page. It carries the film's name and never the page's address.
 * @param film - the film's folder on the AutoLecture server; empty for the list of films.
 * @returns the resource address.
 */
export function workPageResource(film: string): string {
  return film === '' ? `${WORK_PAGE_RESOURCE}films` : `${WORK_PAGE_RESOURCE}film/${encodeURIComponent(film)}`
}

/**
 * Read the film back from a tab address.
 * @param address - a resource address.
 * @returns the film's folder, empty for the list of films, or `undefined` for another address.
 */
export function workPageFilm(address: string): string | undefined {
  if (address === `${WORK_PAGE_RESOURCE}films`) return ''
  const film = address.startsWith(`${WORK_PAGE_RESOURCE}film/`) ? address.slice(`${WORK_PAGE_RESOURCE}film/`.length) : ''
  if (film === '' || film.includes('/')) return undefined
  try { return decodeURIComponent(film) } catch (_malformed) { return undefined }
}

const FILMS_OPEN = 'Your films are open beside the conversation.'
const FILM_OPEN = /^Work page of (.+) is open beside the conversation\.$/

/**
 * What a successful `/workpage` says in cloud mode. It names the film and not the page's address.
 * @param film - the film's folder on the AutoLecture server; empty for the list of films.
 * @returns the command's result text.
 */
export function cloudWorkPageText(film: string): string {
  return film === '' ? FILMS_OPEN : `Work page of ${film} is open beside the conversation.`
}

/**
 * Read the film back from a cloud `/workpage` result.
 * @param text - a `/workpage` result.
 * @returns the film's folder, empty for the list of films, or `undefined` when the text is not that result.
 */
export function cloudWorkPageFilm(text: string): string | undefined {
  return text === FILMS_OPEN ? '' : FILM_OPEN.exec(text)?.[1]
}
