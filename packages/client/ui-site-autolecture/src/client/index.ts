/**
 * autolecture.ai around a hosted AutoLecture Harness. The website serves the Harness to a signed-in member at
 * `<front>/me/agent/`; this plugin, loaded only by the hosted patch, puts the website's pages beside it:
 *
 * - the community and the member's works as rows of the sidebar's panel list, each shown in the main column as the website's own page
 *   (the website drops its top bar when framed);
 * - the member's own row where Harness keeps its account launcher (picture, name; settings, their account, sign out);
 * - the first message: the home page's box sends `?q=`, and it is sent here as the first message of a new conversation.
 *
 * The site's address comes from the profile (`site`, the hosted patch sets it from AL_SITE_URL).
 */
import type { Context as ClientContext } from '@deepseek-ai/cordis'
import type { SyncedConfig } from '@deepseek-ai/dsh-client-config/types'
import type {} from '@deepseek-ai/dsh-api-session-controller/client'
import type {} from '@deepseek-ai/dsh-api-workspace-controller/client'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type { MainPanelId } from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-workspace/client'
import type { SessionId } from '@deepseek-ai/dsh-session/types'
import type { SiteConfig } from '../index.ts'
import { CommunityIcon, WorksIcon, siteAccount, websitePage } from './Site.tsx'

const NS = 'autolecture.site'
const COMMUNITY = 'autolecture-community' as MainPanelId
const WORKS = 'autolecture-works' as MainPanelId

const zh = { community: '社区', works: '我的作品', account: '账号', settings: '设置', mine: '我的账号', deepseek: 'DeepSeek 账号', signOut: '退出登录' }
const en = { community: 'Community', works: 'My works', account: 'Account', settings: 'Settings', mine: 'My account', deepseek: 'DeepSeek account', signOut: 'Sign out' }
type SiteKey = keyof typeof zh

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** The website's rows and account link. */
    'autolecture.site': SiteKey
  }
}

/** Required services: slots and words, and what starting a conversation needs. */
export const inject = ['slots', 'locale', 'uiWorkspace', 'workspaces', 'sessions']

/**
 * Send the home page's words as the first message of a new conversation in the member's workspace.
 * @param ctx - client root context.
 * @param text - the words.
 */
async function firstMessage(ctx: ClientContext, text: string): Promise<void> {
  const workspace = await ctx.workspaces.initializeDefault()
  if (workspace === undefined) return
  const sessionId: SessionId = await ctx.uiWorkspace.connectWorkspace(workspace.workspaceId)
  ctx.uiWorkspace.openSession(sessionId)
  for (let i = 0; i < 100; i++) {
    const conversation = ctx.sessions.scope(sessionId)?.get('conversation')
    if (conversation !== undefined) {
      await conversation.send(text)
      return
    }
    await new Promise(resolve => setTimeout(resolve, 100))
  }
}

/**
 * Register the website's rows, pages and account link, and send the home page's words.
 * @param ctx - client root context.
 * @param config - the site's address.
 */
export function apply(ctx: ClientContext, config: SyncedConfig<SiteConfig>): void {
  const site = (config.site.get() ?? 'https://autolecture.ai').replace(/\/+$/u, '')
  ctx.effect(() => ctx.locale.register(NS, { zh, en, ja: en, es: en, fr: en, de: en, ru: en, pt: en }), 'ui-site: words')
  const t = ctx.locale.bind(NS)
  const pages: Array<[MainPanelId, number, SiteKey, string, typeof CommunityIcon]> = [
    [COMMUNITY, 30, 'community', `${site}/community`, CommunityIcon],
    [WORKS, 31, 'works', '/me?tab=works', WorksIcon],
  ]
  for (const [id, order, key, src, Icon] of pages) {
    ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: id, locale: NS }, websitePage(src, () => t(key))))
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
      name: 'sidebar.panellist', id, order, locale: NS, label: () => t(key),
    }, Icon))
  }
  // priority -1: the member's AutoLecture account keeps the corner when the DeepSeek account plugin is on too (its launcher is 0)
  ctx.slots.inject('settings.launcher', () => ctx.slots.register({ name: 'settings.launcher', priority: -1, locale: NS }, siteAccount(() => ({
    account: t('account'), settings: t('settings'), mine: t('mine'), deepseek: t('deepseek'), signOut: t('signOut'),
  }))))

  const asked = new URLSearchParams(location.search).get('q')?.trim()
  if (!asked) return
  history.replaceState(history.state, '', location.pathname + location.hash)  // sent once, not again on a reload
  void firstMessage(ctx, asked)
}
