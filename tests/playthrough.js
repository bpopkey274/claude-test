#!/usr/bin/env node
// Plays one full run per CEO by tapping real buttons on an emulated iPhone 13, held sideways. Fails on console errors, a stuck
// screen, or a reload that loses the run. Also checks that opening a test link leaves the saved run alone.
// These taps are not clever and lose early, so each CEO also continues a run the smart bot brought to Q6, through Q8.
import { openBrowser } from './browser.js';
import { POLICIES, playRun } from './policies.js';

const { base, browser, device, close } = await openBrowser();
const problems = [];

/** A saved run at the start of Q6 with a clean record, so it's sure to reach the last quarter. */
function lateRun(ceo) {
  for (let i = 0; i < 60; i++) {
    const { g } = playRun(ceo, `late-${i}`, POLICIES.greedy, { stopAtQuarter: 6 });
    if (!g.s.over && g.s.strikes === 0) {
      g.s.targetMult = 0.1; // Wall Street is asleep: this run is about the taps, not the money
      if (!g.s.perks.includes('mulligan')) g.s.perks.push('mulligan'); // so that a Perk button is always tapped
      return JSON.stringify(g.s);
    }
  }
  throw new Error(`no late run found for ${ceo}`);
}

const used = new Set();
let led = 0;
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
    await page.locator(`.ceo-tab[data-id=${ceo}]`).tap();
    await page.locator(`[data-act=start][data-cls=${ceo}]`).tap();
  }
  const saved = () => page.evaluate(() => localStorage.getItem('ceo-sim-save-v1'));
  const has = (sel) => page.locator(sel).count();
  let taps = 0; let reloaded = !!from; let last = ''; let same = 0;
  const once = (what, n = 1) => { const k = `${JSON.parse(last || '{}').quarter}:${what}`; seen[k] = (seen[k] || 0) + 1; return seen[k] <= n; }; // so many times a quarter
  const seen = {};
  // the first thing a player could tap, in the order they'd need it. A number: at most so often a quarter.
  const SHEET = ['.sheet-action [data-act=hold]|1', '.sheet .on-ball.right|1', '.sheet [data-act=target]:not(.on)|1', '.sheet-sale [data-act=banish]:not(:disabled)|1', '.sheet [data-act=raise]:not(:disabled)|1', '.sheet [data-act=moveperk]:not(:disabled)|1', '.sheet-perk .danger[data-act=sellperk]', '.sheet-perk [data-act=sellperk]|1',
    '.sheet .primary[data-act]:not(:disabled)|19', '.sheet [data-act=launch]:not(:disabled)|1', '.sheet [data-act=relaunch]:not(:disabled)|1', '.sheet [data-act=move]:not(:disabled)|2', '.sheet [data-act=close].sheet-x'];
  const PAGE = ['[data-act=skip]', '[data-act=answer]:not(:disabled)', '[data-act=read]', '[data-act=promote]', '[data-act=swap]:not(:disabled)', '[data-act=mark]:not(.marked)|2', '.ware.is-recruit:not(.sold):not(.no)|1', '.ware.is-sale:not(.sold):not(.no)|2', '.ware.is-expense:not(.sold):not(.no)|1', '[data-act=reroll]:not(:disabled)|1', '[data-act=leaveshop]', '[data-act=agenda]:nth-child(2)', '[data-act=argue]:not(:disabled)', '[data-act=pitch]:not(:disabled)', '[data-act=concede]', '[data-act=leaveboard]', '[data-act=perk]',
    '.side-target|1', '.slot.ready|2', '.slot[data-act]|3', '.prod-new|1', '.prod-mid|2', '.mate.none|1', '.mate[data-kind=person]|2', '[data-act=swapping]:not(:disabled)|1', '.note.is-ball|1', '.score|1', '.power:not(.no)|1', '.hand-one:not(.done):not(.no)|4', '[data-act=run]'];
  while (!(await has('.over')) && taps < 900) {
    let tapped = '';
    for (const step of (await has('.sheet')) ? SHEET : PAGE) {
      const [sel, n] = step.split('|');
      if (!(await has(sel)) || (n && !once(sel, Number(n)))) continue;
      tapped = sel; used.add(step);
      break;
    }
    if (!tapped) { problems.push(`${ceo}: nothing left to tap after ${taps} taps`); break; }
    const watching = ['[data-act=run]', '[data-act=answer]:not(:disabled)'].includes(tapped) && ceo === 'pivot' && !from && !used.has('led a quarter');
    await page.evaluate((sel) => document.querySelector(sel).click(), tapped);
    taps++; used.add(tapped);
    if (watching) { // the pivot watches one whole quarter and leads it, instead of skipping
      const before = await saved();
      if (!(await has('.counting'))) continue; // something else came up first
      for (let i = 0; i < 10; i++) await page.locator('.tap-btn').tap();
      if ((await saved()) !== before) problems.push(`${ceo}: the quarter was saved before it was over`);
      await page.waitForSelector('.counting', { state: 'detached', timeout: 30000 });
      led += 10;
      const { report } = JSON.parse(await saved());
      if (report) { used.add('led a quarter'); if (report.taps !== led) problems.push(`${ceo}: tapped ${led} times, ${report.taps} counted`); }
      await page.waitForTimeout(500); // the game ignores taps for a moment, in case you're still leading
    }
    const now = await saved();
    same = now === last ? same + 1 : 0; last = now;
    if (same > 30) { problems.push(`${ceo}: stuck on ${tapped}`); break; }
    if (!reloaded && JSON.parse(now)?.quarter === 2 && JSON.parse(now).phase === 'plan') {
      reloaded = true;
      await page.goto(`${base}index.html?test=draft&ceo=emperor`); // a test link in the middle of a run
      await page.locator('[data-act=perk]').first().tap();
      await page.goto(`${base}index.html`);
      if ((await saved()) !== now) problems.push(`${ceo}: the saved run changed after opening a test link and reloading`);
    }
  }
  const s = JSON.parse(await saved());
  if (!s?.over) problems.push(`${ceo}: the run never ended`);
  const scores = await page.evaluate(() => JSON.parse(localStorage.getItem('ceo-sim-scores-v1') || '[]').length);
  if (scores !== 1) problems.push(`${ceo}: ${scores} scores recorded, expected 1`);
  if (from && s.quarter < 8) problems.push(`${ceo}: the late run ended in Q${s.quarter}, expected Q8`);
  console.log(`  ${ceo}${from ? ' from Q6' : ''}: ${s?.over?.win ? 'won' : 'lost'} in Q${s?.quarter} after ${taps} taps`);
  await context.close();
}

