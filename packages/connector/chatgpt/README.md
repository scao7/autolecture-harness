---
description: "Sign in with ChatGPT from the Plugins page through the pi-ai adapter's OpenAI sign-in flow, and serve the `openai` provider route with the signed-in account's models for as long as that sign-in is stored."
kind: "package-bundle"
---

# @autolecture/dsh-chatgpt

English | [中文](README.zh.md)

## Summary

The ChatGPT plugin lets a person use OpenAI models in conversations with their ChatGPT plan. Turn it on in **Plugins**, press **Sign in with ChatGPT** on its page, and finish signing in on OpenAI's page in a browser on the Host machine. While the sign-in is stored, model selectors list that account's OpenAI models under **OpenAI (ChatGPT)** and usage counts against that plan; signing out deletes the sign-in and removes those models. The [pi-ai adapter](../../llm/llm-pi-ai/README.md) owns the sign-in flow, the stored sign-in, and request authentication. The installation ships the plugin switched off.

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

### Turn on

The package is an [optional bundle](../../util/official-bundles/README.md) of the installation: the Web sidebar's **Plugins** page lists **ChatGPT** switched off. Turning it on adds the bundle to the profile, and its patch inserts the `chatgpt` row after the profile's other layers. The plugin requires the `authorization`, `connectorAccounts`, `credentials`, and `piAiProviders` services: the [base bundle](../../bundle/base/README.md) provides the authorization seam, the credentials store, and the pi-ai adapter, and [`dsh-web-app`](../../bundle/web-app/README.md) adds the connector account registry.

### Sign in and sign out

Turning the plugin on from the list while no ChatGPT sign-in is stored offers **Sign in with ChatGPT**, which opens the plugin's page and starts a sign-in. The page shows a **ChatGPT account** section, and a tag beside the title reads Not signed in, Signing in, Signed in, or Unavailable.

| Section state | Action |
|---|---|
| Not signed in | **Sign in with ChatGPT** starts a sign-in. The section says that usage counts against the ChatGPT plan and that signing in sends one installation ID to OpenAI |
| Waiting for you to sign in in the browser | The browser that started the sign-in opens OpenAI's sign-in page once; **Open sign-in page** opens it again, and **Cancel** ends the sign-in |
| Signing in | **Cancel** ends the sign-in |
| Signed in | **Sign out** asks for confirmation, then deletes the stored sign-in |
| Cannot check sign-in right now | None; opening the page again reads the store again |

