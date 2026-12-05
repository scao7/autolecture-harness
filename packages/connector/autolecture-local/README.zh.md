---
description: "让对话用上这台电脑上 al-mcp 提供的 AutoLecture 工具，不用账号，并把片子文件夹的作品页显示在对话旁边。"
kind: "package-bundle"
---

# @autolecture/dsh-autolecture-local

[English](README.md) | 中文

## 概述

AutoLecture Local 插件在运行 Host 的这台电脑上启动 al-mcp，并把它作为 stdio MCP 服务器 `autolecture-local` 注册到 Host 共用的 [MCP 管理器](../../mcp/mcp-manager/README.zh.md)。不用登录：工具以 `mcp__autolecture-local__*` 出现，片子就是这台电脑上的文件夹。插件在**插件**页面上的详情页显示 al-mcp 有没有启动、提供多少个工具，启动它的命令也在那里填。`/workpage-local` 把片子文件夹的作品页打开在对话旁边。托管的 AutoLecture 服务器是另一个插件：[AutoLecture](../autolecture/README.zh.md)；两个可以同时开。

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

### 打开它

这个 bundle 是产品的可选项：**插件**页面列有 **AutoLecture Local**，开关是关着的，打开开关就启用。bundle patch 插入 `autolecture-local` 这一行，并开启右侧栏的[浏览器](../../client/ui-sidebar-browser/README.zh.md)，Web profile 原本不开它。插件需要 `mcpManager` 和 `systemPrompt` 两个服务，Web 与 Desktop 组合都提供。

### 填启动 al-mcp 的命令

在 Host 所在的机器上装好 al-mcp。程序在 Host 的 `PATH` 里时，默认命令 `al-mcp` 就能用。否则在**插件**页面打开插件的详情页，点开**包含的组件**里的 **AutoLecture Local**，把**启动 al-mcp 的命令**设为它的程序，例如 `~/al-mcp/.venv/bin/al-mcp`。点**保存**后，插件撤下旧的服务器，用新命令启动，不用重启 Host。

子进程继承 Host 的环境变量，但名字里带 `KEY`、`PASSWORD`、`SECRET` 或 `TOKEN` 的不会传下去，所以 al-mcp 读它自己的密钥文件，或者由 `env` 设置提供。al-mcp 要调用的工具（如 ffmpeg）也必须在同一个 `PATH` 里。

**这台电脑上的 AutoLecture** 区块报告服务器的状态：

| 区块状态 | 含义 | 操作 |
|---|---|---|
| 正在启动 al-mcp | 第一次启动还在进行 | 无 |
| 运行中 · N 个工具 | al-mcp 已应答，提供 N 个工具 | **重新启动**会再启动一次 |
| 没有运行 | 命令为空、找不到、不可执行，或没有作为 MCP 服务器应答 | 区块写明是哪一种、该改什么；**重试**会再启动一次 |

启动失败时显示一句点出命令的话，后面跟管理器的诊断信息。管理器按默认的退避间隔继续重试，其间区块一直显示原因。

### 打开片子的作品页

在对话里输入 `/workpage-local` 打开对话所在的文件夹，或输入 `/workpage-local <folder>` 打开这台电脑上的另一个文件夹；`~/` 是用户主目录。页面打开在右侧栏的浏览器标签里，就在对话旁边，不会调用模型。作品页就是 al-mcp 的画布：`127.0.0.1` 上的一个页面，显示文件夹里的每张图、每段片子、每条声音和每次剪辑。命令会留下一行带地址的记录。Agent 自己调用 `open_canvas` 并把地址写成链接时，只要[链接偏好](../../client/ui-chat/README.zh.md)选的是**应用内侧边栏**，这个链接也在同一个浏览器里打开。

### 和 AutoLecture 一起用

[AutoLecture](../autolecture/README.zh.md) 是托管服务器的插件，用户用 AutoLecture 账号连接。用户和模型会碰到的每个名字，两者都不一样：

| | AutoLecture Local | AutoLecture Cloud |
|---|---|---|
| 服务器名和工具名 | `autolecture-local`，`mcp__autolecture-local__*` | `autolecture`，`mcp__autolecture__*` |
| 命令 | `/workpage-local` | `/workpage` |
| 片子 | 这台电脑上的文件夹 | 在 AutoLecture 服务器上用户自己的文件夹里 |
| 账号 | 无 | AutoLecture 账号 |

