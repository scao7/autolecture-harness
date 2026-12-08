# @autolecture/dsh-client-ui-site

English | [中文](README.zh.md)

autolecture.ai around a hosted AutoLecture Harness. Loaded only by `deploy/autolecture-hosted/cordis.patch.yml`, it puts the website beside the Harness a member opens at `<front>/me/agent/`:

- **Community** and **My works** in the sidebar's panel list, each one of the Harness's own pages, on the frame of its Plugins and Scheduled pages. Community reads the website's works as data (`<site>/community.json`) and plays a film in place; the website's page for a work opens in a new tab. My works reads the member's works from the front door (`/me/works.json`: each work's room and what it cost); a work opens in place (the front door's page for it, in the Harness's colours, under the Harness's own way back); managing them opens in a new tab. The site's address is the `site` setting; the hosted patch sets it from `AL_SITE_URL`.
- The member's own row where the sidebar keeps its account launcher: their picture and name (`/me/who`), and a menu with Settings, their account, and sign-out. Their account (the front door's `/me`: usage, bill, works, profile) opens in place as one of the Harness's own pages, in the Harness's colours; the front door leaves its own top bar, email and sign-out out of it there, and when it goes on to another page a way back returns it to the account. It shadows the DeepSeek account launcher (priority -1), so the corner stays their AutoLecture account when that plugin is on too.
- Nothing under the composer: the chat's turn, step, speed and token pills (`conversation.composer.dock` entries `activity` and `usage`) are shadowed by empty entries at priority -1. They are the machine's readings; what a member spends is on their account.
- **Use in your own agent**, a section of Settings: the MCP address, and how to connect Claude Code, Codex, or Claude on the web or desktop, as the website's home page says it (`<site>/connect.json`), each with a copy button.
- The first message: the website's home page sends `?q=`, which is sent as the first message of a new conversation in the member's workspace.
