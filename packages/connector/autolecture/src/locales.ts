/**
 * The Plugins page text that names AutoLecture, for each place it runs. The cloud account's shared copy comes from the
 * account surfaces' dictionary; the section of AutoLecture on this computer is written here in full.
 */
import type { McpAccountCopy } from '@deepseek-ai/dsh-mcp-account'

/** The languages this connector ships; other languages fall back to English. */
export type ShippedText = Readonly<Record<'zh' | 'en', string>>

/** The account text while AutoLecture runs on the AutoLecture server. */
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
      zh: 'AutoLecture 插件已开启。用 Google 账号登录 AutoLecture 后，就可以在对话中做视频。',
      en: 'The AutoLecture plugin is on. Sign in to AutoLecture with your Google account to make videos in conversations.',
    },
  },
  detail: {
    disconnected: {
      zh: 'AutoLecture 现在用云端：连接 AutoLecture 账号后，可以在对话中生成图片、视频和配音，并剪成成片。要改成在这台电脑上运行，点开下面「包含的组件」里的 AutoLecture。',
      en: 'AutoLecture runs in the cloud here: connect your AutoLecture account to generate pictures, video clips, and voice, and edit them into a film, right from a conversation. To run it on this computer instead, open AutoLecture under Components below.',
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

/** The section while AutoLecture runs on this computer; `{command}` is the command as the user wrote it, `{count}` a number. */
export const LOCAL = {
  title: { zh: '这台电脑上的 AutoLecture', en: 'AutoLecture on this computer' },
  hint: {
    zh: 'AutoLecture 的工具由这台电脑上的 al-mcp 提供，不用登录；片子是这台电脑上的文件夹。要换回云端或改启动命令，点开下面「包含的组件」里的 AutoLecture。',
    en: 'al-mcp on this computer gives AutoLecture its tools, with no sign-in; a film is a folder on this computer. To go back to the cloud or change the command, open AutoLecture under Components below.',
  },
  // The page opens this prompt only for a disconnected account, which this section never reports.
  activation: {
    title: { zh: 'AutoLecture 在这台电脑上运行', en: 'AutoLecture runs on this computer' },
    body: { zh: 'AutoLecture 插件已开启，工具由这台电脑上的 al-mcp 提供。', en: 'The AutoLecture plugin is on, and al-mcp on this computer gives it its tools.' },
    connect: { zh: '查看', en: 'Open' },
  },
  status: {
    checking: { zh: '正在检查', en: 'Checking' },
    starting: { zh: '正在启动 al-mcp', en: 'Starting al-mcp' },
    running: { zh: '运行中 · {count} 个工具', en: 'Running · {count} tools' },
    stopped: { zh: '没有运行', en: 'Not running' },
  },
  badge: {
    starting: { zh: '启动中', en: 'Starting' },
    running: { zh: '本机运行', en: 'On this computer' },
    stopped: { zh: '没有运行', en: 'Not running' },
  },
  detail: {
    starting: { zh: '正在用 {command} 启动。', en: 'Starting it with {command}.' },
    running: {
      zh: '由 {command} 启动。在对话里请 Agent 做片时路径写这台电脑上的绝对路径；输入 /workpage 可以在对话旁边打开当前文件夹的作品页。',
      en: 'Started by {command}. In a conversation, give the agent absolute paths on this computer; type /workpage to open the work page of the conversation\'s folder beside it.',
    },
  },
  action: {
    restart: { zh: '重新启动', en: 'Restart' },
    retry: { zh: '重试', en: 'Retry' },
  },
  failure: {
    blank: {
      zh: '还没有填启动命令。点开下面「包含的组件」里的 AutoLecture，填上启动 al-mcp 的程序，例如 ~/al-mcp/.venv/bin/al-mcp。',
      en: 'No command is set. Open AutoLecture under Components below and enter the program that starts al-mcp, for example ~/al-mcp/.venv/bin/al-mcp.',
    },
    missing: {
      zh: '这台电脑上找不到 {command}。先装好 al-mcp，再点开下面「包含的组件」里的 AutoLecture，把它的 al-mcp 程序的完整路径填进去，例如 ~/al-mcp/.venv/bin/al-mcp。',
      en: 'This computer has no program {command}. Install al-mcp, then open AutoLecture under Components below and enter the full path of its al-mcp program, for example ~/al-mcp/.venv/bin/al-mcp.',
    },
    denied: {
      zh: '{command} 不允许运行。它要是 al-mcp 的可执行程序（装好后在 .venv/bin/al-mcp），不是文件夹或普通文件。',
      en: '{command} is not allowed to run. The command must be al-mcp\'s executable program (.venv/bin/al-mcp where al-mcp is installed), not a folder or a plain file.',
    },
    other: {
      zh: '{command} 启动了，但没有作为 AutoLecture 应答。在终端里运行 {command} --version：应该只打印一个版本号。照它报的问题修好后点「重试」。',
      en: '{command} ran but did not answer as AutoLecture. Run {command} --version in a terminal: it should print a version number and nothing else. Fix what it reports, then choose Retry.',
    },
  },
} as const
