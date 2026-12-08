/**
 * The community as one of the Harness's own pages: the website's works, read as data from `<site>/community.json` (what the website's
 * community page shows), laid out as the Harness lays out its Plugins and Scheduled pages. A work opens in the same page, its film
 * playing from the website; the website's own page for it, with its files and the works based on it, opens in a new tab.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, IconChevronLeftOutlineRegular, IconGlobeOutlineRegular, Tag } from '@deepseek-ai/dsh-client-ui-primitives/client'
import css from './Community.module.css'
import { Heading, Page, Quiet, useJson } from './Page.tsx'

/** Words of the community page. */
export interface CommunityWords {
  /** the page's title, and the way back to it from a work */
  community: string
  /** while the works are on their way */
  loading: string
  /** when they could not be read */
  failed: string
  /** reads them again */
  retry: string
  /** no work on the site yet */
  empty: string
  /** the work the site puts first */
  featured: string
  /** opens the work's page on the website */
  onSite: string
  /** what making it cost */
  cost: string
  /** how long making it took */
  made: string
}

/** One work, as `/community.json` gives it: paths are the website's. */
interface Work {
  id: string
  title: string
  subtitle: string
  type: string
  time: string
  kind: string
  featured: boolean
  by: string
  line: string
  cost: string
  made: string
  cover: string
  poster: string
  film: string
}

interface Community {
  works: Work[]
  authors: Record<string, { name: string }>
}

const titled = (w: Work): string => w.subtitle ? `${w.title}：${w.subtitle}` : w.title

/**
 * The community page for the main column.
 * @param site - the website's address, without a trailing slash.
 * @param words - the page's words, read at each render.
 * @returns the page.
 */
export function communityPage(site: string, words: () => CommunityWords): () => ReactNode {
  return function CommunityPage(): ReactNode {
    const w = words()
    const [got, retry] = useJson<Community>(`${site}/community.json`)
    const [open, setOpen] = useState<string>()
    const scroll = useRef<HTMLDivElement>(null)
    useEffect(() => { scroll.current?.scrollTo({ top: 0 }) }, [open])
    const all = got.state === 'read' ? got.value : undefined
    const shown = all?.works.find(x => x.id === open)
    const by = (x: Work): string => all?.authors[x.by]?.name ?? ''

    let body: ReactNode
    if (shown !== undefined) {
      const facts = [shown.cost && `${w.cost} ${shown.cost}`, shown.made && `${w.made} ${shown.made}`, by(shown)].filter(Boolean).join(' · ')
      body = <>
        <Heading>
          <Button size="sm" className={css.back} icon={<IconChevronLeftOutlineRegular size={14} />} onClick={() => { setOpen(undefined) }}>
            {w.community}
          </Button>
        </Heading>
        <article className={css.work} data-shape={shown.kind}>
          <div className={css.player}>
            <video key={shown.id} src={site + shown.film} poster={site + shown.poster} controls playsInline preload="metadata"
              controlsList="nodownload" />
          </div>
          <div className={css.about}>
            {shown.featured && <Tag tone="neutral">{w.featured}</Tag>}
            <h1 className={css.title}>{shown.title}</h1>
            {shown.subtitle && <p className={css.subtitle}>{shown.subtitle}</p>}
            {shown.line && <p className={css.line}>{shown.line}</p>}
            {facts && <p className={css.meta}>{facts}</p>}
            <a className={css.onSite} href={`${site}/w/${encodeURIComponent(shown.id)}`} target="_blank" rel="noopener">
              <IconGlobeOutlineRegular size={14} />{w.onSite}
            </a>
          </div>
        </article>
      </>
    } else {
      let wall: ReactNode
      if (got.state === 'loading') wall = <Quiet text={w.loading} />
      else if (all === undefined) wall = <Quiet text={w.failed} retry={[w.retry, retry]} />
      else if (all.works.length === 0) wall = <Quiet text={w.empty} />
      else {
        wall = <ul className={css.wall}>
          {all.works.map(x => <li key={x.id}>
            <button type="button" className={css.card} data-shape={x.kind} onClick={() => { setOpen(x.id) }}>
              <span className={css.cover}>
                <img src={site + x.cover} alt="" loading="lazy" />
                {x.time && <span className={css.time}>{x.time}</span>}
              </span>
              <span className={css.cardTitle}>{titled(x)}</span>
              <span className={css.meta}>{[x.featured && w.featured, x.type, by(x)].filter(Boolean).join(' · ')}</span>
            </button>
          </li>)}
        </ul>
      }
      body = <>
        <Heading><h1>{w.community}</h1></Heading>
        {wall}
      </>
    }
    return <Page scroll={scroll}>{body}</Page>
  }
}
