# @autolecture/dsh-client-ui-site

[English](README.md) | 中文

网站上托管的 AutoLecture Harness 外面那层 autolecture.ai。只由 `deploy/autolecture-hosted/cordis.patch.yml` 装上，给会员在 `<front>/me/agent/`（或同一网站上它自己的地址）打开的 Harness 加上网站：

- 侧栏里的「社区」和「我的作品」，各是 Harness 自己的一页，用它「插件」「定时任务」页的版式。社区从网站读作品数据（`<site>/community.json`），片子就地播放；网站上这部作品的页面在新标签页打开。我的作品从前门读会员的作品（`/me/works.json`：每部占的空间和花费）；作品就在这一页打开（前门的作品页，换成 Harness 的配色，用 Harness 自己的返回）；管理作品在新标签页打开。网站的地址是 `site` 设置，托管补丁从 `AL_SITE_URL` 取。操作台有自己的地址时，`front` 设置（从 `AL_FRONT_URL` 取）指向前门：作品、账号那一行和下面的我的账号都带着会员的 cookie 从那里读；前门的页面放在框里时，靠消息换成 Harness 的配色、说出自己在哪一页（前门的 `framed.js`）。
- 侧栏放账号入口的那一行换成会员自己的：头像和名字（`/me/who`），菜单里是设置、我的账号、退出登录。我的账号（前门的 `/me`：用量、账单、作品、资料）就在 Harness 里打开，是它自己的一页，换成 Harness 的配色；前门在这里不带自己的顶栏、邮箱和退出登录，翻到别的页时有返回，回到账号。在 ui-conversation 的 `imagesOnly` 下 composer 不附上的文件（图片以外的），会让账号就地打开到作品页签的上传处（`/me?tab=works#upload`），会员在那里写作品名、把文件传进去：agent 的工具只读作品。它盖住 DeepSeek 账号的入口（priority -1），那个插件也开着时，角落仍是会员的 AutoLecture 账号。
- 输入框下面不放东西：对话的轮数、步数、速度和 token 小标签（`conversation.composer.dock` 的 `activity` 和 `usage` 两项）被 priority -1 的空条目盖住。那是机器的读数；会员花了多少在他的账号页上。
- 对话顶栏没有右侧栏按钮：ui-sidebar-right 的展开按钮（`conversation.session.header.corner`）被 priority -1 的空条目盖住。托管的操作台没有文件、终端和浏览器，它打开的只是一个空的开始页。
- 设置里的「接入你的 agent」一节：MCP 地址，和怎么接 Claude Code、Codex、Claude 网页 / 桌面，照网站首页的说法（`<site>/connect.json`），每样都能一键复制。
- 外面不送话进来：会员打开操作台，在里面开口。操作台地址上带的 `?q=` 不会发出去。
