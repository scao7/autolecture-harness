/**
 * The Plugins page section of AutoLecture on this computer: whether al-mcp started, how many tools it gives, and, when
 * it did not start, a sentence that says what to change.
 */
import { randomUUID } from 'node:crypto'
import type { Context } from '@deepseek-ai/cordis'
import { brandString } from '@deepseek-ai/dsh-brand'
import type {
  ConnectorAccountDisplay, ConnectorAccountFailure, ConnectorAccountRegistration, ConnectorAccountSource, ConnectorAccountView,
  ConnectorOperationId, ConnectorOperationResult,
} from '@deepseek-ai/dsh-client-ui-connector-account/types'
import type {} from '@deepseek-ai/dsh-mcp-manager'
import type { McpManagedServerStatus } from '@deepseek-ai/dsh-mcp-manager/types'
import { assertNever } from '@deepseek-ai/dsh-util-values'
import { LOCAL, type ShippedText } from './locales.ts'
import { PACKAGE_NAME, SERVER_NAME, type LocalServer } from './shared.ts'

/** What the section is drawn from. */
interface LocalServerState {
  /** The server's status with the manager; absent until the manager lists it. */
  readonly status: McpManagedServerStatus | undefined
  /** Why the latest attempt failed, kept while the manager tries again. */
  readonly lastError: string | undefined
}

/** The server's state; the page can restart the server. */
type LocalView = ConnectorAccountView<LocalServerState, 'restart', never>

/** Reads al-mcp's status from the MCP manager and restarts it for the page. */
class LocalStatus implements ConnectorAccountSource<LocalView> {
  private finished: ConnectorOperationResult<'restart'> | undefined
  private lastError: string | undefined
  private readonly listeners = new Set<() => void>()

  /** @param ctx - the context carrying the MCP manager; it owns the status listener. */
  constructor(private readonly ctx: Context) {
    ctx.on('mcp-manager/status', (server, status) => {
      if (server !== SERVER_NAME) return
      // A new attempt reports no reason, so the one before it stays until the server answers.
      if (status.state === 'connected') this.lastError = undefined
      else if ('lastError' in status) this.lastError = status.lastError
      for (const listener of this.listeners) listener()
    })
  }

  snapshot(): LocalView {
    const status = this.ctx.mcpManager.list().find(view => view.name === SERVER_NAME)?.status
    return { account: { status, lastError: this.lastError }, ...this.finished === undefined ? {} : { result: this.finished } }
  }

  observe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  /** The manager publishes every change of the server, so there is nothing to check. */
  refresh(): void {
    // The view is always current.
  }

  async start(): Promise<ConnectorOperationId> {
    this.lastError = undefined
    await this.ctx.mcpManager.restart(SERVER_NAME)
    const id = brandString<ConnectorOperationId>(randomUUID())
    this.finished = { id, kind: 'restart', outcome: 'succeeded' }
    for (const listener of this.listeners) listener()
    return id
  }

  /** A restart is not cancellable. */
  async cancel(): Promise<void> {
    // Nothing runs that a page could cancel.
  }
}

function fill(text: ShippedText, values: Readonly<Record<string, string>>): ShippedText {
  // A function, so that `$` in a command is written as it is.
  const put = (line: string): string =>
    Object.entries(values).reduce((filled, [key, value]) => filled.replaceAll(`{${key}}`, () => value), line)
  return { zh: put(text.zh), en: put(text.en) }
}

/**
 * Say why al-mcp did not start in words the user can act on; the manager's own diagnostic follows as a detail.
 * @param server - the command that was tried.
 * @param lastError - the manager's diagnostic text, when it has one.
 * @returns the sentence and its diagnostic.
 */
export function startFailure(server: LocalServer, lastError: string | undefined): ConnectorAccountFailure {
  const details = lastError === undefined || lastError === '' ? {} : { details: [lastError] }
  const values = { command: server.shown }
  if (server.command === '') return { text: LOCAL.failure.blank }
  if (lastError !== undefined && /ENOENT/.test(lastError)) return { text: fill(LOCAL.failure.missing, values), ...details }
  if (lastError !== undefined && /EACCES|EPERM/.test(lastError)) return { text: fill(LOCAL.failure.denied, values), ...details }
  return { text: fill(LOCAL.failure.other, values), ...details }
}

const RESTART = { kind: 'start', operation: 'restart' } as const

function stopped(server: LocalServer, lastError: string | undefined, retry: boolean): ConnectorAccountDisplay {
  return {
    phase: 'unavailable', status: LOCAL.status.stopped, badge: LOCAL.badge.stopped, notes: [],
    buttons: retry ? [{ label: LOCAL.action.retry, command: RESTART, variant: 'primary' }] : [],
    failure: startFailure(server, lastError),
  }
}

/**
 * What the section shows for al-mcp's status.
 * @param state - the server's status with the manager and why its latest attempt failed.
 * @param server - the command that starts al-mcp.
 * @returns the section's display.
 */
export function present(state: LocalServerState, server: LocalServer): ConnectorAccountDisplay {
  const { status, lastError } = state
  if (server.command === '') return stopped(server, undefined, false)
  if (status === undefined) return { phase: 'checking', status: LOCAL.status.checking, buttons: [], notes: [] }
  const values = { command: server.shown }
  switch (status.state) {
    case 'connected':
      return {
        phase: 'connected', status: fill(LOCAL.status.running, { count: String(status.toolCount) }), badge: LOCAL.badge.running,
        detail: fill(LOCAL.detail.running, values), notes: [], buttons: [{ label: LOCAL.action.restart, command: RESTART }],
      }
    case 'connecting':
      // The manager is trying again after a failure: the reason stays, and Retry starts over at once.
      if (status.attempt > 0) return stopped(server, lastError, true)
      return { phase: 'connecting', status: LOCAL.status.starting, badge: LOCAL.badge.starting, detail: fill(LOCAL.detail.starting, values), buttons: [], notes: [] }
    case 'reconnecting':
      return stopped(server, status.lastError, true)
    case 'failed':
      // Only a Host restart recovers incomplete cleanup.
      return status.reason === 'cleanup'
        ? stopped(server, status.result.cleanupError, false)
        : stopped(server, status.lastError, status.reason !== 'unclosed-generation')
    case 'closed':
      return stopped(server, status.result.cleanupError, true)
    // This entry names no saved credential, a stdio server has no authorization, and a registered server is never disabled.
    case 'waiting-credentials':
      return stopped(server, status.lastError, true)
    case 'waiting-authorization':
    case 'disabled':
      return stopped(server, undefined, true)
    /* v8 ignore next -- closed managed status union */
    default:
      return assertNever(status)
  }
}

/**
 * The Plugins page section of AutoLecture on this computer.
 * @param ctx - the context carrying the MCP manager.
 * @param server - the command that starts al-mcp.
 * @returns the registration for `ctx.connectorAccounts`.
 */
export function localAccount(ctx: Context, server: LocalServer): ConnectorAccountRegistration<LocalView> {
  return {
    key: PACKAGE_NAME,
    packageName: PACKAGE_NAME,
    source: new LocalStatus(ctx),
    // No success notice: a restart that ends in a failure still finishes, and the status line says which.
    operations: [{ kind: 'restart' }],
    copy: { title: LOCAL.title, hint: LOCAL.hint, activation: LOCAL.activation },
    present: view => present(view.account, server),
  }
}
