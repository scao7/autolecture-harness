/**
 * The ChatGPT sign-in as the Plugins page shows it: whether the pi-ai adapter's OpenAI record holds a ChatGPT sign-in
 * and whether its account lists models, with a running sign-in as the operation, and the page's operations run through
 * the authorization and credentials seams.
 */
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:net'
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-authorization'
import type { AuthorizationNotice } from '@deepseek-ai/dsh-authorization/types'
import { brandString } from '@deepseek-ai/dsh-brand'
import type {
  ConnectorAccountButton, ConnectorAccountCopy, ConnectorAccountDisplay, ConnectorAccountSource, ConnectorAccountView,
  ConnectorOperationId, ConnectorOperationResult,
} from '@deepseek-ai/dsh-client-ui-connector-account/types'
import { assertNever } from '@deepseek-ai/dsh-util-values'
import { SIGN_IN, text, type ChatGptKey } from './locales.ts'
import { AccountModels, SIGN_IN_RECORD as RECORD, type AccountModel, type ModelList } from './models.ts'

/** The method of that flow that signs in with ChatGPT. */
const METHOD = 'oauth'
/** Where Sign in with ChatGPT receives its callback on this computer; the Codex CLI signs in on the same port. */
const CALLBACK_HOST = '127.0.0.1'
const CALLBACK_PORT = 1455
/** The longest diagnostic the section shows for one failure. */
const DIAGNOSTIC_LIMIT = 300

/** The page's operations: sign in and sign out. */
export type ChatGptOperation = 'connect' | 'sign-out'

/** The steps of a sign-in that has not finished. */
type Running = 'starting' | 'waiting-browser' | 'exchanging'

/** Whether the store holds a ChatGPT sign-in; `unreadable` when the store could not say. */
export type SignIn = 'stored' | 'absent' | 'unreadable'

/** Why a sign-in failed. */
export type SignInFailure =
  /** Another process holds the callback port. */
  | { readonly reason: 'port-busy' }
  /** The flow failed; `message` is its diagnostic on one line. */
  | { readonly reason: 'flow'; readonly message: string }

/**
 * The stored sign-in, absent until the first read, and `no-models` for a stored sign-in whose account offers no model
 * here; a running sign-in is the operation.
 */
export type ChatGptAccountView = ConnectorAccountView<SignIn | 'no-models' | undefined, ChatGptOperation, Running, SignInFailure>

/** One sign-in from its start until its result is published. */
interface Attempt {
  readonly id: ConnectorOperationId
  phase: Running
  /** The sign-in page, while the flow waits for the browser. */
  authorizationUrl: string | undefined
  readonly controller: AbortController
  /** Settles once the result is published; never rejects. */
  done: Promise<void>
}

function operationId(): ConnectorOperationId {
  return brandString<ConnectorOperationId>(randomUUID())
}

/**
 * Whether another process holds the port the sign-in's callback arrives on. The flow refuses to start on a busy port;
 * asking first gives the section a failure it can explain in the person's language.
 * @param port - the callback port.
 * @returns whether binding the port reported it in use.
 * @throws what binding raises for any other reason.
 */
async function portBusy(port: number): Promise<boolean> {
  const probe = createServer()
  try {
    await new Promise<void>((resolve, reject) => {
      probe.once('error', reject)
      probe.listen(port, CALLBACK_HOST, resolve)
    })
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'EADDRINUSE') return true
    throw error
  }
  await new Promise<void>((resolve) => { probe.close(() => { resolve() }) })
  return false
}

/**
 * The answer to the flow's one question, which asks for the final redirect URL in case the local callback does not
 * arrive. The Plugins page has nowhere to ask it, so it stays unanswered and the callback completes the sign-in;
 * declining it would end the attempt as cancelled.
 * @param withdrawals - the question's own signal and the attempt's.
 * @returns a promise that never resolves, and rejects once the flow withdraws the question or the attempt is
 *   cancelled, so the flow stops waiting and releases its callback port.
 */
