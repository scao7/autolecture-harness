---
description: "Give conversations AutoLecture's tools from the hosted server, with the user's AutoLecture account, and show a film's work page beside the conversation."
kind: "package-bundle"
---

# @autolecture/dsh-autolecture

English | [中文](README.zh.md)

## Summary

The AutoLecture Cloud plugin registers the hosted AutoLecture MCP server as `autolecture` with the Host's shared [MCP manager](../../mcp/mcp-manager/README.md). The user connects it with an AutoLecture account on the plugin's page on the **Plugins** page, and the tools appear as `mcp__autolecture__*`. The tools run on the AutoLecture server and keep films in the user's folder there. `/workpage` opens a film's work page beside the conversation. AutoLecture on this computer, with no account, is a plugin of its own, [AutoLecture Local](../autolecture-local/README.md); both can be on at once.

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

The `web` profile template lists this bundle, so a new Web profile has it on. The bundle patch inserts the `autolecture` row. The plugin requires the `mcpManager` and `systemPrompt` services, which the Web and Desktop compositions provide.

### Connect the account

Open **AutoLecture Cloud** on the **Plugins** page. The **AutoLecture cloud account** section shows the account's state and offers **Connect AutoLecture**; authorization finishes in the browser on the computer that runs the Host. Once connected, the section offers to authorize again and to sign out. The grant is saved under the credential key `mcp-client/autolecture` and is used again after the plugin is turned off and on.

### Open a film's work page

Type `/workpage` in a conversation for the list of your films, or `/workpage <name>` for the film in that folder on the AutoLecture server. The page opens in this plugin's work page tab in the right Sidebar, beside the conversation, and no model call is made. When the command's answer is longer than its row, click the row to read all of it. While the account is not connected, the answer says so and names the page where it is connected.

The page is the server's view of the film, to look at only: every picture, clip, sound, and cut, with playback. The server gives the view an address that opens with no sign-in and ends after some hours. Whoever holds that address can look at every film of the account until it ends, so the plugin keeps it out of the conversation, the Session, and the saved tab. The command answers with the film's name, and the tab asks the Host for the address each time it draws. A tab restored after a restart gets a new address, and so does every repeated `/workpage` for the same film. When a page says its link no longer works, type `/workpage` for that film again. A server that does not offer the view yet makes the command say so and name the signed-in address to open in a browser.

### Use it beside AutoLecture on this computer

[AutoLecture Local](../autolecture-local/README.md) is a separate plugin, off until the user turns it on. The two differ in every name the user or the model meets:

| | AutoLecture Cloud | AutoLecture Local |
|---|---|---|
| Server and tool names | `autolecture`, `mcp__autolecture__*` | `autolecture-local`, `mcp__autolecture-local__*` |
| Command | `/workpage` | `/workpage-local` |
| Films | In the user's folder on the AutoLecture server | Folders on this computer |
| Account | AutoLecture account | None |

A film made with one is not visible to the other.

### Configure

| Field | Default | Meaning |
|---|---|---|
| `url` | `https://mcp.autolecture.ai/mcp` | Streamable HTTP MCP endpoint |
| `toolLoading` | `eager` | `eager` sends every tool to each agent; `on-demand` keeps them hidden until an agent loads them |

Both fields are set in the profile patch and remount the plugin when they change.

The bundle also turns off both ways dsh-base sends a conversation to DeepSeek: `session-log-deepseek` (`enabled: false`), which attaches the session log to requests to the official DeepSeek API, and `session-telemetry-otel` (`mode: DISABLED` unless `DSH_TELEMETRY_MODE` says otherwise), which uploads it when feedback is given.

-----

<a id="understand-the-implementation"></a>
## Understand the implementation

<details>
<summary>Implementation internals — click to expand</summary>

The Host half, [`src/index.ts`](src/index.ts), registers the server with `ctx.mcpManager.register('autolecture', …)` over Streamable HTTP with OAuth and the fixed credential key `mcp-client/autolecture`, and adds one system prompt section. While their services run it also registers the Plugins page section, which is the shared [MCP account](../../mcp/mcp-account/README.md), the `/workpage` command, and the route that gives the work page's address. All are withdrawn when the plugin unloads.

[`src/open-canvas.ts`](src/open-canvas.ts) asks the server's `open_canvas` tool through `ctx.tools.execute()`, on the connection the MCP manager already holds. The call is standalone, with no Agent and no `log`, so it writes no Session events. [`src/cloud-work-page.ts`](src/cloud-work-page.ts) asks with `embed: true`. `pickWorkPage` accepts only an address under `/v/` on the configured server's own origin. The command and the route `GET /api/autolecture/work-page?film=…`, registered with `ctx.connection.fetch` inside Connection's authentication fence, share that function; the route answers `{ url }` or `{ refused }` with `cache-control: no-store`.

