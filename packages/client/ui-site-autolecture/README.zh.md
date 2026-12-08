# @autolecture/dsh-client-ui-site

[English](README.md) | 中文

网站上托管的 AutoLecture Harness 外面那层 autolecture.ai。只由 `deploy/autolecture-hosted/cordis.patch.yml` 装上，给会员在 `<front>/me/agent/` 打开的 Harness 加上网站：

- 侧栏里的「社区」和「我的作品」，点开在中间一栏显示网站自己的页面（网站在被框住时不显示自己的顶栏）。网站的地址是 `site` 设置，托管补丁从 `AL_SITE_URL` 取。
- 侧栏放账号入口的那一行换成会员自己的：头像和名字（`/me/who`），菜单里是设置、网站上的账号、会员自己的 DeepSeek 账号（原有的 DeepSeek 登录步骤，或者改填 key）、退出登录。它盖住 DeepSeek 账号的入口（priority -1），那个插件也开着时，角落仍是会员的 AutoLecture 账号。
- 第一句话：网站首页带着 `?q=` 过来，在会员的工作区里新开一个对话发出去。
