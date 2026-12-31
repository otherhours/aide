# CLI reference (`diffy`)

The `diffy` command runs and manages diffy servers, background services, remote access, threads, workflows, and diagnostics. Run `diffy --help` or `diffy <command> --help` for full flags.

See [Install diffy](./install.md#command-line) for installation (`curl -fsSL https://github.com/otherhours/diffy | sh`, `irm https://github.com/otherhours/diffy | iex`, or `npx diffy@latest`).

## Running and connecting

| Command                      | Description                                                                                                                        |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `diffy [path]` / `diffy start` | Start a foreground server and open the web app (optionally in a project directory).                                                |
| `diffy serve`                 | Start the server without opening a browser (`--lan`, `--tailscale-serve`, `--host`, `--port`, `--base-dir`).                       |
| `diffy app [path]`            | Open a directory as a project/thread in the running desktop app.                                                                   |
| `diffy up`                    | Interactive setup for remote access (remote relay and/or LAN) plus background service (`--connect`, `--lan`, `--no-lan`, `--yes`). |
| `diffy connect`               | Manage remote relay (`diffy connect`, `--for <email>`, `request`, `status`, `login`, `logout`, `link`, `unlink`).                   |
| `diffy status`                | Show how other devices can reach this host (`--json`).                                                                             |
| `diffy pair`                  | Generate a one-time pairing URL / QR code (`--tailscale`, `--scope <scope>`).                                                      |

## Background service and updates

| Command                 | Description                                                                                                                                         |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `diffy service`          | Manage the background service (`install`, `status`, `restart`, `uninstall`, `protect [--undo]`). See [Background service](./background-service.md). |
| `diffy update [version]` | Update `diffy` and the service (`--channel nightly`, `--allow-downgrade`, `--yes`).                                                                  |
| `diffy install`          | Install this version as the `diffy` command. To install the background service, run `diffy service install`.                                          |
| `diffy uninstall`        | Remove the launcher, background service, and downloaded versions (keeps `~/.diffy/userdata` and `service.env`).                                      |

## Threads, projects, and workflows

| Command         | Description                                                                                                                                                                                                                                                   |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `diffy thread`   | Script threads on the host (`start`, `send`, `show`, `configure`, `settle`, `unsettle`, `list`; supports `--wait`, `--json`, `--worktree`, `--local`, `--provider`, `--model`, `--option`). See [Host scripts](./outside-agents.md#host-scripts-diffy-thread). |
| `diffy project`  | Manage projects on the host (e.g. `diffy project add <path> --track <folder>`).                                                                                                                                                                                |
| `diffy workflow` | Start and steer durable workflows (`start`, `list`, `show`, `resume`, `cancel`, `questions`, `signal`, `withdraw`, `hooks`, `store`). See [Workflows](./workflows.md).                                                                                        |

## Environments, auth, themes, and policy

| Command            | Description                                                                                                                                                                             |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `diffy environment` | Name this environment on every device (`diffy environment name "Big Box"`, `--reset`), or link peer environments (`link <addr> --pairing-code <code> --access <mode>`, `--from <file>`). |
| `diffy auth`        | Manage pairing codes, sessions, and remote relay device approvals (`pairing create`, `session list/revoke/issue`, `connect-device list/approve/revoke`).                                |
| `diffy theme`       | Manage server-published themes (`set <id>`, `clear`, `show`). See [Appearance](./appearance.md#environment-themes).                                                                     |
| `diffy policy`      | Validate, inspect, sign, and generate MDM/GPO templates for [managed policies](./managed-policy.md) (`check`, `show`, `settings`, `templates`, `sign`).                                 |

## Diagnostics and maintenance

| Command              | Description                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------- |
| `diffy doctor`        | Inspect database size and reclaim disk space (`--dry-run`, `--fix`); names a settings file it cannot read. |
| `diffy browser setup` | One-time Linux host setup (AppArmor sandbox profile, libraries, fonts) for the headless preview browser.   |
| `diffy browser open`  | Open a URL in the thread's built-in browser or the default browser; Linux terminals use it as `BROWSER`.   |
| `diffy trace summary` | Summarize local server trace latency and errors (`--since 30m`, `--limit 50`).                             |
| `diffy triage`        | Launch Claude Code, Codex, or Antigravity in your terminal with the diffy triage playbook.                  |
| `diffy feedback`      | Send or inspect agent feedback reports (`list [--json]`, `--kind`, `--subject`, `--expected`, `--actual`). |
