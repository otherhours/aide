#!/usr/bin/env node
// Plans and applies Conventional-Commit version bumps for the rolling release PR
// and detects merged release PRs so version-bump.yml can tag and trigger release.yml.
// Runs before any dependency install: keep this file zero-dependency.

const childProcess = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

// Keep aligned with scripts/lib/tagged-source-version.ts.
const RELEASE_PACKAGE_FILES = [
  "apps/server/package.json",
  "apps/desktop/package.json",
  "apps/web/package.json",
  "packages/contracts/package.json",
];
const RELEASE_BRANCH = "release/next";
const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;
const STABLE_TAG_RE = /^v(\d+)\.(\d+)\.(\d+)$/;
const VERSION_LINE_RE = /^( {2}"version": ")([^"]*)(",?)$/gm;
const CONVENTIONAL_HEADER_RE = /^([a-z][a-z0-9-]*)(?:\(([^)\r\n]+)\))?(!)?:\s+(.+)$/i;
const GITHUB_REVERT_RE = /^Revert\s+"(.+)"$/i;
const MERGE_PR_RE = /^Merge pull request #(\d+) from \S+/;
const BREAKING_FOOTER_RE = /^(?:BREAKING CHANGE|BREAKING-CHANGE):\s*(.+)$/m;
const TRAILING_PR_RE = /\s+\(#(\d+)\)$/;
const ZERO_SHA_RE = /^0+$/;
const FULL_SHA_RE = /^[0-9a-f]{40}$/i;

const BUMP_RANK = { none: 0, patch: 1, minor: 2, major: 3 };
const RECORD_SEP = "\x1e";
const FIELD_SEP = "\x1f";

function parseSemver(raw) {
  const match = SEMVER_RE.exec(String(raw ?? "").trim());
  if (!match) throw new Error(`Invalid semver version: '${raw}'.`);
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
}

function compareSemver(left, right) {
  const a = parseSemver(left);
  const b = parseSemver(right);
  if (a.major !== b.major) return a.major > b.major ? 1 : -1;
  if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
  if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;
  return 0;
}

function bumpSemver(version, level) {
  const { major, minor, patch } = parseSemver(version);
  switch (level) {
    case "major":
      return `${major + 1}.0.0`;
    case "minor":
      return `${major}.${minor + 1}.0`;
    case "patch":
      return `${major}.${minor}.${patch + 1}`;
    case "none":
      return `${major}.${minor}.${patch}`;
    default:
      throw new Error(`Invalid bump level: '${level}'.`);
  }
}

function maxBump(left, right) {
  return BUMP_RANK[right] > BUMP_RANK[left] ? right : left;
}

function extractBreakingNote(text) {
  const match = BREAKING_FOOTER_RE.exec(String(text ?? "").replace(/\r\n/g, "\n"));
  return match ? match[1].trim() : null;
}

function bumpForType(type, breaking) {
  if (breaking) return "major";
  if (type === "feat") return "minor";
  if (type === "fix" || type === "perf" || type === "revert") return "patch";
  return "none";
}

function parseConventionalCommit(message, meta = {}) {
  const normalized = String(message ?? "").replace(/\r\n/g, "\n");
  const newlineIndex = normalized.indexOf("\n");
  const header = (newlineIndex === -1 ? normalized : normalized.slice(0, newlineIndex)).trim();
  const body = newlineIndex === -1 ? "" : normalized.slice(newlineIndex + 1);
  if (!header) return null;

  const breakingNote = extractBreakingNote(body);
  let prNumber = meta.prNumber ?? null;

  const revertMatch = GITHUB_REVERT_RE.exec(header);
  if (revertMatch) {
    const breaking = Boolean(breakingNote);
    return {
      type: "revert",
      scope: null,
      description: `Revert "${revertMatch[1].trim()}"`,
      breaking,
      breakingNote,
      bump: bumpForType("revert", breaking),
      prNumber,
      sha: meta.sha ?? null,
    };
  }

  const match = CONVENTIONAL_HEADER_RE.exec(header);
  if (!match) return null;

  const type = match[1].toLowerCase();
  const scope = match[2] ? match[2].trim() : null;
  const bang = Boolean(match[3]);
  let description = match[4].trim();

  const trailingPr = TRAILING_PR_RE.exec(description);
  if (trailingPr) {
    if (prNumber === null) prNumber = Number(trailingPr[1]);
    description = description.slice(0, trailingPr.index).trim();
  }

  const breaking = bang || Boolean(breakingNote);
  return {
    type,
    scope,
    description,
    breaking,
    breakingNote,
    bump: bumpForType(type, breaking),
    prNumber,
    sha: meta.sha ?? null,
  };
}

function extractGitHubMergePullRequest(subject, body) {
  const mergeMatch = MERGE_PR_RE.exec(String(subject ?? "").trim());
  if (!mergeMatch) return null;

  const lines = String(body ?? "")
    .replace(/\r\n/g, "\n")
    .split("\n");
  const titleIndex = lines.findIndex((line) => line.trim().length > 0);
  const title = titleIndex === -1 ? "" : lines[titleIndex].trim();
  const rest = titleIndex === -1 ? "" : lines.slice(titleIndex + 1).join("\n");
  return {
    prNumber: Number(mergeMatch[1]),
    title,
    rest,
  };
}

function analyzeCommits(commits) {
  const changes = [];
  let bump = "none";

  const record = (entry) => {
    if (!entry || entry.bump === "none") return;
    bump = maxBump(bump, entry.bump);
    changes.push(entry);
  };

  for (const commit of commits) {
    const mergePr = extractGitHubMergePullRequest(commit.subject, commit.body);
    if (mergePr) {
      const parsedTitle = mergePr.title
        ? parseConventionalCommit(`${mergePr.title}\n${mergePr.rest}`, {
            prNumber: mergePr.prNumber,
            sha: commit.sha,
          })
        : null;

      if (parsedTitle) {
        if (!parsedTitle.breaking) {
          for (const branchCommit of commit.branchCommits ?? []) {
            const note = extractBreakingNote(branchCommit.body);
            if (note) {
              parsedTitle.breaking = true;
              parsedTitle.breakingNote = note;
              parsedTitle.bump = "major";
              break;
            }
          }
        }
        record(parsedTitle);
      } else {
        for (const branchCommit of commit.branchCommits ?? []) {
          record(
            parseConventionalCommit(`${branchCommit.subject}\n${branchCommit.body}`, {
              prNumber: mergePr.prNumber,
              sha: branchCommit.sha,
            }),
          );
        }
      }
      continue;
    }

    if ((commit.parents ?? []).length > 1) {
      continue;
    }

    record(
      parseConventionalCommit(`${commit.subject}\n${commit.body}`, {
        sha: commit.sha,
      }),
    );
  }

  return { bump, changes };
}

function formatChangeBullet(change) {
  const scopePrefix = change.scope ? `**${change.scope}**: ` : "";
  const refSuffix = change.prNumber
    ? ` (#${change.prNumber})`
    : change.sha
      ? ` (${change.sha.slice(0, 7)})`
      : "";
  const summary =
    change.breaking && change.breakingNote && change.breakingNote !== change.description
      ? `${change.description} — ${change.breakingNote}`
      : change.description;
  return `- ${scopePrefix}${summary}${refSuffix}`;
}

function formatReleasePrBody({ baseVersion, nextVersion, changes }) {
  const lines = [
    `Bumps the release package manifests from \`v${baseVersion}\` to \`v${nextVersion}\`.`,
    "",
    `Merging this PR creates tag \`v${nextVersion}\` on \`main\` and triggers the arm64 release workflow.`,
  ];

  const groups = [
    ["Breaking Changes", changes.filter((entry) => entry.breaking)],
    ["Features", changes.filter((entry) => !entry.breaking && entry.type === "feat")],
    [
      "Fixes",
      changes.filter(
        (entry) => !entry.breaking && (entry.type === "fix" || entry.type === "revert"),
      ),
    ],
    ["Performance", changes.filter((entry) => !entry.breaking && entry.type === "perf")],
  ];

  for (const [heading, entries] of groups) {
    if (entries.length === 0) continue;
    lines.push("", `### ${heading}`, ...entries.map(formatChangeBullet));
  }

  return `${lines.join("\n")}\n`;
}

// Replaces one string literal, so the result needs no formatter and no dependencies.
function setManifestVersion(source, version) {
  parseSemver(version);
  if (source.match(VERSION_LINE_RE)?.length !== 1) {
    throw new Error("Expected exactly one top-level version in the manifest.");
  }
  return source.replace(VERSION_LINE_RE, `$1${version}$3`);
}

function readManifestVersions(rootDir) {
  const versions = {};
  let canonical = null;

  for (const relativePath of RELEASE_PACKAGE_FILES) {
    const filePath = path.join(rootDir, relativePath);
    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    parseSemver(parsed.version);
    versions[relativePath] = parsed.version;
    if (canonical === null) {
      canonical = parsed.version;
    } else if (parsed.version !== canonical) {
      throw new Error(
        `Release manifest version mismatch: ${RELEASE_PACKAGE_FILES[0]} is ${canonical}, ` +
          `but ${relativePath} is ${parsed.version}.`,
      );
    }
  }

  return { version: canonical, versions };
}

function applyVersionBump(rootDir, version) {
  parseSemver(version);
  const changedFiles = [];

  for (const relativePath of RELEASE_PACKAGE_FILES) {
    const filePath = path.join(rootDir, relativePath);
    const source = fs.readFileSync(filePath, "utf8");
    const next = setManifestVersion(source, version);
    if (next !== source) {
      fs.writeFileSync(filePath, next);
      changedFiles.push(relativePath);
    }
  }

  return { changed: changedFiles.length > 0, files: changedFiles };
}

function runGit(rootDir, args, { allowFailure = false } = {}) {
  const result = childProcess.spawnSync("git", args, {
    cwd: rootDir,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (allowFailure) return null;
    throw new Error(
      `git ${args.join(" ")} failed (exit ${result.status}): ${(result.stderr || "").trim()}`,
    );
  }
  return result.stdout;
}

function readVersionAtRef(rootDir, ref, relativePath = "apps/desktop/package.json") {
  const raw = runGit(rootDir, ["show", `${ref}:${relativePath}`], { allowFailure: true });
  if (raw === null) return null;
  try {
    const version = JSON.parse(raw).version;
    parseSemver(version);
    return version;
  } catch {
    return null;
  }
}

function tagExists(rootDir, tag) {
  return (
    runGit(rootDir, ["rev-parse", "--verify", "--quiet", `refs/tags/${tag}`], {
      allowFailure: true,
    }) !== null
  );
}

function refExists(rootDir, ref) {
  return (
    runGit(rootDir, ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], {
      allowFailure: true,
    }) !== null
  );
}

function isAncestor(rootDir, ancestorRef, descendantRef) {
  return (
    runGit(rootDir, ["merge-base", "--is-ancestor", ancestorRef, descendantRef], {
      allowFailure: true,
    }) !== null
  );
}

function findLatestReachableStableTag(rootDir, ref = "HEAD") {
  const output = runGit(rootDir, ["tag", "--merged", ref, "--list", "v*.*.*"]);
  let best = null;
  for (const rawTag of output.split("\n")) {
    const tag = rawTag.trim();
    if (!STABLE_TAG_RE.test(tag)) continue;
    const version = tag.slice(1);
    if (!best || compareSemver(version, best.version) > 0) {
      best = { tag, version };
    }
  }
  return best;
}

function findBootstrapBaseRef(rootDir, headVersion, ref = "HEAD") {
  const output = runGit(rootDir, [
    "log",
    "--first-parent",
    "--format=%H",
    ref,
    "--",
    "apps/desktop/package.json",
  ]);
  const commits = output
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  let baseRef = null;
  for (const sha of commits) {
    const version = readVersionAtRef(rootDir, sha, "apps/desktop/package.json");
    if (version === headVersion) {
      baseRef = sha;
    } else {
      break;
    }
  }
  return baseRef;
}

function parseGitLogRecords(output) {
  if (!output) return [];
  return output
    .split(RECORD_SEP)
    .filter(Boolean)
    .map((record) => {
      const [sha = "", parentStr = "", subject = "", body = ""] = record.split(FIELD_SEP);
      return {
        sha: sha.trim(),
        parents: parentStr.trim() ? parentStr.trim().split(" ") : [],
        subject: subject.trim(),
        body: body.trim(),
      };
    })
    .filter((entry) => entry.sha.length > 0);
}

function listFirstParentCommits(rootDir, baseRef, headRef = "HEAD") {
  const range = baseRef ? `${baseRef}..${headRef}` : headRef;
  const format = `${RECORD_SEP}%H${FIELD_SEP}%P${FIELD_SEP}%s${FIELD_SEP}%b`;
  const output = runGit(rootDir, ["log", "--first-parent", `--format=${format}`, range]);
  const commits = parseGitLogRecords(output);

  for (const commit of commits) {
    if (commit.parents.length >= 2 && MERGE_PR_RE.test(commit.subject)) {
      const [parent1, parent2] = commit.parents;
      const branchOutput = runGit(
        rootDir,
        ["log", "--no-merges", `--format=${format}`, `${parent1}..${parent2}`],
        { allowFailure: true },
      );
      commit.branchCommits = parseGitLogRecords(branchOutput ?? "");
    }
  }

  return commits;
}

function planVersionAction({ rootDir = process.cwd(), beforeSha = "" } = {}) {
  const { version: headVersion } = readManifestVersions(rootDir);

  let previousRef = null;
  const trimmedBefore = String(beforeSha ?? "").trim();
  if (
    FULL_SHA_RE.test(trimmedBefore) &&
    !ZERO_SHA_RE.test(trimmedBefore) &&
    refExists(rootDir, trimmedBefore) &&
    isAncestor(rootDir, trimmedBefore, "HEAD")
  ) {
    previousRef = trimmedBefore;
  } else if (refExists(rootDir, "HEAD^1")) {
    previousRef = "HEAD^1";
  }

  if (previousRef) {
    const previousVersion = readVersionAtRef(rootDir, previousRef);
    const candidateTag = `v${headVersion}`;
    if (
      previousVersion &&
      compareSemver(headVersion, previousVersion) > 0 &&
      !tagExists(rootDir, candidateTag)
    ) {
      return {
        action: "release",
        previousVersion,
        version: headVersion,
        tag: candidateTag,
        branch: RELEASE_BRANCH,
        bump: "none",
        baseVersion: previousVersion,
        baseRef: previousRef,
        prTitle: "",
        prBody: "",
        changes: [],
      };
    }
  }

  const latestTag = findLatestReachableStableTag(rootDir, "HEAD");
  const baseRef = latestTag ? latestTag.tag : findBootstrapBaseRef(rootDir, headVersion, "HEAD");
  const baseVersion =
    latestTag && compareSemver(latestTag.version, headVersion) > 0
      ? latestTag.version
      : headVersion;

  const commits = listFirstParentCommits(rootDir, baseRef, "HEAD");
  const { bump, changes } = analyzeCommits(commits);
  if (bump === "none") {
    return {
      action: "noop",
      version: baseVersion,
      tag: `v${baseVersion}`,
      branch: RELEASE_BRANCH,
      bump: "none",
      baseVersion,
      baseRef: baseRef ?? "",
      prTitle: "",
      prBody: "",
      changes: [],
    };
  }

  const nextVersion = bumpSemver(baseVersion, bump);
  return {
    action: "bump",
    version: nextVersion,
    tag: `v${nextVersion}`,
    branch: RELEASE_BRANCH,
    bump,
    baseVersion,
    baseRef: baseRef ?? "",
    prTitle: `chore: release v${nextVersion}`,
    prBody: formatReleasePrBody({ baseVersion, nextVersion, changes }),
    changes,
  };
}

function needsBranchUpdate({
  rootDir = process.cwd(),
  releaseBranchRef,
  nextVersion,
  headRef = "HEAD",
}) {
  parseSemver(nextVersion);
  if (!refExists(rootDir, releaseBranchRef)) return true;

  for (const relativePath of RELEASE_PACKAGE_FILES) {
    const branchVersion = readVersionAtRef(rootDir, releaseBranchRef, relativePath);
    if (branchVersion !== nextVersion) return true;
  }

  const mergeBase = runGit(rootDir, ["merge-base", releaseBranchRef, headRef], {
    allowFailure: true,
  });
  if (!mergeBase) return true;

  const touched = runGit(rootDir, [
    "diff",
    "--name-only",
    `${mergeBase.trim()}..${headRef}`,
    "--",
    ...RELEASE_PACKAGE_FILES,
  ]);
  return touched.trim().length > 0;
}

function appendGithubOutput(outputPath, values) {
  const lines = Object.entries(values).map(([key, value]) => {
    const text = String(value ?? "");
    if (text.includes("\n")) {
      throw new Error(`Multiline GITHUB_OUTPUT value is not supported for '${key}'.`);
    }
    return `${key}=${text}\n`;
  });
  fs.appendFileSync(outputPath, lines.join(""));
}

function runCli(argv) {
  const [command, ...rest] = argv;

  if (command === "plan") {
    let beforeSha = "";
    let writeGithubOutput = false;
    let bodyFile = "";
    let rootDir = process.cwd();

    for (let i = 0; i < rest.length; i++) {
      const arg = rest[i];
      if (arg === "--before") {
        beforeSha = rest[++i] ?? "";
      } else if (arg === "--github-output") {
        writeGithubOutput = true;
      } else if (arg === "--body-file") {
        bodyFile = rest[++i] ?? "";
      } else if (arg === "--root") {
        rootDir = path.resolve(rest[++i] ?? ".");
      } else {
        throw new Error(`Unknown plan option: ${arg}`);
      }
    }

    const plan = planVersionAction({ rootDir, beforeSha });
    if (bodyFile && plan.prBody) {
      fs.writeFileSync(bodyFile, plan.prBody);
    }
    if (writeGithubOutput) {
      const outputPath = process.env.GITHUB_OUTPUT;
      if (!outputPath) throw new Error("GITHUB_OUTPUT is not set.");
      appendGithubOutput(outputPath, {
        action: plan.action,
        version: plan.version,
        tag: plan.tag,
        branch: plan.branch,
        bump: plan.bump,
        base_version: plan.baseVersion,
        base_ref: plan.baseRef,
        pr_title: plan.prTitle,
      });
    }
    console.log(JSON.stringify(plan, null, 2));
    return;
  }

  if (command === "apply") {
    const version = rest[0];
    if (!version) throw new Error("Usage: version-bump.cjs apply <version>");
    const result = applyVersionBump(process.cwd(), version);
    console.log(JSON.stringify(result));
    return;
  }

  if (command === "needs-branch-update") {
    const [releaseBranchRef, nextVersion] = rest;
    if (!releaseBranchRef || !nextVersion) {
      throw new Error("Usage: version-bump.cjs needs-branch-update <remote-ref> <version>");
    }
    const update = needsBranchUpdate({
      rootDir: process.cwd(),
      releaseBranchRef,
      nextVersion,
    });
    console.log(String(update));
    return;
  }

  throw new Error("Usage: version-bump.cjs <plan|apply|needs-branch-update> [options]");
}

if (require.main === module) {
  runCli(process.argv.slice(2));
}

module.exports = {
  RELEASE_BRANCH,
  RELEASE_PACKAGE_FILES,
  analyzeCommits,
  applyVersionBump,
  bumpSemver,
  compareSemver,
  extractGitHubMergePullRequest,
  findBootstrapBaseRef,
  findLatestReachableStableTag,
  formatReleasePrBody,
  needsBranchUpdate,
  parseConventionalCommit,
  parseSemver,
  planVersionAction,
  readManifestVersions,
  setManifestVersion,
};
