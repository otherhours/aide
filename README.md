<p align="center">
  <img src="./assets/readme-hero.webp" width="860" alt="platy — a calm platypus with eyes closed dipping its bill into still slate water as quiet cyan-teal ripples radiate underneath" />
</p>

<h1 align="center">platy</h1>

<p align="center"><em>PLAT-ee</em> · The middle ground between an IDE and an autonomous agent runner.</p>

<p align="center">
  <strong>Unofficial fork:</strong> platy is an independent, MIT-licensed fork of
  <a href="https://github.com/pingdotgg/t3code">T3 Code</a>. It is not affiliated
  with, endorsed by, or maintained by T3 Tools, Inc.
</p>

<p align="center">
  <a href="./docs/README.md">Docs</a> ·
  <a href="./FORK.md">Fork rules</a> ·
  <a href="./UPSTREAM_NOTES.md">Upstream notes</a> ·
  <a href="https://github.com/otherhours/platy/issues">Issues</a>
</p>

## Why platy

Traditional IDEs were built around a human typing every line. Modern agentic
environments swing to the other extreme: spawn more agents, chase throughput,
and ship diffs nobody really read.

`platy` (named after the platypus, which closes its eyes, ears, and nose
underwater and senses faint electrical signals through its bill) takes the
middle path. Agents handle the heavy lifting, and the tool stays focused on
helping you shut out the noise, read carefully, and curate every change before
it lands.

## Design principles

- **Comprehension over velocity.** Built around calm reading and intentional
  review: clear unstaged/staged diff scopes, hunk-level staging, and deliberate
  friction before committing.
- **Local and quiet by default.** Zero default telemetry, no analytics campaigns,
  no forced accounts, and no cloud relay flows pushed on startup.
- **Auto by default.** New threads start in `Auto` (`auto`) mode rather than
  granting silent full access.
- **A sharp, focused surface.** Desktop and web first, centered on a tight set
  of local coding agents (Antigravity, Claude Code, Codex, and OpenCode).

## What platy is not

- Not an IDE clone or a swarm orchestrator
- Not a cloud platform, telemetry sink, or account ecosystem
- Not trying to match upstream `pingdotgg/t3code` feature-for-feature or ship
  native mobile apps

## Build from source

See the [development runbook](./docs/operations/00_development.md#first-checkout) for local setup.

```bash
vp i
vp run dev
```

For fork conventions, verification commands, and cherry-pick tracking, see [FORK.md](./FORK.md) and [UPSTREAM_NOTES.md](./UPSTREAM_NOTES.md).

## Documentation

- [Documentation index](./docs/README.md)
- [Install and first run](./docs/user/install.md)
- [Permission modes](./docs/user/permission-modes.md)
- [Source control](./docs/user/source-control.md)
- [Connect outside agents over MCP](./docs/user/outside-agents.md)

## Attribution and trademarks

The source code in this repository is licensed under the [MIT License](./LICENSE), Copyright (c) 2026 T3 Tools Inc.

platy is an unofficial fork based on the T3 Code source code (`pingdotgg/t3code`). It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc. The MIT License covers only the source code and does not grant rights to T3 Tools, Inc.'s trademarks, logos, or brand assets; see [TRADEMARK.md](./TRADEMARK.md) for the upstream trademark policy.
