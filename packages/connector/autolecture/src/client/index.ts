/**
 * The AutoLecture plugin's browser half: the row page on the Plugins page that chooses between the cloud and this
 * computer, and the work page a `/workpage` run names, opened beside the conversation.
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-commands/client'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-settings/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-browser/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import { ENTRY_ID, PACKAGE_NAME, WORK_PAGE_COMMAND, workPageAddress } from '../shared.ts'
import { ModeSettings } from './ModeSettings.tsx'
import { ModeForm, type AutoLectureSettings } from './mode-form.ts'
import { NS, de, en, es, fr, ja, pt, ru, zh, type AutoLectureKey } from './locales.ts'

export type { ModeSettingsProps } from './ModeSettings.tsx'
export type { AutoLectureSettings, ModeFormFace, ModeFormState } from './mode-form.ts'
export type { AutoLectureKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** AutoLecture row page copy. */
    autolecture: AutoLectureKey
  }
}

/** Required services (cordis fiber inject). */
export const inject = ['slots', 'locale', 'configForms']

/**
 * Mount the row page while the Host serves the plugin's settings, and open the work page a `/workpage` run names.
 * @param ctx - the browser plugin context.
 */
export function apply(ctx: Context): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, es, fr, de, ru, pt }), 'autolecture: dictionaries')
  const form = new ModeForm(ctx.configForms.get<AutoLectureSettings>(ENTRY_ID))
  ctx.effect(() => () => { form.dispose() }, 'autolecture: form subscription')
  ctx.effect(() => ctx.configForms.whileServed([ENTRY_ID], () => ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
    name: 'plugins.row.config', key: `${PACKAGE_NAME}#${ENTRY_ID}`, locale: NS, inject: () => form.inject(),
  }, ModeSettings))), 'autolecture: row page')
  // The Host answers `/workpage` with the page's address; a page on 127.0.0.1 is shown where chat links are.
  ctx.on('command/executed', (sessionId, name, result) => {
    if (name !== WORK_PAGE_COMMAND || result.kind !== 'success') return
    const url = workPageAddress(result.text ?? '')
    if (url === undefined) return
    const sidebar = ctx.get('sidebarRight')
    if (sidebar?.mounted.getSnapshot() === sessionId && ctx.get('sidebarRightTabs')?.get('browser') !== undefined) {
      sidebar.openTab('browser', { params: { url } })
    } else {
      window.open(url, '_blank', 'noopener,noreferrer')
    }
  })
}
