# Upstream Notes

Tracks isolated fixes cherry-picked from `upstream` (`pingdotgg/t3code`) onto `aide`, a public detached fork.

- **Baseline tag:** `baseline-70a2ec50d19` (`70a2ec50d19980f5d57f5dc6fe0b6191e0cb259b`, 2026-12-30)
- **Previous pre-push baseline:** `old-baseline-v0.1.18` (`54edf6af83e72fefa86c2977afdd762b9075101c`, 2026-12-25, originally tagged `baseline-v0.1.18`)
- **Fork branch:** `personal/main`
- **Origin:** `otherhours/aide` (public standalone repo)
- **Upstream push:** disabled (`no_push`)

| Date | Upstream SHA | Area | Summary | Notes |
| --- | --- | --- | --- | --- |
| 2026-12-25 | `54edf6af83e7` | baseline | Original pre-push fork baseline at `v0.1.18` (`old-baseline-v0.1.18`) | Superseded by `baseline-70a2ec50d19` before first push |
| 2026-12-30 | `70a2ec50d199` | baseline | Promoted detached baseline to `70a2ec50d19` (`baseline-70a2ec50d19`) | Includes Antigravity sign-in/model fix after restart (`#69340`); do not merge `upstream/main` |
| 2026-12-30 | `PR #68182` | web/files | Quote and comment on selections in rendered Markdown files | Applied cleanly |
| 2026-12-30 | `PR #69430` | perf/desktop | Pass `--no-memory-pool` to desktop backend and compile-cache generator to avoid Electron 44 V8 RSS leak | Rebranded test temp prefix to `aide-` |
| 2026-12-30 | `PR #64166` | perf/web | Rotate a wrapper `<span>` in `Spinner` instead of the `<svg>` to avoid HiDPI restyles | Applied cleanly |
| 2026-12-30 | `PR #69453` | perf/web | Step streamed Markdown fade (`steps(6)`) to cut high-refresh repaints | Applied cleanly |
| 2026-12-30 | `PR #68579` | web/shortcuts | Ignore `event.repeat` on Escape so holding Escape does not clear sidebar selection | Stripped mobile hunks |
| 2026-12-30 | `PR #65730` | permissions/acp | Prevent ACP plan approval from picking bypass options outside Full access | Rebranded comment wording to `aide` |
| 2026-12-30 | `PR #64157` | mcp/claude | Mark `aide_thread_read` as read-only and allow `mcp__aide__aide_thread_read` in Claude read-only MCP allowlist | Adapted tool/server prefix to `aide` |
| 2026-12-30 | `PR #32209` | permissions/codex | Force `approval_policy="never"` on Codex read-only text-generation helpers | Rebranded test env var to `AIDE_CODEX_LAUNCH_ARGS` |
| 2026-12-30 | `PR #64849` | approvals/claude | Show proposed Edit/Write diff on Claude approval card and Diff panel; hide file-change prompt from guests | Rebranded `@t3tools/` imports to `@aide/` |
| 2026-12-30 | `PR #69008` | approvals/acp | Flush streamed ACP edit diff before asking for approval | Applied cleanly |
| 2026-12-30 | `PR #69474` | work-log/approvals | Exclude edits and commands stopped before approval from changed counts | Rebranded comment wording to `aide` |
| 2026-12-30 | `PR #55971` | git/commit | Commit dialog commits only listed files, checks conflict markers before reset/read-tree, skips vanished paths, finishes full-list merges | Stripped mobile hunks (`apps/mobile`, `apps/mobile-nitro`); includes conflict check overlap with `#66656` |
| 2026-12-30 | `PR #66656` | git/commit | Snapshot commit index only before writing and preserve concurrent staging with recovery hints | Kept `aide-commit-index-` prefix; conflict check already applied by `#55971` |
| 2026-12-30 | `PR #66555` | opencode | Only classify exact native OpenCode tool names so MCP tools like `<server>_edit` are not shown as changed files | Applied cleanly |
| 2026-12-30 | `PR #62941` | opencode | Coalesce OpenCode 2 streaming text/reasoning deltas in 50ms windows and flush before releasing subscribers | Adapted `INSTRUCTIONS_KEY` context to `aide` |
| 2026-12-30 | `PR #65230` | claude | Default 1M Claude models to Claude Code's 400K auto-compact window while respecting user/project settings | Adapted `CLAUDE_CODE_ENTRYPOINT` context to `aide` and test `maxTokens` rows |
| 2026-12-30 | `PR #65541` | codex | Resolve symlinked workspace roots and extras for sandboxed Codex turns; retry thread load in physical folder on symlink error | Preserved `withListenerOwner`; rebranded test temp prefix to `aide-codex-symlink-` |
| 2026-12-30 | `PR #57961` | claude/security | Isolate Claude attachment access to per-thread hard-linked view folders instead of granting the shared attachments root | Kept `canReadThreadAttachment` for OpenCode2/ProviderHostLive; rebranded test prefix to `aide-attachment-view-` |
| 2026-12-30 | `PR #68327` | web/settings | Add `Editor` option to `Open file links in` setting | Code-only port (stripped mobile/i18n) |
| 2026-12-30 | `PR #67983` | web/chat | Add Context compaction action to Thread Details Context menu | Code-only port (stripped docs) |
| 2026-12-30 | `PR #61962` | web/settings | Add setting to turn off the text selection toolbar | Code-only port (stripped mobile/i18n) |
| 2026-12-30 | `PR #67810` | web/settings | Add setting to keep the thread details card closed by default | Code-only port (stripped mobile/i18n) |
