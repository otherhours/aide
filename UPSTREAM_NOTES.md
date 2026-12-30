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
| 2026-12-30 | `PR #69430` | perf/desktop | Pass `--no-memory-pool` to desktop backend and compile-cache generator to avoid Electron 44 V8 RSS leak | Rebranded test temp prefix to `aide-` |
| 2026-12-30 | `PR #64166` | perf/web | Rotate a wrapper `<span>` in `Spinner` instead of the `<svg>` to avoid HiDPI restyles | Applied cleanly |
| 2026-12-30 | `PR #69453` | perf/web | Step streamed Markdown fade (`steps(6)`) to cut high-refresh repaints | Applied cleanly |
| 2026-12-30 | `PR #68579` | web/shortcuts | Ignore `event.repeat` on Escape so holding Escape does not clear sidebar selection | Stripped mobile hunks |
