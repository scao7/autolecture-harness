/**
 * The Plugins page text of AutoLecture on this computer: whether al-mcp started, and what to change when it did not.
 * The names of the plugin and of its row under Components are the titles in `locale/*.json`.
 */

/** The languages this connector ships; other languages fall back to English. */
export type ShippedText = Readonly<Record<'zh' | 'en', string>>

/** The section's text; `{command}` is the command as the user wrote it, `{count}` a number. */
export const LOCAL = {
  title: { zh: '这台电脑上的 AutoLecture', en: 'AutoLecture on this computer' },
  hint: {
    zh: 'AutoLecture 的工具由这台电脑上的 al-mcp 提供，不用登录；片子是这台电脑上的文件夹。要改启动命令，点开下面「包含的组件」里的 AutoLecture（这台电脑）。',
    en: 'al-mcp on this computer gives AutoLecture its tools, with no sign-in; a film is a folder on this computer. To change the command that starts it, open AutoLecture (this computer) under Components below.',
  },
  // The page opens this prompt only for a disconnected account, which this section never reports.
  activation: {
    title: { zh: 'AutoLecture 在这台电脑上运行', en: 'AutoLecture runs on this computer' },
    body: { zh: 'AutoLecture（这台电脑）插件已开启，工具由这台电脑上的 al-mcp 提供。', en: 'The AutoLecture (this computer) plugin is on, and al-mcp on this computer gives it its tools.' },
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
      zh: '由 {command} 启动。在对话里请 Agent 做片时路径写这台电脑上的绝对路径；输入 /workpage-local 可以在对话旁边打开当前文件夹的作品页。',
      en: 'Started by {command}. In a conversation, give the agent absolute paths on this computer; type /workpage-local to open the work page of the conversation\'s folder beside it.',
    },
  },
  action: {
    restart: { zh: '重新启动', en: 'Restart' },
    retry: { zh: '重试', en: 'Retry' },
  },
  failure: {
    blank: {
      zh: '还没有填启动命令。点开下面「包含的组件」里的 AutoLecture（这台电脑），填上启动 al-mcp 的程序，例如 ~/al-mcp/.venv/bin/al-mcp。',
      en: 'No command is set. Open AutoLecture (this computer) under Components below and enter the program that starts al-mcp, for example ~/al-mcp/.venv/bin/al-mcp.',
    },
    missing: {
      zh: '这台电脑上找不到 {command}。先装好 al-mcp，再点开下面「包含的组件」里的 AutoLecture（这台电脑），把它的 al-mcp 程序的完整路径填进去，例如 ~/al-mcp/.venv/bin/al-mcp。',
      en: 'This computer has no program {command}. Install al-mcp, then open AutoLecture (this computer) under Components below and enter the full path of its al-mcp program, for example ~/al-mcp/.venv/bin/al-mcp.',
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