function unanswered(withdrawals: readonly AbortSignal[]): Promise<never> {
  const withdrawn = AbortSignal.any([...withdrawals])
  const reason = (): Error => new Error('chatgpt: the sign-in question was withdrawn without an answer')
  if (withdrawn.aborted) return Promise.reject(reason())
  return new Promise((_resolve, reject) => {
    withdrawn.addEventListener('abort', () => { reject(reason()) }, { once: true })
  })
}

/** One failure's diagnostic for the section: its message on one line, cut at the limit. */
function diagnosticOf(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.replaceAll(/\s+/gu, ' ').trim().slice(0, DIAGNOSTIC_LIMIT)
}

/** Reads the stored ChatGPT sign-in and runs the page's operations through the authorization and credentials seams. */
export class ChatGptAccount implements ConnectorAccountSource<ChatGptAccountView> {
  private signIn: SignIn | undefined
  private attempt: Attempt | undefined
  /** The latest finished operation, until the next sign-in starts. */
  private finished: ConnectorOperationResult<ChatGptOperation, SignInFailure> | undefined
  private readonly listeners = new Set<() => void>()
  private reads = 0

  /**
   * @param ctx - the context carrying the authorization and credentials services.
   * @param callbackPort - the port the sign-in's callback arrives on.
   * @param modelList - the list of models the signed-in account can use.
   */
  constructor(
    private readonly ctx: Context,
    private readonly callbackPort: number = CALLBACK_PORT,
    private readonly modelList: ModelList = new AccountModels(ctx),
  ) {}

  /** @returns the stored sign-in, with a running sign-in as the operation and the latest finished operation. */
  snapshot(): ChatGptAccountView {
    const { attempt, finished } = this
    const account = this.signIn === 'stored' && this.modelList.missing() ? 'no-models' : this.signIn
    if (attempt === undefined) return { account, ...finished === undefined ? {} : { result: finished } }
    const link = attempt.authorizationUrl === undefined ? {} : { authorizationUrl: attempt.authorizationUrl }
    return { account, operation: { id: attempt.id, kind: 'connect', phase: attempt.phase, cancellable: true, ...link } }
  }

  /** @returns the models to offer: the signed-in account's list, and none without a stored sign-in. */
  models(): readonly AccountModel[] {
    return this.signIn === 'stored' ? this.modelList.list() ?? [] : []
  }

  /**
   * @param listener - called after each change of the stored sign-in or of the page's operation.
   * @returns a disposer that stops the calls.
   */
  observe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  /** Read the stored sign-in and its account's models again unless a sign-in runs, which reads both when it finishes. */
  refresh(): void {
    if (this.attempt !== undefined) return
    void this.read()
    void this.modelList.sync()
  }

  /**
   * Follow the stored sign-in and its account's models: read the sign-in now, and after each change the credentials
   * service reports, which includes a sign-in, a sign-out, and an edit of the store made outside this process.
   * @returns a disposer that stops following and cancels a running sign-in.
   */
  follow(): () => void {
    const stop = this.ctx.on('credentials/record-updated', (key) => { if (key === RECORD) void this.read() })
    const unobserve = this.modelList.observe(() => { this.changed() })
    const unfollow = this.modelList.follow()
    void this.read()
    return () => {
      stop()
      unobserve()
      unfollow()
      this.attempt?.controller.abort()
    }
  }

  /**
   * @param kind - the page operation.
   * @returns the sign-in's identity as soon as it has started, or a new identity once the sign-out has finished.
   * @throws what the credentials service throws when the sign-in cannot be deleted.
   */
  async start(kind: ChatGptOperation): Promise<ConnectorOperationId> {
    switch (kind) {
      case 'connect':
        return this.connect()
      case 'sign-out':
        return await this.signOut()
      /* v8 ignore next -- closed operation kind union */
      default: return assertNever(kind)
    }
  }

