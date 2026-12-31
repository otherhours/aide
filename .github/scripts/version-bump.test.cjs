const assert = require("node:assert/strict");
const childProcess = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const {
  RELEASE_BRANCH,
  RELEASE_PACKAGE_FILES,
  analyzeCommits,
  applyVersionBump,
  bumpSemver,
  compareSemver,
  formatReleasePrBody,
  needsBranchUpdate,
  parseConventionalCommit,
  planVersionAction,
  readManifestVersions,
  setManifestVersion,
} = require("./version-bump.cjs");

const REPO_ROOT = path.resolve(__dirname, "../..");

function git(cwd, args) {
  const result = childProcess.spawnSync("git", args, {
    cwd,
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed: ${result.stderr}`);
  }
  return result.stdout.trim();
}

function createTempRepo(initialVersion = "0.1.18") {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "platy-version-bump-"));
  git(dir, ["init", "-b", "main"]);
  git(dir, ["config", "user.name", "Test Bot"]);
  git(dir, ["config", "user.email", "bot@example.com"]);

  for (const rel of RELEASE_PACKAGE_FILES) {
    const filePath = path.join(dir, rel);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(
      filePath,
      `${JSON.stringify({ name: rel, version: initialVersion, private: true }, null, 2)}\n`,
    );
  }
  fs.writeFileSync(path.join(dir, "README.md"), "# platy\n");
  git(dir, ["add", "."]);
  git(dir, ["commit", "-m", "chore: initial import"]);
  return dir;
}

function commitFile(dir, relPath, content, message) {
  const filePath = path.join(dir, relPath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
  git(dir, ["add", relPath]);
  git(dir, ["commit", "-m", message]);
  return git(dir, ["rev-parse", "HEAD"]);
}

function mergePr(dir, branchName, commits, mergeMessage) {
  git(dir, ["checkout", "-b", branchName]);
  for (const { file, content, message } of commits) {
    commitFile(dir, file, content, message);
  }
  git(dir, ["checkout", "main"]);
  git(dir, ["merge", "--no-ff", branchName, "-m", mergeMessage]);
  git(dir, ["branch", "-D", branchName]);
  return git(dir, ["rev-parse", "HEAD"]);
}

test("RELEASE_PACKAGE_FILES stays aligned with scripts/lib/tagged-source-version.ts", () => {
  const source = fs.readFileSync(
    path.join(REPO_ROOT, "scripts/lib/tagged-source-version.ts"),
    "utf8",
  );
  const blockMatch = /export const releasePackageFiles = \[([\s\S]*?)\] as const;/.exec(source);
  assert.ok(blockMatch, "expected releasePackageFiles array in tagged-source-version.ts");
  const expected = [...blockMatch[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(RELEASE_PACKAGE_FILES, expected);
});

test("semver comparison and bumping", () => {
  assert.equal(compareSemver("0.1.18", "0.1.18"), 0);
  assert.equal(compareSemver("0.2.0", "0.1.18"), 1);
  assert.equal(compareSemver("0.1.9", "0.1.18"), -1);

  assert.equal(bumpSemver("0.1.18", "none"), "0.1.18");
  assert.equal(bumpSemver("0.1.18", "patch"), "0.1.19");
  assert.equal(bumpSemver("0.1.18", "minor"), "0.2.0");
  assert.equal(bumpSemver("0.1.18", "major"), "1.0.0");
  assert.throws(() => bumpSemver("0.1.18-beta.1", "patch"), /Invalid semver/);
});

test("parses Conventional Commits and skip types accurately", () => {
  const feat = parseConventionalCommit("feat(web): add inline comments (#16)");
  assert.deepEqual(
    [feat.type, feat.scope, feat.description, feat.prNumber, feat.bump, feat.breaking],
    ["feat", "web", "add inline comments", 16, "minor", false],
  );

  assert.equal(parseConventionalCommit("fix(ci): repair lockfile").bump, "patch");
  assert.equal(parseConventionalCommit("perf(desktop): cut repaint cost").bump, "patch");
  assert.equal(parseConventionalCommit('Revert "feat: add foo"').bump, "patch");

  for (const skipped of [
    "docs(readme): update banner",
    "chore(deps): upgrade dompurify",
    "ci: simplify workflows",
    "refactor: tidy internals",
    "test: add unit coverage",
    "style: run formatter",
    "build: tweak esbuild target",
  ]) {
    assert.equal(parseConventionalCommit(skipped).bump, "none", skipped);
  }

  const bang = parseConventionalCommit("chore(api)!: drop legacy endpoint");
  assert.equal(bang.breaking, true);
  assert.equal(bang.bump, "major");

  const footer = parseConventionalCommit(
    "feat(server): change protocol\n\nBREAKING CHANGE: requires client v1",
  );
  assert.equal(footer.breaking, true);
  assert.equal(footer.breakingNote, "requires client v1");
  assert.equal(footer.bump, "major");
});

test("PR merge title controls bump level and catches breaking branch footers", () => {
  const skippedPr = analyzeCommits([
    {
      sha: "aaaa1111",
      parents: ["p1", "p2"],
      subject: "Merge pull request #43 from otherhours/chore/ci-inert",
      body: "chore(ci): treat osv-scanner as inert",
      branchCommits: [{ sha: "bbbb2222", subject: "fix: interim typo on branch", body: "" }],
    },
  ]);
  assert.equal(skippedPr.bump, "none");
  assert.equal(skippedPr.changes.length, 0);

  const breakingInBranch = analyzeCommits([
    {
      sha: "cccc3333",
      parents: ["p1", "p2"],
      subject: "Merge pull request #55 from otherhours/feat/new-wire",
      body: "feat(contracts): replace wire schema",
      branchCommits: [
        {
          sha: "dddd4444",
          subject: "feat(contracts): replace wire schema",
          body: "BREAKING CHANGE: old RPC clients are rejected",
        },
      ],
    },
  ]);
  assert.equal(breakingInBranch.bump, "major");
  assert.equal(breakingInBranch.changes[0].prNumber, 55);
  assert.equal(breakingInBranch.changes[0].breakingNote, "old RPC clients are rejected");

  const nonConventionalTitle = analyzeCommits([
    {
      sha: "eeee5555",
      parents: ["p1", "p2"],
      subject: "Merge pull request #60 from otherhours/fix/login",
      body: "Fix login redirect edge case",
      branchCommits: [{ sha: "ffff6666", subject: "fix(auth): preserve return url", body: "" }],
    },
  ]);
  assert.equal(nonConventionalTitle.bump, "patch");
  assert.equal(nonConventionalTitle.changes[0].prNumber, 60);
});

test("setManifestVersion updates only the top-level version line", () => {
  const input = '{\n  "name": "@platy/web",\n  "version": "0.1.18",\n  "private": true\n}\n';
  const updated = setManifestVersion(input, "0.2.0");
  assert.equal(
    updated,
    '{\n  "name": "@platy/web",\n  "version": "0.2.0",\n  "private": true\n}\n',
  );
});

test("end-to-end lifecycle: skip -> patch -> minor -> release -> next cycle", (t) => {
  const dir = createTempRepo("0.1.18");
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));

  // 1. Docs-only PR produces noop.
  mergePr(
    dir,
    "docs/readme",
    [{ file: "README.md", content: "# platy docs\n", message: "docs: update readme" }],
    "Merge pull request #1 from otherhours/docs/readme\n\ndocs: update readme",
  );
  assert.equal(planVersionAction({ rootDir: dir }).action, "noop");

  // 2. Fix PR plans patch bump 0.1.18 -> 0.1.19.
  mergePr(
    dir,
    "fix/crash",
    [{ file: "a.txt", content: "1\n", message: "fix(web): prevent crash" }],
    "Merge pull request #2 from otherhours/fix/crash\n\nfix(web): prevent crash",
  );
  const patchPlan = planVersionAction({ rootDir: dir });
  assert.equal(patchPlan.action, "bump");
  assert.equal(patchPlan.version, "0.1.19");
  assert.equal(patchPlan.prTitle, "chore: release v0.1.19");
  assert.match(patchPlan.prBody, /### Fixes/);
  assert.match(patchPlan.prBody, /\*\*web\*\*: prevent crash \(#2\)/);

  // Create rolling release branch at 0.1.19.
  git(dir, ["checkout", "-b", RELEASE_BRANCH]);
  applyVersionBump(dir, patchPlan.version);
  git(dir, ["add", ...RELEASE_PACKAGE_FILES]);
  git(dir, ["commit", "-m", patchPlan.prTitle]);
  git(dir, ["checkout", "main"]);

  // Unrelated docs PR does not force a branch update while version & manifests are unchanged.
  mergePr(
    dir,
    "docs/more",
    [{ file: "README.md", content: "# more\n", message: "docs: clarify setup" }],
    "Merge pull request #3 from otherhours/docs/more\n\ndocs: clarify setup",
  );
  assert.equal(
    needsBranchUpdate({ rootDir: dir, releaseBranchRef: RELEASE_BRANCH, nextVersion: "0.1.19" }),
    false,
  );

  // 3. Feat PR upgrades rolling bump to minor 0.2.0 and requires branch update.
  mergePr(
    dir,
    "feat/search",
    [{ file: "b.txt", content: "2\n", message: "feat(server): add search" }],
    "Merge pull request #4 from otherhours/feat/search\n\nfeat(server): add search",
  );
  const minorPlan = planVersionAction({ rootDir: dir });
  assert.equal(minorPlan.action, "bump");
  assert.equal(minorPlan.version, "0.2.0");
  assert.equal(minorPlan.prTitle, "chore: release v0.2.0");
  assert.match(minorPlan.prBody, /### Features/);
  assert.match(minorPlan.prBody, /### Fixes/);
  assert.equal(
    needsBranchUpdate({ rootDir: dir, releaseBranchRef: RELEASE_BRANCH, nextVersion: "0.2.0" }),
    true,
  );

  // Reset rolling branch to main at 0.2.0, then merge it into main.
  git(dir, ["checkout", "-B", RELEASE_BRANCH, "main"]);
  applyVersionBump(dir, minorPlan.version);
  git(dir, ["add", ...RELEASE_PACKAGE_FILES]);
  git(dir, ["commit", "-m", minorPlan.prTitle]);
  git(dir, ["checkout", "main"]);
  const beforeMerge = git(dir, ["rev-parse", "HEAD"]);
  git(dir, [
    "merge",
    "--no-ff",
    RELEASE_BRANCH,
    "-m",
    `Merge pull request #5 from otherhours/${RELEASE_BRANCH}\n\n${minorPlan.prTitle}`,
  ]);

  // 4. Merging the release PR is detected as action=release for v0.2.0.
  const releasePlan = planVersionAction({ rootDir: dir, beforeSha: beforeMerge });
  assert.equal(releasePlan.action, "release");
  assert.equal(releasePlan.version, "0.2.0");
  assert.equal(releasePlan.tag, "v0.2.0");
  assert.equal(releasePlan.branch, RELEASE_BRANCH);
  assert.equal(readManifestVersions(dir).version, "0.2.0");

  // Tag v0.2.0 on main (as the workflow does); re-running plan is now idempotent noop.
  git(dir, ["tag", "v0.2.0"]);
  assert.equal(planVersionAction({ rootDir: dir, beforeSha: beforeMerge }).action, "noop");

  // 5. After v0.2.0, a chore PR is noop and a perf PR bumps to 0.2.1.
  mergePr(
    dir,
    "chore/deps",
    [{ file: "c.txt", content: "3\n", message: "chore(deps): bump foo" }],
    "Merge pull request #6 from otherhours/chore/deps\n\nchore(deps): bump foo",
  );
  assert.equal(planVersionAction({ rootDir: dir }).action, "noop");

  mergePr(
    dir,
    "perf/fast",
    [{ file: "d.txt", content: "4\n", message: "perf(web): memoize list" }],
    "Merge pull request #7 from otherhours/perf/fast\n\nperf(web): memoize list",
  );
  const nextPlan = planVersionAction({ rootDir: dir });
  assert.equal(nextPlan.action, "bump");
  assert.equal(nextPlan.version, "0.2.1");
  assert.equal(nextPlan.baseRef, "v0.2.0");
  assert.equal(nextPlan.changes.length, 1);
});

