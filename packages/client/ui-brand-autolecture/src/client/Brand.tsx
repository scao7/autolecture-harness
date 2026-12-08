/** The AutoLecture mark (same artwork as autolecture.ai) and name, sized by the slot that hosts them. */
import { useSyncExternalStore } from 'react'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type { SyncedConfigRef } from '@deepseek-ai/dsh-client-config/types'
import type { PropsLocale } from '@deepseek-ai/dsh-client-ui-slots/client'

/**
 * Render the AutoLecture mark at the square size the host slot asks for.
 * @param props - Host-supplied edge length in pixels.
 * @returns the AutoLecture mark.
 */
export function AutoLectureMark({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 64 64">
      <ellipse cx="32" cy="33" rx="26" ry="25" fill="#f4e5bd" stroke="#d9b47b" strokeWidth="2.5" />
      <path d="M28 8 L32 4 L36 8M25 18 L20 22 L25 26M39 18 L44 22 L39 26" fill="none" stroke="#d9b47b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22" cy="32" r="3.6" fill="#0a0a0a" />
      <circle cx="42" cy="32" r="3.6" fill="#0a0a0a" />
      <circle cx="23.2" cy="30.8" r="1" fill="#fff" />
      <circle cx="43.2" cy="30.8" r="1" fill="#fff" />
      <circle cx="50" cy="40" r="1.8" fill="#7a1f1f" />
      <path d="M28 39 L41 44.5 L28 50 Z" fill="none" stroke="#234976" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * Render the name beside the sidebar mark: the deployment's own, or the dictionary entry that also titles the window.
 * @param props - the shared dictionary's translator, and the deployment's name when it sets one.
 * @returns the name, AutoLecture Harness unless the deployment names it.
 */
export function AutoLectureName(props: PropsLocale<'common'> & { name?: string | undefined }) {
  return <span style={{ fontSize: 17, whiteSpace: 'nowrap' }}>{props.name ?? props.t('brand.localBuild')}</span>
}

/**
 * The sidebar name for the brand's setting: the name it sets, followed live, or the product name.
 * @param setting - the brand's `name` setting.
 * @returns the slot's component.
 */
export function nameOf(setting: SyncedConfigRef<string | undefined>) {
  return function BrandName(props: PropsLocale<'common'>) {
    const name = useSyncExternalStore(listener => setting.subscribe(listener), () => setting.get())
    return <AutoLectureName {...props} name={name} />
  }
}
