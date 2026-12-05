---
description: "Give conversations AutoLecture's tools from al-mcp on this computer, with no account, and show the work page of a film's folder beside the conversation."
kind: "package-bundle"
---

# @autolecture/dsh-autolecture-local

English | [中文](README.zh.md)

## Summary

The AutoLecture (this computer) plugin starts al-mcp on the computer that runs the Host and registers it as the stdio MCP server `autolecture-local` with the Host's shared [MCP manager](../../mcp/mcp-manager/README.md). There is no sign-in: the tools appear as `mcp__autolecture-local__*`, and a film is a folder on this computer. The plugin's page on the **Plugins** page shows whether al-mcp started and how many tools it gives, and holds the command that starts it. `/workpage-local` opens the work page of a film's folder beside the conversation. The hosted AutoLecture server is a plugin of its own, [AutoLecture](../autolecture/README.md); both can be on at once.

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

### Turn it on

The bundle is an optional one of the product: the **Plugins** page lists **AutoLecture (this computer)** switched off, and its switch turns it on. The bundle patch inserts the `autolecture-local` row and turns on the right Sidebar's [Browser](../../client/ui-sidebar-browser/README.md), which Web profiles otherwise leave off. The plugin requires the `mcpManager` and `systemPrompt` services, which the Web and Desktop compositions provide.

### Set the command that starts al-mcp

Install al-mcp where the Host runs. The default command, `al-mcp`, works when the program is on the Host's `PATH`. Otherwise open the plugin's page on the **Plugins** page, open **AutoLecture (this computer)** under **Components**, and set **Command that starts al-mcp** to the program, for example `~/al-mcp/.venv/bin/al-mcp`. **Save** withdraws the old server and starts the new command, without a Host restart.

The child inherits the Host's environment without names that contain `KEY`, `PASSWORD`, `SECRET`, or `TOKEN`, so al-mcp reads its own key file, or the `env` setting supplies a value. The tools al-mcp runs, such as ffmpeg, must be on the same `PATH`.

The **AutoLecture on this computer** section reports the server:

| Section state | Meaning | Action |
|---|---|---|
| Starting al-mcp | The first start is in progress | None |
| Running · N tools | al-mcp answered and gives N tools | **Restart** starts it again |
| Not running | The command is blank, missing, not executable, or did not answer as an MCP server | The section says which and what to change; **Retry** starts it again |

A failed start shows one sentence that names the command, followed by the manager's diagnostic. The manager keeps retrying a failed start with its default backoff; the section keeps showing the reason meanwhile.

### Open a film's work page

Type `/workpage-local` in a conversation for the conversation's folder, or `/workpage-local <folder>` for another folder on this computer; `~/` is the user's home. The page opens in a Browser tab in the right Sidebar, beside the conversation, and no model call is made. The work page is al-mcp's canvas: a page on `127.0.0.1` that shows every picture, clip, sound, and cut the folder holds. The command leaves a row with the address. When the agent calls `open_canvas` itself and gives the address as a link, that link opens in the same Browser while the [link preference](../../client/ui-chat/README.md) selects **In-App Sidebar**.

### Use it beside AutoLecture

[AutoLecture](../autolecture/README.md) is the plugin of the hosted server, which the user connects with an AutoLecture account. The two differ in every name the user or the model meets:

| | AutoLecture (this computer) | AutoLecture |
|---|---|---|
| Server and tool names | `autolecture-local`, `mcp__autolecture-local__*` | `autolecture`, `mcp__autolecture__*` |
| Command | `/workpage-local` | `/workpage` |
| Films | Folders on this computer | In the user's folder on the AutoLecture server |
| Account | None | AutoLecture account |

A film made with one is not visible to the other. With both on, the model is told to start new work on this computer unless the user asks for the cloud.

### Configure

| Field | Default | Meaning |
|---|---|---|
| `command` | `al-mcp` | The program that starts al-mcp, as a name on `PATH` or a path; `~/` is the user's home |
| `args` | `[]` | Arguments passed to the command |
| `env` | `{}` | Extra environment for al-mcp, such as `AL_WHISPER_MODEL` |
| `toolLoading` | `eager` | `eager` sends every tool to each agent; `on-demand` keeps them hidden until an agent loads them |

`command` is served by [Settings](../../settings/settings/README.md) under the `autolecture-local` entry and changes without a restart. The other fields are set in the profile patch and remount the plugin when they change.

-----

<a id="understand-the-implementation"></a>
## Understand the implementation

<details>
<summary>Implementation internals — click to expand</summary>

The Host half, [`src/index.ts`](src/index.ts), adds one system prompt section and holds one effect that registers everything that depends on the command: the server with `ctx.mcpManager.register('autolecture-local', …)`, the Plugins page section, and the `/workpage-local` command. A `loader/volatile-update` event disposes that effect and starts it again, one change after another. A blank command registers no server.

[`src/account.ts`](src/account.ts) registers the section with the [connector account registry](../../client/ui-connector-account/README.md) under the package's name: it reads the server's status from `ctx.mcpManager.list()`, follows `mcp-manager/status`, and maps a failed start to a sentence by the error the manager reports (`ENOENT`, `EACCES`, or anything else). Its one operation, `restart`, calls `ctx.mcpManager.restart('autolecture-local')`.

