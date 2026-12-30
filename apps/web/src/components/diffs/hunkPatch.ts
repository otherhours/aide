export interface ParsedPatchHunk {
  readonly index: number;
  readonly header: string;
  readonly side: "additions" | "deletions";
  readonly lineNumber: number;
  readonly patch: string;
}

export interface ParsedFilePatch {
  readonly isBinary: boolean;
  readonly isUntracked: boolean;
  readonly isDeleted: boolean;
  readonly isRename: boolean;
  readonly hunks: ReadonlyArray<ParsedPatchHunk>;
}

const HUNK_HEADER_RE = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/;

function unquoteGitPath(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('"') || !trimmed.endsWith('"')) return trimmed;
  return trimmed
    .slice(1, -1)
    .replaceAll("\\t", "\t")
    .replaceAll("\\n", "\n")
    .replaceAll("\\r", "\r")
    .replaceAll('\\"', '"')
    .replaceAll("\\\\", "\\");
}

function sectionMatchesPath(section: string, filePath: string): boolean {
  const lines = section.split("\n");
  for (const line of lines) {
    if (line.startsWith("@@")) break;
    if (line.startsWith("+++ ")) {
      const target = line.slice(4);
      if (target === "/dev/null") continue;
      const normalized = unquoteGitPath(target.startsWith("b/") ? target.slice(2) : target);
      if (normalized === filePath) return true;
    }
    if (line.startsWith("--- ")) {
      const target = line.slice(4);
      if (target === "/dev/null") continue;
      const normalized = unquoteGitPath(target.startsWith("a/") ? target.slice(2) : target);
      if (normalized === filePath) return true;
    }
    if (line.startsWith("rename to ")) {
      if (unquoteGitPath(line.slice("rename to ".length)) === filePath) return true;
    }
  }
  return false;
}

export function extractFilePatchSection(fullPatch: string, filePath: string): string | null {
  if (!fullPatch) return null;
  const parts = fullPatch.split(/(?=^diff --git )/m);
  for (const part of parts) {
    if (!part.startsWith("diff --git ")) continue;
    if (sectionMatchesPath(part, filePath)) return part;
  }
  return null;
}

/**
 * Splits a single-file unified git diff into individual hunk patches with full file headers
 * and context lines preserved, ready to pipe to `git apply` on stdin.
 */
export function parseFilePatchHunks(rawPatch: string): ParsedFilePatch {
  const normalized = rawPatch.endsWith("\n") ? rawPatch.slice(0, -1) : rawPatch;
  if (!normalized) {
    return { isBinary: false, isUntracked: false, isDeleted: false, isRename: false, hunks: [] };
  }
  const lines = normalized.split("\n");
  const headerLines: string[] = [];
  let firstHunkLine = -1;
  let isBinary = false;
  let isUntracked = false;
  let isDeleted = false;
  let isRename = false;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!;
    if (line.startsWith("@@ ")) {
      firstHunkLine = i;
      break;
    }
    headerLines.push(line);
    if (line.startsWith("Binary files ") || line === "GIT binary patch") isBinary = true;
    if (line.startsWith("new file mode ")) isUntracked = true;
    if (line.startsWith("deleted file mode ")) isDeleted = true;
    if (line.startsWith("rename from ") || line.startsWith("rename to ")) isRename = true;
  }

  if (isBinary || firstHunkLine === -1) {
    return { isBinary, isUntracked, isDeleted, isRename, hunks: [] };
  }

  const headerBlock = headerLines.join("\n");
  const hunks: ParsedPatchHunk[] = [];
  let current: string[] | null = null;

  const flush = () => {
    if (!current || current.length === 0) return;
    const header = current[0]!;
    const match = HUNK_HEADER_RE.exec(header);
    const oldStart = match ? Number(match[1]) : 1;
    const newStart = match ? Number(match[3]) : 1;
    const newCount = match && match[4] !== undefined ? Number(match[4]) : 1;
    const side: "additions" | "deletions" = newCount > 0 ? "additions" : "deletions";
    const lineNumber = Math.max(1, side === "additions" ? newStart : oldStart);
    hunks.push({
      index: hunks.length,
      header,
      side,
      lineNumber,
      patch: `${headerBlock}\n${current.join("\n")}\n`,
    });
    current = null;
  };

  for (let i = firstHunkLine; i < lines.length; i += 1) {
    const line = lines[i]!;
    if (line.startsWith("@@ ")) {
      flush();
      current = [line];
      continue;
    }
    if (current) current.push(line);
  }
  flush();

  return { isBinary, isUntracked, isDeleted, isRename, hunks };
}
