/**
 * The cloud work page in a right Sidebar tab. The tab's address carries only the film's name; each time the body
 * draws it asks the Host for the page's address and frames it, so the address is held in memory alone and a tab
 * restored after a restart gets a new one.
 */
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Button } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { PropsLocale, PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import { WORK_PAGE_ROUTE, workPageFilm, type WorkPageAnswer } from '../shared.ts'
import type { NS } from './locales.ts'
import css from './WorkPageTab.module.css'

/** Work page tab props assembled by the tab seat. */
export type WorkPageTabProps = PropsRuntime<'sidebar.right.pane.tab'> & PropsLocale<typeof NS>

/** The view is to look at only: it runs its own scripts under its own origin and gets nothing else. */
const SANDBOX = 'allow-scripts allow-same-origin'

type Shown =
  | { readonly state: 'asking' }
  | { readonly state: 'page'; readonly url: string }
  | { readonly state: 'refused'; readonly text: string | undefined }

async function ask(film: string, signal: AbortSignal): Promise<WorkPageAnswer> {
  const response = await fetch(`${WORK_PAGE_ROUTE}?film=${encodeURIComponent(film)}`, { signal, cache: 'no-store' })
  const body: unknown = response.ok ? await response.json() : undefined
  if (typeof body === 'object' && body !== null) {
    if ('url' in body && typeof body.url === 'string') return { url: body.url }
    if ('refused' in body && typeof body.refused === 'string') return { refused: body.refused }
  }
  throw new Error(`work page route answered ${String(response.status)}`)
}

/**
 * Frame the work page of the tab's film, or say why there is none.
 * @param props - the tab seat's runtime and this package's dictionary.
 * @returns the tab body.
 */
export function WorkPageTab(props: WorkPageTabProps): ReactNode {
  const { useTabInfo, t } = props
  const { tab } = useTabInfo()
  const film = workPageFilm(tab.contentId) ?? ''
  // Every `/workpage` for this film navigates here again, and gets a new address in place of one that may have ended.
  const navigated = tab.navigation.revision
  const [round, setRound] = useState(0)
  const [shown, setShown] = useState<Shown>({ state: 'asking' })
  useEffect(() => tab.actions.bindCommands({ refresh: () => { setRound(count => count + 1) } }), [tab.actions])
  useEffect(() => {
    const leaving = new AbortController()
    setShown({ state: 'asking' })
    ask(film, leaving.signal).then(
      (answer) => { setShown('url' in answer ? { state: 'page', url: answer.url } : { state: 'refused', text: answer.refused }) },
      () => { if (!leaving.signal.aborted) setShown({ state: 'refused', text: undefined }) },
    )
    return () => { leaving.abort() }
  }, [film, round, navigated])
  if (shown.state === 'page') {
    return <iframe className={css.frame} src={shown.url} title={t('workPage.frame')} sandbox={SANDBOX} referrerPolicy="no-referrer" allow="fullscreen" />
  }
  if (shown.state === 'asking') return <div className={css.note}>{t('workPage.asking')}</div>
  return (
    <div className={css.note}>
      <span>{shown.text ?? t('workPage.unavailable')}</span>
      <Button size="sm" onClick={() => { setRound(count => count + 1) }}>{t('workPage.retry')}</Button>
    </div>
  )
}
