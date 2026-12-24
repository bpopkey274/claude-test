#!/usr/bin/env node
// Plays one full run per CEO by tapping real buttons on an emulated iPhone 13. Fails on console errors, a stuck
// screen, or a reload that loses the run. Also checks that opening a test link leaves the saved run alone.
import { openBrowser } from './browser.js';

const { base, browser, device, close } = await openBrowser();
const problems = [];

async function play(ceo) {
  const context = await browser.newContext({ ...device, reducedMotion: ceo === 'pivot' ? 'no-preference' : 'reduce' });
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`${ceo}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`${ceo}: ${e.message}`));
  page.on('dialog', (d) => d.accept());
  await page.goto(`${base}index.html?seed=browser&ceo=${ceo}`);
  await page.locator(`[data-act=start][data-cls=${ceo}]`).tap();
  const saved = () => page.evaluate(() => localStorage.getItem('ceo-sim-save-v1'));
  const has = (sel) => page.locator(sel).count();
  let taps = 0; let reloaded = false; let last = ''; let same = 0; let seated = 0;
  while (!(await has('.over')) && taps < 250) {
    // the first thing a player could tap, in the order they'd need it
    const order = ['[data-act=skip]', '[data-act=news]:not(:disabled)', '[data-act=place]', '.seat.empty', '[data-act=fill]:not(:disabled)', '[data-act=hire]:not(:disabled)', '[data-act=ready]:not(:disabled)',
      '[data-act=choose]:not(:disabled)', '[data-act=board]:not([data-id=skip])', '[data-act=perk]', '[data-act=play]:not(:disabled)', '[data-act=end]', '[data-act=next]', '[data-act=close]'];
    let tapped = '';
    for (const sel of order) {
      if (sel === '.seat.empty' && seated === JSON.parse(last || '{}').quarter) continue; // once per quarter: it can move people back and forth
      if (sel === '[data-act=hire]:not(:disabled)' && taps % 3) continue;
      if (await has(sel)) { tapped = sel; break; }
    }
    if (!tapped) { problems.push(`${ceo}: nothing left to tap after ${taps} taps`); break; }
    await page.evaluate((sel) => document.querySelector(sel).click(), tapped);
    taps++;
    if (tapped === '.seat.empty') seated = JSON.parse(await saved()).quarter;
    const now = await saved();
    same = now === last ? same + 1 : 0; last = now;
    if (same > 12) { problems.push(`${ceo}: stuck on ${tapped}`); break; }
    if (!reloaded && JSON.parse(now)?.quarter === 3) {
      reloaded = true;
      await page.goto(`${base}index.html?test=perk&ceo=emperor&q=5`); // a test link in the middle of a run
      await page.locator('[data-act=perk]').first().tap();
      await page.goto(`${base}index.html`);
      if ((await saved()) !== now) problems.push(`${ceo}: the saved run changed after opening a test link and reloading`);
    }
  }
  const s = JSON.parse(await saved());
  if (!s?.over) problems.push(`${ceo}: the run never ended`);
  const scores = await page.evaluate(() => JSON.parse(localStorage.getItem('ceo-sim-scores-v1') || '[]').length);
  if (scores !== 1) problems.push(`${ceo}: ${scores} scores recorded, expected 1`);
  console.log(`  ${ceo}: ${s?.over?.win ? 'won' : 'lost'} in Q${s?.quarter} after ${taps} taps`);
  await context.close();
}

await Promise.all(['pivot', 'emperor', 'technoking', 'patriarch'].map(play));
await close();
problems.forEach((p) => console.log(`✗ ${p}`));
console.log(problems.length ? `✗ ${problems.length} problem(s)` : '✓ full runs work on an emulated iPhone 13, no console errors');
process.exitCode = problems.length ? 1 : 0;
