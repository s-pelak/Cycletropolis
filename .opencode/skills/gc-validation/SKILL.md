---
name: Grand Cyclismo validation
description: Choose and run repository checks for infrastructure, gameplay, saves, rendering, physics, and simulated or real hardware.
---

Confirm the task worktree and review the diff first. For a playable candidate,
follow the core checks and checksum procedure in `docs/development.md`. Add
checks according to the systems touched:

| Change | Existing checks |
| --- | --- |
| Instructions, commands or tooling | Inspect the diff and `git diff --check`; exercise affected commands or scripts with safe inputs. |
| Saves and migrations | `node test/save.mjs`; after a build, `node test/saveui.mjs save` with synthetic data and a clean profile. |
| Physics, components and races | `node test/physics.mjs`, `node test/bikes.mjs`, `node test/race.mjs 3`; use `test/raceride.mjs` for the ride interface. |
| Rendering, worlds and UI | After a build, `node test/menu.mjs` for a local-file smoke test, plus `test/worlds.mjs`, `test/clean.mjs` or `test/perf.mjs` as relevant. Inspect screenshots or performance measurements separately from pass/fail tests. |
| Devices and resistance | After a build, `node test/ble.mjs`, `node test/devices.mjs`, and `node test/pads.mjs` as relevant. Record simulated and physical device results separately. |
| Online scaffold | `node test/online.mjs` and, where relevant, `node test/saveui.mjs online`. The schema check requires a throwaway PostgreSQL instance; confirm the database command itself succeeded. |

`npm test` already includes the Node save, physics, bike, pad, online and race
tests; avoid repeating them in the same validation run. Set `CHROME` when
needed. Read browser scripts before running them: some write screenshots or
use fixed scratch paths, so do not run conflicting tests in parallel. Report
exit status, failed assertions, missing prerequisites, checks not run, and
whether a result came from a fixture or real hardware.
