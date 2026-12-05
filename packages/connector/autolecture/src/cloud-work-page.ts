/**
 * The work page while AutoLecture runs in the cloud. The hosted `open_canvas` tool, asked with `embed`, answers with
 * an address under `/v/` that opens with no sign-in and may be framed by a page on this computer. Whoever holds that
 * address can look at every film of the member until it ends, so it is asked for outside any turn, without Session
 * events, and it is given only to the tab that shows it: `/workpage` answers with the film's name, and the tab asks
 * the authenticated route for the address when it draws.
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-connection'
import type { CommandDefinition } from '@deepseek-ai/dsh-commands'
import { askOpenCanvas } from './open-canvas.ts'
import { WORK_PAGE_COMMAND, WORK_PAGE_PATH, cloudWorkPageText, type WorkPageAnswer } from './shared.ts'

// A conversation row shows one line and opens in full only when its text has more than one, so each sentence that is
// more than a row long starts its own line.
const NOT_CONNECTED = 'AutoLecture is not connected, so the work page did not open.\nConnect your AutoLecture account on the AutoLecture Cloud plugin page in Plugins.'
const NOT_OFFERED = 'The AutoLecture server does not offer a work page that can be shown here yet.'

/** Asks for the work page of one film, or of the list of films when the name is empty. */
export type AskWorkPage = (film: string, signal: AbortSignal) => Promise<WorkPageAnswer>

/**
 * Pick the address to show from what `open_canvas` said. Only an address under `/v/` on the AutoLecture server itself
 * can be framed; a server that predates it answers with the signed-in address, which is given back as a sentence.
 * @param said - the tool's answer.
 * @param serverUrl - the configured MCP endpoint, whose origin the address must share.
 * @param film - the film that was asked for; empty for the list of films.
 * @returns the address, or the sentence that says the server does not offer one.
 */
export function pickWorkPage(said: string, serverUrl: string, film: string): WorkPageAnswer {
  const origin = URL.canParse(serverUrl) ? new URL(serverUrl).origin : undefined
  const addresses = (said.match(/https?:\/\/[^\s<>"']+/g) ?? []).filter(address => URL.canParse(address))
  const own = addresses.filter(address => new URL(address).origin === origin)
  const view = own.find(address => new URL(address).pathname.startsWith('/v/'))
  if (view !== undefined) return { url: view }
  const signedIn = film === '' ? undefined : own.find(address => !new URL(address).pathname.startsWith('/v/'))
  return { refused: signedIn === undefined ? NOT_OFFERED : `${NOT_OFFERED}\nOpen it in your own browser, signed in: ${signedIn}` }
}

/**
 * Ask the connected AutoLecture server for a work page to show.
 * @param ctx - the context carrying the MCP manager and the tool registry.
 * @param serverUrl - the configured MCP endpoint.
 * @param film - the film's folder on the server; empty for the list of films.
 * @param signal - ends the wait.
 * @returns the page's address, or a sentence that says why there is none.
 */
export async function askCloudWorkPage(ctx: Context, serverUrl: string, film: string, signal: AbortSignal): Promise<WorkPageAnswer> {
  const answer = await askOpenCanvas(ctx, { folder: film === '' ? '.' : film, embed: true }, signal)
  if (answer.state === 'offline') return { refused: NOT_CONNECTED }
  if (answer.state === 'refused') return { refused: `The work page did not open:\n${answer.text}` }
  return pickWorkPage(answer.text, serverUrl, film)
}

/**
 * The `/workpage` command for conversations while AutoLecture runs in the cloud.
 * @param ask - asks the server for the page.
 * @returns the command definition for `ctx.commands`.
 */
export function cloudWorkPageCommand(ask: AskWorkPage): CommandDefinition {
  return {
    name: WORK_PAGE_COMMAND,
    description: 'Open the work page of the film you name on the AutoLecture server, or the list of your films there',
    input: { hint: '[film]' },
    handler: async ({ rawInput, signal }) => {
      const film = rawInput.trim()
      // Asked here only to say plainly when there is no page; the tab asks again for the address it shows.
      const answer = await ask(film, signal)
      return 'url' in answer ? { kind: 'success', text: cloudWorkPageText(film) } : { kind: 'error', text: answer.refused }
    },
  }
}

/**
 * Serve the page's address to the tab that shows it, inside Connection's authentication fence.
 * @param ctx - the context carrying Connection's fetch routes.
 * @param ask - asks the server for the page.
 * @returns the route's disposer.
 */
export function serveCloudWorkPage(ctx: Context, ask: AskWorkPage): ReturnType<Context['connection']['fetch']['register']> {
  return ctx.connection.fetch.register({
    path: WORK_PAGE_PATH, methods: ['GET'], requestBody: 'buffered',
    fetch: async request => Response.json(
      await ask(new URL(request.url).searchParams.get('film') ?? '', request.signal) satisfies WorkPageAnswer,
      { headers: { 'cache-control': 'no-store' } },
    ),
  })
}