/** The Collection: every shelf, every item on it, and back to the start screen, without starting or saving anything. */
async function collection() {
  const page = await (await browser.newContext({ ...device, reducedMotion: 'reduce' })).newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`Collection: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`Collection: ${e.message}`));
  await page.goto(`${base}index.html`);
  await page.locator('[data-act=view][data-id=collection]').tap();
  let n = 0;
  for (const shelf of ['person', 'product', 'perk', 'expense', 'action']) {
    await page.locator(`[data-act=shelf][data-id=${shelf}]`).tap();
    const tiles = await page.locator('.tile').count();
    for (let i = 0; i < tiles; i++) {
      await page.evaluate((k) => document.querySelectorAll('.tile')[k].click(), i);
      const text = (await page.locator('.sheet').count()) ? await page.locator('.sheet').innerText() : '';
      if (text.length < 20 || /undefined|NaN|\[object/.test(text)) problems.push(`Collection: ${shelf} ${i} reads "${text}"`);
      await page.evaluate(() => document.querySelector('.sheet [data-act=close]').click());
      n++;
    }
  }
  await page.locator('[data-act=view][data-id=select]').tap();
  if (!(await page.locator('[data-act=start]').count())) problems.push('Collection: no way back to the start screen');
  if (await page.evaluate(() => localStorage.getItem('ceo-sim-save-v1'))) problems.push('Collection: it saved a run');
  console.log(`  Collection: opened ${n} items`);
}

const CEOS = ['pivot', 'emperor', 'technoking', 'patriarch'];
await Promise.all([collection(), ...CEOS.map((c) => play(c)), ...CEOS.map((c) => play(c, lateRun(c)))]);
for (const need of ['led a quarter', '[data-act=skip]', '[data-act=perk]', '[data-act=promote]', '[data-act=leaveshop]', '[data-act=swap]:not(:disabled)', '[data-act=reroll]:not(:disabled)|1', '.ware.is-recruit:not(.sold):not(.no)|1', '.ware.is-sale:not(.sold):not(.no)|2', '.ware.is-expense:not(.sold):not(.no)|1', '.sheet-sale [data-act=banish]:not(:disabled)|1', '.sheet [data-act=raise]:not(:disabled)|1', '.sheet [data-act=moveperk]:not(:disabled)|1', '.sheet-perk .danger[data-act=sellperk]', '.sheet .on-ball.right|1', '.sheet-action [data-act=hold]|1', '[data-act=agenda]:nth-child(2)', '[data-act=argue]:not(:disabled)', '[data-act=leaveboard]', '.sheet [data-act=launch]:not(:disabled)|1', '.sheet [data-act=relaunch]:not(:disabled)|1', '.sheet [data-act=move]:not(:disabled)|2', '.power:not(.no)|1', '.hand-one:not(.done):not(.no)|4', '.slot.ready|2']) if (!used.has(need)) problems.push(`no run ever used ${need}`);
// A seed has to mean the same game everywhere, so play some in Node and in the browser and compare where they end up.
const sameSeed = async (root) => {
  const { playRun, POLICIES } = await import(`${root}tests/policies.js`);
  return ['pivot', 'emperor', 'technoking', 'patriarch'].flatMap((cls) => [0, 1, 2].map((i) => {
    const { g } = playRun(cls, `same-${i}`, POLICIES.idle);
    return `${cls} same-${i}: Q${g.s.quarter} cash ${g.s.cash.toFixed(6)} rng ${g.s.rngState} people ${g.s.people.map((e) => e.name + e.level).join()} offers ${g.s.offers.map((o) => o.id).join()}`;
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
