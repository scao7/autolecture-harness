# AutoLecture Harness（基于 DeepSeek Harness 构建）

[English](README.md) | 中文

> 这是 [scao7/autolecture-harness](https://github.com/scao7/autolecture-harness)，[deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness) 的一个 fork。它基于 DeepSeek Harness 构建，不是 DeepSeek 的官方产品。上游代码仍遵循其 [MIT 许可证](LICENSE)，Copyright (c) 2026 DeepSeek。“DeepSeek Harness”是 DeepSeek 的商标（[品牌指南](BRAND_GUIDELINES.zh.md)）。
>
> 这个分支上 AutoLecture 的改动：Web UI 里的 AutoLecture 图标和名称（`packages/client/ui-brand-autolecture`，替换 `ui-brand-official`）、AutoLecture 的图标与标题，以及 AutoLecture 连接器（`packages/connector/autolecture`）；连接器注册托管的 MCP 服务器 `https://mcp.autolecture.ai/mcp`（Streamable HTTP + OAuth），默认开启；`/workpage` 在对话旁边打开片子的作品页；AutoLecture Local 插件（`packages/connector/autolecture-local`，默认关闭），在这台电脑上运行 `al-mcp`；ChatGPT 插件（`packages/connector/chatgpt`，默认关闭），用 ChatGPT 登录来使用 OpenAI 模型；以及默认使用深色配色。下一节之后是上游的 README。

<a id="use-autolecture-harness"></a>

## 使用 AutoLecture Harness

AutoLecture Harness 是一个 Web 界面：你和 agent 对话，它用 AutoLecture 的工具做视频。它能把一条成片逐镜头拆开，生成图片、片段和配音，把它们剪到一起，再检查结果。

<a id="run-it"></a>

### 运行

现在还没有安装包，所以从这个仓库运行。需要 Git 和 Node.js（`^24.22.3` 或 `>=26.13.1`）。`corepack` 随 Node.js 一起安装，会用这个仓库指定的 pnpm 版本。

```sh
git clone https://github.com/scao7/autolecture-harness.git
cd autolecture-harness
corepack pnpm install
corepack pnpm run build
corepack pnpm dsh web
```

最后一条命令在 `http://127.0.0.1:3080` 启动 Web 界面，并在浏览器里打开；以后只需要运行这一条。下面上游 README 里的 `npx @deepseek-ai/dsh web` 启动的是 DeepSeek 自己的版本，里面没有 AutoLecture 的部分。

<a id="make-a-video"></a>

### 做一条视频

1. **给 agent 一个模型。** 第一次启动时，选**登录**用你的 DeepSeek 账号，或选**添加 API Key**用 DeepSeek 或其他提供商的 key。模型的费用由该提供商记在你自己的账号上。
2. **连接 AutoLecture。** 打开**插件**，进入 **AutoLecture Cloud**，连接你的 AutoLecture 账号；登录页面会在浏览器里打开。之后 AutoLecture 的工具在它的服务器上运行，你的片子保存在你在服务器上的文件夹里。
3. **在对话里提要求**，例如「做一条 30 秒的科普短片，讲潮汐是怎么形成的。」要花钱的工具会先给出它要发送的内容和价格，你同意之后才运行。
4. **看片子。** 输入 `/workpage` 加片子的文件夹名，在对话旁边打开它的作品页；只输入 `/workpage` 则列出你的片子。

<a id="options"></a>

### 可选

- **在这台电脑上运行 AutoLecture。** 在「插件」页打开 **AutoLecture Local**，并在它的页面里填上启动 `al-mcp` 的命令；`al-mcp` 在 PATH 里时用默认值就行。它的工具在这台电脑上运行，片子是这台电脑上的文件夹，不需要 AutoLecture 账号。`/workpage-local` 打开对话所在文件夹的作品页。它可以和 AutoLecture 同时开着，各自保存各自的片子，工具名也不同。`al-mcp` 还没有公开发布。
- **用 ChatGPT 套餐使用 OpenAI 模型。** 在「插件」页打开 **ChatGPT**，并在那里用 ChatGPT 登录。之后模型列表里会出现 OpenAI 为你的账号列出的模型，用量计入该套餐。

---

# DeepSeek Harness

DeepSeek Harness（`dsh`）是由 [DeepSeek AI](https://deepseek.com) 开发的开源 agent harness（智能体框架）。

它构建于**一切皆插件**的架构之上，由 [Cordis](https://github.com/cordiverse/cordis) 驱动，其设计参见论文 [_A Programming Paradigm for Spatiotemporal Composability_](https://arxiv.org/abs/2608.25512)。

文档：[https://deepseek-harness.github.io/deepseek-harness/](https://deepseek-harness.github.io/deepseek-harness/)

## 开发者预览

DeepSeek Harness 处于 _开发者预览_ 阶段，正在快速迭代。**未来将出现破坏兼容性的变更。**

运行本项目前，请阅读[安全说明](SAFETY.zh.md)。

<a id="run"></a>

## 运行

### 通过 `npm` 运行

安装 `Node.js`，然后运行：

```sh
npx @deepseek-ai/dsh web
```

该命令默认会在 `http://127.0.0.1:3080` 启动 Web UI，本机启动时还会用默认浏览器打开页面。通过 SSH 启动时只打印宿主机 URL，因为本地转发地址由 SSH 客户端或编辑器持有。传入 `--no-open` 可仅运行服务器而不打开浏览器。详见 [Web UI 指南](docs/user/guide/index.zh.md)。

<a id="run-from-source"></a>

### 从源码运行

如需从仓库源码运行：

```sh
git clone https://github.com/deepseek-ai/deepseek-harness.git
cd deepseek-harness
pnpm install
pnpm run build
pnpm dsh web
```

`pnpm run build` 会准备仓库产物。`pnpm dsh web` 会直接使用这些已构建产物，不会重新构建。

## 社区与支持

- 通过 [GitHub Discussions](https://github.com/deepseek-ai/deepseek-harness/discussions) 提交反馈或 bug 报告。
- 为你的插件仓库添加 [`dsh-plugin`](https://github.com/topics/dsh-plugin) 话题，便于被发现。
- 欢迎加入 DeepSeek Harness 企微群！扫描下方二维码填写入群问卷，小助手会定期发送入群邀请。

<table>
  <thead>
    <tr>
      <th align="center">入群问卷</th>
      <th align="center">微信公众号</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center"><a href="https://trtgsjkv6r.feishu.cn/share/base/form/shrcnIt5twSVdLGD52KJBckGCgg"><img src="https://cdn.deepseek.com/harness/readme/community-wecom-survey.png" alt="DeepSeek Harness 入群问卷二维码" width="180" height="180"></a></td>
      <td align="center"><img src="https://cdn.deepseek.com/harness/readme/community-wechat-official-account.png" alt="DeepSeek Harness 团队微信公众号二维码" width="180" height="180"></td>
    </tr>
  </tbody>
</table>

## 参与贡献

参见 [CONTRIBUTING.md](CONTRIBUTING.zh.md)。

## 开发

请先阅读[开发指南](docs/development.zh.md)与[架构文档](docs/architecture.zh.md)。

`pnpm run dev:web` 会在一个终端里完成构建、启动，并在源码修改时重建 client bundle；`make help` 列出 Web 与 Desktop 对应的 Make target。完整表格见开发指南的「应用命令」一节。

面向 agent：请遵循 [AGENTS.md](AGENTS.md)。

## 引用

```bibtex
@misc{deepseek-harness2026,
  title={DeepSeek Harness: Everything is a Plugin},
  author={DeepSeek-AI},
  year={2026},
  publisher={GitHub},
  howpublished={\url{https://github.com/deepseek-ai/deepseek-harness}},
}
```

## 许可证

[MIT](LICENSE)

第三方依赖及其许可证见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
