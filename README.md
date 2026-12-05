# AutoLecture Harness (built on DeepSeek Harness)

English | [中文](README.zh.md)

> This is [scao7/autolecture-harness](https://github.com/scao7/autolecture-harness), a fork of [deepseek-ai/deepseek-harness](https://github.com/deepseek-ai/deepseek-harness). It is built on DeepSeek Harness and is not an official DeepSeek product. Upstream code stays under its [MIT license](LICENSE), Copyright (c) 2026 DeepSeek. "DeepSeek Harness" is a trademark of DeepSeek ([brand guidelines](BRAND_GUIDELINES.md)).
>
> AutoLecture changes on this branch: the AutoLecture mark and name in the Web UI (`packages/client/ui-brand-autolecture`, replacing `ui-brand-official`), AutoLecture icons and title, and the AutoLecture connector (`packages/connector/autolecture`), which registers the hosted MCP server `https://mcp.autolecture.ai/mcp` (Streamable HTTP + OAuth) and is on by default; `/workpage` opens a film's work page beside the conversation; the AutoLecture (this computer) plugin (`packages/connector/autolecture-local`, off by default), which runs `al-mcp` on this computer; the ChatGPT plugin (`packages/connector/chatgpt`, off by default), which signs in with ChatGPT for OpenAI models; and a dark palette by default. The upstream README follows the next section.

## Use AutoLecture Harness

AutoLecture Harness is a Web UI where you talk to an agent that makes videos with AutoLecture's tools. It takes a finished video apart shot by shot, makes pictures, clips and voice, edits them together and checks the result.

### Run it

There is no installer yet, so run it from this repository. You need Git and Node.js (`^24.22.3` or `>=26.13.1`). `corepack` comes with Node.js and runs the pnpm version this repository pins.

```sh
git clone https://github.com/scao7/autolecture-harness.git
cd autolecture-harness
corepack pnpm install
corepack pnpm run build
corepack pnpm dsh web
```

The last command serves the Web UI at `http://127.0.0.1:3080` and opens it in your browser; next time, run only that one. `npx @deepseek-ai/dsh web`, in the upstream README below, starts DeepSeek's own build, which has none of the AutoLecture parts.

### Make a video

1. **Give the agent a model.** On the first start, choose **Sign in** to use your DeepSeek account, or **Add API Key** to use a key of DeepSeek or of another provider. What the model costs is charged by that provider to your own account.
2. **Connect AutoLecture.** Open **Plugins**, then **AutoLecture**, and connect your AutoLecture account; the sign-in opens in your browser. AutoLecture's tools then run on its server, and your films are kept in your folder there.
3. **Ask in a conversation**, for example "Make a 30-second explainer about how tides work." A tool that costs money first shows what it will send and the price, and runs only after you say yes.
4. **Look at the film.** Type `/workpage` and the film's folder name to open its work page beside the conversation, or `/workpage` alone for the list of your films.

### Options

- **AutoLecture on this computer.** Turn on **AutoLecture (this computer)** on the Plugins page and, on its page, fill in the command that starts `al-mcp`; the default `al-mcp` works when the program is on your PATH. Its tools run on this computer, the films are folders on this computer, and no AutoLecture account is needed. `/workpage-local` opens the work page of the conversation's folder. It can be on together with AutoLecture; each keeps its own films, and their tool names differ. `al-mcp` is not published yet.
- **OpenAI models through a ChatGPT plan.** Turn on **ChatGPT** on the Plugins page and sign in with ChatGPT there. The model list then offers the models OpenAI lists for your account, and usage counts against that plan.

---

# DeepSeek Harness

DeepSeek Harness (`dsh`) is an open-source agent harness developed by [DeepSeek AI](https://deepseek.com).

It is built on an **everything-is-a-plugin** architecture and powered by [Cordis](https://github.com/cordiverse/cordis), whose design is described in [_A Programming Paradigm for Spatiotemporal Composability_](https://arxiv.org/abs/2608.25512).

Documentation: [https://deepseek-harness.github.io/deepseek-harness/](https://deepseek-harness.github.io/deepseek-harness/)

## Developer preview

DeepSeek Harness is in _developer preview_ and iterating rapidly. **THERE WILL BE COMPATIBILITY-BREAKING CHANGES.**

Review the [safety notice](SAFETY.md) before running the project.

## Run

### Run from `npm`

Install `Node.js`, then run:

```sh
npx @deepseek-ai/dsh web
```

The command starts the Web UI at `http://127.0.0.1:3080` by default and opens it in the default browser for a local launch. An SSH launch only prints the host URL because the SSH client or editor owns the local forwarded address. Pass `--no-open` to run the server without opening a browser. See [Web UI guide](docs/user/guide/index.md).

### Run from source

To run from a repository checkout:

```sh
git clone https://github.com/deepseek-ai/deepseek-harness.git
cd deepseek-harness
pnpm install
pnpm run build
pnpm dsh web
```

`pnpm run build` prepares the repository artifacts. `pnpm dsh web` uses those built artifacts without rebuilding.

## Community and support

- Submit feedback or bug reports through [GitHub Discussions](https://github.com/deepseek-ai/deepseek-harness/discussions).
- Add the [`dsh-plugin`](https://github.com/topics/dsh-plugin) topic to your plugin repository for discoverability.
- Join <a href="https://discord.gg/4MrtZUhpxg">DeepSeek Harness Discord community</a>.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Development

Start with the [development guide](docs/development.md) and [architecture documentation](docs/architecture.md).

`pnpm run dev:web` builds, serves, and rebuilds client bundles on source edits in one terminal, and `make help` lists the matching Make targets for Web and Desktop; the guide's application commands section owns the full table.

For agents, follow [AGENTS.md](AGENTS.md).

## Citation

```bibtex
@misc{deepseek-harness2026,
  title={DeepSeek Harness: Everything is a Plugin},
  author={DeepSeek-AI},
  year={2026},
  publisher={GitHub},
  howpublished={\url{https://github.com/deepseek-ai/deepseek-harness}},
}
```

## License

[MIT](LICENSE)

Third-party dependencies and their licenses are disclosed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
