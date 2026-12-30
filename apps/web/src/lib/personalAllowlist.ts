/**
 * Central UI allowlist for this personal fork.
 * Unused `packages/provider-*` packages and server adapters remain on disk so
 * cherry-picking upstream fixes stays simple; only UI creation/switching is filtered.
 */
export const PERSONAL_ALLOWED_DRIVERS: ReadonlySet<string> = new Set([
  "codex",
  "claudeAgent",
  "antigravity",
  "opencode",
]);

export function isPersonalDriverAllowed(driver: string): boolean {
  return PERSONAL_ALLOWED_DRIVERS.has(driver);
}
