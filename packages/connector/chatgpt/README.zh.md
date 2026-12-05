---
description: "在插件页面上通过 pi-ai 适配器的 OpenAI 登录流程完成 Sign in with ChatGPT，并在这次登录保存期间以登录账号的模型提供 `openai` provider 路由。"
kind: "package-bundle"
---

# @autolecture/dsh-chatgpt

[English](README.md) | 中文

## 概述

ChatGPT 插件让用户在对话中通过自己的 ChatGPT 套餐使用 OpenAI 模型。在**插件**页面开启它，在它的详情页点击 **Sign in with ChatGPT**，然后在 Host 所在机器的浏览器中、在 OpenAI 的页面上完成登录。保存着这次登录期间，模型选择器在 **OpenAI (ChatGPT)** 分组下列出该账号可用的 OpenAI 模型，用量计入该套餐；退出登录会删除这次登录，这些模型随之移除。登录流程、已保存的登录和请求鉴权都由 [pi-ai 适配器](../../llm/llm-pi-ai/README.zh.md)负责。安装包随附本插件，默认关闭。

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

### 开启

本包是安装包的一个[可选 bundle](../../util/official-bundles/README.zh.md)：Web 侧栏的**插件**页面列出处于关闭状态的 **ChatGPT**。开启后，bundle 被加入 profile，它的 patch 在 profile 其他层之后插入 `chatgpt` 行。插件需要 `authorization`、`connectorAccounts`、`credentials` 和 `piAiProviders` 服务：[base bundle](../../bundle/base/README.zh.md) 提供授权接缝、凭据存储和 pi-ai 适配器，[`dsh-web-app`](../../bundle/web-app/README.zh.md) 补上连接器账号注册表。

### 登录与退出登录

在列表中开启插件而尚未保存 ChatGPT 登录时，页面提示 **Sign in with ChatGPT**，点击后打开插件详情页并发起登录。详情页显示 **ChatGPT 账号**区块，标题旁的标签显示未登录、登录中、已登录或暂时不可用。

| 区块状态 | 操作 |
|---|---|
| 未登录 | **Sign in with ChatGPT** 发起一次登录。区块说明用量计入 ChatGPT 套餐，以及登录时会向 OpenAI 发送本安装的一个标识符 |
| 等待你在浏览器中登录 | 发起登录的浏览器打开一次 OpenAI 登录页面；**打开登录页面**再次打开，**取消**结束这次登录 |
| 正在登录 | **取消**结束这次登录 |
| 已登录 | **退出登录**确认后删除已保存的登录 |
| 暂时无法检查登录状态 | 无；重新打开页面会再次读取存储 |

