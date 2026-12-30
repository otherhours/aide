<p align="center">
  <img src="./assets/prod/aide-dark-web-icon-192x192.png" width="80" height="80" alt="aide logo" />
</p>

<h1 align="center">aide</h1>

<p align="center">A local-first desktop and web GUI for coding agents.</p>

<p align="center">
  <strong>Unofficial fork:</strong> aide is an unofficial, independent fork based on the MIT-licensed
  <a href="https://github.com/pingdotgg/t3code">T3 Code</a> source code. It is not affiliated with,
  endorsed by, or maintained by T3 Tools, Inc.
</p>

<p align="center">
  <a href="./docs/README.md">Docs</a> ·
  <a href="./FORK.md">Fork rules</a> ·
  <a href="./UPSTREAM_NOTES.md">Upstream notes</a> ·
  <a href="https://github.com/otherhours/aide/issues">Issues</a>
</p>

## About aide

aide runs coding agents installed on your machine and gives them one fast desktop and web interface. It works with agents you are already signed in to, including Claude Code, Codex, OpenCode, and Antigravity.

## Defaults in this fork

- **Zero default telemetry.** Analytics, crash reporting, agent feedback uploads, and relay tracing are off by default.
- **No T3 Connect.** Cloud relay flows are disabled as defaults; connect locally or over your own network.
- **Safe permission defaults.** New threads default to `Supervised` (`approval-required`).
- **MIT licensed.** Source code remains under the original [MIT License](./LICENSE).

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

aide is an unofficial fork based on the T3 Code source code (`pingdotgg/t3code`). It is not affiliated with, endorsed by, or maintained by T3 Tools, Inc. The MIT License covers only the source code and does not grant rights to T3 Tools, Inc.'s trademarks, logos, or brand assets; see [TRADEMARK.md](./TRADEMARK.md) for the upstream trademark policy.
