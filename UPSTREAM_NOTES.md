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
| 2026-12-30 | `PR #65730` | permissions/acp | Prevent ACP plan approval from picking bypass options outside Full access | Rebranded comment wording to `aide` |
| 2026-12-30 | `PR #64157` | mcp/claude | Mark `aide_thread_read` as read-only and allow `mcp__aide__aide_thread_read` in Claude read-only MCP allowlist | Adapted tool/server prefix to `aide` |
| 2026-12-30 | `PR #32209` | permissions/codex | Force `approval_policy="never"` on Codex read-only text-generation helpers | Rebranded test env var to `AIDE_CODEX_LAUNCH_ARGS` |
