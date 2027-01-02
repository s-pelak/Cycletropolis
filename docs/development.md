# Development and release candidates

`main` is the working game. The download linked from the README is
`play/GrandCyclismo.html`. Keep the stable checkout available for riding
and reference. Use a separate branch **and** Git worktree for every task.

## Isolate the work

1. Check the current branch, Git status, worktrees and relevant diffs. Identify
   the approved stable commit. Leave existing changes where they are; bring
   across only task-relevant drafts after reviewing them. Do not use a stash
   to clear the stable checkout.
2. From the stable checkout, create a worktree at an unused sibling path. For
   example, if the local `main` is the approved baseline:

   ```sh
   git worktree add -b task/example ../GCycle_Development/example main
   ```

3. Open that directory in your editor or move the current OpenCode session
   there. Confirm the worktree path and branch before writing files. Install
   dependencies in that worktree with `npm ci`. Keep builds, test outputs and
   test browser profiles there or in dedicated scratch directories. Never
   reuse the stable game's browser profile or real save folder for testing.

The local [pre-commit hook](../tools/git-hooks/pre-commit) blocks
ordinary direct commits on `main`. Install a copy in the common Git hooks
directory from the task worktree, where the hook source is available. The
installed copy applies to all linked worktrees:

```sh
(
    set -eu
    if git config --show-origin --get-all core.hooksPath; then
        echo 'A custom hooks path is configured. Review it before installing.' >&2
        exit 1
    fi
    hook="$(git rev-parse --path-format=absolute --git-common-dir)/hooks/pre-commit"
    if [ -e "$hook" ] || [ -L "$hook" ]; then
        echo 'A pre-commit hook already exists. Review it before installing.' >&2
        exit 1
    fi
    set -C
    cat tools/git-hooks/pre-commit > "$hook"
    chmod +x "$hook"
)
```

The hook is a local guardrail. GitHub branch protection and required CI checks
are separate controls and require owner approval. A worktree shares Git refs
and history with the stable checkout; keep all Git write operations within
the task's authorization.

## Check build repeatability

Use the same source and `package-lock.json` for both builds. Record the OS and
architecture, `node --version`, and `npm --version`; use those same versions
for both runs.

1. Start without a `dist/GrandCyclismo.html` from an earlier build. Run
   `npm ci` and `npm run build`. Move the first HTML to a fresh scratch path.
2. Run `npm ci` and `npm run build` again in the same task worktree. Compare
   both HTML files with `cmp` and record their SHA-256 checksums. A mismatch
   means the builds are not repeatable under these conditions.
3. Smoke-test the second build in place and confirm its checksum is unchanged
   afterward. Keep that exact HTML if it becomes a release candidate.

## Validate and keep the exact candidate

For a game change, build and test inside the task worktree. At minimum run
`npm run build`, `npm test` (including saves and physics), and a Chrome smoke
test of the local HTML using a clean profile. Follow [Validation](../.opencode/skills/gc-validation/SKILL.md)
for additional checks by subsystem. Tooling-only tasks need checks relevant
to their changes; they don't need a new playable.

### Version and release notes

- Use the version in `package.json` as the release version. For an approved
  new version, choose `MAJOR.MINOR.PATCH` for breaking changes, features, or
  fixes respectively, and update the matching version in `package-lock.json`
  before building. `npm version <version> --no-git-tag-version` updates both
  without making a commit or tag. An approved release can later use the
   matching `v<version>` tag, such as `v0.4.1-alpha`. The save schema version
   in `src/save.js` is separate.
- Draft `RELEASE-NOTES.md` locally in the candidate directory from the changes
  since the last verified download. Include the version and source commit,
  player-visible changes (or say there are none), save compatibility, known
  limitations, checks run, the download and checksum filenames, and the
  verified recovery reference. Label a rehearsal as such; it is not a release.
- Before publishing, have the owner confirm the license for original project
  material. Check that each distributed copy carries the required notices for
  bundled dependencies and fonts, including font subsets. Only use outside
  images or sounds that are public domain or dedicated to the public domain
  under CC0. Record their sources and retain the
  [historical image credits](../assets/history/SOURCES.md). Upstream licenses
  remain separate from the project license. If notices change the HTML,
  verify the new bytes before packaging.

