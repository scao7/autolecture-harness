/**
 * The member's account (the front door's `/me`: usage, bill, works, profile) as one of the Harness's own pages, so the account
 * menu does not take them away from their conversations. The front door leaves its own top bar, email and sign-out out of a page in
 * a frame of this site (signing out is the account menu's), and the page is dressed in the Harness's theme as a work is. When it
 * goes on to another page (a work, say), a way back returns it to the account.
 */
import { useRef, useState, type ReactNode } from 'react'
import { Back } from './Page.tsx'
import { dress, useDressed } from './Works.tsx'
import css from './Works.module.css'

/** Words of the account page. */
export interface AccountWords {
  /** the page's name, and the way back to it */
  mine: string
}

/**
 * The account page for the main column.
 * @param words - the page's words, read at each render.
 * @returns the page.
 */
export function accountPage(words: () => AccountWords): () => ReactNode {
  return function AccountPage(): ReactNode {
    const w = words()
    const frame = useRef<HTMLIFrameElement>(null), wrap = useRef<HTMLDivElement>(null)
    const [away, setAway] = useState(false)
    useDressed(frame, wrap)
    return <div ref={wrap} className={css.open}>
      {away && <div className={css.openHead}><Back label={w.mine} onClick={() => { frame.current?.contentWindow?.location.replace('/me') }} /></div>}
      <iframe ref={frame} className={css.frame} title={w.mine} src="/me"
        onLoad={() => {
          dress(frame.current, wrap.current)
          let path = ''
          try { path = frame.current?.contentWindow?.location.pathname ?? '' } catch { /* another site: not ours to read */ }
          setAway(path !== '/me')
        }} />
    </div>
  }
}
