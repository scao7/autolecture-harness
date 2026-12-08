---
description: "AutoLecture sidebar mark and name, and the AutoLecture mark on the home page."
kind: "package-reference"
---

# @autolecture/dsh-client-ui-brand

English | [中文](README.zh.md)

## Summary

This package gives the Web UI its AutoLecture look: the AutoLecture mark and the name "AutoLecture Harness" in the sidebar, and the same mark on the blank home page. The Web composition of this fork loads it in place of [`ui-brand-official`](../ui-brand-official/README.md). It draws pictures and one line of text, takes one setting (the name), and adds no model requests.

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

The Web composition in [`packages/bundle/web-app/cordis.patch.yml`](../../bundle/web-app/cordis.patch.yml) mounts this plugin, so a build of this fork shows the AutoLecture mark with no setting to turn on.

### The name

The name beside the sidebar mark is the `brand.localBuild` entry of the shared `common` dictionary in [`dsh-client-locale`](../locale/README.md). The app frame titles the browser window from the same entry unless `DSH_CLIENT_TITLE` is set, so the two say the same in every language. A deployment that names itself sets the plugin's `name` (a volatile field of its Config, unset by default): the sidebar shows it in every language and follows a change at once. The window title still comes from the dictionary entry.

### Replacing the brand

A build with another identity leaves this package out and composes one that occupies the same slots. Occupying a slot is the only route; the artwork is not configurable.

-----

<a id="understand-the-implementation"></a>
## Understand the implementation

<details>
<summary>Implementation internals — click to expand</summary>

[`src/client/index.ts`](src/client/index.ts) registers `AutoLectureMark` in `sidebar.brand.mark` and `conversation.hero.brand.mark`, and `AutoLectureName` in `sidebar.brand.name` with the `common` dictionary. The two sidebar occupants install as one set inside nested `ctx.slots.inject()` calls, so they appear and withdraw together whenever the sidebar declares its slots. [`src/client/Brand.tsx`](src/client/Brand.tsx) draws the mark as inline SVG at the size the slot asks for, and takes the name from the dictionary.

</details>

-----

<a id="further-exploration"></a>
## Further Exploration

- [ui-sidebar](../ui-sidebar/README.md) — declares `sidebar.brand.mark` and `sidebar.brand.name` and renders their fallbacks.
- [ui-conversation](../ui-conversation/README.md) — declares `conversation.hero.brand.mark` on the home page.
- [ui-brand-official](../ui-brand-official/README.md) — the upstream brand package this one stands in for.

-----

<a id="model-experience"></a>
## Model Experience

None, as the package contributes browser presentation only; nothing here reaches a model request.

#### KV Cache effect

None; this package neither assembles nor sends a provider request.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- **One occupant set** — another look belongs in another package occupying the same slots.
- **No home animation** — the upstream package's click-triggered whale is not carried over; the home page shows the mark alone.
- **The page title before the app loads and the installed-app name are set elsewhere** — `apps/web` sets them at build time, not through a slot.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers — click to expand</summary>

None.

</details>
