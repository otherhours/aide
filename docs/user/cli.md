# CLI reference (`aide`)

The `aide` command runs and manages aide servers, background services, remote access, threads, workflows, and diagnostics. Run `aide --help` or `aide <command> --help` for full flags.

See [Install aide](./install.md#command-line) for installation (`curl -fsSL https://github.com/otherhours/aide | sh`, `irm https://github.com/otherhours/aide | iex`, or `npx aide@latest`).

## Running and connecting

| Command                      | Description                                                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `aide [path]` / `aide start` | Start a foreground server and open the web app (optionally in a project directory).                                                |
| `aide serve`                 | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).                       |
| `aide app [path]`            | Open a directory as a project/thread in the running desktop app.                                                                   |
| `aide up`                    | Interactive setup for remote access (remote relay and/or LAN) plus background service (`--connect`, `--lan`, `--no-lan`, `--yes`). |
| `aide connect`               | Manage remote relay (`aide connect`, `--for <email>`, `request`, `status`, `login`, `logout`, `link`, `unlink`).                   |
| `aide status`                | Show how other devices can reach this host (`--json`).                                                                             |
| `aide pair`                  | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                                      |

## Background service and updates

| Command                 | Description                                                                                                                                         |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aide service`          | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `aide update [version]` | Update `aide` and the service (`--channel nightly`, `--allow-downgrade`, `--yes`).                                                                  |
| `aide install`          | Install this version as the `aide` command. To install the background service, run `aide service install`.                                          |
| `aide uninstall`        | Remove the launcher, background service, and downloaded versions (keeps `~/.aide/userdata` and `service.env`).                                      |

## Threads, projects, and workflows

| Command         | Description                                                                                                                                                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aide thread`   | Script threads on the host (`start`, `send`, `show`, `configure`, `settle`, `unsettle`, `list`; supports `--wait`, `--json`, `--worktree`, `--local`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-aide-thread). |
| `aide project`  | Manage projects on the host (e.g. `aide project add <path> --track <folder>`).                                                                                                                                                                                |
| `aide workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                                                                        |

## Environments, auth, themes, and policy

| Command            | Description                                                                                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `aide environment` | Name this environment on every device (`aide environment name "Big Box"`, `--reset`), or link peer environments (`link <addr> --pairing-code <code> --access <mode>`, `--from <file>`). |
| `aide auth`        | Manage pairing codes, sessions, and remote relay device approvals (`pairing create`, `session list/revoke/issue`, `connect-device list/approve/revoke`).                                |
| `aide theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                                                     |
| `aide policy`      | Validate, inspect, sign, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`, `sign`).                                 |

## Diagnostics and maintenance

| Command              | Description                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `aide doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`); names a settings file it cannot read. |
| `aide browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser.   |
| `aide browser open`  | Open a URL in the thread's built-in browser or the default browser; Linux terminals use it as `BROWSER`.   |
| `aide trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                             |
| `aide triage`        | Launch Claude Code, Codex, or Antigravity in your terminal with the aide triage playbook.                  |
| `aide feedback`      | Send or inspect agent feedback reports (`list [--json]`, `--kind`, `--subject`, `--expected`, `--actual`). |