用其中一个做的片子，另一个看不到。两个都开着时，模型被告知：新的工作在这台电脑上开始，除非用户要求用云端。

### 配置

| 字段 | 默认值 | 含义 |
|---|---|---|
| `command` | `al-mcp` | 启动 al-mcp 的程序，可以是 `PATH` 里的名字或路径；`~/` 是用户主目录 |
| `args` | `[]` | 传给命令的参数 |
| `env` | `{}` | 给 al-mcp 的额外环境变量，例如 `AL_WHISPER_MODEL` |
| `toolLoading` | `eager` | `eager` 把所有工具都发给每个 Agent；`on-demand` 先隐藏，Agent 加载后才出现 |

`command` 由[设置](../../settings/settings/README.zh.md)在 `autolecture-local` 条目下提供，改动不用重启。其余字段写在 profile patch 里，改动时插件会重新挂载。

-----

<a id="understand-the-implementation"></a>
## 理解实现

<details>
<summary>实现内部机制——点击展开</summary>

Host 侧的 [`src/index.ts`](src/index.ts) 加上系统提示词里的一节，并用一个 effect 注册所有取决于命令的内容：用 `ctx.mcpManager.register('autolecture-local', …)` 注册服务器、插件页面上的区块，以及 `/workpage-local` 命令。收到 `loader/volatile-update` 事件时，它先撤掉这个 effect 再重新开始，改动一个接一个地处理。命令为空时不注册服务器。

[`src/account.ts`](src/account.ts) 用包名作 key 向[连接器账号注册表](../../client/ui-connector-account/README.zh.md)注册这个区块：它从 `ctx.mcpManager.list()` 读服务器状态，跟随 `mcp-manager/status`，并按管理器报告的错误（`ENOENT`、`EACCES` 或其他）把启动失败写成一句话。它只有一个操作 `restart`，调用 `ctx.mcpManager.restart('autolecture-local')`。

[`src/open-canvas.ts`](src/open-canvas.ts) 通过 `ctx.tools.execute()`、在 MCP 管理器已有的连接上调用 al-mcp 的 `open_canvas` 工具。这是一次独立调用，不带 Agent 也不带 `log`，所以不写任何 Session 事件；这个文件是 AutoLecture Cloud 插件里同名文件的有意复制，因为一个插件不导入另一个插件的代码。[`src/work-page.ts`](src/work-page.ts) 算出文件夹，回答 `127.0.0.1` 上的地址。al-mcp 把画布服务器作为独立进程启动，已有活着的就复用。

浏览器侧的 [`src/client/index.ts`](src/client/index.ts) 在 `plugins.row.config` 里用 key `@autolecture/dsh-autolecture-local#autolecture-local` 注册行页面，数据来自 `ctx.configForms.get('autolecture-local')`。收到 `command/executed` 时，它用 `ctx.sidebarRight.openTab('browser', …)` 打开成功的 `/workpage-local` 给出的地址，没有浏览器标签时改开新窗口；别的命令一概不跟。

</details>

-----

<a id="further-exploration"></a>
## 进一步探索

- [连接器包](../README.zh.md)——这个应用插件所属的分组。
- [AutoLecture](../autolecture/README.zh.md)——托管的 AutoLecture 服务器的插件。
- [MCP 管理器](../../mcp/mcp-manager/README.zh.md)——注册的生命周期、状态和重启。
- [MCP 客户端](../../mcp/mcp-client/README.zh.md)——stdio 传输、启动时限和重连策略。
- [连接器账号界面](../../client/ui-connector-account/README.zh.md)——插件详情页上的区块、标签和按钮。
- [侧栏浏览器](../../client/ui-sidebar-browser/README.zh.md)——显示作品页的标签。
- [设置](../../settings/settings/README.zh.md)——行页面的 `command` 如何提供和保存。
- [工具](../../core/tools/README.zh.md)——`ctx.tools.execute()`，`/workpage-local` 在回合之外调用它。
- [命令](../../interaction/commands/README.zh.md)——`/workpage-local` 如何注册和执行。

