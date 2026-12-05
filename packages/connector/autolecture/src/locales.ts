/**
 * The Plugins page text that names AutoLecture. The account's shared copy comes from the account surfaces' dictionary.
 */
import type { McpAccountCopy } from '@deepseek-ai/dsh-mcp-account'

/** The languages this connector ships; other languages fall back to English. */
export type ShippedText = Readonly<Record<'zh' | 'en', string>>

/** The text of the AutoLecture account, whose tools run on the AutoLecture server. */
export const COPY: McpAccountCopy<ShippedText> = {
  title: {
    zh: 'AutoLecture 云端账号',
    en: 'AutoLecture cloud account',
  },
  connect: {
    zh: '连接 AutoLecture',
    en: 'Connect AutoLecture',
  },
  activation: {
    title: {
      zh: '连接 AutoLecture 账号',
      en: 'Connect your AutoLecture account',
    },
    body: {
      zh: 'AutoLecture Cloud 插件已开启。用 Google 账号登录 AutoLecture 后，就可以在对话中做视频。',
      en: 'The AutoLecture Cloud plugin is on. Sign in to AutoLecture with your Google account to make videos in conversations.',
    },
  },
  detail: {
    disconnected: {
      zh: '连接 AutoLecture 账号后，可以在对话中生成图片、视频和配音，并剪成成片。',
      en: 'Connect your AutoLecture account to generate pictures, video clips, and voice, and edit them into a film, right from a conversation.',
    },
    waitingBrowser: {
      zh: '已打开 AutoLecture 登录页面。在浏览器中确认后，回到这里查看结果。',
      en: 'The AutoLecture sign-in page is open. Confirm in the browser, then come back here to see the result.',
    },
    authorizing: {
      zh: '正在与 AutoLecture 完成授权。',
      en: 'Finishing authorization with AutoLecture.',
    },
    connecting: {
      zh: '正在连接 AutoLecture。',
      en: 'Connecting to AutoLecture.',
    },
    connected: {
      zh: '可以在对话中直接请 Agent 用 AutoLecture 做视频。工具在 AutoLecture 的服务器上运行，文件在你在服务器上的文件夹里。在对话里输入 /workpage，可以在对话旁边看你的片子。',
      en: 'Ask the agent to use AutoLecture directly in a conversation. The tools run on the AutoLecture server, and files live in your folder there. Type /workpage in a conversation to look at your films beside it.',
    },
    rejected: {
      zh: 'AutoLecture 不再接受当前授权，请重新连接。',
      en: 'AutoLecture no longer accepts the current authorization. Connect again.',
    },
    scope: {
      zh: '当前授权缺少所需权限，请重新连接。',
      en: 'The current authorization lacks required permissions. Connect again.',
    },
  },
  signOut: {
    title: {
      zh: '退出 AutoLecture 登录？',
      en: 'Sign out of AutoLecture?',
    },
    body: {
      zh: '将删除本机保存的 AutoLecture 授权，之后对话中无法使用 AutoLecture。',
      en: 'This deletes the AutoLecture authorization saved on this machine, so conversations can no longer use AutoLecture.',
    },
  },
  notice: {
    connected: {
      zh: 'AutoLecture 已连接',
      en: 'AutoLecture connected',
    },
    signedOut: {
      zh: '已退出 AutoLecture 登录',
      en: 'Signed out of AutoLecture',
    },
  },
}
