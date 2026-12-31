# CLI reference (`platy`)

The `platy` command runs and manages platy servers, background services, remote access, threads, workflows, and diagnostics. Run `platy --help` or `platy <command> --help` for full flags.

See [Install platy](./install.md#command-line) for installation (`curl -fsSL https://github.com/otherhours/platy | sh`, `irm https://github.com/otherhours/platy | iex`, or `npx platy@latest`).

## Running and connecting

| Command                      | Description                                                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `platy [path]` / `platy start` | Start a foreground server and open the web app (optionally in a project directory).                                                |
| `platy serve`                 | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).                       |
| `platy app [path]`            | Open a directory as a project/thread in the running desktop app.                                                                   |
| `platy up`                    | Interactive setup for remote access (remote relay and/or LAN) plus background service (`--connect`, `--lan`, `--no-lan`, `--yes`). |
| `platy connect`               | Manage remote relay (`platy connect`, `--for <email>`, `request`, `status`, `login`, `logout`, `link`, `unlink`).                   |
| `platy status`                | Show how other devices can reach this host (`--json`).                                                                             |
| `platy pair`                  | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                                      |

## Background service and updates

| Command                 | Description                                                                                                                                         |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `platy service`          | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `platy update [version]` | Update `platy` and the service (`--channel nightly`, `--allow-downgrade`, `--yes`).                                                                  |
| `platy install`          | Install this version as the `platy` command. To install the background service, run `platy service install`.                                          |
| `platy uninstall`        | Remove the launcher, background service, and downloaded versions (keeps `~/.platy/userdata` and `service.env`).                                      |

## Threads, projects, and workflows

| Command         | Description                                                                                                                                                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `platy thread`   | Script threads on the host (`start`, `send`, `show`, `configure`, `settle`, `unsettle`, `list`; supports `--wait`, `--json`, `--worktree`, `--local`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-platy-thread). |
| `platy project`  | Manage projects on the host (e.g. `platy project add <path> --track <folder>`).                                                                                                                                                                                |
| `platy workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                                                                        |

## Environments, auth, themes, and policy

| Command            | Description                                                                                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `platy environment` | Name this environment on every device (`platy environment name "Big Box"`, `--reset`), or link peer environments (`link <addr> --pairing-code <code> --access <mode>`, `--from <file>`). |
| `platy auth`        | Manage pairing codes, sessions, and remote relay device approvals (`pairing create`, `session list/revoke/issue`, `connect-device list/approve/revoke`).                                |
| `platy theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                                                     |
| `platy policy`      | Validate, inspect, sign, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`, `sign`).                                 |

## Diagnostics and maintenance

| Command              | Description                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `platy doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`); names a settings file it cannot read. |
| `platy browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser.   |
| `platy browser open`  | Open a URL in the thread's built-in browser or the default browser; Linux terminals use it as `BROWSER`.   |
| `platy trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                             |
| `platy triage`        | Launch Claude Code, Codex, or Antigravity in your terminal with the platy triage playbook.                  |
| `platy feedback`      | Send or inspect agent feedback reports (`list [--json]`, `--kind`, `--subject`, `--expected`, `--actual`). |
