# Current handoff

## 0.4.1 alpha candidate

- `task/release-0.4.1-alpha` includes bike commits `3fa90df` and `c856a47`,
  from stable `5de2db9`. The release changes standardize Grand Cyclismo
  branding and filenames, add build and Chrome checks, and prepare Pages
  and the rolling preview from passing `main` builds.
- Local candidate: `dist/GrandCyclismo.html`, SHA-256
  `93d7232b12fa22e0a90a663e535c0cbad7b6992a1e846df930fafccd27b5b7b5`.
  Package and draft notes: `dist/release-v0.4.1-alpha/` in the release
  worktree. The owner approved promoting these exact bytes as
  `play/GrandCyclismo.html` and opening a pull request. The version tag and
  GitHub release are separate from the playable promotion.
- On macOS arm64 with Node 22.24.0, npm 11.21.3 and Chrome 159, both locked
  builds matched. Syntax, lint, types, full logic tests, workflow lint,
  Chrome menu, simulated devices, first purchase, synthetic saves and group
  rides, Garage, Showcase, browser persistence, and fleet checks passed.
  The fleet check covered 112 bikes, 38 wheelsets and 7,027 upgrade fits.
  No physical hardware or hosted runs yet.
- Existing saves restore in the alpha using compatibility aliases.
  Recovery HTML extracted from `5de2db9` matched its prior SHA-256
  `307a4c8f7078e10a7a0d4999da178afc6f7dfc785ecb7b35bda34e38970110b0`.
  In Chrome it imported a synthetic 0.4.0-format backup and rejected a new
  alpha backup without modifying progress. Keep pre-upgrade backups.
- The single HTML carries built-in notices. Logo subsets have new internal
  names; copyright records and glyph outlines, maps and metrics were verified
  unchanged. Refer to [the release procedure](docs/development.md) for promotion.

## Bike prototypes

- `task/bike-prototypes` from `origin/main` at `5de2db9`. Local review:
  `shots/review.html` (ignored, keep the PNGs alongside it). Preview:
  historical playable in that worktree's `dist/`, SHA-256
  `72be63741859df4ad0c08ffbe9ff772d360af960794b668e99792075e37d91fe`.
  Tracked download unchanged. `shots/Bike-Catalog.html` is a standalone
  review of 112 builds and the Tune categories, predating the latest
  drivetrain changes. Current: `shots/ring-review.png`, `shots/cass-review.png`.
  Regenerate with `shots/catalog.mjs` then `shots/pack-catalog.mjs` (Chrome).
- `npm run test:fleet` (set CHROME) checks 112 builds and 38 wheelsets.
  `shots/fleet.csv` records factory equipment, cockpit, crank, derailleur
  and clearance review. Updated chainlines, BB shells and stay sections
  cleared all 85 pitch-circle crossings. Zero sampled clearance flags.
  Check tyre envelopes, oval rings, pivot hardware and actual ride GPU
  cost separately. The sweep checks painted frame geometry only.
  `shots/fleet-upgrades.json`: 7,027 individual fits passed. Tea Line's
  hub gear excludes cassette, derailleur and pulley options.
- Factory alloy below 1,500 Spare Change, carbon from 1,500 (upper Mid).
  Both unmarked, neutral stats. New purchases store the wheel by bike
  in `settings.wh`. Legacy discipline entries remain fallbacks. Factory
  sets stay specific to each bike; purchased wheels remain reusable.
  Group, brake and saddle choices include inferred tier matches. S5,
  Áspero, Epic World Cup and Tarmac specs informed the selection. No
  complete manufacturer-by-manufacturer verification or economy rebalance.
- Tune now offers 5 disc brake kits and 3 saddles. Prices are provisional,
  ride stats neutral. Uses existing part ownership and fit save fields.
  Motif is standard on Meh. Drop-bar kits retain the groupset controls.
  References for saddle profiles: Volt, Tempo Argo and Power. Brake families:
  Dura-Ace, Red HRD, XTR Trail, Motive Ultimate and Tech 4 V4. Dimensions
  and finishes are approximations. Individual reference review remains open.
- 85 builds use the continuous down tube. Checked frame attributes for all
  112 and both wheels of 32 sets. Rim widths estimated by family. Wavy
  profiles align with spoke ends, valves and lettering. Check real GPU
  performance and individual tube shapes before promoting.
- Hub prints share the rim atlas on both wheels. Branded sets use the wheel maker
  as a proxy. Ceramic bearings retain that shell and add a bearing mark.
  See `shots/brands.png`. Tune centers the camera on the front axle.
  Of 37 MTB builds only Meh and C-Works Meh use the integrated cockpit.
  All geared derailleur builds now use the detailed linkage. MTB cranks
  use direct mounts; road and gravel use maker-specific spiders. The
  shared parts material has a transmission variant for machined teeth and
  view-dependent oil-slick metal. Check individual era and group matches.
  Next: Five and Loin fork, tubes and cockpit distinctions, then remaining
  photo comparisons and decal placement. No individual sign-off yet.
