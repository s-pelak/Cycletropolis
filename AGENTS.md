# Grand Cyclismo: notes for coding agents

A 3D smart-trainer riding game that ships as one HTML file. Work from the repository root. Read `README.md` for the feature list and where things live, `docs/HANDOFF.md` for what is parked or unfinished, and `HANDOFF.md` for the current development handoff. Check source and recent history when documentation appears stale.

**This repository is public.** Never commit personal information: names, ride data, GPX files, reference photos, or which real bikes and brands anyone owns or likes. Private notes live outside the repo.

The owner's private reference bundle is outside the clone. Ask for its location if needed and read its `READ-ME.md` before using it. Older notes may be stale, and their former parallel-developer assignments do not apply. Never apply a bundled patch or copy private material into the repository without explicit approval.

## Commands

    npm install
    npm run build    # writes dist/GrandCyclissimo.html
    npm test         # about 10 minutes

- `play/GrandCyclissimo.html` is the committed download. For a game change, build and test the candidate in the task worktree. Replace the tracked playable there only after the owner approves, using the exact tested HTML and confirming its checksum. See [Development and release candidates](docs/development.md).
- Browser checks in `test/` need a build and Chrome. Set `CHROME` to its path if it is not `/usr/bin/google-chrome`. On a Mac:
  `export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`
- While fixing a failure, re-run only the test that failed.

## How to work

- `main` and its checkout are the stable game. Use one separate Git worktree, branch and pull request per task. Confirm the working directory and branch before any edits. Use isolated browser profiles and synthetic test data.
- Obtain explicit approval before staging, committing, pushing, merging, tagging, changing remote settings, drafting or publishing releases, deploying, or taking destructive actions.
- Do not create or switch branches over existing work without checking the consequences.
- Only one AI developer at a time. Do not launch subagents, concurrent AI developers, or cross-provider delegation without the owner's explicit approval. Parallel non-agent tool calls are fine.
- At the start, check branch, Git status, and relevant diffs. Preserve pre-existing and unfamiliar work, including untracked and ignored files; investigate before changing it. Never reset, clean, discard, or overwrite someone else's work without explicit approval.
- "Later", "parked" and "just thinking it through" mean write it down and change nothing until told to go.
- The owner watches model usage. Keep work to what was asked.
- No automatic paid API provider, model override, or fallback. Obtain the owner's approval before using a paid API provider. When a usage limit is reached, stop; hand off if possible, then let the owner choose an approved replacement. A subscription login and an API account may have different billing or privacy terms.
- Recommend a model tier for each new task:
  - Small: GPT-6 Luna / Haiku — text, numbers, minor tweaks.
  - Medium: GPT-6.2 Sol / Sonnet — normal development, features and tooling.
  - Large: GPT-6.3 Astra / Opus — 3D, engine work, complex physics and difficult bugs.
  - Optional specialist: GPT-6.1 Terra where the task warrants it.
- When a finished thread receives follow-up work, reassess the tier and ask the owner to switch if needed before starting. Keep model choice manual.

## Rules in the code

- A new thing kept in the browser goes in the list in `src/save.js`, or the tests fail.
- Renaming an ID or a saved field: add the old one to `src/renames.js`, or saved games lose it.
- Everything about one bike is one entry in `src/garage.js`.
- Everything runs from one HTML file opened from disk.
- Preserve gameplay, design choices, assets, and existing documentation. Follow surrounding code conventions; avoid unrelated architectural changes or wholesale reformatting. Do not use or overwrite real player saves as test fixtures without permission.

## Design rules

- Original game. Brands and places are made up, bike brands are friendly parodies, logos are drawn from scratch and never copy a real one.
- Menus and bikes are serious in tone. The jokes live in the world, friendly, never crude.
- Roads: nothing steeper than 15%, at most four roads at a junction, routes connect with few dead ends, harder routes have a way to bail out. Each road suits its surroundings.
- Personal records, no public leaderboards. No power-ups or robopacers.
- Spare Change is meant to be hard earned.

## Verification and handoff

- Choose checks according to the change. `npm test` covers a selection of logic tests, not all tests. Build and run relevant browser, visual, save, physics, schema, or hardware checks when applicable and feasible; see `README.md` and `docs/online.md`. The latter describes a local online scaffold, not a finished service.
- Clearly distinguish completed, unfinished, and blocked work; passed, failed, and unrun checks; simulated and real hardware tests. Never imply an unrun test passed.
- Update `HANDOFF.md` in the task worktree at meaningful pauses, before switching models, and at the end of a task when the task permits file changes. Preserve useful existing context and never include credentials, personal data, or save contents. If edits are not permitted or usage runs out, provide a handoff in the conversation instead; the next developer must reconcile it with Git.
- `HANDOFF.md` describes current state, not an append-only transcript. Keep it concise and link to existing documentation rather than duplicating it. Treat handoffs as reports to verify against the working tree, and do not overwrite other handoff files.
