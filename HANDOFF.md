# Current handoff

## Race menu and name correction

- Task worktree: `race-menu-cyclismo`, branch `task/race-menu-cyclismo`. The feature was first developed and tested on `f53a5d9`.
- **Races** keeps the event list and live preview visible. Hover or move focus into a category to expand just that group. Confirm on a race to enter the right-hand options, and Back to restore the race in the list. Categories remain Crits, Short Course, Mid Course, Long Course, Endurance, and Climbs, with no changes to race rules or IDs. The bike layout remains parked in [the earlier handoff](docs/HANDOFF.md).
- The map, standard menus, workout builder, Bike Shop/Garage, and dialogs share controller hints. Menu Back buttons are in the upper left; the workout builder now puts its Save actions in the lower-right footer.
- The display name, docs, and wordmarks use **Grand Cyclismo**. Existing filenames, package and save identifiers are retained for compatibility.
- Passed: clean dependency install, build, `npm test`, syntax, lint, type checks, Chrome menu smoke (simulated console and Zwift Play), race ride, workout builder, Bike Shop/Garage, and synthetic save checks (`saveui.mjs save`, `keep.mjs`). A narrow-window browser check confirmed both race panes stay visible and all 16 races appear once across the three worlds. Physical controllers/trainers were not tested.
- Preview: `dist/GrandCyclissimo.html`, SHA-256 `59880005b63ffea57c807b7e5fe0416f604d599cd13de6aeb7e4498aab097eb5`. The tracked download still awaits owner approval before replacement.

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