test("detects squash-merged and rebase-merged release PRs and rebases on manifest edits", (t) => {
  const dir = createTempRepo("1.0.0");
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  git(dir, ["tag", "v1.0.0"]);

  // Squash-merged feat commit on main.
  commitFile(dir, "x.txt", "1\n", "feat(web): quick panel (#10)");
  const plan = planVersionAction({ rootDir: dir });
  assert.equal(plan.action, "bump");
  assert.equal(plan.version, "1.1.0");

  // Open rolling branch at 1.1.0.
  git(dir, ["checkout", "-b", RELEASE_BRANCH]);
  applyVersionBump(dir, "1.1.0");
  git(dir, ["add", ...RELEASE_PACKAGE_FILES]);
  git(dir, ["commit", "-m", "chore: release v1.1.0"]);
  git(dir, ["checkout", "main"]);

  // A chore(deps) commit modifying apps/web/package.json requires rebasing release/next.
  const webManifestPath = path.join(dir, "apps/web/package.json");
  const webManifest = JSON.parse(fs.readFileSync(webManifestPath, "utf8"));
  webManifest.description = "updated dep";
  commitFile(
    dir,
    "apps/web/package.json",
    `${JSON.stringify(webManifest, null, 2)}\n`,
    "chore(deps): touch web manifest (#11)",
  );
  assert.equal(
    needsBranchUpdate({ rootDir: dir, releaseBranchRef: RELEASE_BRANCH, nextVersion: "1.1.0" }),
    true,
  );

  // Simulate squash-merge of the release PR onto main.
  const beforeSquash = git(dir, ["rev-parse", "HEAD"]);
  applyVersionBump(dir, "1.1.0");
  git(dir, ["add", ...RELEASE_PACKAGE_FILES]);
  git(dir, ["commit", "-m", "chore: release v1.1.0 (#12)"]);

  const releasePlan = planVersionAction({ rootDir: dir, beforeSha: beforeSquash });
  assert.equal(releasePlan.action, "release");
  assert.equal(releasePlan.version, "1.1.0");
  assert.equal(releasePlan.tag, "v1.1.0");
});

