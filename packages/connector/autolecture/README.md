---
description: "Give conversations AutoLecture's tools from the hosted server or from al-mcp on this computer, and show a film's work page beside the conversation."
kind: "package-bundle"
---

# @autolecture/dsh-autolecture

English | [中文](README.zh.md)

## Summary

The AutoLecture plugin registers one MCP server named `autolecture` with the Host's shared [MCP manager](../../mcp/mcp-manager/README.md), from one of two places. `cloud` mode, the default, uses the hosted AutoLecture server, which the user connects with an AutoLecture account. `local` mode starts al-mcp on this computer as a stdio server, with no sign-in. Tools are `mcp__autolecture__*` in both, and only one mode runs. The plugin's page on the **Plugins** page shows the mode and, in `local` mode, whether al-mcp started and how many tools it gives. There, `/workpage` opens a film's work page in the right Sidebar's Browser.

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

In `local` mode, type `/workpage` in a conversation to open the work page of the conversation's folder, or `/workpage <folder>` for another folder. The work page is al-mcp's canvas: a page on `127.0.0.1` that shows every picture, clip, sound, and cut the folder holds. It opens in a Browser tab in the right Sidebar, beside the conversation, and the command leaves a row with the address. No model call is made. When the agent calls `open_canvas` itself and gives the address as a link, that link opens in the same Browser while the [link preference](../../client/ui-chat/README.md) selects **In-App Sidebar**.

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

The Host half, [`src/index.ts`](src/index.ts), holds one effect that registers everything of the mode that is on: the server with `ctx.mcpManager.register('autolecture', …)`, the Plugins page section, the system prompt section, and in `local` mode the `/workpage` command. A `loader/volatile-update` event disposes that effect and starts it again, one change after another, so the manager unmounts the old server before the other registers under the same name.

In `cloud` mode the section is the shared [MCP account](../../mcp/mcp-account/README.md) with the fixed credential key `mcp-client/autolecture`. In `local` mode [`src/local.ts`](src/local.ts) registers its own account with the [connector account registry](../../client/ui-connector-account/README.md) under the key `@autolecture/dsh-autolecture:local`: it reads the server's status from `ctx.mcpManager.list()`, follows `mcp-manager/status`, and maps a failed start to a sentence by the error the manager reports (`ENOENT`, `EACCES`, or anything else). Its one operation, `restart`, calls `ctx.mcpManager.restart('autolecture')`.

[`src/work-page.ts`](src/work-page.ts) answers `/workpage` by starting a second, short-lived al-mcp process and calling its `open_canvas` tool, because a managed server's tools are callable only from an agent turn. al-mcp starts the canvas server detached and reuses a live one, so the page outlives that process. The browser half, [`src/client/index.ts`](src/client/index.ts), registers the row page in `plugins.row.config` under `@autolecture/dsh-autolecture#autolecture` over `ctx.configForms.get('autolecture')`, and on `command/executed` opens the address a successful `/workpage` names with `ctx.sidebarRight.openTab('browser', …)`; without the Browser it opens a new window.

</details>

-----

<a id="further-exploration"></a>
## Further Exploration

- [Connector packages](../README.md) — the group this application plugin belongs to.
- [MCP manager](../../mcp/mcp-manager/README.md) — registration lifetime, status, restart, and OAuth authorization.
- [MCP client](../../mcp/mcp-client/README.md) — stdio and Streamable HTTP transports, startup budget, and reconnect policy.
- [MCP account service](../../mcp/mcp-account/README.md) — the cloud account section.
- [Connector account surfaces](../../client/ui-connector-account/README.md) — the section, tag, and buttons both modes show.
- [Sidebar Browser](../../client/ui-sidebar-browser/README.md) — the tab that shows the work page.
- [Commands](../../interaction/commands/README.md) — how `/workpage` is registered and run.

-----

<a id="model-experience"></a>
## Model Experience

### Naming and place guidance

#### What the model sees

While the plugin is loaded, the system prompt contains one of the two texts below before the MCP server sections, by the mode that is on.

##### Guidance text in `cloud` mode

```markdown
Tools named `mcp__autolecture__*` come from the AutoLecture plugin. In user-facing replies, call it AutoLecture, not MCP. AutoLecture runs on the AutoLecture server here: files live in the user's folder on that server, and every path is written from the top of that folder, not as a path on this computer. If no `mcp__autolecture__*` tool appears in your tool list, AutoLecture is not connected yet; ask the user to connect it on the AutoLecture plugin page in Plugins.
```

##### Guidance text in `local` mode

```markdown
Tools named `mcp__autolecture__*` come from the AutoLecture plugin. In user-facing replies, call it AutoLecture, not MCP. AutoLecture runs on this computer here: its tools read and write files on this computer, so give them absolute paths (or paths that start with ~), and read a picture a tool made from the path it names. `mcp__autolecture__open_canvas` answers with the http://127.0.0.1 address of a film's work page; give that address to the user as a link, which opens beside the conversation. The user can also open it without you by typing /workpage. If no `mcp__autolecture__*` tool appears in your tool list, AutoLecture did not start on this computer; ask the user to look at the AutoLecture plugin page in Plugins.
```

#### Token effect

The `cloud` text adds about 110 tokens and the `local` text about 160 tokens to every request while the plugin is loaded.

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
- `/workpage` exists only in `local` mode, and each run opens another Browser tab.
- The work page shows stills, records, and links. The local canvas has no video or audio playback.
- The work page is a page on `127.0.0.1` of the Host, so the browser must run on the Host machine.
- A start that fails with a Python error shows only that al-mcp did not answer; the section tells the user to run the command with `--version` in a terminal to see the error.
- The cloud grant stays in the credentials store while `local` mode is on, and is used again after switching back.
- The command's text is English only, because command results are not localized.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers — click to expand</summary>

[`tests/local.spec.ts`](tests/local.spec.ts) pins what the section shows for each server status and the sentence for each start failure. Both modes, the mode switch, `/workpage`, and the work page inside the Browser were checked by hand against a scratch `DSH_HOME` and a film folder made with ffmpeg; no spec starts al-mcp.

</details>
