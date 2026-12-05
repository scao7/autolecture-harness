/**
 * The AutoLecture Cloud plugin's browser half: the work page a `/workpage` run names, opened beside the conversation in this
 * package's own tab, whose address must not be stored.
 */
import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-commands/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import { PACKAGE_NAME, WORK_PAGE_COMMAND, WORK_PAGE_PATTERN, cloudWorkPageFilm, workPageFilm, workPageResource } from '../shared.ts'
import { WorkPageTab } from './WorkPageTab.tsx'
import { NS, de, en, es, fr, ja, pt, ru, zh, type AutoLectureKey } from './locales.ts'

export type { WorkPageTabProps } from './WorkPageTab.tsx'
export type { AutoLectureKey } from './locales.ts'

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** Work page tab copy. */
    autolecture: AutoLectureKey
  }
}

/** The tab kind of the cloud work page. */
const WORK_PAGE_KIND = 'autolecture-work-page'

/** Required services (cordis fiber inject). */
export const inject = ['slots', 'locale']

/**
 * Register the work page tab while the right Sidebar runs, and open the film a `/workpage` run names.
 * @param ctx - the browser plugin context.
 */
export function apply(ctx: Context): void {
  ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, es, fr, de, ru, pt }), 'autolecture: dictionaries')
  ctx.inject(['sidebarRightTabs'], (scope) => {
    const t = scope.locale.bind(NS)
    scope.effect(() => scope.sidebarRightTabs.register({
      id: PACKAGE_NAME, kind: WORK_PAGE_KIND, patterns: [WORK_PAGE_PATTERN],
      canOpen: address => workPageFilm(address) !== undefined,
      title: address => workPageFilm(address) || t('workPage.films'),
    }), 'autolecture: work page tab type')
    scope.effect(() => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({
      name: 'sidebar.right.pane.tab', key: PACKAGE_NAME, locale: NS,
    }, WorkPageTab)), 'autolecture: work page tab')
  })
  // The Host answers `/workpage` with the film's name, and the tab asks for the page's address itself. Only this
  // plugin's own command is followed: AutoLecture on this computer answers a command of its own.
  ctx.on('command/executed', (sessionId, name, result) => {
    if (name !== WORK_PAGE_COMMAND || result.kind !== 'success') return
    const film = cloudWorkPageFilm(result.text ?? '')
    const sidebar = ctx.get('sidebarRight')
    if (film !== undefined && sidebar?.mounted.getSnapshot() === sessionId) sidebar.openResource(workPageResource(film))
  })
}
