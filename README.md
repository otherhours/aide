<p align="center">
  <img src="./assets/prod/diffy-dark-web-icon-192x192.png" width="80" height="80" alt="diffy logo" />
</p>

<h1 align="center">Diffy</h1>

<p align="center">Close your eyes to the noise. Focus on the diff.</p>

<p align="center">
  <strong>Unofficial fork:</strong> Diffy is an independent, MIT-licensed fork of
  <a href="https://github.com/pingdotgg/t3code">T3 Code</a>. It is not affiliated
  with, endorsed by, or maintained by T3 Tools, Inc.
</p>

<p align="center">
  <a href="./docs/README.md">Docs</a> ·
  <a href="./FORK.md">Fork rules</a> ·
  <a href="./UPSTREAM_NOTES.md">Upstream notes</a> ·
  <a href="https://github.com/otherhours/diffy/issues">Issues</a>
</p>

## Why Diffy

Underwater, a platypus closes its eyes and ears and trusts its bill to sense tiny
electric differences in the dark.

**Diffy** works the same way for coding agents. Traditional IDEs were built
around a human typing every line, while modern agentic environments swing to the
other extreme: spawn more agents, chase throughput, and ship diffs nobody really
read.

`Diffy` takes the middle path. Let agents run freely in parallel across
desktop and web, tune out the chatter, and pause on the diff to understand,
verify, and curate every change before it lands.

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

## What diffy is not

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

diffy is an unofficial fork based on the T3 Code source code (`pingdotgg/t3code`). It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc. The MIT License covers only the source code and does not grant rights to T3 Tools, Inc.'s trademarks, logos, or brand assets; see [TRADEMARK.md](./TRADEMARK.md) for the upstream trademark policy.
