---
description: "侧栏里的 AutoLecture 图标和名称，以及首页上的 AutoLecture 图标。"
kind: "package-reference"
---

# @autolecture/dsh-client-ui-brand

[English](README.md) | 中文

## 概述

这个包给 Web UI 换上 AutoLecture 的样子：侧栏里的 AutoLecture 图标和名称「AutoLecture Harness」，以及空白首页上的同一个图标。这个 fork 的 Web 组合加载它来代替 [`ui-brand-official`](../ui-brand-official/README.zh.md)。它只画图和一行文字，只有一个设置（名称），也不增加模型请求。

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

[`packages/bundle/web-app/cordis.patch.yml`](../../bundle/web-app/cordis.patch.yml) 里的 Web 组合挂载了这个插件，所以这个 fork 的构建不用打开任何设置就显示 AutoLecture 图标。

### 名称

侧栏图标旁边的名称取自 [`dsh-client-locale`](../locale/README.zh.md) 里共用的 `common` 词典的 `brand.localBuild` 条目。只要没有设置 `DSH_CLIENT_TITLE`，应用框架也用这个条目作浏览器窗口标题，所以两处在每种语言里说的都一样。有自己名字的部署设置插件的 `name`（Config 里的 volatile 字段，默认不设）：侧栏在每种语言里都显示它，改了立刻跟上。窗口标题仍取自词典条目。

### 替换品牌

要用别的形象的构建不加载这个包，改为组合一个占用同样 slot 的包。占用 slot 是唯一的途径；图标本身不可配置。

-----

<a id="understand-the-implementation"></a>
## 理解实现

<details>
<summary>实现内部机制——点击展开</summary>

[`src/client/index.ts`](src/client/index.ts) 把 `AutoLectureMark` 注册到 `sidebar.brand.mark` 和 `conversation.hero.brand.mark`，把 `AutoLectureName` 连同 `common` 词典注册到 `sidebar.brand.name`。侧栏的两个占用者在嵌套的 `ctx.slots.inject()` 调用里作为一组安装，所以只要侧栏声明了 slot，它们就一起出现、一起撤下。[`src/client/Brand.tsx`](src/client/Brand.tsx) 按 slot 要求的尺寸用内联 SVG 画图标，名称取自词典。

</details>

-----

<a id="further-exploration"></a>
## 进一步探索

- [ui-sidebar](../ui-sidebar/README.zh.md)——声明 `sidebar.brand.mark` 和 `sidebar.brand.name`，并渲染它们的回退内容。
- [ui-conversation](../ui-conversation/README.zh.md)——在首页声明 `conversation.hero.brand.mark`。
- [ui-brand-official](../ui-brand-official/README.zh.md)——本包所代替的上游品牌包。

-----

<a id="model-experience"></a>
## 模型体验

无，本包只提供浏览器里的呈现；这里没有任何内容进入模型请求。

#### KV Cache 影响

无；本包既不组装也不发送对模型服务的请求。

## 已知限制与延期工作

<a id="known-limitations-and-deferred-work"></a>

- **只有一组占用者**——别的样子应放在另一个占用同样 slot 的包里。
- **没有首页动画**——上游包里点击触发的鲸鱼没有带过来；首页只显示图标。
- **应用加载之前的页面标题和安装后的应用名称在别处设置**——由 `apps/web` 在构建时设置，不经过 slot。

<a id="dev-note"></a>
### 开发备注

<details>
<summary>维护者工作上下文——点击展开</summary>

无。

</details>
