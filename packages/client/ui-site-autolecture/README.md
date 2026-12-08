# @autolecture/dsh-client-ui-site

English | [中文](README.zh.md)

autolecture.ai around a hosted AutoLecture Harness. Loaded only by `deploy/autolecture-hosted/cordis.patch.yml`, it puts the website beside the Harness a member opens at `<front>/me/agent/`:

- **Community** and **My works** in the sidebar's panel list, each shown in the main column as the website's own page (the website drops its top bar when it is framed). The site's address is the `site` setting; the hosted patch sets it from `AL_SITE_URL`.
- The member's own row where the sidebar keeps its account launcher: their picture and name (`/me/who`), and a menu with Settings, their account on the website, their own DeepSeek account (the stock DeepSeek sign-in step, or a key instead), and sign-out. It shadows the DeepSeek account launcher (priority -1), so the corner stays their AutoLecture account when that plugin is on too.
- The first message: the website's home page sends `?q=`, which is sent as the first message of a new conversation in the member's workspace.
