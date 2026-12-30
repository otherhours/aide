import { describe, expect, it } from "vite-plus/test";

import { extractFilePatchSection, parseFilePatchHunks } from "./hunkPatch";

describe("parseFilePatchHunks", () => {
  it("splits a two-hunk patch into standalone patches keeping headers and context", () => {
    const raw = [
      "diff --git a/notes.txt b/notes.txt",
      "index 1111111..2222222 100644",
      "--- a/notes.txt",
      "+++ b/notes.txt",
      "@@ -1,4 +1,4 @@",
      " line 1",
      "-line 2",
      "+LINE 2",
      " line 3",
      " line 4",
      "@@ -18,4 +18,4 @@",
      " line 18",
      "-line 19",
      "+LINE 19",
      " line 20",
      "\\ No newline at end of file",
      "",
    ].join("\n");

    const parsed = parseFilePatchHunks(raw);
    expect(parsed.isBinary).toBe(false);
    expect(parsed.isUntracked).toBe(false);
    expect(parsed.isDeleted).toBe(false);
    expect(parsed.isRename).toBe(false);
    expect(parsed.hunks).toHaveLength(2);
    expect(parsed.hunks[0]?.side).toBe("additions");
    expect(parsed.hunks[0]?.lineNumber).toBe(1);
    expect(parsed.hunks[0]?.patch).toContain("diff --git a/notes.txt b/notes.txt\n");
    expect(parsed.hunks[0]?.patch).toContain("+LINE 2");
    expect(parsed.hunks[0]?.patch).not.toContain("+LINE 19");
    expect(parsed.hunks[1]?.patch).toContain("+LINE 19");
    expect(parsed.hunks[1]?.patch).toContain("\\ No newline at end of file");
  });

  it("handles untracked, deleted, renamed, and binary patches", () => {
    const untracked = parseFilePatchHunks(
      [
        "diff --git a/new file.txt b/new file.txt",
        "new file mode 100644",
        "--- /dev/null",
        "+++ b/new file.txt",
        "@@ -0,0 +1,2 @@",
        "+alpha",
        "+beta",
        "",
      ].join("\n"),
    );
    expect(untracked.isUntracked).toBe(true);
    expect(untracked.hunks).toHaveLength(1);
    expect(untracked.hunks[0]?.side).toBe("additions");

    const deleted = parseFilePatchHunks(
      [
        "diff --git a/old.txt b/old.txt",
        "deleted file mode 100644",
        "--- a/old.txt",
        "+++ /dev/null",
        "@@ -1,2 +0,0 @@",
        "-one",
        "-two",
        "",
      ].join("\n"),
    );
    expect(deleted.isDeleted).toBe(true);
    expect(deleted.hunks[0]?.side).toBe("deletions");
    expect(deleted.hunks[0]?.lineNumber).toBe(1);

    const renamed = parseFilePatchHunks(
      [
        "diff --git a/a.txt b/b.txt",
        "similarity index 80%",
        "rename from a.txt",
        "rename to b.txt",
        "--- a/a.txt",
        "+++ b/b.txt",
        "@@ -1,1 +1,1 @@",
        "-hi",
        "+hello",
        "",
      ].join("\n"),
    );
    expect(renamed.isRename).toBe(true);
    expect(renamed.hunks[0]?.patch).toContain("rename from a.txt");

    const binary = parseFilePatchHunks(
      [
        "diff --git a/img.png b/img.png",
        "index 1111111..2222222 100644",
        "Binary files a/img.png and b/img.png differ",
        "",
      ].join("\n"),
    );
    expect(binary.isBinary).toBe(true);
    expect(binary.hunks).toHaveLength(0);
  });

  it("extracts the matching section for paths with spaces", () => {
    const full = [
      "diff --git a/first.txt b/first.txt",
      "--- a/first.txt",
      "+++ b/first.txt",
      "@@ -1 +1 @@",
      "-a",
      "+b",
      "diff --git a/dir with spaces/file (1).txt b/dir with spaces/file (1).txt",
      "--- a/dir with spaces/file (1).txt",
      "+++ b/dir with spaces/file (1).txt",
      "@@ -1 +1 @@",
      "-x",
      "+y",
      "",
    ].join("\n");
    const section = extractFilePatchSection(full, "dir with spaces/file (1).txt");
    expect(section).not.toBeNull();
    expect(section).toContain("+y");
    expect(section).not.toContain("+b");
  });
});
