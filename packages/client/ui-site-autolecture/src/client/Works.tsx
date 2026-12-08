/**
 * The member's works as one of the Harness's own pages: their folders in their workspace, read from the front door (`/me/works.json`,
 * what the works tab of their account shows), each with the room it takes and what was spent making it. A work's own page (its canvas)
 * opens in a new tab; managing the works (uploading, what was published, more room) stays on the account's works tab, a link away.
 */
import type { ReactNode } from 'react'
import {
  IconChevronRightOutlineRegular, IconFolderOpenOutlineRegular, IconGlobeOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import { Heading, Page, Quiet, useJson } from './Page.tsx'
import css from './Works.module.css'

/** Words of the works page. */
export interface WorksWords {
  /** the page's title */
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

/**
 * The works page for the main column.
 * @param words - the page's words, read at each render.
 * @returns the page.
 */
export function worksPage(words: () => WorksWords): () => ReactNode {
  return function WorksPage(): ReactNode {
    const w = words()
    const [got, retry] = useJson<Works>('/me/works.json')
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
            <a className={css.row} href={`/me/c/${x.name.split('/').map(encodeURIComponent).join('/')}/`} target="_blank" rel="noopener">
              <span className={css.icon}><IconFolderOpenOutlineRegular size={18} /></span>
              <span className={css.text}>
                <span className={css.name}>{x.name}</span>
                <span className={css.meta}>{[x.usd > 0 && `${w.cost} $${x.usd.toFixed(2)}`, sizeOf(x.bytes)].filter(Boolean).join(' · ')}</span>
              </span>
              <span className={css.go}><IconChevronRightOutlineRegular size={14} /></span>
            </a>
          </li>)}
        </ul>
      </>
    }
    return <Page>
      <Heading actions={<a className={css.manage} href="/me?tab=works" target="_blank" rel="noopener">
        <IconGlobeOutlineRegular size={14} />{w.manage}
      </a>}><h1>{w.works}</h1></Heading>
      {body}
    </Page>
  }
}
