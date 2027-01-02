# Current handoff

## Showcase on current main

- Worktree `showcase-current`, `task/showcase-current` from remote main
  `67c38a4` (0.4.0). The earlier `showcase` worktree remains intact.
  Tested preview `dist/GrandCyclissimo.html`, SHA-256
  `307a4c8f7078e10a7a0d4999da178afc6f7dfc785ecb7b35bda34e38970110b0`.
  Tracked download unchanged.
- Preserves Grand Cyclismo branding, controller hints and cached Garage
  shadows. Showcase starts in the lower action row or after 30 idle seconds.
  Live-angle push in, 0.7s internal fades, 2.4s pullback. Covered bikes stay
  covered. The global autosave notice can briefly appear over the scene.
- Garage Showcase stays on the repair stand, dims the surroundings and
  shelf lights, keeps the key steady and moves a soft rim light. The wide
  shots keep the stand behind the frame. Workbench components and stripped
  frame remain parked. Shop keeps its reflective turntable.
- Build, syntax, lint, types, fast tests, diff check and Chrome menu,
  showroom, garageroom and showcase checks passed. Reviewed
  `shots/garage-board.jpg`. Simulated inputs only. Long race test not
  rerun locally; see the baseline issue below.

## Race menu and name correction

- Task worktree: `race-menu-cyclismo`, branch `task/race-menu-cyclismo`, integrated with PR #16 (`a58be56`).
- **Races** keeps the event list and live preview visible. Hover or move focus into a category to expand just that group. Confirm on a race to enter the right-hand options, and Back to restore the race in the list. Categories remain Crits, Short Course, Mid Course, Long Course, Endurance, and Climbs, with no changes to race rules or IDs. The bike layout remains parked in [the earlier handoff](docs/HANDOFF.md).
- The map, standard menus, workout builder, Bike Shop/Garage, and dialogs share controller hints. Menu Back buttons are in the upper left; the workout builder now puts its Save actions in the lower-right footer.
- The display name, docs, and wordmarks use **Grand Cyclismo**. Existing filenames, package and save identifiers are retained for compatibility.
- After integration: clean install, build, syntax, lint, type checks, Chrome menu smoke (simulated console and Zwift Play), race ride, mixed-device/first-bike browser tests, and synthetic save UI checks passed. On macOS with Node 26, `npm test` fails the Tipping Point Classic adaptation assertion; the identical failure reproduces on unmodified `a58be56`. Physical controllers/trainers were not tested.
- Preview: `dist/GrandCyclissimo.html`, SHA-256 `b43e0e4303299d0744e11d06ea73387c77105a7523a9e2d0dfba8329147bc71d`. The tracked download is unchanged.

## Phase 7: release and recovery rehearsal

- Worktree: `GCycle_Development/phase-7`, branch `setup/phase-7`, based on
  `bac04a5`. The [development workflow](docs/development.md) now describes
  version selection, release notes, packaging the tested bytes, and recovery
  by checksum. No gameplay, package version, or tracked playable changed.
- The manifests agree on `0.3.0`; this was a rehearsal label, not a version
  decision or a published release. The tested HTML, `SHA256SUMS.txt`, and
  draft `RELEASE-NOTES.md` are in the ignored `dist/rehearsal-v0.3.0/`.
  The packaged HTML matched both the Chrome-tested build and the stable
  playable at `7da47a3`. SHA-256:
  `b7b0752d311cd9899168f404a674fc1b2833d2f2341c9b45cc7f3f7595a3f222`.
- The older tracked HTML from `a021757` is in `dist/recovery-a021757/`.
  Its Git blob matches, and its locally recorded SHA-256 is
  `b8af284d55631d71fd81b772330b3c74bc6b2d6cf4be1ef38b24c98465a16219`.
  This identifies the historical file verified here; there was no earlier
  published checksum record in the repo.

## Verification

- On macOS arm64 with Node v26.15.0 and npm 11.21.3, the locked install,
  full `npm test` suite, and clean build passed. The existing esbuild
  install-script policy warning did not block the build.
- The current build passed the menu smoke in Chrome 159.0.8154.113.
  The recovered HTML booted in a separate fresh Chrome context and imported
  a newer synthetic schema-2 save, preserving a bike, XP, Spare Change and a
  ride. Both local checksum manifests passed. Real hardware and the hosted
  [GitHub Actions workflow](.github/workflows/ci.yml) were not tested.

## Licensing and publication

- Original game code, artwork and audio are under the [MIT License](LICENSE).
  Third-party components and assets retain their own terms. Decide the
  intended release version before any release action.
- Approve how third-party notices will accompany the single HTML download.
  Review the Three.js MIT notice, OFL 1.1 notices for Barlow,
  Barlow Condensed, Bricolage Grotesque and the
  [logo font subsets](assets/fonts/README.md) (including any Reserved Font
  Names). Keep the public-domain and CC0
  [historical photo credits](assets/history/SOURCES.md). Outside images and
  sounds must be public domain or CC0.
  The bundled Three.js notice was not found in the HTML; the local rehearsal
  package is not ready for distribution.

## Remaining phases

- No phases beyond Phase 7 are defined in the current plan.

Ask the owner for explicit approval before starting any later phase,
including creating its worktree.

## Separate follow-up

- See [the earlier handoff](docs/HANDOFF.md) for parked work.
- Track the save-protection defect separately: `ahead()` in `src/save.js` can
  miss file-only purchases, personal records and power bests before
  `src/autosave.js` overwrites an existing save.
