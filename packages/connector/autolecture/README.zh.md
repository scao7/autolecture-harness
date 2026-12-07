---
description: "让对话用上托管服务器上的 AutoLecture 工具，用用户自己的 AutoLecture 账号连接，并把片子的作品页显示在对话旁边。"
kind: "package-bundle"
---

# @autolecture/dsh-autolecture

[English](README.md) | 中文

## 概述

AutoLecture Cloud 插件把托管的 AutoLecture MCP 服务器以 `autolecture` 这个名字注册到 Host 共用的 [MCP 管理器](../../mcp/mcp-manager/README.zh.md)。用户在**插件**页面上这个插件的详情页用 AutoLecture 账号连接，工具以 `mcp__autolecture__*` 出现。工具在 AutoLecture 的服务器上运行，片子存在用户在服务器上的文件夹里。`/workpage` 把片子的作品页打开在对话旁边。在这台电脑上、不用账号的 AutoLecture 是另一个插件：[AutoLecture Local](../autolecture-local/README.zh.md)；两个可以同时开。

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

`web` profile 模板列有这个 bundle，所以新建的 Web profile 默认开启它。bundle patch 插入 `autolecture` 这一行。插件需要 `mcpManager` 和 `systemPrompt` 两个服务，Web 与 Desktop 组合都提供。

### 连接账号

在**插件**页面打开 **AutoLecture Cloud**。**AutoLecture 云端账号**区块显示账号的状态，并提供**连接 AutoLecture**；授权在运行 Host 的那台电脑的浏览器里完成。连上以后，区块提供重新授权和退出登录。grant 保存在凭据 key `mcp-client/autolecture` 下，插件关掉再打开后继续使用。

### 打开片子的作品页

在对话里输入 `/workpage` 看你的片子列表，或输入 `/workpage <name>` 看 AutoLecture 服务器上那个文件夹里的片子。页面打开在右侧栏里本插件的作品页标签，就在对话旁边，不会调用模型。命令的回答比一行长时，点一下这一行就能看全。账号还没连接时，回答会说明，并指出在哪个页面连接。

页面是服务器给出的这部片子的只读视图：每张图、每段片子、每条声音和每次剪辑，可以播放。服务器给这个视图一个不用登录就能打开的地址，几小时后失效。失效之前，谁拿到这个地址，谁就能看这个账号的所有片子，所以插件不让它进入对话、Session 和保存下来的标签。命令只回答片名，标签每次绘制时向 Host 要地址。重启后恢复的标签会拿到新地址，对同一部片子再次输入 `/workpage` 也一样。页面提示链接已失效时，对这部片子再输入一次 `/workpage`。服务器还不提供这个视图时，命令会说明，并给出登录后在浏览器里打开的地址。

### 和这台电脑上的 AutoLecture 一起用

[AutoLecture Local](../autolecture-local/README.zh.md)是另一个插件，用户打开之前是关着的。用户和模型会碰到的每个名字，两者都不一样：

| | AutoLecture Cloud | AutoLecture Local |
|---|---|---|
| 服务器名和工具名 | `autolecture`，`mcp__autolecture__*` | `autolecture-local`，`mcp__autolecture-local__*` |
| 命令 | `/workpage` | `/workpage-local` |
| 片子 | 在 AutoLecture 服务器上用户自己的文件夹里 | 这台电脑上的文件夹 |
| 账号 | AutoLecture 账号 | 无 |

用其中一个做的片子，另一个看不到。

### 配置

| 字段 | 默认值 | 含义 |
|---|---|---|
| `url` | `https://mcp.autolecture.ai/mcp` | Streamable HTTP MCP 端点 |
| `toolLoading` | `eager` | `eager` 把所有工具都发给每个 Agent；`on-demand` 先隐藏，Agent 加载后才出现 |

两个字段都写在 profile patch 里，改动时插件会重新挂载。

这个 bundle 还关掉了 dsh-base 把对话发给 DeepSeek 的两条路：`session-log-deepseek`(`enabled: false`)，它会把会话日志附在发往 DeepSeek 官方 API 的请求上;`session-telemetry-otel`(除非 `DSH_TELEMETRY_MODE` 另有设定，否则 `mode: DISABLED`)，它会在提交反馈时上传会话日志。

-----

<a id="understand-the-implementation"></a>
## 理解实现

<details>
<summary>实现内部机制——点击展开</summary>

Host 侧的 [`src/index.ts`](src/index.ts) 用 `ctx.mcpManager.register('autolecture', …)` 注册服务器：Streamable HTTP，带 OAuth，凭据 key 固定为 `mcp-client/autolecture`；并加上系统提示词里的一节。相应的服务在运行时，它还注册插件页面上的区块（即共用的 [MCP 账号](../../mcp/mcp-account/README.zh.md)）、`/workpage` 命令，以及给出作品页地址的路由。插件卸载时全部撤回。

[`src/open-canvas.ts`](src/open-canvas.ts) 通过 `ctx.tools.execute()`、在 MCP 管理器已有的连接上调用服务器的 `open_canvas` 工具。这是一次独立调用，不带 Agent 也不带 `log`，所以不写任何 Session 事件。[`src/cloud-work-page.ts`](src/cloud-work-page.ts) 带 `embed: true` 调用。`pickWorkPage` 只接受配置的服务器自身 origin 上、`/v/` 之下的地址。命令和路由 `GET /api/autolecture/work-page?film=…` 共用这个函数；路由用 `ctx.connection.fetch` 注册在 Connection 的认证范围之内，回答 `{ url }` 或 `{ refused }`，并带 `cache-control: no-store`。