[`src/open-canvas.ts`](src/open-canvas.ts) asks al-mcp's `open_canvas` tool through `ctx.tools.execute()`, on the connection the MCP manager already holds. The call is standalone, with no Agent and no `log`, so it writes no Session events; the file is a deliberate twin of the one in the AutoLecture plugin, because a plugin does not import another plugin's code. [`src/work-page.ts`](src/work-page.ts) resolves the folder and answers with the address on `127.0.0.1`. al-mcp starts the canvas server detached and reuses a live one.

The browser half, [`src/client/index.ts`](src/client/index.ts), registers the row page in `plugins.row.config` under `@autolecture/dsh-autolecture-local#autolecture-local` over `ctx.configForms.get('autolecture-local')`. On `command/executed` it opens the address a successful `/workpage-local` names with `ctx.sidebarRight.openTab('browser', …)`, or in a new window without the Browser, and follows no other command.

</details>

-----

<a id="further-exploration"></a>
## Further Exploration

- [Connector packages](../README.md) — the group this application plugin belongs to.
- [AutoLecture](../autolecture/README.md) — the plugin of the hosted AutoLecture server.
- [MCP manager](../../mcp/mcp-manager/README.md) — registration lifetime, status, and restart.
- [MCP client](../../mcp/mcp-client/README.md) — the stdio transport, startup budget, and reconnect policy.
- [Connector account surfaces](../../client/ui-connector-account/README.md) — the section, tag, and buttons the plugin's page shows.
- [Sidebar Browser](../../client/ui-sidebar-browser/README.md) — the tab that shows the work page.
- [Settings](../../settings/settings/README.md) — how the row page's `command` is served and saved.
- [Tools](../../core/tools/README.md) — `ctx.tools.execute()`, which `/workpage-local` calls outside a turn.
- [Commands](../../interaction/commands/README.md) — how `/workpage-local` is registered and run.

-----

<a id="model-experience"></a>
## Model Experience

### Naming and place guidance

#### What the model sees

While the plugin is loaded, the system prompt contains the text below before the MCP server sections, after the AutoLecture plugin's text when that plugin is on. Its last two sentences apply only while both plugins give tools.

##### Guidance text

```markdown
Tools named `mcp__autolecture-local__*` come from the AutoLecture (this computer) plugin, which runs al-mcp on this computer. In user-facing replies, call it AutoLecture on this computer, not MCP. These tools read and write files on this computer, so give them absolute paths (or paths that start with ~), and read a picture a tool made from the path it names. `mcp__autolecture-local__open_canvas` answers with the http://127.0.0.1 address of a film's work page; give that address to the user as a link, which opens beside the conversation. The user can also open it without you by typing /workpage-local. If no `mcp__autolecture-local__*` tool appears in your tool list, al-mcp did not start on this computer; ask the user to look at the AutoLecture (this computer) plugin page in Plugins. When `mcp__autolecture__*` tools are also in your tool list, the two keep separate files: a film lives either in a folder on this computer or in the user's folder on the AutoLecture server, and the tools of one cannot read the files of the other. Start new work on this computer unless the user asks for the cloud.
```

#### Token effect

The text adds about 250 tokens to every request while the plugin is loaded.

#### KV Cache effect

The guidance is prefix-stable: it changes only when the plugin loads or unloads, and not when the command changes.

### al-mcp tools and instructions

#### What the model sees

Once al-mcp runs, the model sees its instructions under `### MCP server: autolecture-local` and, with the default `toolLoading: eager`, every tool as `mcp__autolecture-local__<tool>`, as the [MCP client](../../mcp/mcp-client/README.md#model-experience) documents.

#### Token effect

al-mcp defines the tool set and instructions, and their size can change without a DSH update. al-mcp 0.9.4 gives 44 tools.

#### KV Cache effect

The tools and instructions appear when al-mcp starts and disappear when it stops or the command changes; each change can invalidate reuse from the first changed token.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- A film made with this plugin is not visible to the AutoLecture plugin, and the other way round.
- Each `/workpage-local` opens another Browser tab, and the canvas shows stills, records, and links with no video or audio playback.
- The work page is a page on `127.0.0.1` of the Host, so the browser must run on the Host machine.
- `/workpage-local` needs `toolLoading: eager`, the default: with `on-demand` the tool it calls is not registered until an agent loads it.
- A start that fails with a Python error shows only that al-mcp did not answer; the section tells the user to run the command with `--version` in a terminal to see the error.
- A command's answer shows as a row of the conversation. A conversation with no message yet shows the start screen and no rows, so there the answer of `/workpage-local` is not shown, and a page that opens is the only sign.
- The command's text is English only, because command results are not localized.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers — click to expand</summary>

[`tests/plugin.spec.ts`](tests/plugin.spec.ts) mounts the plugin on a real MCP manager with a stdio MCP server standing in for al-mcp: registration lifetime, the section, a command saved from the page, `/workpage-local`, and both AutoLecture plugins on at once with their tool names side by side. [`tests/account.spec.ts`](tests/account.spec.ts) pins what the section shows for each server status and the sentence for each start failure. [`tests/work-page.spec.ts`](tests/work-page.spec.ts) pins which folder the command asks for and what it answers. [`tests/client.client.spec.tsx`](tests/client.client.spec.tsx) pins the row page and which command result opens the Browser. The plugin was also checked by hand against a scratch `DSH_HOME` with al-mcp 0.9.4 and a film folder made with ffmpeg; no spec starts al-mcp itself.

</details>
