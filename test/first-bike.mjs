// Check the no-bike route from the device screen with empty browser storage.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { priceOf } from '../src/garage.js';
import { START_CHANGE } from '../src/purse.js';

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + process.cwd() + '/dist/GrandCyclissimo.html?q=low&still');
  await page.waitForFunction(() => window.GC, null, { timeout: 90000 });
  const simulate = () => page.evaluate(() => {
    GC.go('set');
    document.querySelector('[data-o=dev]').click();
    document.querySelector('[data-do=simride]').click();
  });
  await page.evaluate(() => GC.hold(true));
  const purse = () => page.evaluate(() => [GC.purse.spareChange, GC.purse.bikes]);
  assert.deepEqual(await purse(), [START_CHANGE, []]);
  await simulate();
  await page.waitForFunction(() => document.querySelector('.shr.ready'), null, { timeout: 60000 });
  assert.equal(await page.evaluate(() => !!GC.ride), false);
  await page.evaluate(() => {
    GC.room.run(3, .1);
    GC.room.go('spectre');
    GC.room.run(4, .1);
    GC.room.buy();
    GC.room.run(4, .1);
  });
  assert.deepEqual(await purse(), [START_CHANGE - priceOf('spectre'), ['spectre']]);
  assert.equal(await page.evaluate(()=>GC.S.wh.spectre),'roadAlloy');
  await page.keyboard.press('Escape');
  await simulate();
  assert.equal(await page.evaluate(() => !!GC.ride && !GC.room.open), true);
  assert.equal(await page.evaluate(()=>GC.bike.wheels),'roadAlloy');
  assert.deepEqual(errors, []);
  console.log('First bike purchase and simulated ride passed');
} finally {
  await browser.close();
}
