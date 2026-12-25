#!/usr/bin/env node
// Plays one full run per CEO by tapping real buttons on an emulated iPhone 13. Fails on console errors, a stuck
// screen, or a reload that loses the run. Also checks that opening a test link leaves the saved run alone.
// These taps are not clever and lose early, so each CEO also continues a run the smart bot brought to Q9, through Q12.
import { openBrowser } from './browser.js';
import { POLICIES, playRun } from './policies.js';

const { base, browser, device, close } = await openBrowser();
const problems = [];

/** A saved run at the start of Q9 with a clean record, so it's sure to reach the last quarter or two. */
function lateRun(ceo) {
  for (let i = 0; i < 60; i++) {
    let snap = null;
    playRun(ceo, `late-${i}`, POLICIES.greedy, { stopAtQuarter: 10, onStep: (g) => { if (!snap && g.s.quarter === 9 && g.s.phase === 'plan') snap = JSON.stringify(g.s); } });
    if (snap && JSON.parse(snap).strikes === 0) {
      const s = JSON.parse(snap);
      if (!s.perks.includes('mulligan')) s.perks.push('mulligan'); // so that a Perk button is always tapped
      return JSON.stringify(s);
    }
  }
  throw new Error(`no late run found for ${ceo}`);
}

const used = new Set();
async function play(ceo, from = null) {
  const context = await browser.newContext({ ...device, reducedMotion: ceo === 'pivot' ? 'no-preference' : 'reduce' });
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`${ceo}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`${ceo}: ${e.message}`));
  page.on('dialog', (d) => d.accept());
  if (from) {
    await page.goto(`${base}gallery.html`);
    await page.evaluate((s) => localStorage.setItem('ceo-sim-save-v1', s), from);
    await page.goto(`${base}index.html`);
  } else {
    await page.goto(`${base}index.html?seed=browser&ceo=${ceo}`);
    await page.locator(`[data-act=start][data-cls=${ceo}]`).tap();
  }
  const saved = () => page.evaluate(() => localStorage.getItem('ceo-sim-save-v1'));
  const has = (sel) => page.locator(sel).count();
  let taps = 0; let reloaded = !!from; let last = ''; let same = 0; let seated = 0;
  while (!(await has('.over')) && taps < 250) {
    // the first thing a player could tap, in the order they'd need it
    const order = ['[data-act=skip]', '[data-act=news]:not(:disabled)', '[data-act=place]', '.seat.empty', '[data-act=fill]:not(:disabled)', '[data-act=hire]:not(:disabled)', '[data-act=ready]:not(:disabled)',
      '[data-act=choose]:not(:disabled)', '[data-act=board]:not([data-id=skip])', '[data-act=perk]', '[data-act=useperk]:not(:disabled)', '[data-act=play]:not(:disabled)', '[data-act=end]', '[data-act=next]', '[data-act=close]'];
    let tapped = '';
    for (const sel of order) {
      if (sel === '.seat.empty' && seated === JSON.parse(last || '{}').quarter) continue; // once per quarter: it can move people back and forth
      if (sel === '[data-act=hire]:not(:disabled)' && taps % 3) continue;
      if (await has(sel)) { tapped = sel; break; }
    }
    if (!tapped) { problems.push(`${ceo}: nothing left to tap after ${taps} taps`); break; }
    await page.evaluate((sel) => document.querySelector(sel).click(), tapped);
    taps++; used.add(tapped);
    if (tapped === '[data-act=end]' && ceo === 'pivot' && !used.has('led a quarter')) { // once: watch a whole quarter and lead it
      used.add('led a quarter');
      const before = await saved();
      for (let i = 0; i < 10; i++) await page.locator('.tap-btn').tap();
      if ((await saved()) !== before) problems.push(`${ceo}: the quarter was saved before it was over`);
      await page.waitForSelector('.stage', { state: 'detached', timeout: 30000 });
      const { results } = JSON.parse(await saved());
      if (results.taps !== 10) problems.push(`${ceo}: tapped 10 times, ${results.taps} counted`);
      await page.waitForTimeout(500); // the game ignores taps for a moment, in case you're still leading
    }
    if (taps === 40) { // open a Perk from the strip and close it again
      await page.evaluate(() => document.querySelector('.perk-chip')?.click());
      if (await has('.sheet .perk-status, .sheet .is-perk')) { used.add('perk sheet'); await page.evaluate(() => document.querySelector('.sheet-x').click()); }
    }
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
  if (from && s.quarter < 11) problems.push(`${ceo}: the late run ended in Q${s.quarter}, expected Q11 or Q12`);
  console.log(`  ${ceo}${from ? ' from Q9' : ''}: ${s?.over?.win ? 'won' : 'lost'} in Q${s?.quarter} after ${taps} taps`);
  await context.close();
}

const CEOS = ['pivot', 'emperor', 'technoking', 'patriarch'];
await Promise.all([...CEOS.map((c) => play(c)), ...CEOS.map((c) => play(c, lateRun(c)))]);
for (const need of ['led a quarter', '[data-act=skip]', '[data-act=perk]', '[data-act=useperk]:not(:disabled)', 'perk sheet']) if (!used.has(need)) problems.push(`no run ever used ${need}`);
// A seed has to mean the same game everywhere, so play some in Node and in the browser and compare where they end up.
const sameSeed = async (root) => {
  const { playRun, POLICIES } = await import(`${root}tests/policies.js`);
  return ['pivot', 'emperor', 'technoking', 'patriarch'].flatMap((cls) => [0, 1, 2].map((i) => {
    const { g } = playRun(cls, `same-${i}`, POLICIES.idle);
    return `${cls} same-${i}: Q${g.s.quarter} cash ${g.s.cash.toFixed(6)} rng ${g.s.rngState} staff ${g.s.staff.map((e) => Object.values(e.stats).join('')).join()}`;
  }));
};
const inNode = await sameSeed(new URL('../', import.meta.url).href);
const page = await (await browser.newContext(device)).newPage();
await page.goto(`${base}gallery.html`);
const inBrowser = await page.evaluate(`(${sameSeed})('${base}')`);
const differ = inNode.filter((line, i) => line !== inBrowser[i]);
if (differ.length) problems.push(`${differ.length} of ${inNode.length} seeds play differently in Node and in the browser, e.g. ${differ[0].split(':')[0]}`);

await close();
problems.forEach((p) => console.log(`✗ ${p}`));
console.log(problems.length ? `✗ ${problems.length} problem(s)` : '✓ full runs work on an emulated iPhone 13, no console errors');
process.exitCode = problems.length ? 1 : 0;
