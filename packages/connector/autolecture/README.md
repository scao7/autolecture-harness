---
description: "Give conversations AutoLecture's tools from the hosted server or from al-mcp on this computer, and show a film's work page beside the conversation."
kind: "package-bundle"
---

# @autolecture/dsh-autolecture

English | [中文](README.zh.md)

## Summary

The AutoLecture plugin registers one MCP server named `autolecture` with the Host's shared [MCP manager](../../mcp/mcp-manager/README.md), from one of two places. `cloud` mode, the default, uses the hosted AutoLecture server, which the user connects with an AutoLecture account. `local` mode starts al-mcp on this computer as a stdio server, with no sign-in. Tools are `mcp__autolecture__*` in both, and only one mode runs. The plugin's page on the **Plugins** page shows the mode and, in `local` mode, whether al-mcp started and how many tools it gives. `/workpage` opens a film's work page beside the conversation.

## Table of Contents

- [Use this package](#use-this-package)
- [Understand the implementation](#understand-the-implementation)
- [Further Exploration](#further-exploration)
- [Model Experience](#model-experience)
- [Known Limitations and Deferred Work](#known-limitations-and-deferred-work)
- [Dev Note](#dev-note)

-----

<a id="use-this-package"></a>
## Use this package

### Install into a profile

The `web` profile template lists this bundle, so a new Web profile has it on. The bundle patch inserts the `autolecture` row and turns on the right Sidebar's [Browser](../../client/ui-sidebar-browser/README.md), which Web profiles otherwise leave off. The plugin requires the `mcpManager` and `systemPrompt` services, which the Web and Desktop compositions provide.

### Choose where AutoLecture runs

Open the plugin's page on the **Plugins** page, then open **AutoLecture** under **Components**. **Where AutoLecture runs** offers **Cloud** and **This computer**; **Command that starts al-mcp** is the program used on this computer. **Save** applies both at once: the plugin withdraws the server of the old mode and registers the other one, without a Host restart.

| Mode | Server | Files | Account |
|---|---|---|---|
| `cloud` | Streamable HTTP, `https://mcp.autolecture.ai/mcp` | In the user's folder on the AutoLecture server | **AutoLecture cloud account** section: connect, reconnect, sign out |
| `local` | stdio child process started by `command` | Folders on this computer, addressed by absolute paths | None |

### Run on this computer

Install al-mcp where the Host runs, and set **Command that starts al-mcp** to its program, for example `~/al-mcp/.venv/bin/al-mcp`. The default `al-mcp` works when the program is on the Host's `PATH`. The child inherits the Host's environment without names that contain `KEY`, `PASSWORD`, `SECRET`, or `TOKEN`, so al-mcp reads its own key file, or the `env` setting supplies a value. The tools al-mcp runs, such as ffmpeg, must be on the same `PATH`.

The **AutoLecture on this computer** section reports the server:

| Section state | Meaning | Action |
|---|---|---|
| Starting al-mcp | The first start is in progress | None |
| Running · N tools | al-mcp answered and gives N tools | **Restart** starts it again |
| Not running | The command is blank, missing, not executable, or did not answer as an MCP server | The section says which and what to change; **Retry** starts it again |

A failed start shows one sentence that names the command, followed by the manager's diagnostic. The manager keeps retrying a failed start with its default backoff; the section keeps showing the reason meanwhile.

### Open a film's work page

Type `/workpage` in a conversation. The page opens in the right Sidebar, beside the conversation, and no model call is made. When the command's answer is longer than its row, click the row to read all of it.

| Mode | `/workpage` | `/workpage <name>` | Opens in |
|---|---|---|---|
| `cloud` | The list of your films | The film in that folder on the AutoLecture server | This plugin's work page tab |
| `local` | The conversation's folder | That folder on this computer | A Browser tab |

In `cloud` mode the page is the server's view of the film, to look at only: every picture, clip, sound, and cut, with playback. The server gives the view an address that opens with no sign-in and ends after some hours. Whoever holds that address can look at every film of the account until it ends, so the plugin keeps it out of the conversation, the Session, and the saved tab. The command answers with the film's name, and the tab asks the Host for the address each time it draws. A tab restored after a restart gets a new address, and so does every repeated `/workpage` for the same film. When a page says its link no longer works, type `/workpage` for that film again. A server that does not offer the view yet makes the command say so and name the signed-in address to open in a browser.

In `local` mode the work page is al-mcp's canvas: a page on `127.0.0.1` that shows every picture, clip, sound, and cut the folder holds. The command leaves a row with the address. When the agent calls `open_canvas` itself and gives the address as a link, that link opens in the same Browser while the [link preference](../../client/ui-chat/README.md) selects **In-App Sidebar**.

### Configure

| Field | Default | Meaning |
|---|---|---|
| `mode` | `cloud` | `cloud` uses the hosted server; `local` starts al-mcp on this computer |
| `command` | `al-mcp` | `local`: the program that starts al-mcp, as a name on `PATH` or a path; `~/` is the user's home |
| `args` | `[]` | `local`: arguments passed to the command |
| `env` | `{}` | `local`: extra environment for al-mcp, such as `AL_WHISPER_MODEL` |
| `url` | `https://mcp.autolecture.ai/mcp` | `cloud`: Streamable HTTP MCP endpoint |
| `toolLoading` | `eager` | `eager` sends every tool to each agent; `on-demand` keeps them hidden until an agent loads them |

`mode` and `command` are served by [Settings](../../settings/settings/README.md) under the `autolecture` entry and change without a restart. The other fields are set in the profile patch and remount the plugin when they change.

-----

<a id="understand-the-implementation"></a>
## Understand the implementation

<details>
<summary>Implementation internals — click to expand</summary>

The Host half, [`src/index.ts`](src/index.ts), holds one effect that registers everything of the mode that is on: the server with `ctx.mcpManager.register('autolecture', …)`, the Plugins page section, the system prompt section, and the `/workpage` command of that mode. A `loader/volatile-update` event disposes that effect and starts it again, one change after another, so the manager unmounts the old server before the other registers under the same name.

In `cloud` mode the section is the shared [MCP account](../../mcp/mcp-account/README.md) with the fixed credential key `mcp-client/autolecture`. In `local` mode [`src/local.ts`](src/local.ts) registers its own account with the [connector account registry](../../client/ui-connector-account/README.md) under the key `@autolecture/dsh-autolecture:local`: it reads the server's status from `ctx.mcpManager.list()`, follows `mcp-manager/status`, and maps a failed start to a sentence by the error the manager reports (`ENOENT`, `EACCES`, or anything else). Its one operation, `restart`, calls `ctx.mcpManager.restart('autolecture')`.

Both modes ask the server's `open_canvas` tool through `ctx.tools.execute()` in [`src/open-canvas.ts`](src/open-canvas.ts), on the connection the MCP manager already holds. The call is standalone, with no Agent and no `log`, so it writes no Session events. In `cloud` mode [`src/cloud-work-page.ts`](src/cloud-work-page.ts) asks with `embed: true`. `pickWorkPage` accepts only an address under `/v/` on the configured server's own origin. The command and the route `GET /api/autolecture/work-page?film=…`, registered with `ctx.connection.fetch` inside Connection's authentication fence, share that function; the route answers `{ url }` or `{ refused }` with `cache-control: no-store`. The browser half registers the tab type `autolecture-work-page` with `ctx.sidebarRightTabs` for `dsh-resource://autolecture-work-page/**` addresses, which carry the film's name, and its body in `sidebar.right.pane.tab`. [`src/client/WorkPageTab.tsx`](src/client/WorkPageTab.tsx) frames the address with `sandbox="allow-scripts allow-same-origin"` and `referrerPolicy="no-referrer"`, and asks again on every navigation to the tab.

In `local` mode [`src/work-page.ts`](src/work-page.ts) asks the running al-mcp for the folder and answers with the address on `127.0.0.1`. al-mcp starts the canvas server detached and reuses a live one. The browser half, [`src/client/index.ts`](src/client/index.ts), registers the row page in `plugins.row.config` under `@autolecture/dsh-autolecture#autolecture` over `ctx.configForms.get('autolecture')`, and on `command/executed` opens what a successful `/workpage` names: the film's tab with `ctx.sidebarRight.openResource(…)` in `cloud` mode, and the address with `ctx.sidebarRight.openTab('browser', …)` in `local` mode, or a new window without the Browser.

</details>

-----

<a id="further-exploration"></a>
## Further Exploration

- [Connector packages](../README.md) — the group this application plugin belongs to.
- [MCP manager](../../mcp/mcp-manager/README.md) — registration lifetime, status, restart, and OAuth authorization.
- [MCP client](../../mcp/mcp-client/README.md) — stdio and Streamable HTTP transports, startup budget, and reconnect policy.
- [MCP account service](../../mcp/mcp-account/README.md) — the cloud account section.
- [Connector account surfaces](../../client/ui-connector-account/README.md) — the section, tag, and buttons both modes show.
- [Right Sidebar](../../client/ui-sidebar-right/README.md) — the tab registry the cloud work page tab registers with.
- [Sidebar Browser](../../client/ui-sidebar-browser/README.md) — the tab that shows the work page of a folder on this computer.
- [Tools](../../core/tools/README.md) — `ctx.tools.execute()`, which `/workpage` calls outside a turn.
- [Commands](../../interaction/commands/README.md) — how `/workpage` is registered and run.

-----

<a id="model-experience"></a>
## Model Experience

### Naming and place guidance

#### What the model sees

While the plugin is loaded, the system prompt contains one of the two texts below before the MCP server sections, by the mode that is on.

##### Guidance text in `cloud` mode

```markdown
Tools named `mcp__autolecture__*` come from the AutoLecture plugin. In user-facing replies, call it AutoLecture, not MCP. AutoLecture runs on the AutoLecture server here: files live in the user's folder on that server, and every path is written from the top of that folder, not as a path on this computer. The user sees a film's work page beside the conversation by typing /workpage and the film's folder name, or /workpage alone for the list of their films; suggest that when they want to look at a film. Do not call `mcp__autolecture__open_canvas` with `embed` yourself: the address it gives lets anyone who has it look at the user's films, and it must not go into a message. If no `mcp__autolecture__*` tool appears in your tool list, AutoLecture is not connected yet; ask the user to connect it on the AutoLecture plugin page in Plugins.
```

##### Guidance text in `local` mode

```markdown
Tools named `mcp__autolecture__*` come from the AutoLecture plugin. In user-facing replies, call it AutoLecture, not MCP. AutoLecture runs on this computer here: its tools read and write files on this computer, so give them absolute paths (or paths that start with ~), and read a picture a tool made from the path it names. `mcp__autolecture__open_canvas` answers with the http://127.0.0.1 address of a film's work page; give that address to the user as a link, which opens beside the conversation. The user can also open it without you by typing /workpage. If no `mcp__autolecture__*` tool appears in your tool list, AutoLecture did not start on this computer; ask the user to look at the AutoLecture plugin page in Plugins.
```

#### Token effect

The `cloud` text adds about 190 tokens and the `local` text about 160 tokens to every request while the plugin is loaded.

#### KV Cache effect

The guidance is prefix-stable within a mode: it changes only when the plugin loads or unloads, or when the mode changes.

### AutoLecture server tools and instructions

#### What the model sees

Once the server is connected, the model sees its instructions under `### MCP server: autolecture` and, with the default `toolLoading: eager`, every tool as `mcp__autolecture__<tool>`, as the [MCP client](../../mcp/mcp-client/README.md#model-experience) documents. The two modes serve different tool sets: the hosted server and al-mcp each define their own.

#### Token effect

The server defines the tool set and instructions, and their size can change without a DSH update. al-mcp 0.9.3 gives 44 tools.

#### KV Cache effect

The tools and instructions appear when the server connects and disappear when it stops, the account signs out, or the mode changes; each change can invalidate reuse from the first changed token.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- Only one mode runs at a time. Films made in one mode are not visible in the other.
- In `local` mode each `/workpage` opens another Browser tab, and the canvas shows stills, records, and links with no video or audio playback.
- In `local` mode the work page is a page on `127.0.0.1` of the Host, so the browser must run on the Host machine. The cloud view may be framed only by a page on `127.0.0.1` or `localhost`, so the browser must reach the Host under one of those names.
- `/workpage` needs `toolLoading: eager`, the default: with `on-demand` the tool it calls is not registered until an agent loads it.
- A first `/workpage` in `cloud` mode asks the server twice: once by the command, to say plainly when there is no page, and once by the tab.
- A cloud page whose address ended keeps what it had drawn; the server's notice shows only when the page loads again.
- The cloud work page tab is an `<iframe>` in both shells. Whether the server's framing rule admits the Desktop shell's page is not checked.
- If an agent calls `open_canvas` with `embed` itself, the address is in the tool's answer and in the Session. The guidance tells it not to.
- A start that fails with a Python error shows only that al-mcp did not answer; the section tells the user to run the command with `--version` in a terminal to see the error.
- The cloud grant stays in the credentials store while `local` mode is on, and is used again after switching back.
- The command's text is English only, because command results are not localized.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers — click to expand</summary>

[`tests/local.spec.ts`](tests/local.spec.ts) pins what the section shows for each server status and the sentence for each start failure. [`tests/cloud-work-page.spec.ts`](tests/cloud-work-page.spec.ts) pins which address the cloud work page accepts and that the command's text and the tab's address carry only the film's name. Both modes, the mode switch, `/workpage`, and the work pages were checked by hand against a scratch `DSH_HOME`: `local` with a film folder made with ffmpeg, and `cloud` with a copy of the server's front door on this computer and a test member. No spec starts al-mcp or a server.

</details>
