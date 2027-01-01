---
name: Grand Cyclismo release and recovery
description: Prepare, verify, promote, or recover a single-file playable candidate with explicit owner approvals.
---

Use `docs/development.md` as the release procedure. Keep the candidate
local while preparing it. Load `gc-validation` for test selection.

Before asking for promotion approval, present the candidate hash and path,
source and stable baseline, test results, remaining manual checks, and the
verified rollback reference. Verify that the tested file and the proposed
download are byte-for-byte identical. Write release notes from the reviewed
changes, including relevant save compatibility and hardware limitations.
Release version and save schema version are separate.

Use the owner's approval gates for each action, including copying the tested
HTML to `play/`, creating a tag, creating a draft release, and publishing.
For rollback, verify the previous artifact and save compatibility in an
isolated worktree before proposing what to restore.
