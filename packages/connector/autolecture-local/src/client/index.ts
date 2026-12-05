/**
 * The AutoLecture (this computer) plugin's browser half: the row page on the Plugins page that holds the command that
 * starts al-mcp, and the work page a `/workpage-local` run names, opened beside the conversation in the Browser.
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
import { CommandSettings } from './CommandSettings.tsx'
import { CommandForm, type AutoLectureLocalSettings } from './command-form.ts'
import { NS, de, en, es, fr, ja, pt, ru, zh, type AutoLectureLocalKey } from './locales.ts'

export type { CommandSettingsProps } from './CommandSettings.tsx'
export type { AutoLectureLocalSettings, CommandFormFace, CommandFormState } from './command-form.ts'
export type { AutoLectureLocalKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** AutoLecture (this computer) row page copy. */
    'autolecture-local': AutoLectureLocalKey
  }
}

/** Required services (cordis fiber inject). */
export const inject = ['slots', 'locale', 'configForms']

/**
 * Mount the row page while the Host serves the plugin's settings, and open the work page a `/workpage-local` run names.
 * @param ctx - the browser plugin context.
 */
export function apply(ctx: Context): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, es, fr, de, ru, pt }), 'autolecture-local: dictionaries')
  const form = new CommandForm(ctx.configForms.get<AutoLectureLocalSettings>(ENTRY_ID))
  ctx.effect(() => () => { form.dispose() }, 'autolecture-local: form subscription')
  ctx.effect(() => ctx.configForms.whileServed([ENTRY_ID], () => ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
    name: 'plugins.row.config', key: `${PACKAGE_NAME}#${ENTRY_ID}`, locale: NS, inject: () => form.inject(),
  }, CommandSettings))), 'autolecture-local: row page')
  // The Host answers `/workpage-local` with the page's address on 127.0.0.1, shown where chat links are. Only this
  // plugin's own command is followed: the AutoLecture plugin answers `/workpage` itself.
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
