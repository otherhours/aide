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
| 2026-12-30 | `PR #68327` | web/settings | Add `Editor` option to `Open file links in` setting | Code-only port (stripped mobile/i18n) |
| 2026-12-30 | `PR #67983` | web/chat | Add Context compaction action to Thread Details Context menu | Code-only port (stripped docs) |
| 2026-12-30 | `PR #61962` | web/settings | Add setting to turn off the text selection toolbar | Code-only port (stripped mobile/i18n) |
| 2026-12-30 | `PR #67810` | web/settings | Add setting to keep the thread details card closed by default | Code-only port (stripped mobile/i18n) |
