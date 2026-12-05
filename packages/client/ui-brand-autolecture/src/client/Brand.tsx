/** The AutoLecture mark (same artwork as autolecture.ai) and name, sized by the slot that hosts them. */
import type {} from '@deepseek-ai/dsh-client-locale/client'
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
 * Render the product name beside the sidebar mark, from the dictionary entry that also titles the window.
 * @param props - the shared dictionary's translator.
 * @returns the product name, AutoLecture Harness.
 */
export function AutoLectureName(props: PropsLocale<'common'>) {
  return <span style={{ fontSize: 17, whiteSpace: 'nowrap' }}>{props.t('brand.localBuild')}</span>
}
