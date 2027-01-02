<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="assets/logo/logo-on-light.svg">
    <img src="assets/logo/logo-on-dark.svg" alt="Grand Cyclismo" width="420">
  </picture>
</p>

# Grand Cyclismo

[![Build and test](https://github.com/s-pelak/GCycle_App/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/s-pelak/GCycle_App/actions/workflows/ci.yml)

A 3D riding game for smart trainers. It runs in one HTML file in Google Chrome or Microsoft Edge, with nothing to install.

**[Play in your browser](https://s-pelak.github.io/GCycle_App/)** · **[Download the rolling preview](https://github.com/s-pelak/GCycle_App/releases/tag/preview)** · **[Versioned releases](https://github.com/s-pelak/GCycle_App/releases)**

For offline play, download `GrandCyclismo.html` from a release or use the [copy on `main`](play/GrandCyclismo.html) and open it in desktop Chrome or Edge. New riders start with 750 Spare Change. Buy your first bike in the Bike Shop, then connect a trainer under **Options → Devices**, or choose **Ride with the keyboard**.

**[Device setup and troubleshooting](docs/devices.md)** covers the Wattbike Atom, Garmin heart rate, Zwift controllers, platform limits and testing.

## What works

- Bluetooth FTMS and experimental ANT+ FE-C trainer control for hills, ERG power and ERG heart rate
- Separate Bluetooth and ANT+ power, cadence and heart rate sensors, live readings and local pairing profiles
- Virtual shifting: most road and gravel bikes have 24 gears, most mountain bikes have 12, with adjustable spacing
- Remappable Zwift Play, Click and Ride inputs, plus PlayStation and Xbox controllers
- Simulation, Hybrid and Arcade riding modes
- Routes and free roam across Crankwater Valley, Cloud County and Trailville, with climbs, sprints and power challenges tracked as personal records
- Races against computer riders, plus workouts, tutorials and FTP tests in the Pain Cave
- Switch between virtual gears, ERG and heart rate ERG while you ride; the shift buttons move the target
- Earn levels and Spare Change from real rides. Spend Spare Change on bikes in the Bike Shop, and on wheels, parts and servicing in the Garage
- Export completed rides as `.fit` or `.tcx` files
- Cinematic Showcase views in the Bike Shop and Garage, plus fitted brake kits and saddles in Tune

In **Races**, each world shows the categories it has events for: **Crits**, **Short Course**, **Mid Course**, **Long Course**, **Endurance**, and **Climbs**. The course brackets are based on typical ride time; the preview shows your estimated time. Move over a category to expand it, or over a race to preview it. Press A (✕ on PlayStation) or click a race to move into its options. Back returns to the same race in the list. Controller hints are shown on the map and in menus.

## Saves and privacy

Progress is stored in your browser (with an automatic IndexedDB/OPFS mirror). For a portable backup across builds or computers, open **Options → Save file** in Chrome and choose a folder outside this repository, or click **Download backup**. With folder access granted, the game writes `Grand Cyclismo save.json` after rides and when you leave the Bike Shop or Garage with changes. Use **Load a save file** (or drag and drop a `.json` save) to restore or merge progress. Backups from older versions still import.

The hosted game and the downloaded file have separate browser storage. Export and import a portable backup when moving between them.

Save files can contain rider settings, personal records and recent ride history. Keep personal saves, backups and ride exports outside this public repository. Git ignores the game's standard save and backup names; a renamed copy may still show up in `git status`.

## Build and check

Use a separate task worktree for development. See [Development and release candidates](docs/development.md) for the worktree, validation, promotion, and rollback workflow.

From the repository root, use Node.js 22.13 or newer in the 22.x series to match CI:

    npm ci               # install the locked dependencies
    npm run check:syntax # parse JavaScript in src/, test/, tools/
    npm run lint         # check JavaScript in the game, tests and tools
    npm run check:types  # run TypeScript in no-emit mode on src/util.js
    npm run test:fast    # saves, physics, workouts, bikes, controllers, and core logic
    npm test             # core checks, then the longer race simulation
    npm run build        # write dist/GrandCyclismo.html
    npm run package      # build the game and dist/SHA256SUMS
    npm run check        # run syntax, lint, types, tests and packaging in sequence
    npm run test:smoke   # Playwright menu smoke test against dist/GrandCyclismo.html
    npm run test:fleet   # stock geometry, wheelsets and individual Tune fits (Chrome)
    npm run test:browser # test a mixed-device ride and the first bike purchase

The browser checks use Chrome at `/usr/bin/google-chrome` (or `CHROME` if set). They need no physical devices. Further checks in `test/` include `devices.mjs`, `ble.mjs` and `opts.mjs`.

`test:fleet` runs from source and writes `shots/fleet.csv` and `shots/fleet-upgrades.json`.
Clearance flags in the CSV are conservative sweep estimates for visual inspection.
The three measured layouts have separate clearance assertions. Upgrade checks compare
mesh and decal data for one option at a time, plus selected chain and pulley combinations.

For new files, use the defaults in `.editorconfig`: UTF-8, LF line endings, a final newline, and two-space indentation for JavaScript and JSON. Follow the surrounding style when editing existing files.

ESLint applies its recommended JavaScript rules. The [baseline](eslint-suppressions.json) tracks existing unused variables and redundant assignments by file and rule. Increases fail lint. When you remove an existing violation, run `npx eslint . --prune-suppressions` and commit the reduced baseline.

## Builds and releases

[GitHub Actions](.github/workflows/ci.yml) runs syntax, lint, types, logic tests, and Chrome checks with simulated inputs. It also compares the build with the tracked download and keeps the tested HTML and its checksum as a workflow artifact for 14 days.

A passing build of `main` updates the [rolling preview](https://github.com/s-pelak/GCycle_App/releases/tag/preview) and publishes the same game to [GitHub Pages](https://s-pelak.github.io/GCycle_App/). For a fixed download with release notes, choose a version from [GitHub Releases](https://github.com/s-pelak/GCycle_App/releases). To verify a download, save `GrandCyclismo.html` and `SHA256SUMS` together and run `shasum -a 256 -c SHA256SUMS` (or `sha256sum -c SHA256SUMS`).

Version tags match the package version, for example `v0.4.1-alpha`. The pipeline checks tagged builds; versioned releases are drafted and published separately after approval. See [the release procedure](docs/development.md).

## Where things are

- `src/main.js`, `src/ui.css`: game loop, menus, ride screen
- `src/trainer.js`, `src/pads.js`: Bluetooth trainer, power meter, heart rate and controllers
- `src/devices.js`: Bluetooth discovery and remembered devices
- `src/ant.js`, `src/equipment.js`, `src/ride-controls.js` for WebUSB, sensor assignments and controller settings
- `src/clean.css`: the clean look on every screen, loaded last; `test/clean.mjs` pictures each screen and `test/contrast.py` measures how readable the words are
- `src/cave.js`, `src/cave.css`: the Pain Cave screens, and what runs while you train. A new section goes in with `cave.add`
- `src/workouts.js`: the workout library and what the builder does. A workout is one line of text, such as `10m 45-75, 3x(8m 90, 4m 55)`
- `src/drills.js`: the challenges, tutorials and FTP tests, and how each is judged
- `src/medals.js`: the medals you have won
- `src/keep.js`: makes sure the saved game is there when the game is opened as a file
- `src/bikes.js`, `src/sim.js`: gears, shift feel, ride physics
- `src/garage.js`, `src/bikekit.js`, `src/logos.js`: bikes, wheels and their logos. Everything about one bike (name, price, numbers, shape, colors, top tier) is one entry in `src/garage.js`. Its ID is its name, so `superSaga` is the Loredale Super Saga
- `src/renames.js`: IDs and saved-game fields that have been renamed. Rename an ID and add the old one here, or saved games lose it
- `src/showroom.js`, `src/cloth.js`, `src/covers.js`: the Bike Shop and the Garage, and the sheets the bikes hide under
- `src/wear.js`: how bikes wear and get dirty as you ride, and what a service puts right
- `src/parts.js`, `src/studio.js`: the parts you can fit and what each one does, and the studio they are fitted in
- `src/mapmenu.js`: the 3D map that is the main menu
- `src/races.js`: the 16 races, what they pay and how the field learns your level. `src/racesim.js` is how the other riders race: bunches, attacks, tired legs, sprints. `src/raceplay.js` puts a race in the game, and `src/race.css` is its look. `test/race.mjs` rides every race with pretend riders and fails if one gets too easy or too hard; `test/raceride.mjs` races one in Chrome
- `src/rider.js`, `src/social.js`: riders
- `src/save.js`, `src/autosave.js`: the save file. A new thing kept in the browser has to be added to the list in `src/save.js`, or the tests fail
- `src/online/`, `server/`: a scaffold for accounts, group rides and PR compares, see [docs/online.md](docs/online.md)
- `src/map.js`, `src/routes.js`, `src/segs.js`: roads, routes, climbs and sprints
- `src/world.js`, `src/kit.js`, `src/env.js`, `src/city.js`: land, models, sky, water, towns
- `src/map.js`, `src/worlds.js`: the world you are in and how to add one. `src/hubmap.js` is Crankwater Valley, `src/cloudmap.js` is Cloud County, and `src/trailmap.js` is Trailville. A world on the `DRAFT` list in `src/main.js` can be reached by road but is not on the menu yet. Its landmarks on the menu map go in `SITES` in `src/mapmenu.js`, and the road signs to other worlds in `WAYS`. The roads themselves are laid by `tools/ways.mjs`, which runs after a world's network is made
- `src/house.js`, `src/studio.js`, `src/medal.js`: the house you come home to, the garage and its trophy case. The case reads the saved medals (`src/medals.js`)
- `tools/`: road network, route and map-drawing scripts

All models, textures and maps are made by the code. The music is original, and the game sounds are made by the scripts in `tools/sound/`. The brands and places are made up, and the bike brands are jokes. The game is not connected to Zwift, Wahoo, SRAM or any bike maker.

## License

Original project code, artwork, and audio are available under the [MIT License](LICENSE). Outside images and sounds must be public domain, including material dedicated to the public domain under CC0. See the [historical image credits](assets/history/SOURCES.md). Third-party libraries and fonts retain their own licenses; see the [logo font sources](assets/fonts/README.md).

The standalone HTML includes the project and third-party notices.