  /**
   * @param id - the sign-in to cancel; any other identity is ignored.
   * @returns after the sign-in's result is published.
   */
  async cancel(id: ConnectorOperationId): Promise<void> {
    const { attempt } = this
    if (attempt?.id !== id) return
    attempt.controller.abort()
    await attempt.done
  }

  /** Start a sign-in, or join the one that runs: the flow accepts one attempt at a time. */
  private connect(): ConnectorOperationId {
    if (this.attempt !== undefined) return this.attempt.id
    const attempt: Attempt = {
      id: operationId(), phase: 'starting', authorizationUrl: undefined, controller: new AbortController(), done: Promise.resolve(),
    }
    this.attempt = attempt
    this.finished = undefined
    attempt.done = this.run(attempt)
    this.changed()
    return attempt.id
  }

  private async run(attempt: Attempt): Promise<void> {
    const settled = await this.authorize(attempt)
    await this.read()
    // The account's models are asked for before the result is published, so a finished sign-in already offers them.
    await this.modelList.sync()
    this.attempt = undefined
    this.finished = { id: attempt.id, kind: 'connect', ...settled }
    this.changed()
  }

  /** Run the flow for one attempt and classify how it ended. */
  private async authorize(attempt: Attempt): Promise<Pick<ConnectorOperationResult<ChatGptOperation, SignInFailure>, 'outcome' | 'failure'>> {
    const { signal } = attempt.controller
    try {
      if (await portBusy(this.callbackPort)) return { outcome: 'failed', failure: { reason: 'port-busy' } }
      const { status } = await this.ctx.authorization.begin({
        key: RECORD, method: METHOD, signal,
        interaction: {
          notify: (notice) => { this.advance(attempt, notice) },
          prompt: prompt => unanswered(prompt.signal === undefined ? [signal] : [prompt.signal, signal]),
        },
      })
      return { outcome: status === 'authorized' ? 'succeeded' : status }
    } catch (error) {
      this.ctx.logger.warn('chatgpt: sign-in failed')
      this.ctx.logger.warn(error)
      return { outcome: 'failed', failure: { reason: 'flow', message: diagnosticOf(error) } }
    }
  }

  /** A notice that names a page is the sign-in page to open; the notice after it reports the exchange that follows the browser. */
  private advance(attempt: Attempt, notice: AuthorizationNotice): void {
    // A cancelled attempt's flow can still report while it winds down.
    if (this.attempt !== attempt) return
    if (notice.url !== undefined) {
      attempt.phase = 'waiting-browser'
      attempt.authorizationUrl = notice.url
    } else if (attempt.phase === 'waiting-browser') {
      attempt.phase = 'exchanging'
      attempt.authorizationUrl = undefined
    } else return
    this.changed()
  }

  /** Delete the stored ChatGPT sign-in and nothing else: an API key stored in the same record stays, as does the installation ID. */
  private async signOut(): Promise<ConnectorOperationId> {
    const { credentials } = this.ctx
    if ((await credentials.describeRecord(RECORD)).kind === 'grant') await credentials.deleteRecord(RECORD)
    await this.read()
    await this.modelList.sync()
    const id = operationId()
    this.finished = { id, kind: 'sign-out', outcome: 'succeeded' }
    this.changed()
    return id
  }

  /** Read whether a ChatGPT sign-in is stored and publish a change. */
  private async read(): Promise<void> {
    const turn = ++this.reads
    let next: SignIn
    try {
      next = (await this.ctx.credentials.describeRecord(RECORD)).kind === 'grant' ? 'stored' : 'absent'
    } catch (error) {
      this.ctx.logger.warn('chatgpt: the stored sign-in could not be read')
      this.ctx.logger.warn(error)
      next = 'unreadable'
    }
    // A later read answers for a change that arrived during this one.
    if (turn !== this.reads || next === this.signIn) return
    this.signIn = next
    this.changed()
  }

