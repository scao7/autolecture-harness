/** The website's pages inside the Harness: the sidebar's icons, the page that shows one, and the member's own account row. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ICON_REGULAR_STROKE, IconFolderOpenOutlineRegular, IconLinkOutlineRegular, IconSettingsOutlineRegular, IconUserOutlineRegular,
  IconUsersOutlineRegular, Menu,
} from '@deepseek-ai/dsh-client-ui-primitives/client'
import type { PropsRuntime } from '@deepseek-ai/dsh-client-ui-slots/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import css from './Site.module.css'

/**
 * Glyph of the community row; the sidebar owns the row and its label.
 * @param props - the sidebar's icon share.
 * @returns decorative icon.
 */
export function CommunityIcon({ size }: PropsRuntime<'sidebar.panellist'>): ReactNode {
  return <IconUsersOutlineRegular size={size} />
}

/**
 * Glyph of the member's works row.
 * @param props - the sidebar's icon share.
 * @returns decorative icon.
 */
export function WorksIcon({ size }: PropsRuntime<'sidebar.panellist'>): ReactNode {
  return <IconFolderOpenOutlineRegular size={size} />
}

const FRAME: CSSProperties = { display: 'block', width: '100%', height: '100%', border: 0, background: 'transparent' }

/**
 * One of the website's pages filling the main column. The website shows a page without its own top bar when it is framed.
 * @param src - the page's address.
 * @param title - its accessible name.
 * @returns the page.
 */
export function websitePage(src: string, title: () => string): () => ReactNode {
  return function WebsitePage(): ReactNode {
    return <iframe src={src} title={title()} style={FRAME} allow="fullscreen; clipboard-write" />
  }
}

/** Words of the account row and its menu. */
export interface AccountWords {
  /** the menu's accessible name, and the row's label before the name arrives */
  account: string
  /** opens Harness's settings */
  settings: string
  /** opens the member's account on the website */
  mine: string
  /** the member's own DeepSeek account (Harness's DeepSeek sign-in, or a key instead) */
  deepseek: string
  /** signs out of the website */
  signOut: string
}

/**
 * The member's own row where Harness keeps its account launcher: their picture and name; its menu opens Harness's settings,
 * their account on the website (works, usage, keys, and for the owner the admin), their own DeepSeek account (the stock DeepSeek
 * sign-in, which the stock row offered), or signs them out. Same look as the stock row.
 * @param words - the row's words, read at each render.
 * @returns the launcher.
 */
export function siteAccount(words: () => AccountWords): (props: PropsRuntime<'settings.launcher'>) => ReactNode {
  return function SiteAccount({ wide, openSettings, openOnboarding, settingsShortcut }: PropsRuntime<'settings.launcher'>): ReactNode {
    const w = words()
    const [open, setOpen] = useState(false)
    const [who, setWho] = useState<{ name: string; face: number }>()
    const trigger = useRef<HTMLButtonElement>(null)
    useEffect(() => {
      let live = true
      fetch('/me/who', { credentials: 'same-origin' })
        .then(async r => r.ok ? r.json() as Promise<{ name: string; face: number }> : undefined)
        .then((v) => { if (live && v) setWho(v) }, () => undefined)
      return () => { live = false }
    }, [])
    return <div className={css.root} data-inset={wide}>
      <Menu open={open} side="top" portal autoFocus className={css.anchor}
        anchor={<button ref={trigger} type="button" className={css.trigger} data-collapsed={!wide} aria-label={w.account}
          aria-haspopup="menu" aria-expanded={open} onClick={() => { setOpen(v => !v) }}>
          <span className={css.avatar}><img className={css.image} src={`/me/avatar?v=${who?.face ?? 0}`} alt="" width={24} height={24} /></span>
          {wide && <span className={css.label}>{who?.name || w.account}</span>}
        </button>}
        items={[
          { id: 'settings', label: w.settings, icon: <IconSettingsOutlineRegular size={14} />,
            ...(settingsShortcut === undefined ? {} : { shortcut: settingsShortcut }) },
          { id: 'mine', label: w.mine, icon: <IconUserOutlineRegular size={14} /> },
          { id: 'deepseek', label: w.deepseek, icon: <IconLinkOutlineRegular size={14} /> },
          { id: 'signout', label: w.signOut, icon: <SignOutIcon /> },
        ]}
        onClose={() => { setOpen(false) }}
        onSelect={(id) => {
          setOpen(false)
          if (id === 'settings') { trigger.current?.focus(); openSettings() }
          else if (id === 'deepseek') openOnboarding('deepseek-official')
          else location.assign(id === 'mine' ? '/me' : '/me/logout')
        }} />
    </div>
  }
}

/** The stock sign-out glyph: a door with an arrow leaving it. */
function SignOutIcon(): ReactNode {
  return <svg width="14" height="14" viewBox="-.5 -.5 17 17" fill="none" aria-hidden="true" strokeWidth={ICON_REGULAR_STROKE}>
    <path vectorEffect="non-scaling-stroke" d="M5.5 1.5H3C2.17 1.5 1.5 2.17 1.5 3V13C1.5 13.83 2.17 14.5 3 14.5H5.5M5 8H14.5M10.5 4L14.5 8L10.5 12"
      stroke="currentColor" strokeLinejoin="round" />
  </svg>
}