test("sparse-checkout commit preserves non-checked-out files untouched", (t) => {
  const originDir = createTempRepo("0.1.18");
  const cloneDir = fs.mkdtempSync(path.join(os.tmpdir(), "platy-sparse-clone-"));
  t.after(() => {
    fs.rmSync(originDir, { recursive: true, force: true });
    fs.rmSync(cloneDir, { recursive: true, force: true });
  });

  git(cloneDir, ["clone", "--no-checkout", originDir, "."]);
  git(cloneDir, ["config", "user.name", "Test Bot"]);
  git(cloneDir, ["config", "user.email", "bot@example.com"]);
  git(cloneDir, [
    "sparse-checkout",
    "set",
    "--no-cone",
    ...RELEASE_PACKAGE_FILES.map((file) => `/${file}`),
  ]);
  git(cloneDir, ["checkout", "main"]);

  assert.equal(fs.existsSync(path.join(cloneDir, "README.md")), false);
  git(cloneDir, ["checkout", "-B", RELEASE_BRANCH, "HEAD"]);
  applyVersionBump(cloneDir, "0.2.0");
  git(cloneDir, ["add", ...RELEASE_PACKAGE_FILES]);
  git(cloneDir, ["commit", "-m", "chore: release v0.2.0"]);

  // README.md is still intact in the committed git tree.
  assert.equal(git(cloneDir, ["show", `${RELEASE_BRANCH}:README.md`]), "# platy");
  const changed = git(cloneDir, ["diff", "--name-only", `main..${RELEASE_BRANCH}`]).split("\n");
  assert.deepEqual(changed.sort(), [...RELEASE_PACKAGE_FILES].sort());
});

test("formatReleasePrBody groups sections cleanly", () => {
  const body = formatReleasePrBody({
    baseVersion: "0.1.18",
    nextVersion: "1.0.0",
    changes: [
      {
        type: "feat",
        scope: "api",
        description: "replace rpc",
        breaking: true,
        breakingNote: "drop v1",
        prNumber: 9,
      },
      { type: "feat", scope: null, description: "add themes", breaking: false, prNumber: 10 },
      { type: "fix", scope: "web", description: "fix scroll", breaking: false, prNumber: 11 },
      { type: "perf", scope: null, description: "faster boot", breaking: false, sha: "1234567890" },
    ],
  });
  assert.match(body, /### Breaking Changes\n- \*\*api\*\*: replace rpc — drop v1 \(#9\)/);
  assert.match(body, /### Features\n- add themes \(#10\)/);
  assert.match(body, /### Fixes\n- \*\*web\*\*: fix scroll \(#11\)/);
  assert.match(body, /### Performance\n- faster boot \(1234567\)/);
});
