/** What the website's pages in the Harness share: the frame of the Harness's own first-level pages, and data read from the website. */
import { useCallback, useEffect, useState, type ReactNode, type Ref } from 'react'
import { Button, IconChevronLeftOutlineRegular, IconRefreshOutlineRegular } from '@deepseek-ai/dsh-client-ui-primitives/client'
import css from './Page.module.css'

/**
 * The frame of a first-level page (as ui-schedule's and the Plugins page): one scroll region and a centered 960px column.
 * @param props.scroll - the scroll region, to bring it back to the top.
 * @param props.children - the page.
 * @returns the frame.
 */
export function Page({ scroll, children }: { scroll?: Ref<HTMLDivElement>; children: ReactNode }): ReactNode {
  return <div className={css.page}>
    <div ref={scroll} className={css.scroll}>
      <div className={css.content}>{children}</div>
    </div>
  </div>
}

/**
 * The page's title row.
 * @param props.children - the title, or the way back.
 * @param props.actions - what sits at the row's end.
 * @returns the row.
 */
export function Heading({ children, actions }: { children: ReactNode; actions?: ReactNode }): ReactNode {
  return <div className={css.heading}>{children}{actions !== undefined && <div className={css.actions}>{actions}</div>}</div>
}

/** JSON read from an address: on its way, read, or not read. */
export type Read<T> = { state: 'loading' } | { state: 'failed' } | { state: 'read'; value: T }

/**
 * Read JSON once, and again on `retry`; the front door's own address with the member's cookie (fetch's default).
 * @param url - where.
 * @param credentials - sent as fetch's own, when given.
 * @returns what was read, and a way to read it again.
 */
export function useJson<T>(url: string, credentials?: RequestCredentials): [Read<T>, () => void] {
  const [got, setGot] = useState<Read<T>>({ state: 'loading' })
  const [tries, setTries] = useState(0)
  useEffect(() => {
    let live = true
    setGot({ state: 'loading' })
    fetch(url, credentials === undefined ? undefined : { credentials })
      .then(async (r) => {
        if (!r.ok) throw new Error(`${url}: ${r.status}`)
        return await r.json() as T
      })
      .then((value) => { if (live) setGot({ state: 'read', value }) }, () => { if (live) setGot({ state: 'failed' }) })
    return () => { live = false }
  }, [url, credentials, tries])
  return [got, useCallback(() => { setTries(n => n + 1) }, [])]
}

/**
 * A quiet line in place of the page's content: on its way, empty, or not read with a way to try again.
 * @param props.text - the line.
 * @param props.retry - when given, a button that reads again, with its label.
 * @returns the line.
 */
export function Quiet({ text, retry }: { text: string; retry?: [string, () => void] }): ReactNode {
  if (retry === undefined) return <p className={css.muted}>{text}</p>
  return <div className={css.failure}>
    <p className={css.muted}>{text}</p>
    <Button size="sm" variant="outline" icon={<IconRefreshOutlineRegular size={14} />} onClick={retry[1]}>{retry[0]}</Button>
  </div>
}

/**
 * The way back to a page's list, in its title row.
 * @param props.label - the list's name.
 * @param props.onClick - goes back.
 * @returns the button.
 */
export function Back({ label, onClick }: { label: string; onClick: () => void }): ReactNode {
  return <Button size="sm" className={css.back} icon={<IconChevronLeftOutlineRegular size={14} />} onClick={onClick}>{label}</Button>
}
