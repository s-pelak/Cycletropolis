import js from '@eslint/js';
import globals from 'globals';

// Playwright callbacks execute in the page. Scope each fixture's window
// properties to the scripts that install or consume them.
const page = (files, names) => ({
  files,
  languageOptions: {
    globals: Object.fromEntries(names.split(' ').map(name => [name, 'readonly'])),
  },
});

export default [
  { ignores: ['dist/**', 'play/**', 'shots/**'] },
  js.configs.recommended,
  {
    rules: {
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-unused-vars': ['error', { caughtErrors: 'none', argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['**/*.mjs', 'eslint.config.js'],
    languageOptions: { globals: globals.nodeBuiltin },
  },
  {
    files: ['src/**/*.js', 'tools/bikes/page.js', 'test/**/*.mjs', 'tools/**/*.mjs'],
    languageOptions: { globals: globals.browser },
  },
  page(['src/main.js', 'test/**/*.mjs', 'tools/bikes/{cost,race}.mjs', 'tools/intro/play.mjs'], 'GC'),
  page(['test/audio.mjs'], 'A'),
  page(['test/ble.mjs', 'test/tune.mjs'], 'KICKR run mv'),
  page(['test/ble.mjs'], 'pin'),
  page(['test/caveui.mjs'], 'bike0 go last legs m0 ride1'),
  page(['test/clean.mjs'], 'probe raceFor'),
  page(['test/devices.mjs'], 'BT'),
  page(['test/modes.mjs'], 'mask pd press run sent tile'),
  page(['test/music.mjs'], 'an lv'),
  page(['test/opts.mjs'], 'PAD mk tap'),
  page(['test/perf.mjs'], 'BOOT D gc'),
  page(['test/prof.mjs'], 'BOOT'),
  page(['test/raceride.mjs'], 'dr go ms'),
  page(['test/ride1.mjs'], 'K KICKR pd run'),
  page(['test/signs.mjs'], 'SG'),
  page(['test/stop.mjs'], 'near on run shot'),
  page(['tools/bikes/kit.mjs'], 'show'),
  page(['tools/bikes/look.mjs'], 'ready shoot'),
];