- Asphalt, Cumference and Meh use measured stack, reach and wheelbase with
  shared rider crank height and wheel radius. Original Capitalized and Sirvélo
  artwork is shared across their ranges. Fork and stay printing is opt-in
  per frame. Only Asphalt gets a frame brand on its fork. Meh uses the
  recessed World Cup shock layout and a seatstay inscription. Cumference's
  model label on top is an inference; its side profile shows only the brand.
  Prioritize showroom realism, accurate silhouettes, finishes and decal
  locations over tiny controls and fasteners. Other frames remain for later.
- The three rear mechanisms have distinct housings, guards and linkage
  profiles. Upgrades share the frame's linkage, with maker-specific covers,
  finishes, model lettering and pulley options. Pulley sizes are estimates.
  `node test/bike-clearance.mjs`
  samples frame clearance against crank/ring sweeps, chain length and
  layout dimensions. All three passed; this is not an all-parts collision test.
- MTB refinement: `src/xc.js` supplies the integrated cockpit, computer,
  short saddle, cage, bottle and cranks. Meh uses a rigid post and external
  binder, revised seat junction, direct-mount ring and distinct finishes.
  Preserve riding detail near main; spend extra geometry in the showroom.
  The close-up gallery starts on Meh. Its display shader adds brushed
  steel and rubber.
- Meh has Motif levers and calipers, hose boots, a top cap and socket
  heads that follow bolt colors. Measured frames now carry the down tube
  into the head tube. See `shots/joints.png` for the three junctions.
- `node test/bike-upgrades.mjs` (set CHROME) checks part fits across
  the prototypes for distinct mesh/material or decal data and restoration
  of stock, plus oval chain animation with upgraded cages and wheel changes.
  A data difference does not prove visibility from every view.
  Hub and cup finishes are inferred. Oval wrap is a visual approximation;
  gearing and existing prices and stats are unchanged.
- Shared changes: RockSocks/Wolv lettering, straight conventional MTB fork
  lowers, tire printing, three MTB and three gravel tread patterns, cable
  routing by fitted group, and three drivetrain finish tiers. The current
  generation choices are in `electronicGroup` and `componentTier` in
  `src/garage.js`. Dream stock groups all resolve to high. C-Works Meh
  uses the silver/graphite Double-X finish. Frame paint sheen matching
  remains open. No changes to tire stats.
- Display staging: `displayPhase` aligns the forward drive arm with the
  rear axle to pivot/BB line. Tire lettering centers on the valve on both
  faces and spins with the wheel. See `shots/valves.png` and `shots/xc-side.png`.
- Sidewall colors use a dedicated casing marker. `test/bike-clearance.mjs`
  checks both wheels for unintended changes outside the cream sidewalls;
  `shots/sidewall-fix.png` compares black and cream Thunder Blurt tires.
- Garage test passed preview, purchase, reload and fitting options across
  three disciplines. A missing tire grade now leaves the tread label blank.
  Save and persistence tests passed.
- Build, syntax, lint, fast tests, Chrome menu, Showcase and a Meh ride
  render passed. Meh display / ride / distant: 145408 / 119526 / 17034
  triangles, 27 / 27 / 7 draws (main near 118208). Asphalt and Cumference
  are at 108–114k / 90–97k / ~14k, 25 / 25 / 7 draws.
  Software rendering; hardware FPS unverified.
  `npm test` passed the fast suite, then failed Tipping Point Classic;
  repeated with `node test/race.mjs 3` and reproduced with unmodified
  baseline sources on Node 26. No race changes.

## Showcase on current main

- Worktree `showcase-current`, `task/showcase-current` from remote main
  `67c38a4` (0.4.0). The earlier `showcase` worktree remains intact.
  Tested preview in that worktree's `dist/`, SHA-256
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
- This change introduced the **Grand Cyclismo** display name and wordmarks. The 0.4.1 alpha extends that naming to files and current storage identifiers.
- After integration: clean install, build, syntax, lint, type checks, Chrome menu smoke (simulated console and Zwift Play), race ride, mixed-device/first-bike browser tests, and synthetic save UI checks passed. On macOS with Node 26, `npm test` fails the Tipping Point Classic adaptation assertion; the identical failure reproduces on unmodified `a58be56`. Physical controllers/trainers were not tested.
- Historical preview SHA-256: `b43e0e4303299d0744e11d06ea73387c77105a7523a9e2d0dfba8329147bc71d`.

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