OpenAI 把浏览器带回 Host 上的 `http://127.0.0.1:1455`，因此登录必须在 Host 所在机器的浏览器中完成。离开页面不会取消登录，登录由 Host 持有。登录页面把本安装称为 `AutoLecture Harness`，并带有一个安装标识符，详见[适配器的说明](../../llm/llm-pi-ai/README.zh.md#use-this-package)。

如果另一个程序占用了 1455 端口（例如 Codex CLI 中尚未结束的登录），登录无法开始，区块会说明这一点，并请用户先完成或取消那次登录。其他失败显示**登录未完成，请重试。**，并附上流程给出的一行诊断信息。

退出登录只删除 ChatGPT 登录：保存在同一条记录里的 API key 不受影响，`llm-pi-ai-installation/openai` 中的安装标识符也保留。它不会结束 OpenAI 一侧的会话。

### 使用 OpenAI 模型

保存着 ChatGPT 登录期间，模型选择器在 **OpenAI (ChatGPT)** 分组下列出 OpenAI 为登录账号列出的模型，对这些模型的请求用这次登录鉴权。用户登录时，以及适配器每次存入刷新后的令牌时，插件用这次登录自己的令牌向 OpenAI 询问这份列表，并把最新的回答保存在凭据存储中，供令牌已过期的启动使用。比适配器已安装目录更新的模型同样会列出，其上下文窗口、输入类型和推理强度取自这份列表。登录被删除时（无论在这里还是在别处）、账号没有列出任何模型时，以及插件被关闭时，路由随之消失。

一个路由 key 只对应一份配置，因此用户登录期间，插件的路由会取代用户在**模型**页添加的 `openai` 提供商：该提供商不会被使用，它的卡片也不显示。登录不再存在后，它连同卡片一起恢复。已登录时区块会说明这一点。

### 关闭

关闭插件会撤下区块和路由，并取消正在进行的登录。已保存的登录留在凭据存储中，因此再次开启插件会复用它。要删除它，请在插件开启期间退出登录，或按[本地凭据提供方](../../credentials/credentials-local/README.zh.md)的说明，从 `$DSH_HOME/.credentials.yaml` 中删除 `llm-pi-ai/openai` 和 `chatgpt/models` 两条记录。

-----

<a id="understand-the-implementation"></a>
## 理解实现

<details>
<summary>实现内部机制——点击展开</summary>

[`cordis.patch.yml`](cordis.patch.yml) 插入一行 id 为 `chatgpt` 的条目，指向本包，因此本包既是 bundle，也是其唯一的一行。[`src/index.ts`](src/index.ts) 进行三项注册，都是插件 fiber 的 effect。

- **已保存的登录。** `ChatGptAccount` 在插件加载时，以及该记录每次触发 `credentials/record-updated` 事件之后，读取 `credentials.describeRecord('llm-pi-ai/openai')`。`grant` 记录是 ChatGPT 登录；`api-key` 记录或没有记录都不是。
- **账号。** `ctx.connectorAccounts.register` 以 key `@autolecture/dsh-chatgpt` 把账号放到 bundle 详情页上，操作为 `connect` 和 `sign-out`。`connect` 立即返回操作标识，并在其后运行 `ctx.authorization.begin({ key: 'llm-pi-ai/openai', method: 'oauth' })`：带 URL 的通知成为操作的 `authorizationUrl`，由[账号界面](../../client/ui-connector-account/README.zh.md)在发起操作的浏览器中打开，其后的通知把区块切换到正在登录。`cancel` 中止这次尝试的 signal。`sign-out` 在记录为 grant 时删除它。
- **账号的模型。** [`src/models.ts`](src/models.ts) 中的 `AccountModels` 在登录记录每次变化后读取它。令牌尚未过期、且还没有用它询问过时，它带着这个令牌发送 `GET https://api.openai.com/v1/models`，按服务器的顺序保留 `visibility` 为 `list` 的条目，并以回答自身的字段把它们存入 `chatgpt/models` 记录。请求失败时保留已知的列表，下次查看区块时重试。登录不在了，这条记录随之删除。
- **路由。** 账号读到已保存的登录、并且知道该账号的模型期间，`ctx.piAiProviders.register('openai', { displayName: 'OpenAI (ChatGPT)', models })` 持有路由，列表变化时由注册的 `replace` 跟进；返回的 disposer 撤下它。`models` 列表取代适配器已安装的 `openai` 目录，那份目录包含 API key 能调用的每一个模型。这份配置不指定 key，因此适配器用已保存的登录鉴权。这一行在组合后的条目列表中位于适配器的行之后，所以它会取代字典中的 `openai` 条目，详见适配器的[路由规则](../../llm/llm-pi-ai/README.zh.md#add-a-route-from-another-composition-layer)。

流程会提一个问题：它希望在本地回调没有到达时由用户粘贴最终的重定向 URL，并让这个回答与回调竞速。账号注册表没有地方提出这个问题，因此插件让它保持未回答，也不拒绝它，因为被拒绝的问题会让这次尝试以取消告终。这个待定的回答只在流程撤回问题或尝试被取消时 reject，流程也正是在这时关闭回调端口。

在启动流程之前，`connect` 会绑定并释放 `127.0.0.1:1455`。端口已被占用时得到类型化的失败 `port-busy`，区块用用户的语言解释它；流程自己针对同一情况给出的消息是英文句子，插件不解析它。

| 文件 | 职责 |
|---|---|
| [`src/index.ts`](src/index.ts) | 插件：账号注册与 `openai` 路由 |
| [`src/account.ts`](src/account.ts) | 账号来源、登录与退出登录，以及区块的显示 |
| [`src/models.ts`](src/models.ts) | 登录账号的模型列表：向 OpenAI 的请求与保存的记录 |
| [`src/locales.ts`](src/locales.ts) | 区块的八种语言文案 |

</details>

-----

<a id="further-exploration"></a>
## 进一步探索

- [Connector 包](../README.zh.md)——这个插件所在的分组。
- [pi-ai 适配器](../../llm/llm-pi-ai/README.zh.md)——OpenAI 登录流程、已保存的登录、provider 路由与模型目录。
- [授权接缝](../../credentials/authorization/README.zh.md)——尝试、通知、提问与取消。
- [凭据](../../credentials/credentials/README.zh.md)——记录、记录的种类与变更事件。
- [连接器账号界面](../../client/ui-connector-account/README.zh.md)——账号注册后显示的区块、标签、引导与提示。
- [插件页面](../../client/ui-plugin-manager/README.zh.md#use-this-package)——这些界面所在的 bundle 详情页。

-----

<a id="model-experience"></a>
## 模型体验

无，因为插件不增加任何模型输入。它改变的是用户可以选择哪些模型；被选中的模型收到的内容见 [pi-ai 适配器](../../llm/llm-pi-ai/README.zh.md#model-experience)。

#### KV Cache 影响

无；登录或退出登录不改变任何模型可见的文字。

## 已知限制与延期工作

<a id="known-limitations-and-deferred-work"></a>

- 登录和模型列表请求各自对 OpenAI 手动实际运行过一次；用这次登录鉴权的模型请求还没有在这里验证过。单测中的登录流程和 OpenAI 的目录都由替身充当。
- 只有令牌尚未过期时才询问列表，插件自己不刷新令牌。令牌已过期的启动沿用保存的列表，直到适配器为第一次请求刷新令牌；从未取到过列表的登录不提供任何模型，要退出后重新登录。适配器没有对应档位的推理强度（例如 `ultra`）不会提供。
- 无法粘贴重定向 URL，因此登录只能通过 `http://127.0.0.1:1455` 上的回调完成：浏览器必须运行在 Host 所在机器上，从另一台机器访问的 Web Host 无法完成登录。
- 登录没有时间限制。停在等待状态的登录会一直占用 1455 端口，直到它被取消、插件被关闭或 Host 退出；在此期间这台机器上的 Codex CLI 无法登录。
- 用户登录期间，他们在模型页添加的 `openai` 提供商被取代，而不是与 ChatGPT 路由并列提供。
- 登录会覆盖适配器自己的登录流程保存在 `llm-pi-ai/openai` 的 OpenAI API key，因为一条记录只能保存其中之一。在模型页输入的 key 保存在它自己的凭据引用下，不受影响。
- 区块不提供换一个账号重新登录的入口；请先退出登录。
- ChatGPT 账号区块只在插件开启时存在。关闭插件后如需退出登录，请先重新开启插件，或删除该记录。
- 插件需要连接器账号注册表，因此不含 `dsh-web-app` 的 profile 不会使用已保存的登录。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者工作上下文——点击展开</summary>

单测让账号运行在真实的凭据存储和授权接缝之上，OpenAI 流程由替身充当：它报告登录页面、提出问题，并在测试送达回调时提交一次登录。另一个文件把插件与真实的账号注册表和 pi-ai 适配器一起加载，检查区块的条目，以及保存着登录期间 `openai` 路由恰好提供账号列表中的模型。第三个文件覆盖列表本身：读取 OpenAI 的回答、保存的记录，以及每个令牌只询问一次。OpenAI 的目录由 `fetch` 的替身充当；没有任何单测会联系 OpenAI。

本包属于 AutoLecture 产品分支，不属于上游 DSH。与该分支其他 `@autolecture/*` 包一样，它在 `tsconfig.base.json` 中没有路径映射，因此运行中的 Host 加载的是 `lib/index.js`：修改源码后需要重新编译并打包本包。

</details>
