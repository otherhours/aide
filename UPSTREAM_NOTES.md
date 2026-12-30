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
| 2026-12-30 | `PR #69218` | antigravity | Resume Antigravity turn after declining a single action instead of ending the whole turn | Rebranded docs wording to `aide` |
| 2026-12-30 | `PR #41147` | antigravity | Link/copy `~/.gemini/config/AGENTS.md` and `GEMINI.md` into Antigravity profiles | Applied cleanly |
| 2026-12-30 | `PR #66007` | antigravity | Preserve user's `settings.json` permission rules and other keys across launches; fail on invalid JSON | Rebranded wording to `aide` |
| 2026-12-30 | `PR #65606` | antigravity | Do not ask approval for aide `tool_call` targets that can only error | Kept `TOOL_SEARCH` allowance and adapted server name to `aide` |
| 2026-12-30 | `PR #69314` | antigravity | Restore aide MCP server identity when shared `agy` processes rename it (`aide_<8 hex>`) | Adapted MCP server name/regexes to `aide` and kept `TOOL_SEARCH` |