-----

<a id="model-experience"></a>
## 模型体验

### 称呼与运行位置指引

#### 模型看到什么

插件加载期间，系统提示词在各 MCP 服务器小节之前包含下面这段文本；AutoLecture Cloud 插件开着时，排在它的文本之后。最后两句只在两个插件都提供工具时适用。

##### 指引文本

```markdown
Tools named `mcp__autolecture-local__*` come from the AutoLecture Local plugin, which runs al-mcp on this computer. In user-facing replies, call it AutoLecture on this computer, not MCP. These tools read and write files on this computer, so give them absolute paths (or paths that start with ~), and read a picture a tool made from the path it names. `mcp__autolecture-local__open_canvas` answers with the http://127.0.0.1 address of a film's work page; give that address to the user as a link, which opens beside the conversation. The user can also open it without you by typing /workpage-local. If no `mcp__autolecture-local__*` tool appears in your tool list, al-mcp did not start on this computer; ask the user to look at the AutoLecture Local plugin page in Plugins. When `mcp__autolecture__*` tools are also in your tool list, the two keep separate files: a film lives either in a folder on this computer or in the user's folder on the AutoLecture server, and the tools of one cannot read the files of the other. Start new work on this computer unless the user asks for the cloud.
```

#### Token 影响

插件加载期间，这段文本给每次请求增加约 250 个 token。

#### KV Cache 影响

指引的前缀是稳定的：只有插件加载或卸载时才变化，命令改了也不变。

### al-mcp 的工具与说明

#### 模型看到什么

al-mcp 运行后，模型在 `### MCP server: autolecture-local` 下看到它的说明；在默认的 `toolLoading: eager` 下，每个工具以 `mcp__autolecture-local__<tool>` 出现，详见 [MCP 客户端](../../mcp/mcp-client/README.zh.md#model-experience)。

#### Token 影响

工具集和说明由 al-mcp 决定，大小可能在 DSH 不更新的情况下变化。al-mcp 0.9.4 提供 44 个工具。

#### KV Cache 影响

工具和说明在 al-mcp 启动时出现，在它停止或命令改变时消失；每次变化都可能使从第一个变化 token 起的复用失效。

## 已知限制与延期工作

<a id="known-limitations-and-deferred-work"></a>

- 用这个插件做的片子，AutoLecture Cloud 插件看不到，反过来也一样。
- 每执行一次 `/workpage-local` 就多开一个浏览器标签；画布显示静帧、记录和连线，不能播放视频或声音。
- 作品页是 Host 的 `127.0.0.1` 上的页面，所以浏览器必须运行在 Host 所在的机器上。
- `/workpage-local` 需要默认的 `toolLoading: eager`：设为 `on-demand` 时，它要调用的工具在 Agent 加载之前没有注册。
- 因 Python 报错而启动失败时，区块只显示 al-mcp 没有应答，并让用户在终端里带 `--version` 运行命令来看报错。
- 命令的回答显示为对话里的一行。还没有消息的对话显示的是起始画面，没有这些行，所以 `/workpage-local` 的回答在那里不显示，只能从页面有没有打开看出来。
- 命令的文字只有英文，因为命令结果不做本地化。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者工作上下文——点击展开</summary>

[`tests/plugin.spec.ts`](tests/plugin.spec.ts) 把插件挂在真实的 MCP 管理器上，用一个 stdio MCP 服务器代替 al-mcp：注册的生命周期、区块、从页面保存的命令、`/workpage-local`，以及两个 AutoLecture 插件同时开着时各自的工具名。[`tests/account.spec.ts`](tests/account.spec.ts) 固定了区块在每种服务器状态下显示什么，以及每种启动失败对应的那句话。[`tests/work-page.spec.ts`](tests/work-page.spec.ts) 固定了命令向哪个文件夹要页面、回答什么。[`tests/client.client.spec.tsx`](tests/client.client.spec.tsx) 固定了行页面，以及哪条命令结果会打开浏览器。插件还用临时的 `DSH_HOME`、al-mcp 0.9.4 和一个 ffmpeg 做的片子文件夹手工检查过；没有哪个 spec 会启动 al-mcp 本身。

</details>