The browser half, [`src/client/index.ts`](src/client/index.ts), registers the tab type `autolecture-work-page` with `ctx.sidebarRightTabs` for `dsh-resource://autolecture-work-page/**` addresses, which carry the film's name, and its body in `sidebar.right.pane.tab`. On `command/executed` it opens the film a successful `/workpage` names with `ctx.sidebarRight.openResource(…)`, and follows no other command. [`src/client/WorkPageTab.tsx`](src/client/WorkPageTab.tsx) frames the address with `sandbox="allow-scripts allow-same-origin"` and `referrerPolicy="no-referrer"`, and asks again on every navigation to the tab.

</details>

-----

<a id="further-exploration"></a>
## Further Exploration

- [Connector packages](../README.md) — the group this application plugin belongs to.
- [AutoLecture Local](../autolecture-local/README.md) — the plugin that runs al-mcp on this computer.
- [MCP manager](../../mcp/mcp-manager/README.md) — registration lifetime, status, and OAuth authorization.
- [MCP client](../../mcp/mcp-client/README.md) — the Streamable HTTP transport and reconnect policy.
- [MCP account service](../../mcp/mcp-account/README.md) — the account section.
- [Right Sidebar](../../client/ui-sidebar-right/README.md) — the tab registry the work page tab registers with.
- [Tools](../../core/tools/README.md) — `ctx.tools.execute()`, which `/workpage` calls outside a turn.
- [Commands](../../interaction/commands/README.md) — how `/workpage` is registered and run.

-----

<a id="model-experience"></a>
## Model Experience

### Naming and place guidance

#### What the model sees

While the plugin is loaded, the system prompt contains the text below before the MCP server sections. It is the same whether or not AutoLecture Local is on.

##### Guidance text

```markdown
Tools named `mcp__autolecture__*` come from the AutoLecture Cloud plugin and run on the AutoLecture server. In user-facing replies, call it AutoLecture, not MCP. Their files live in the user's folder on that server, and every path given to them is written from the top of that folder, not as a path on this computer. The user sees a film's work page beside the conversation by typing /workpage and the film's folder name, or /workpage alone for the list of their films; suggest that when they want to look at a film. Do not call `mcp__autolecture__open_canvas` with `embed` yourself: the address it gives lets anyone who has it look at the user's films, and it must not go into a message. If no `mcp__autolecture__*` tool appears in your tool list, the user's AutoLecture account is not connected yet; when a task needs these tools, ask the user to connect it on the AutoLecture Cloud plugin page in Plugins.
```

#### Token effect

The text adds about 200 tokens to every request while the plugin is loaded.

#### KV Cache effect

The guidance is prefix-stable: it changes only when the plugin loads or unloads.

### AutoLecture server tools and instructions

#### What the model sees

Once the account is connected, the model sees the server's instructions under `### MCP server: autolecture` and, with the default `toolLoading: eager`, every tool as `mcp__autolecture__<tool>`, as the [MCP client](../../mcp/mcp-client/README.md#model-experience) documents.

#### Token effect

The server defines the tool set and instructions, and their size can change without a DSH update.

#### KV Cache effect

The tools and instructions appear when the server connects and disappear when it disconnects or the account signs out; each change can invalidate reuse from the first changed token.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- A film made with this plugin is not visible to AutoLecture Local, and the other way round.
- The view may be framed only by a page on `127.0.0.1` or `localhost`, so the browser must reach the Host under one of those names.
- `/workpage` needs `toolLoading: eager`, the default: with `on-demand` the tool it calls is not registered until an agent loads it.
- A first `/workpage` asks the server twice: once by the command, to say plainly when there is no page, and once by the tab.
- A page whose address ended keeps what it had drawn; the server's notice shows only when the page loads again.
- The work page tab is an `<iframe>` in both shells. Whether the server's framing rule admits the Desktop shell's page is not checked.
- If an agent calls `open_canvas` with `embed` itself, the address is in the tool's answer and in the Session. The guidance tells it not to.
- A command's answer shows as a row of the conversation. A conversation with no message yet shows the start screen and no rows, so there the answer of `/workpage` is not shown, and a page that opens is the only sign.
- The command's text is English only, because command results are not localized.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers — click to expand</summary>

[`tests/plugin.spec.ts`](tests/plugin.spec.ts) mounts the plugin on a real MCP manager and a loopback OAuth MCP server: registration lifetime, the saved grant, the account section, and what `/workpage` and the address route answer before and after connecting. [`tests/cloud-work-page.spec.ts`](tests/cloud-work-page.spec.ts) pins which address the work page accepts and that the command's text and the tab's address carry only the film's name. [`tests/client.client.spec.tsx`](tests/client.client.spec.tsx) pins the tab and which command result opens it. The view itself was checked by hand against a copy of the server's front door on this computer and a test member; no spec reaches the hosted server.

</details>
