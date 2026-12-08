/**
 * autolecture.ai around a hosted AutoLecture Harness. The website serves the Harness to a signed-in member at
 * `<front>/me/agent/`; this plugin, loaded only by the hosted patch, puts the website's pages beside it:
 *
 * - the community and the member's works as rows of the sidebar's panel list, each one of the Harness's own pages: the website's works
 *   and the member's, read as data (each work's own page opens in a new tab);
 * - the member's own row where Harness keeps its account launcher (picture, name; settings, their account, sign out);
 * - the first message: the home page's box sends `?q=`, and it is sent here as the first message of a new conversation.
 *
 * The site's address comes from the profile (`site`, the hosted patch sets it from AL_SITE_URL).
 */
import type { ReactNode } from 'react'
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
import { communityPage } from './Community.tsx'
import { CommunityIcon, WorksIcon, siteAccount } from './Site.tsx'
import { worksPage } from './Works.tsx'

const NS = 'autolecture.site'
const COMMUNITY = 'autolecture-community' as MainPanelId
const WORKS = 'autolecture-works' as MainPanelId

const zh = {
  community: '社区', works: '我的作品', account: '账号', settings: '设置', mine: '我的账号', deepseek: 'DeepSeek 账号', signOut: '退出登录',
  loading: '正在加载…', failed: '社区没加载出来。', retry: '重试', empty: '还没有作品。', featured: '精选', onSite: '在网站上打开',
  cost: '花费', made: '制作', manage: '管理', worksFailed: '作品没加载出来。', starting: '工作区正在启动，稍等再试。',
  worksEmpty: '还没有作品。在对话里说说你想做的片子，做出来的都在这里。', room: '已用 {used}，共 {room}',
}
const en = {
  community: 'Community', works: 'My works', account: 'Account', settings: 'Settings', mine: 'My account', deepseek: 'DeepSeek account',
  signOut: 'Sign out', loading: 'Loading…', failed: 'The community did not load.', retry: 'Retry', empty: 'No works yet.', featured: 'Featured',
  onSite: 'Open on the website', cost: 'Cost', made: 'Made in', manage: 'Manage', worksFailed: 'Your works did not load.',
  starting: 'Your workspace is starting; try again in a moment.', worksEmpty: 'No works yet. Say what film you want to make, and it will be here.',
  room: '{used} of {room} used',
}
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
  const community = communityPage(site, () => ({
    community: t('community'), loading: t('loading'), failed: t('failed'), retry: t('retry'), empty: t('empty'), featured: t('featured'),
    onSite: t('onSite'), cost: t('cost'), made: t('made'),
  }))
  const pages: Array<[MainPanelId, number, SiteKey, () => ReactNode, typeof CommunityIcon]> = [
    [COMMUNITY, 30, 'community', community, CommunityIcon],
    [WORKS, 31, 'works', worksPage(() => ({
      works: t('works'), manage: t('manage'), loading: t('loading'), failed: t('worksFailed'), starting: t('starting'), retry: t('retry'),
      empty: t('worksEmpty'), room: t('room'), cost: t('cost'),
    })), WorksIcon],
  ]
  for (const [id, order, key, page, Icon] of pages) {
    ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: id, locale: NS }, page))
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
