# Personal Fork Rules (`FORK.md`)

Standing rules for every agent session working in `aide`, a **public, detached fork** of `pingdotgg/t3code` (branch `personal/main`, baseline tag `baseline-70a2ec50d19` at `70a2ec50d19`, `upstream` push set to `no_push`). Original pre-push baseline was `v0.1.18` (`54edf6af83e`, preserved locally as tag `old-baseline-v0.1.18`).

These rules override conflicting upstream defaults in `AGENTS.md` and internal docs.

## Licensing, Attribution & Rebrand

- **Public standalone fork:** `otherhours/aide` is intentionally a public standalone repository (not a GitHub fork) so standard GitHub and free OSS tooling work normally.
- **MIT license & attribution:** Upstream's MIT `LICENSE` stays intact. `README.md` carries plain-text attribution and a clear non-affiliation note referencing `pingdotgg/t3code`.
- **Trademark compliance:** User-facing branding, artwork, icons, app IDs (`io.github.otherhours.aide`), and the CLI binary (`aide`) have been rebranded to `aide`, and upstream-only official surfaces (`apps/marketing`, `packaging/aur`, `infra`) have been removed. Internal `@t3tools/*` workspace scopes, `T3CODE_*` env vars, `~/.t3`, and `t3code:*` localStorage keys remain intact to preserve local state and keep upstream cherry-picks straightforward.

## Branching & Upstream Policy

- **Detached public fork:** Never merge `upstream/main` or chase nightlies. Only cherry-pick isolated fixes when a CLI breaks.
- **Never push to `upstream`:** Keep `upstream` push URL set to `no_push`, and target all branches and PRs at `origin` (`otherhours/aide`, base `personal/main`).
- **Log cherry-picks:** Record every cherry-picked upstream fix in `UPSTREAM_NOTES.md`.

## Scope & Parity

- **Ignore mobile and client parity rules:** Disregard parity requirements from `AGENTS.md` and `docs/internals/18_client-parity.md`. Desktop and web local-only changes do NOT need `apps/mobile` or `apps/mobile-nitro` parity.
- **Keep unused provider adapters on disk:** Keep unused `packages/provider-*` adapter files intact on disk and hide them in the UI only, so cherry-picking upstream fixes for Codex, Claude Code, Antigravity (`agy`), and OpenCode stays trivial.

## Privacy, Security & Defaults

- **Zero default telemetry:** No product analytics, crash reporting, agent feedback uploads, or relay tracing enabled by default.
- **No T3 Connect:** Do not enable or re-introduce T3 Connect flows as defaults.
- **Safe permission defaults:** Default new threads to `Supervised` (`approval-required`), never `Full access` (`full-access`).

## Architecture & Workflow

- **Minimal Effect-TS changes:** Avoid refactoring event-sourcing, migrations, or replay pipelines unless directly required by the task.
- **Single-folder workflow by default:** Default to `Current checkout`. Treat Git worktrees as opt-in escape hatches only.

## Verification Discipline

- **Scoped checks only:** Always run `vp run check <changed-paths>` (which runs `effect-tsgo vp check`; stock `vp lint` and `vp check` break on the Effect plugin).
- **Never run whole-repo lint carelessly:** Whole-repo checks consume excessive memory (`ChatView.tsx` alone can exceed 5 GB RAM).
- **Targeted tests:** Run `vp test run <path>` (Node for `*.test.ts`, real Chromium for `*.browser.test.{ts,tsx}`).
- **Protect user data:** Never point a dev server at `~/.t3/userdata`. Use the default `~/.t3/dev`, or pass `--no-seed` / `T3CODE_DEV_SEED=0` when running from a linked worktree.
