/**
 * The models the signed-in ChatGPT account can use. OpenAI lists them for the stored sign-in's own access token. The
 * list is kept in a record beside the sign-in, so it is known at a start where that token has expired, and it is
 * asked for again each time a fresh token is stored: at sign-in, and whenever the adapter refreshes it.
 */
import type { Context } from '@deepseek-ai/cordis'
import { credentialKey } from '@deepseek-ai/dsh-credentials'
import type { CredentialRecord } from '@deepseek-ai/dsh-credentials'

/** The record the pi-ai adapter's OpenAI flow writes; a ChatGPT sign-in is stored there as a grant. */
export const SIGN_IN_RECORD = credentialKey('llm-pi-ai', 'openai')
/** Where the account's model list is kept. It is deleted with the sign-in. */
export const MODELS_RECORD = credentialKey('chatgpt', 'models')
/** OpenAI's model catalog of the account that owns the access token. */
const CATALOG_URL = 'https://api.openai.com/v1/models'
/** How long one catalog request may take. */
const REQUEST_LIMIT_MS = 15_000
/** A token this close to its expiry is left to the adapter to refresh first. */
const EXPIRY_MARGIN_MS = 30_000

/** One model of the account's list, as OpenAI describes it. */
export interface AccountModel {
  /** The id a request names. */
  readonly id: string
  /** The name OpenAI shows for it. */
  readonly name: string
  /** The context window in tokens, when the list states one. */
  readonly contextWindow?: number
  /** The kinds of input the list names, in its own spelling. */
  readonly input: readonly string[]
  /** The reasoning efforts the list names, in its own spelling. */
  readonly efforts: readonly string[]
}

/** Asks OpenAI for the catalog of the account that owns an access token; resolves the parsed answer. */
export type CatalogRequest = (access: string, signal: AbortSignal) => Promise<unknown>

/**
 * Ask OpenAI for the catalog of the account that owns an access token.
 * @param access - the stored sign-in's access token.
 * @param signal - ends the request.
 * @returns the parsed answer.
 * @throws when the request fails or OpenAI answers with an error status.
 */
export async function requestCatalog(access: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(CATALOG_URL, {
    headers: { authorization: `Bearer ${access}`, accept: 'application/json' }, redirect: 'error', signal,
  })
  if (!response.ok) throw new Error(`chatgpt: the model list request was answered with status ${String(response.status)}`)
  const body: unknown = await response.json()
  return body
}

function field(row: object, name: string): unknown {
  return name in row ? (row as Record<string, unknown>)[name] : undefined
}

/** The strings of a list, each entry read by `pick`; anything else is left out. */
function strings(value: unknown, pick: (entry: unknown) => unknown = entry => entry): string[] {
  return Array.isArray(value) ? (value as readonly unknown[]).map(pick).filter(entry => typeof entry === 'string') : []
}

/**
 * Read the account's models out of OpenAI's answer: the entries marked for listing, in the server's order.
 * @param body - the parsed answer, an object whose `models` array holds entries with `slug`, `display_name` and
 *   `visibility`, and optionally `context_window`, `input_modalities` and `supported_reasoning_levels`.
 * @returns the listed models; a model named twice is kept once.
 * @throws when the answer has no `models` array; the message names the fields it has instead.
 */
export function listedModels(body: unknown): AccountModel[] {
  const rows = typeof body === 'object' && body !== null ? field(body, 'models') : undefined
  if (!Array.isArray(rows)) {
    const fields = typeof body === 'object' && body !== null ? Object.keys(body).join(', ') : typeof body
    throw new Error(`chatgpt: the model list answer has no "models" array (it has: ${fields})`)
  }
  const models = new Map<string, AccountModel>()
  for (const row of rows as readonly unknown[]) {
    if (typeof row !== 'object' || row === null || field(row, 'visibility') !== 'list') continue
    const slug = field(row, 'slug')
    if (typeof slug !== 'string' || slug.length === 0 || models.has(slug)) continue
    const name = field(row, 'display_name')
    const contextWindow = field(row, 'context_window')
    models.set(slug, {
      id: slug,
      name: typeof name === 'string' && name.length > 0 ? name : slug,
      ...typeof contextWindow === 'number' && Number.isInteger(contextWindow) && contextWindow > 0 ? { contextWindow } : {},
      input: strings(field(row, 'input_modalities')),
      efforts: strings(field(row, 'supported_reasoning_levels'), level => typeof level === 'object' && level !== null ? field(level, 'effort') : level),
    })
  }
  return [...models.values()]
}

/** The record that keeps a list, written in the fields of OpenAI's answer so that {@link listedModels} reads it back. */
function recordOf(models: readonly AccountModel[]): CredentialRecord {
  return {
    kind: 'grant',
    payload: {
      models: models.map(model => ({
        slug: model.id,
        display_name: model.name,
        visibility: 'list',
        ...model.contextWindow === undefined ? {} : { context_window: model.contextWindow },
        input_modalities: [...model.input],
        supported_reasoning_levels: model.efforts.map(effort => ({ effort })),
      })),
    },
  }
}

