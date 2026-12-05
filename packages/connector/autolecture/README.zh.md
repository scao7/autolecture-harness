---
description: "让对话用上 AutoLecture 的工具：可以来自托管服务器，也可以来自这台电脑上的 al-mcp；并把片子的作品页显示在对话旁边。"
kind: "package-bundle"
---

# @autolecture/dsh-autolecture

[English](README.md) | 中文

## 概述

AutoLecture 插件把一个名为 `autolecture` 的 MCP 服务器注册到 Host 共用的 [MCP 管理器](../../mcp/mcp-manager/README.zh.md)，来源有两处，二选一。`cloud` 模式是默认值，用托管的 AutoLecture 服务器，用户用 AutoLecture 账号连接。`local` 模式在这台电脑上把 al-mcp 作为 stdio 服务器启动，不用登录。两种模式下工具名都是 `mcp__autolecture__*`，同一时间只运行一种。插件在**插件**页面上的详情页显示当前模式；`local` 模式下还显示 al-mcp 有没有启动、提供多少个工具。这时 `/workpage` 把片子的作品页打开在右侧栏的浏览器里。

## 目录

- [使用本包](#use-this-package)
- [理解实现](#understand-the-implementation)
- [进一步探索](#further-exploration)
- [模型体验](#model-experience)
- [已知限制与延期工作](#known-limitations-and-deferred-work)
- [开发备注](#dev-note)

-----

<a id="use-this-package"></a>
## 使用本包

### 安装到 profile

`web` profile 模板列有这个 bundle，所以新建的 Web profile 默认开启它。bundle patch 插入 `autolecture` 这一行，并开启右侧栏的[浏览器](../../client/ui-sidebar-browser/README.zh.md)，Web profile 原本不开它。插件需要 `mcpManager` 和 `systemPrompt` 两个服务，Web 与 Desktop 组合都提供。

### 选择 AutoLecture 在哪里运行

在**插件**页面打开插件的详情页，再点开**包含的组件**里的 **AutoLecture**。**AutoLecture 在哪里运行**有**云端**和**这台电脑**两个选项；**启动 al-mcp 的命令**是在这台电脑上用的程序。点**保存**后两项一起生效：插件撤下旧模式的服务器，注册另一种，不用重启 Host。

| 模式 | 服务器 | 文件 | 账号 |
|---|---|---|---|
| `cloud` | Streamable HTTP，`https://mcp.autolecture.ai/mcp` | 在 AutoLecture 服务器上用户自己的文件夹里 | **AutoLecture 云端账号**区块：连接、重新连接、退出登录 |
| `local` | 由 `command` 启动的 stdio 子进程 | 这台电脑上的文件夹，用绝对路径 | 无 |

### 在这台电脑上运行

在 Host 所在的机器上装好 al-mcp，把**启动 al-mcp 的命令**设为它的程序，例如 `~/al-mcp/.venv/bin/al-mcp`。程序在 Host 的 `PATH` 里时，默认值 `al-mcp` 就能用。子进程继承 Host 的环境变量，但名字里带 `KEY`、`PASSWORD`、`SECRET` 或 `TOKEN` 的不会传下去，所以 al-mcp 读它自己的密钥文件，或者由 `env` 设置提供。al-mcp 要调用的工具（如 ffmpeg）也必须在同一个 `PATH` 里。

**这台电脑上的 AutoLecture** 区块报告服务器的状态：

| 区块状态 | 含义 | 操作 |
|---|---|---|
| 正在启动 al-mcp | 第一次启动还在进行 | 无 |
| 运行中 · N 个工具 | al-mcp 已应答，提供 N 个工具 | **重新启动**会再启动一次 |
| 没有运行 | 命令为空、找不到、不可执行，或没有作为 MCP 服务器应答 | 区块写明是哪一种、该改什么；**重试**会再启动一次 |

启动失败时显示一句点出命令的话，后面跟管理器的诊断信息。管理器按默认的退避间隔继续重试，其间区块一直显示原因。

### 打开片子的作品页

`local` 模式下，在对话里输入 `/workpage` 打开这个对话所在文件夹的作品页，或输入 `/workpage <folder>` 打开别的文件夹。作品页就是 al-mcp 的画布：`127.0.0.1` 上的一个页面，显示文件夹里的每张图、每段片子、每条声音和每次剪辑。它打开在右侧栏的浏览器标签里，就在对话旁边，命令还会留下一行带地址的记录。不会调用模型。Agent 自己调用 `open_canvas` 并把地址写成链接时，只要[链接偏好](../../client/ui-chat/README.zh.md)选的是**应用内侧边栏**，这个链接也在同一个浏览器里打开。

### 配置

| 字段 | 默认值 | 含义 |
|---|---|---|
| `mode` | `cloud` | `cloud` 用托管服务器；`local` 在这台电脑上启动 al-mcp |
| `command` | `al-mcp` | `local`：启动 al-mcp 的程序，可以是 `PATH` 里的名字或路径；`~/` 是用户主目录 |
| `args` | `[]` | `local`：传给命令的参数 |
| `env` | `{}` | `local`：给 al-mcp 的额外环境变量，例如 `AL_WHISPER_MODEL` |
| `url` | `https://mcp.autolecture.ai/mcp` | `cloud`：Streamable HTTP MCP 端点 |
| `toolLoading` | `eager` | `eager` 把所有工具都发给每个 Agent；`on-demand` 先隐藏，Agent 加载后才出现 |

`mode` 和 `command` 由[设置](../../settings/settings/README.zh.md)在 `autolecture` 条目下提供，改动不用重启。其余字段写在 profile patch 里，改动时插件会重新挂载。

-----

<a id="understand-the-implementation"></a>
## 理解实现

<details>
<summary>实现内部机制——点击展开</summary>

Host 侧的 [`src/index.ts`](src/index.ts) 用一个 effect 注册当前模式的全部内容：用 `ctx.mcpManager.register('autolecture', …)` 注册服务器、插件页面上的区块、系统提示词里的一节，`local` 模式下还有 `/workpage` 命令。收到 `loader/volatile-update` 事件时，它先撤掉这个 effect 再重新开始，改动一个接一个地处理，这样管理器先卸下旧服务器，另一种才用同一个名字注册。

`cloud` 模式下，区块是共用的 [MCP 账号](../../mcp/mcp-account/README.zh.md)，凭据 key 固定为 `mcp-client/autolecture`。`local` 模式下，[`src/local.ts`](src/local.ts) 用 key `@autolecture/dsh-autolecture:local` 向[连接器账号注册表](../../client/ui-connector-account/README.zh.md)注册自己的账号：它从 `ctx.mcpManager.list()` 读服务器状态，跟随 `mcp-manager/status`，并按管理器报告的错误（`ENOENT`、`EACCES` 或其他）把启动失败写成一句话。它只有一个操作 `restart`，调用 `ctx.mcpManager.restart('autolecture')`。

[`src/work-page.ts`](src/work-page.ts) 处理 `/workpage` 时另起一个短命的 al-mcp 进程，调用它的 `open_canvas` 工具，因为受管服务器的工具只能在 Agent 回合里调用。al-mcp 把画布服务器作为独立进程启动，已有活着的就复用，所以页面在那个进程退出后还在。浏览器侧的 [`src/client/index.ts`](src/client/index.ts) 在 `plugins.row.config` 里用 key `@autolecture/dsh-autolecture#autolecture` 注册行页面，数据来自 `ctx.configForms.get('autolecture')`；收到 `command/executed` 时，用 `ctx.sidebarRight.openTab('browser', …)` 打开成功的 `/workpage` 给出的地址，没有浏览器标签时改开新窗口。

</details>

-----

<a id="further-exploration"></a>
## 进一步探索

- [连接器包](../README.zh.md)——这个应用插件所属的分组。
- [MCP 管理器](../../mcp/mcp-manager/README.zh.md)——注册的生命周期、状态、重启和 OAuth 授权。
- [MCP 客户端](../../mcp/mcp-client/README.zh.md)——stdio 与 Streamable HTTP 传输、启动时限和重连策略。
- [MCP 账号服务](../../mcp/mcp-account/README.zh.md)——云端账号区块。
- [连接器账号界面](../../client/ui-connector-account/README.zh.md)——两种模式都用的区块、标签和按钮。
- [侧栏浏览器](../../client/ui-sidebar-browser/README.zh.md)——显示作品页的标签。
- [命令](../../interaction/commands/README.zh.md)——`/workpage` 如何注册和执行。

-----

<a id="model-experience"></a>
## 模型体验

### 称呼与运行位置指引

#### 模型看到什么

插件加载期间，系统提示词在各 MCP 服务器小节之前包含下面两段文本之一，取决于当前模式。

##### `cloud` 模式的指引文本

```markdown
Tools named `mcp__autolecture__*` come from the AutoLecture plugin. In user-facing replies, call it AutoLecture, not MCP. AutoLecture runs on the AutoLecture server here: files live in the user's folder on that server, and every path is written from the top of that folder, not as a path on this computer. If no `mcp__autolecture__*` tool appears in your tool list, AutoLecture is not connected yet; ask the user to connect it on the AutoLecture plugin page in Plugins.
```

##### `local` 模式的指引文本

```markdown
Tools named `mcp__autolecture__*` come from the AutoLecture plugin. In user-facing replies, call it AutoLecture, not MCP. AutoLecture runs on this computer here: its tools read and write files on this computer, so give them absolute paths (or paths that start with ~), and read a picture a tool made from the path it names. `mcp__autolecture__open_canvas` answers with the http://127.0.0.1 address of a film's work page; give that address to the user as a link, which opens beside the conversation. The user can also open it without you by typing /workpage. If no `mcp__autolecture__*` tool appears in your tool list, AutoLecture did not start on this computer; ask the user to look at the AutoLecture plugin page in Plugins.
```

#### Token 影响

插件加载期间，`cloud` 文本给每次请求增加约 110 个 token，`local` 文本约 160 个。

#### KV Cache 影响

同一模式内，指引的前缀是稳定的：只有插件加载或卸载、或模式改变时才变化。

### AutoLecture 服务器的工具与说明

#### 模型看到什么

服务器连上后，模型在 `### MCP server: autolecture` 下看到它的说明；在默认的 `toolLoading: eager` 下，每个工具以 `mcp__autolecture__<tool>` 出现，详见 [MCP 客户端](../../mcp/mcp-client/README.zh.md#model-experience)。两种模式提供的工具集不同：托管服务器和 al-mcp 各自定义自己的。

#### Token 影响

工具集和说明由服务器决定，大小可能在 DSH 不更新的情况下变化。al-mcp 0.9.3 提供 44 个工具。

#### KV Cache 影响

工具和说明在服务器连上时出现，在它停止、账号退出登录或模式改变时消失；每次变化都可能使从第一个变化 token 起的复用失效。

## 已知限制与延期工作

<a id="known-limitations-and-deferred-work"></a>

- 同一时间只运行一种模式。在一种模式下做的片子，在另一种模式下看不到。
- `/workpage` 只在 `local` 模式下存在，每执行一次就多开一个浏览器标签。
- 作品页显示静帧、记录和连线。本地画布不能播放视频或声音。
- 作品页是 Host 的 `127.0.0.1` 上的页面，所以浏览器必须运行在 Host 所在的机器上。
- 因 Python 报错而启动失败时，区块只显示 al-mcp 没有应答，并让用户在终端里带 `--version` 运行命令来看报错。
- `local` 模式开启期间，云端的 grant 仍留在凭据存储里，切回去后继续使用。
- 命令的文字只有英文，因为命令结果不做本地化。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者工作上下文——点击展开</summary>

[`tests/local.spec.ts`](tests/local.spec.ts) 固定了区块在每种服务器状态下显示什么，以及每种启动失败对应的那句话。两种模式、模式切换、`/workpage` 和浏览器标签里的作品页，都是用临时的 `DSH_HOME` 和一个用 ffmpeg 做的片子文件夹手工检查的；没有哪个 spec 会启动 al-mcp。

</details>