### Package the tested bytes

Record the SHA-256 of `dist/GrandCyclismo.html` before browser testing.
Do not rebuild it between testing and packaging. After checks pass, set
`tested_sha256` below to the recorded hash and use a fresh directory under
the ignored `dist/`:

```sh
(
    set -eu
    tested_sha256='paste the SHA-256 recorded before the smoke test'
    candidate_dir=dist/release-vX.Y.Z
    test "$(shasum -a 256 dist/GrandCyclismo.html | cut -d ' ' -f 1)" = "$tested_sha256"
    mkdir "$candidate_dir"
    cp dist/GrandCyclismo.html "$candidate_dir/GrandCyclismo.html"
    cmp dist/GrandCyclismo.html "$candidate_dir/GrandCyclismo.html"
    cd "$candidate_dir"
    printf '%s  GrandCyclismo.html\n' "$tested_sha256" > SHA256SUMS
    shasum -a 256 -c SHA256SUMS
)
```

On Linux, `sha256sum` can be used in place of `shasum -a 256`. A checksum
mismatch stops packaging. Keep the exact verified HTML and its checksum
together, with the notes and any required distribution notices.

Record in the handoff or candidate report: stable commit and playable hash;
candidate source commit or base commit plus uncommitted changes; candidate
path and hash; environment; and checks passed, failed, or not run. Keep the
previous verified download recoverable by commit or checksum. A failed or
missing required check leaves the candidate unready for promotion.

## Promote and recover

- Share the candidate and validation report for owner testing. Get explicit
  approval before replacing `play/GrandCyclismo.html`, even on a task
  branch. After approval, copy the exact tested file on that branch and
  verify its checksum again. Never rebuild as part of copying it.
- Commit, push, merge, tag, draft a GitHub Release, publish, or deploy only
  with explicit approval for that action. Bring changes to `main` through a
  reviewed pull request. If source or candidate bytes change after validation,
  verify the affected checks again before promotion.
- In GitHub's Pages settings, use **GitHub Actions** as the source. The CI
  workflow compares the build to the tracked playable before publishing the
  rolling `preview` prerelease and Pages from `main`. Merging a playable
  promotion to `main` therefore also deploys it when CI passes. Version tags
  trigger validation only.
- For an approved versioned release, tag the merged commit, wait for the tag
  checks to pass, and use the reviewed notes and exact tested HTML with
  its `SHA256SUMS` file in a GitHub Release draft. Mark alpha and other
  prerelease versions as prereleases. Publish the verified draft only after
  approval. Use a new version for corrections.

### Recover a previous playable

1. Identify the previous verified release artifact or the commit with the
   previous playable, and obtain its recorded SHA-256. Keep the current
   playable and newer saves backed up outside the repository.
2. In a separate task worktree, copy the archived HTML into a fresh recovery
   directory. To recover the tracked bytes by commit, use
   `git show "${previous_commit}:${previous_playable}" > "$recovery_dir/GrandCyclismo.html"`
   with `previous_commit`, `previous_playable` (the path in that commit), and
   `recovery_dir` set. Compare with the recorded
   hash; never substitute a rebuild for a verified artifact. If there is no
   prior checksum record, do not treat the extracted file as already verified.
3. Open the recovered HTML in a clean Chrome profile and try importing a
   synthetic save exported by the newer build. If the older build cannot
   load the save, keep the original save intact and report the incompatibility.
4. Record the recovery commit, checksum and checks. Present the verified
   recovery file for approval. If approved later, restore it through a
   reviewed change without rewriting history or moving an existing tag.

## OpenCode

Use `/gc/onboard`, `/gc/plan`, `/gc/isolate`, `/gc/resume`, `/gc/review`,
`/gc/validate`, `/gc/handoff`, `/gc/checkpoint`, and `/gc/finish` for local
development. Use `/gc/candidate`, `/gc/promote`, `/gc/release`, and
`/gc/rollback` for candidate and release work. These commands run in the
current session. `AGENTS.md` and `HANDOFF.md` apply across providers; the
commands and skills are shortcuts to the same workflow.
