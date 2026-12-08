/**
 * autolecture.ai around a hosted AutoLecture Harness. The website serves the Harness to a signed-in member at
 * `<front>/me/agent/`; this plugin, loaded only by the hosted patch, puts the website's pages beside it:
 *
 * - the community and the member's works as rows of the sidebar's panel list, each one of the Harness's own pages: the website's works
 *   and the member's, read as data (a work opens in place);
 * - a section of Settings on using AutoLecture from one's own agent (the MCP address, and how to connect each agent, from the site);
 * - the member's own row where Harness keeps its account launcher (picture, name; settings, their account in place, sign out);
 * - files the composer does not attach (with ui-conversation's imagesOnly, anything but a picture): the account's works tab opens in
 *   place at its upload, where a work is named and the file is put into it, since the agent's tools read only the works;
 * - nothing under the composer: its turn, step, speed and token readings are the machine's, and what a member spends is on their account;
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
import { accountPage, accountPlace } from './Account.tsx'
import { communityPage } from './Community.tsx'
import { CONNECT, ConnectIcon, connectSection } from './Connect.tsx'
import { CommunityIcon, WorksIcon, siteAccount } from './Site.tsx'
import { worksPage } from './Works.tsx'

const NS = 'autolecture.site'
const COMMUNITY = 'autolecture-community' as MainPanelId
const WORKS = 'autolecture-works' as MainPanelId
const ACCOUNT = 'autolecture-account' as MainPanelId

const zh = {
  community: '社区', works: '我的作品', account: '账号', settings: '设置', mine: '我的账号', signOut: '退出登录',
  loading: '正在加载…', failed: '社区没加载出来。', retry: '重试', empty: '还没有作品。', featured: '精选', onSite: '在网站上打开',
  cost: '花费', made: '制作', manage: '管理', worksFailed: '作品没加载出来。', starting: '工作区正在启动，稍等再试。',
  worksEmpty: '还没有作品。在对话里说说你想做的片子，做出来的都在这里。', room: '已用 {used}，共 {room}',
  connect: '接入你的 agent', copy: '复制', copied: '已复制', address: 'MCP 地址', addToClaude: '添加到 Claude', paste: '把这段话贴进 {name}：',
  connectIntro: '在你自己的 Claude Code、Codex 或 Claude 网页 / 桌面里也能用 AutoLecture 做片：用这个账号登录，做出来的都在「我的作品」里。',
  connectFailed: '接入说明没加载出来。',
}
const en = {
  community: 'Community', works: 'My works', account: 'Account', settings: 'Settings', mine: 'My account', signOut: 'Sign out', loading: 'Loading…', failed: 'The community did not load.', retry: 'Retry', empty: 'No works yet.', featured: 'Featured',
  onSite: 'Open on the website', cost: 'Cost', made: 'Made in', manage: 'Manage', worksFailed: 'Your works did not load.',
  starting: 'Your workspace is starting; try again in a moment.', worksEmpty: 'No works yet. Say what film you want to make, and it will be here.',
  room: '{used} of {room} used',
  connect: 'Use in your own agent', copy: 'Copy', copied: 'Copied', address: 'MCP address', addToClaude: 'Add to Claude', paste: 'Paste this into {name}:',
  connectIntro: 'Use AutoLecture from your own Claude Code, Codex, or Claude on the web or desktop: sign in with this account, and what you make is in My works.',
  connectFailed: 'How to connect did not load.',
}
type SiteKey = keyof typeof zh

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    /** The website's rows and account link. */
    'autolecture.site': SiteKey
  }
}

/**
 * An empty dock entry.
 * @returns nothing.
 */
function Nothing(): ReactNode {
  return null
}

/** Required services: slots and words, and what starting a conversation needs. */
export const inject = ['slots', 'locale', 'uiWorkspace', 'workspaces', 'sessions', 'layout']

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
  const place = accountPlace()
  const openAccount = (path: string): void => {
    place.go(path)
    ctx.layout.selectPanel(ACCOUNT)
  }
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
    account: t('account'), settings: t('settings'), mine: t('mine'), signOut: t('signOut'),
  }), () => { openAccount('/me') })))
  // the account opens in place from the account menu; it is not a row of the sidebar
  ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: ACCOUNT, locale: NS }, accountPage(() => ({ mine: t('mine') }), place)))
  // a file the composer does not attach goes into a work: the works tab's upload names the work and opens its upload
  ctx.on('conversation/files-elsewhere', () => {
    openAccount('/me?tab=works#upload')
    return true
  })
  // after Agent presets (20): a way out to other agents, read after the Harness's own settings
  ctx.slots.inject('settings.section', () => ctx.slots.register({
    name: 'settings.section', id: CONNECT, order: 30, label: () => t('connect'),
  }, connectSection(site, () => ({
    connect: t('connect'), intro: t('connectIntro'), address: t('address'), copy: t('copy'), copied: t('copied'), paste: t('paste'),
    addToClaude: t('addToClaude'), loading: t('loading'), failed: t('connectFailed'), retry: t('retry'),
  }))))
  ctx.slots.inject('settings.section.icon', () => ctx.slots.register({ name: 'settings.section.icon', id: CONNECT }, ConnectIcon))
  // priority -1 shadows the chat's own pills, one dock entry each (ui-chat: activity, usage)
  ctx.slots.inject('conversation.composer.dock', function* () {
    for (const id of ['activity', 'usage']) yield ctx.slots.register({ name: 'conversation.composer.dock', id, priority: -1 }, Nothing)
  })

  const asked = new URLSearchParams(location.search).get('q')?.trim()
  if (!asked) return
  history.replaceState(history.state, '', location.pathname + location.hash)  // sent once, not again on a reload
  void firstMessage(ctx, asked)
}