OpenAI returns the browser to `http://127.0.0.1:1455` on the Host, so sign-in must be completed in a browser on the Host machine. Leaving the page does not cancel a sign-in, which the Host owns. The sign-in page names the installation `AutoLecture Harness` and carries one installation ID, as the [adapter documents](../../llm/llm-pi-ai/README.md#use-this-package).

A sign-in that cannot start because another program holds port 1455, such as an unfinished sign-in in the Codex CLI, says so and asks the person to finish or cancel that sign-in. Any other failure shows **Sign-in was not completed. Try again.** with the flow's diagnostic on one line.

Sign-out deletes only a ChatGPT sign-in: an API key stored in the same record stays, and so does the installation ID at `llm-pi-ai-installation/openai`. It does not end the session on OpenAI's side.

### Use OpenAI models

While a ChatGPT sign-in is stored, model selectors list the models OpenAI lists for the signed-in account under **OpenAI (ChatGPT)**, and requests to those models authenticate with the sign-in. The plugin asks OpenAI for that list with the sign-in's own token when a person signs in and each time the adapter stores a refreshed token, and keeps the latest answer in the credentials store for a start where the token has expired. A model newer than the adapter's installed catalog is offered too, with the context window, input kinds and reasoning efforts the list states. The route disappears when the sign-in is deleted, here or anywhere else, when the account lists no model, and when the plugin is turned off.

A route key selects one profile, so while a person is signed in the plugin's route replaces an `openai` provider they added on the **Models** page: that provider is not used and its card is not shown. It serves again, with its card, once the sign-in is gone. The section says so while signed in.

### Turn off

Turning the plugin off withdraws the section and the route and cancels a running sign-in. The stored sign-in stays in the credentials store, so turning the plugin on again reuses it. To delete it, sign out while the plugin is on, or delete the `llm-pi-ai/openai` and `chatgpt/models` records from `$DSH_HOME/.credentials.yaml` as the [local credentials provider](../../credentials/credentials-local/README.md) documents.

-----

<a id="understand-the-implementation"></a>
## Understand the implementation

<details>
<summary>Implementation internals — click to expand</summary>

[`cordis.patch.yml`](cordis.patch.yml) inserts one row with id `chatgpt` naming this package, so the package is both the bundle and its only row. [`src/index.ts`](src/index.ts) makes three registrations, all effects of the plugin's fiber.

- **The stored sign-in.** `ChatGptAccount` reads `credentials.describeRecord('llm-pi-ai/openai')` when the plugin loads and after each `credentials/record-updated` event for that record. A `grant` record is a ChatGPT sign-in; an `api-key` record or no record is not.
- **The account.** `ctx.connectorAccounts.register` puts the account on the bundle page under the key `@autolecture/dsh-chatgpt` with the operations `connect` and `sign-out`. `connect` returns an operation identity at once and runs `ctx.authorization.begin({ key: 'llm-pi-ai/openai', method: 'oauth' })` behind it: a notice that carries a URL becomes the operation's `authorizationUrl`, which the [account surfaces](../../client/ui-connector-account/README.md) open in the browser that started the operation, and the notice after it moves the section to Signing in. `cancel` aborts the attempt's signal. `sign-out` deletes the record when it holds a grant.
- **The account's models.** `AccountModels` in [`src/models.ts`](src/models.ts) reads the sign-in's record after each of its changes. When the token has not expired and has not been asked with before, it sends `GET https://api.openai.com/v1/models` with that token, keeps the entries whose `visibility` is `list` in the server's order, and stores them in the `chatgpt/models` record in the answer's own fields. A failed request leaves the known list in place and is repeated the next time the section is looked at. The record is deleted when the sign-in is gone.
- **The route.** While the account reads a stored sign-in and knows its account's models, `ctx.piAiProviders.register('openai', { displayName: 'OpenAI (ChatGPT)', models })` holds the route, and the registration's `replace` follows a changed list; the returned disposer withdraws it. The `models` list replaces the adapter's installed `openai` catalog, which holds every model an API key can call. The profile names no key, so the adapter authenticates with the stored sign-in. The row follows the adapter's row in the composed entry list, which is why it replaces a dictionary entry for `openai`, as the adapter's [route rules](../../llm/llm-pi-ai/README.md#add-a-route-from-another-composition-layer) describe.

The flow asks one question: it wants the final redirect URL pasted in case the local callback does not arrive, and it races that answer against the callback. The account registry has no place to ask it, so the plugin leaves the question unanswered, and declines nothing, since a declined question ends the attempt as cancelled. The pending answer rejects only when the flow withdraws the question or the attempt is cancelled, which is when the flow closes its callback port.

Before it starts the flow, `connect` binds and releases `127.0.0.1:1455`. A port already in use becomes the typed failure `port-busy`, which the section explains in the person's language; the flow's own message for the same condition is English prose that the plugin does not parse.

| File | Role |
|---|---|
| [`src/index.ts`](src/index.ts) | The plugin: the account registration and the `openai` route |
| [`src/account.ts`](src/account.ts) | The account source, its sign-in and sign-out, and the section's display |
| [`src/models.ts`](src/models.ts) | The signed-in account's model list: the request to OpenAI and the kept record |
| [`src/locales.ts`](src/locales.ts) | The section's text in eight languages |

</details>

-----

<a id="further-exploration"></a>
## Further Exploration

- [Connector packages](../README.md) — the group this plugin sits in.
- [pi-ai adapter](../../llm/llm-pi-ai/README.md) — the OpenAI sign-in flow, the stored sign-in, provider routes, and the model catalog.
- [Authorization seam](../../credentials/authorization/README.md) — attempts, notices, questions, and cancellation.
- [Credentials](../../credentials/credentials/README.md) — records, their kinds, and change events.
- [Connector account surfaces](../../client/ui-connector-account/README.md) — the section, tag, prompt, and notices the account registration shows.
- [Plugins page](../../client/ui-plugin-manager/README.md#use-this-package) — the bundle page those surfaces occupy.

-----

<a id="model-experience"></a>
## Model Experience

None, as the plugin adds no model input. It changes which models a person can select; each selected model receives what the [pi-ai adapter](../../llm/llm-pi-ai/README.md#model-experience) sends.

#### KV Cache effect

None; signing in or out changes no model-visible text.

## Known Limitations and Deferred Work

<a id="known-limitations-and-deferred-work"></a>

- The sign-in and the model list request have each been run against OpenAI once by hand. A model request authenticated with the sign-in has not been verified here. Specs use stand-ins for the flow and for OpenAI's catalog.
- The list is asked for only with a token that has not expired, and the plugin does not refresh tokens. At a start where the token has expired, the kept list serves until the adapter refreshes the token for the first request; a sign-in whose list was never loaded offers no model until the person signs out and in again. A reasoning effort the adapter has no level for, such as `ultra`, is not offered.
- The redirect URL cannot be pasted, so a sign-in completes only through the callback on `http://127.0.0.1:1455`: the browser must run on the Host machine, and a Web Host reached from another machine cannot finish a sign-in.
- A sign-in has no time limit. One that is left waiting holds port 1455 until it is cancelled, the plugin is turned off, or the Host exits; the Codex CLI cannot sign in on that machine meanwhile.
- While a person is signed in, an `openai` provider they added on the Models page is replaced, not offered beside the ChatGPT route.
- Signing in overwrites an OpenAI API key that the adapter's own sign-in stored at `llm-pi-ai/openai`, because one record holds either. A key typed on the Models page lives under its own credential reference and is not affected.
- The section offers no way to sign in again as another account; sign out first.
- The ChatGPT account section exists only while the plugin is on. To sign out after turning the plugin off, turn it on again or delete the record.
- The plugin requires the connector account registry, so a profile composed without `dsh-web-app` does not use a stored sign-in.

<a id="dev-note"></a>
### Dev Note

<details>
<summary>Working context for maintainers — click to expand</summary>

Specs run the account against the real credentials store and authorization seam with a stand-in for the OpenAI flow that reports a sign-in page, asks its question, and commits a sign-in when the test delivers the callback. A second file loads the plugin beside the real account registry and the pi-ai adapter to check the section's entry and that the `openai` route serves exactly the models of the account's list while a sign-in is stored. A third covers the list itself: reading OpenAI's answer, the kept record, and asking once per token. OpenAI's catalog is a stand-in for `fetch`; no spec contacts OpenAI.

This package belongs to the AutoLecture product branch, not to upstream DSH. Like the branch's other `@autolecture/*` packages it has no `tsconfig.base.json` path mapping, so a running Host loads `lib/index.js`: compile and bundle the package after a source change.

</details>