浏览器侧的 [`src/client/index.ts`](src/client/index.ts) 用 `ctx.sidebarRightTabs` 为 `dsh-resource://autolecture-work-page/**` 地址注册标签类型 `autolecture-work-page`，地址里只有片名；标签主体注册在 `sidebar.right.pane.tab`。收到 `command/executed` 时，它用 `ctx.sidebarRight.openResource(…)` 打开成功的 `/workpage` 给出的片子，别的命令一概不跟。[`src/client/WorkPageTab.tsx`](src/client/WorkPageTab.tsx) 用 `sandbox="allow-scripts allow-same-origin"` 和 `referrerPolicy="no-referrer"` 嵌入这个地址，每次导航到这个标签都重新要一次。

</details>

-----

<a id="further-exploration"></a>
## 进一步探索

- [连接器包](../README.zh.md)——这个应用插件所属的分组。
- [AutoLecture Local](../autolecture-local/README.zh.md)——在这台电脑上运行 al-mcp 的插件。
- [MCP 管理器](../../mcp/mcp-manager/README.zh.md)——注册的生命周期、状态和 OAuth 授权。
- [MCP 客户端](../../mcp/mcp-client/README.zh.md)——Streamable HTTP 传输和重连策略。
- [MCP 账号服务](../../mcp/mcp-account/README.zh.md)——账号区块。
- [右侧栏](../../client/ui-sidebar-right/README.zh.md)——作品页标签注册到的标签注册表。
- [工具](../../core/tools/README.zh.md)——`ctx.tools.execute()`，`/workpage` 在回合之外调用它。
- [命令](../../interaction/commands/README.zh.md)——`/workpage` 如何注册和执行。

-----

<a id="model-experience"></a>
## 模型体验

### 称呼与运行位置指引

#### 模型看到什么

插件加载期间，系统提示词在各 MCP 服务器小节之前包含下面这段文本。AutoLecture Local 开没开，它都一样。

##### 指引文本

```markdown
Tools named `mcp__autolecture__*` come from the AutoLecture Cloud plugin and run on the AutoLecture server. In user-facing replies, call it AutoLecture, not MCP. Their files live in the user's folder on that server, and every path given to them is written from the top of that folder, not as a path on this computer. The user sees a film's work page beside the conversation by typing /workpage and the film's folder name, or /workpage alone for the list of their films; suggest that when they want to look at a film. Do not call `mcp__autolecture__open_canvas` with `embed` yourself: the address it gives lets anyone who has it look at the user's films, and it must not go into a message. If no `mcp__autolecture__*` tool appears in your tool list, the user's AutoLecture account is not connected yet; when a task needs these tools, ask the user to connect it on the AutoLecture Cloud plugin page in Plugins.
```

#### Token 影响

插件加载期间，这段文本给每次请求增加约 200 个 token。

#### KV Cache 影响

指引的前缀是稳定的：只有插件加载或卸载时才变化。

### AutoLecture 服务器的工具与说明

#### 模型看到什么

账号连上后，模型在 `### MCP server: autolecture` 下看到服务器的说明；在默认的 `toolLoading: eager` 下，每个工具以 `mcp__autolecture__<tool>` 出现，详见 [MCP 客户端](../../mcp/mcp-client/README.zh.md#model-experience)。

#### Token 影响

工具集和说明由服务器决定，大小可能在 DSH 不更新的情况下变化。

#### KV Cache 影响

工具和说明在服务器连上时出现，在它断开或账号退出登录时消失；每次变化都可能使从第一个变化 token 起的复用失效。

## 已知限制与延期工作

<a id="known-limitations-and-deferred-work"></a>

- 用这个插件做的片子，AutoLecture Local 看不到，反过来也一样。
- 视图只允许 `127.0.0.1` 或 `localhost` 上的页面嵌入，所以浏览器必须用这两个名字之一访问 Host。
- `/workpage` 需要默认的 `toolLoading: eager`：设为 `on-demand` 时，它要调用的工具在 Agent 加载之前没有注册。
- 第一次 `/workpage` 会向服务器要两次：命令要一次，好在没有页面时说清楚；标签再要一次。
- 地址失效后，页面仍显示已经画出的内容；服务器的提示要等页面重新加载才出现。
- 作品页标签在两种外壳里都是 `<iframe>`。服务器的嵌入规则是否接受 Desktop 外壳的页面，没有检查过。
- Agent 自己带 `embed` 调用 `open_canvas` 时，地址会出现在工具的回答和 Session 里。指引文本告诉它不要这样做。
- 命令的回答显示为对话里的一行。还没有消息的对话显示的是起始画面，没有这些行，所以 `/workpage` 的回答在那里不显示，只能从页面有没有打开看出来。
- 命令的文字只有英文，因为命令结果不做本地化。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者工作上下文——点击展开</summary>

[`tests/plugin.spec.ts`](tests/plugin.spec.ts) 把插件挂在真实的 MCP 管理器和一个本机回环的 OAuth MCP 服务器上：注册的生命周期、保存的 grant、账号区块，以及连接前后 `/workpage` 和地址路由各回答什么。[`tests/cloud-work-page.spec.ts`](tests/cloud-work-page.spec.ts) 固定了作品页接受哪个地址，以及命令的文字和标签的地址里只有片名。[`tests/client.client.spec.tsx`](tests/client.client.spec.tsx) 固定了标签，以及哪条命令结果会打开它。视图本身是用这台电脑上的一份服务器前门副本和一个测试会员手工检查的；没有哪个 spec 会访问托管服务器。

</details>
