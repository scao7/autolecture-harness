/**
 * The member's works as one of the Harness's own pages: their folders in their workspace, read from the front door (`/me/works.json`,
 * what the works tab of their account shows), each with the room it takes and what was spent making it. A work opens in place: the
 * front door's work page for it (its film, what it was made from, its documents, uploads), under the Harness's own way back, dressed in
 * the Harness's theme (its colour tokens set from the Harness's: directly on the same address, by a message at another). Managing the
 * works (more room, what was published) stays on the account's works tab, a link away.
 */
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import {
  IconChevronRightOutlineRegular, IconFolderOpenOutlineRegular, IconGlobeOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { Front } from './front.ts'
import { Back, Heading, Page, Quiet, useJson } from './Page.tsx'
import css from './Works.module.css'

/** Words of the works page. */
export interface WorksWords {
  /** the page's title, and the way back to it from a work */
  works: string
  /** opens the account's works tab */
  manage: string
  /** while the works are on their way */
  loading: string
  /** when they could not be read */
  failed: string
  /** while the workspace is starting and cannot say yet */
  starting: string
  /** reads them again */
  retry: string
  /** no work yet */
  empty: string
  /** the room taken, `{used}` of `{room}` */
  room: string
  /** what making a work cost */
  cost: string
}

/** What `/me/works.json` gives: works is null while the workspace cannot say. */
interface Works {
  works: Array<{ name: string; bytes: number; usd: number }> | null
  used?: number
  room?: number
}

/**
 * A size as the website writes it (money/billing.py size_of).
 * @param b - bytes.
 * @returns e.g. 1.2 GB.
 */
export function sizeOf(b: number): string {
  for (const [unit, n] of [['GB', 1e9], ['MB', 1e6], ['KB', 1e3]] as const) if (b >= n) return `${(b / n).toFixed(1)} ${unit}`
  return `${Math.floor(b)} B`
}

/** The work page's colour tokens (pages/static/project.css), each from the Harness token it takes. */
const TOKENS: ReadonlyArray<readonly [string, string]> = [
  ['--bg', '--dsw-alias-bg-base'], ['--panel', '--dsw-alias-bg-layer-1'], ['--track', '--dsw-alias-bg-layer-3'],
  ['--bar', '--dsw-alias-bg-base'], ['--ink', '--dsw-alias-label-primary'], ['--soft', '--dsw-alias-label-secondary'],
  ['--mute', '--dsw-alias-label-tertiary'], ['--rule', '--dsw-alias-border-l1'], ['--line', '--dsw-alias-border-l2'],
  ['--line-strong', '--dsw-alias-border-l3'], ['--tint', '--dsw-alias-interactive-bg-hover'], ['--bad', '--dsw-alias-state-error-primary'],
  ['--ok', '--dsw-alias-state-success-primary'], ['--accent', '--dsw-alias-label-primary'], ['--accent-ink', '--dsw-alias-bg-base'],
  ['--accent-line', '--dsw-alias-border-l4'], ['--inverse', '--dsw-alias-label-primary'], ['--inverse-ink', '--dsw-alias-bg-base'],
]

/**
 * Dress a front-door page (a work, the account) in the Harness's theme: its colour tokens, its font, light or dark. At the console's
 * own address the page is set directly; at the front door's own, it is sent them and sets them itself.
 * @param frame - the page.
 * @param from - an element of the Harness under its theme.
 * @param front - the front door.
 */
export function dress(frame: HTMLIFrameElement | null, from: Element | null, front: Front): void {
  if (!frame || !from) return
  const theirs = getComputedStyle(from), tokens: Record<string, string> = {}
  for (const [token, source] of TOKENS) {
    const value = theirs.getPropertyValue(source).trim()
    if (value) tokens[token] = value
  }
  tokens['--font'] = theirs.fontFamily
  const scheme = getComputedStyle(document.documentElement).colorScheme
  if (front.apart) frame.contentWindow?.postMessage({ al: 'dress', tokens, scheme }, front.origin)
  else {
    const ours = frame.contentDocument?.documentElement.style
    if (!ours) return
    for (const [token, value] of Object.entries(tokens)) ours.setProperty(token, value)
    ours.colorScheme = scheme
  }
  frame.dataset.dressed = ''
}

/**
 * Keep a framed front-door page in the Harness's theme as it changes.
 * @param frame - the page.
 * @param wrap - an element of the Harness under its theme.
 * @param front - the front door.
 */
export function useDressed(frame: RefObject<HTMLIFrameElement | null>, wrap: RefObject<HTMLElement | null>, front: Front): void {
  useEffect(() => {
    // the Harness applies a theme on its root (light or dark) and its body (the colour tokens)
    const again = (): void => { dress(frame.current, wrap.current, front) }
    const watch = new MutationObserver(again)
    watch.observe(document.documentElement, { attributes: true })
    watch.observe(document.body, { attributes: true })
    const system = matchMedia('(prefers-color-scheme: dark)')
    system.addEventListener('change', again)
    return () => { watch.disconnect(); system.removeEventListener('change', again) }
  }, [frame, wrap, front])
}

/**
 * One work, in place.
 * @param props.name - its folder.
 * @param props.back - the way back, and its label.
 * @param props.front - the front door, whose page it is.
 * @returns the work page under the Harness's own bar.
 */
function OpenWork({ name, back, front }: { name: string; back: [string, () => void]; front: Front }): ReactNode {
  const frame = useRef<HTMLIFrameElement>(null), wrap = useRef<HTMLDivElement>(null)
  useDressed(frame, wrap, front)
  return <div ref={wrap} className={css.open}>
    <div className={css.openHead}><Back label={back[0]} onClick={back[1]} /></div>
    <iframe ref={frame} className={css.frame} title={name} src={front.url(`/me/c/${name.split('/').map(encodeURIComponent).join('/')}/`)}
      onLoad={() => { dress(frame.current, wrap.current, front) }} />
  </div>
}

/**
 * The works page for the main column.
 * @param words - the page's words, read at each render.
 * @param front - the front door, where the works are.
 * @returns the page.
 */
export function worksPage(words: () => WorksWords, front: Front): () => ReactNode {
  return function WorksPage(): ReactNode {
    const w = words()
    const [got, retry] = useJson<Works>(front.url('/me/works.json'), front.credentials)
    const [open, setOpen] = useState<string>()
    useEffect(() => {
      // the work page says so when the member deleted the whole work there
      const gone = (e: MessageEvent<unknown>): void => {
        const data = e.data as { al?: unknown } | null
        if (e.origin !== front.origin || data?.al !== 'work-gone') return
        setOpen(undefined)
        retry()
      }
      addEventListener('message', gone)
      return () => { removeEventListener('message', gone) }
    }, [retry])
    if (open !== undefined) return <OpenWork name={open} back={[w.works, () => { setOpen(undefined); retry() }]} front={front} />

    const all = got.state === 'read' ? got.value : undefined
    let body: ReactNode
    if (got.state === 'loading') body = <Quiet text={w.loading} />
    else if (all === undefined) body = <Quiet text={w.failed} retry={[w.retry, retry]} />
    else if (all.works === null) body = <Quiet text={w.starting} retry={[w.retry, retry]} />
    else if (all.works.length === 0) body = <Quiet text={w.empty} />
    else {
      const used = all.used ?? 0, room = all.room ?? 0
      body = <>
        {room > 0 && <div className={css.room}>
          <p>{w.room.replace('{used}', sizeOf(used)).replace('{room}', sizeOf(room))}</p>
          <div className={css.bar} data-over={used > room}><i style={{ width: `${Math.min(100, used / room * 100)}%` }} /></div>
        </div>}
        <ul className={css.rows}>
          {all.works.map(x => <li key={x.name}>
            <button type="button" className={css.row} onClick={() => { setOpen(x.name) }}>
              <span className={css.icon}><IconFolderOpenOutlineRegular size={18} /></span>
              <span className={css.text}>
                <span className={css.name}>{x.name}</span>
                <span className={css.meta}>{[x.usd > 0 && `${w.cost} $${x.usd.toFixed(2)}`, sizeOf(x.bytes)].filter(Boolean).join(' · ')}</span>
              </span>
              <span className={css.go}><IconChevronRightOutlineRegular size={14} /></span>
            </button>
          </li>)}
        </ul>
      </>
    }
    return <Page>
      <Heading actions={<a className={css.manage} href={front.url('/me?tab=works')} target="_blank" rel="noopener">
        <IconGlobeOutlineRegular size={14} />{w.manage}
      </a>}><h1>{w.works}</h1></Heading>
      {body}
    </Page>
  }
}