  private changed(): void {
    for (const listener of this.listeners) listener()
  }
}

const CONNECT = { kind: 'start', operation: 'connect' } as const
const CANCEL: ConnectorAccountButton = { label: text('action.cancel'), command: { kind: 'cancel' }, variant: 'ghost' }

function signingIn(status: ChatGptKey, detail: ChatGptKey, buttons: readonly ConnectorAccountButton[]): ConnectorAccountDisplay {
  return { phase: 'connecting', status: text(status), badge: text('badge.signingIn'), detail: text(detail), buttons, notes: [] }
}

function failureOf(failure: SignInFailure | undefined): Pick<ConnectorAccountDisplay, 'failure'> {
  switch (failure?.reason) {
    case undefined:
      return {}
    case 'port-busy':
      return { failure: { text: text('failure.portBusy') } }
    case 'flow':
      return { failure: { text: text('failure.failed'), details: [failure.message] } }
    /* v8 ignore next -- closed failure union */
    default: return assertNever(failure)
  }
}

/**
 * What the section shows: a running sign-in with its page and Cancel, otherwise the stored sign-in with Sign out, or
 * the sign-in button with what signing in means and why the last attempt failed.
 * @param view - the stored sign-in, the running sign-in, and the latest finished operation.
 * @returns the section's display.
 */
export function present(view: ChatGptAccountView): ConnectorAccountDisplay {
  const phase = view.operation?.phase
  switch (phase) {
    case undefined:
      break
    case 'waiting-browser':
      return signingIn('status.waitingBrowser', 'detail.waitingBrowser', [
        { label: text('action.open'), command: { kind: 'open' }, variant: 'primary' }, CANCEL,
      ])
    case 'starting':
    case 'exchanging':
      return signingIn('status.signingIn', 'detail.signingIn', [CANCEL])
    /* v8 ignore next -- closed phase union */
    default: return assertNever(phase)
  }
  switch (view.account) {
    case undefined:
      return { phase: 'checking', status: text('status.checking'), buttons: [], notes: [] }
    case 'stored': {
      const signOut = text('action.signOut')
      return {
        phase: 'connected', status: text('status.signedIn'), badge: text('badge.signedIn'), detail: text('detail.signedIn'), notes: [],
        buttons: [{
          label: signOut, command: { kind: 'start', operation: 'sign-out' },
          confirm: { title: text('signOut.title'), body: text('signOut.body'), label: signOut },
        }],
      }
    }
    case 'no-models': {
      const signOut = text('action.signOut')
      return {
        phase: 'connected', status: text('status.signedIn'), badge: text('badge.noModels'), detail: text('detail.noModels'), notes: [],
        buttons: [{
          label: signOut, command: { kind: 'start', operation: 'sign-out' },
          confirm: { title: text('signOut.title'), body: text('signOut.body'), label: signOut },
        }],
      }
    }
    case 'absent':
      return {
        phase: 'disconnected', status: text('status.signedOut'), badge: text('badge.signedOut'), detail: text('detail.signedOut'),
        buttons: [{ label: SIGN_IN, command: CONNECT, variant: 'primary' }], connect: CONNECT, notes: [], ...failureOf(view.result?.failure),
      }
    case 'unreadable':
      return {
        phase: 'unavailable', status: text('status.unavailable'), badge: text('badge.unavailable'), detail: text('detail.unavailable'),
        buttons: [], notes: [],
      }
    /* v8 ignore next -- closed sign-in union */
    default: return assertNever(view.account)
  }
}

/** The section's fixed text: its title, where sign-in completes, and the prompt after the plugin is switched on. */
export const COPY: ConnectorAccountCopy = {
  title: text('title'), hint: text('hint'),
  activation: { title: text('activation.title'), body: text('activation.body'), connect: SIGN_IN },
}