/** The stored sign-in's token and the moment it expires, or `undefined` when the record holds no ChatGPT sign-in. */
function signInOf(record: CredentialRecord | undefined): { access: string; expires: number } | undefined {
  const payload: unknown = record?.kind === 'grant' ? record.payload : undefined
  if (typeof payload !== 'object' || payload === null) return undefined
  const access = field(payload, 'access')
  const expires = field(payload, 'expires')
  return typeof access === 'string' && typeof expires === 'number' ? { access, expires } : undefined
}

/** The list a record keeps, or `undefined` when the record is absent or holds something else. */
function keptList(record: CredentialRecord | undefined): AccountModel[] | undefined {
  if (record?.kind !== 'grant') return undefined
  try {
    return listedModels(record.payload)
  } catch {
    return undefined
  }
}

function same(left: readonly AccountModel[] | undefined, right: readonly AccountModel[]): boolean {
  return left !== undefined && JSON.stringify(left) === JSON.stringify(right)
}

/** What the account section and the route need of the list. */
export type ModelList = Pick<AccountModels, 'list' | 'missing' | 'observe' | 'follow' | 'sync'>

/** Follows the stored sign-in and keeps the list of models its account can use. */
export class AccountModels {
  private models: readonly AccountModel[] | undefined
  /** The expiry of the token the list was last asked with, so one token asks once. */
  private asked: number | undefined
  private asking = false
  private queue: Promise<void> = Promise.resolve()
  private readonly stopped = new AbortController()
  private readonly listeners = new Set<() => void>()

  /**
   * @param ctx - the context carrying the credentials service.
   * @param request - asks OpenAI for the account's catalog.
   * @param now - the current time in milliseconds.
   */
  constructor(
    private readonly ctx: Context,
    private readonly request: CatalogRequest = requestCatalog,
    private readonly now: () => number = Date.now,
  ) {}

  /** @returns the account's models, or `undefined` while no list is known. */
  list(): readonly AccountModel[] | undefined {
    return this.models
  }

  /** @returns whether no model can be offered: no list is known or it is empty, and none is being asked for. */
  missing(): boolean {
    return !this.asking && (this.models === undefined || this.models.length === 0)
  }

  /**
   * @param listener - called after each change of the list or of whether it is being asked for.
   * @returns a disposer that stops the calls.
   */
  observe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  /**
   * Follow the stored sign-in: bring the list up to date now and after each change of the sign-in's record, which
   * includes a sign-in, a sign-out, and the adapter storing a refreshed token.
   * @returns a disposer that stops following and ends a running request.
   */
  follow(): () => void {
    const stop = this.ctx.on('credentials/record-updated', (key) => { if (key === SIGN_IN_RECORD) void this.sync() })
    void this.sync()
    return () => {
      stop()
      this.stopped.abort()
    }
  }

  /**
   * Bring the list up to date with the stored sign-in, after any update already running.
   * @returns once this update has finished; it never rejects.
   */
  sync(): Promise<void> {
    this.queue = this.queue.then(() => this.update()).catch((error: unknown) => {
      this.ctx.logger.warn('chatgpt: the account\'s model list could not be brought up to date')
      this.ctx.logger.warn(error)
    })
    return this.queue
  }

  private async update(): Promise<void> {
    const { credentials } = this.ctx
    const signIn = signInOf(await credentials.readRecord(SIGN_IN_RECORD))
    if (signIn === undefined) {
      this.asked = undefined
      if ((await credentials.describeRecord(MODELS_RECORD)).kind === 'grant') await credentials.deleteRecord(MODELS_RECORD)
      this.publish(undefined)
      return
    }
    if (this.models === undefined) this.publish(keptList(await credentials.readRecord(MODELS_RECORD)))
    if (signIn.expires - this.now() < EXPIRY_MARGIN_MS || signIn.expires === this.asked) return
    this.asked = signIn.expires
    this.asking = true
    this.changed()
    try {
      const signal = AbortSignal.any([this.stopped.signal, AbortSignal.timeout(REQUEST_LIMIT_MS)])
      const models = listedModels(await this.request(signIn.access, signal))
      if (!same(this.models, models)) {
        await credentials.modifyRecord(MODELS_RECORD, () => Promise.resolve(recordOf(models)))
        this.models = models
      }
    } catch (error) {
      // The next change of the sign-in, or the next look at the section, asks again with the same token.
      this.asked = undefined
      this.ctx.logger.warn('chatgpt: OpenAI did not list the account\'s models; the list known so far stays')
      this.ctx.logger.warn(error)
    } finally {
      this.asking = false
      this.changed()
    }
  }

  private publish(models: readonly AccountModel[] | undefined): void {
    if (models === this.models) return
    this.models = models
    this.changed()
  }

  private changed(): void {
    for (const listener of this.listeners) listener()
  }
}
