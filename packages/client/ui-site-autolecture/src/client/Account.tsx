/**
 * The member's account (the front door's `/me`: usage, bill, works, profile) as one of the Harness's own pages, so the account
 * menu does not take them away from their conversations. The front door leaves its own top bar, email and sign-out out of a page in
 * a frame of this site (signing out is the account menu's), and the page is dressed in the Harness's theme as a work is. When it
 * goes on to another page (a work, say), a way back returns it to the account: the page is read where it is at the console's own
 * address, and says where it is at the front door's own.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Front } from './front.ts'
import { Back } from './Page.tsx'
import { dress, useDressed } from './Works.tsx'
import css from './Works.module.css'

/** Words of the account page. */
export interface AccountWords {
  /** the page's name, and the way back to it */
  mine: string
}

/** Which page of the account the account page shows: set by whoever opens it, read by the page. */
export interface AccountPlace {
  /** @returns the current visit: a path of the front door's account, and a count that grows with each visit. */
  get(): { readonly path: string; readonly visit: number }
  /**
   * Show a page of the account, loading it again when it is the page already shown.
   * @param path - a path of the front door's account, such as `/me` or `/me?tab=works#upload`.
   */
  go(path: string): void
  /**
   * @param listener - called after each visit.
   * @returns the disposer.
   */
  subscribe(listener: () => void): () => void
}

/**
 * The account page's place, owned by the plugin instance that registers the page.
 * @returns a place at `/me`.
 */
export function accountPlace(): AccountPlace {
  let current = { path: '/me', visit: 0 }
  const listeners = new Set<() => void>()
  return {
    get: () => current,
    go: (path) => {
      current = { path, visit: current.visit + 1 }
      for (const listener of listeners) listener()
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

/**
 * The account page for the main column.
 * @param words - the page's words, read at each render.
 * @param place - which page of the account to show.
 * @param front - the front door, whose pages these are.
 * @returns the page.
 */
export function accountPage(words: () => AccountWords, place: AccountPlace, front: Front): () => ReactNode {
  return function AccountPage(): ReactNode {
    const w = words()
    const { path, visit } = useSyncExternalStore(place.subscribe, place.get)
    const frame = useRef<HTMLIFrameElement>(null), wrap = useRef<HTMLDivElement>(null)
    const [away, setAway] = useState(false)
    useDressed(frame, wrap, front)
    useEffect(() => {
      // at the front door's own address the page says which page it is on (its framed.js)
      const at = (e: MessageEvent<unknown>): void => {
        const data = e.data as { al?: unknown; path?: unknown } | null
        if (e.origin !== front.origin || e.source !== frame.current?.contentWindow || data?.al !== 'at' || typeof data.path !== 'string') return
        setAway(data.path.split(/[?#]/u)[0] !== '/me')
      }
      addEventListener('message', at)
      return () => { removeEventListener('message', at) }
    }, [])
    return <div ref={wrap} className={css.open}>
      {away && <div className={css.openHead}><Back label={w.mine} onClick={() => { place.go('/me') }} /></div>}
      <iframe key={visit} ref={frame} className={css.frame} title={w.mine} src={front.url(path)}
        onLoad={() => {
          dress(frame.current, wrap.current, front)
          if (front.apart) return
          let shown = ''
          try { shown = frame.current?.contentWindow?.location.pathname ?? '' } catch { /* another site: not ours to read */ }
          setAway(shown !== '/me')
        }} />
    </div>
  }
}
