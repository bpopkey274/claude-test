#!/usr/bin/env node
// Phone-sized screenshots of the main screens and the gallery (emulated iPhone 13), and a check for console errors.
//   node tests/screenshots.js [outDir] [--only perk,moves]
// Needs Playwright with Chromium. CI runs this on every pull request (.github/workflows/screenshots.yml).
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { openBrowser } from './browser.js';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const OUT = args[0] && !args[0].startsWith('--') ? args[0] : 'screenshots';
const SHOTS = [
  ['start', 'index.html?test=start'],
  ['draft', 'index.html?test=draft&ceo=pivot', true],
  ['staff', 'index.html?test=staff&ceo=pivot&q=5', true],
  ['employee', 'index.html?test=employee&ceo=pivot&q=5'],
  ['curveball', 'index.html?test=curveball&ceo=technoking&q=5&id=whale'],
  ['moves', 'index.html?test=moves&ceo=technoking&q=5', true],
  ['results-animation', 'index.html?test=results_play&ceo=emperor&q=5', false, 3000],
  ['results', 'index.html?test=results&ceo=emperor&q=5'],
  ['perk-details', 'index.html?test=owned&ceo=patriarch&q=5&id=shredder'],
  ['perk', 'index.html?test=perk&ceo=technoking&q=5', true],
  ['board', 'index.html?test=board&ceo=patriarch&q=5', true],
  ['stats', 'index.html?test=stats&ceo=patriarch&q=8', true],
  ['won', 'index.html?test=won&ceo=pivot'],
  ['staff-drama', 'index.html?test=staff&ceo=technoking&q=5&id=jetski', true],
  ['pixel-style', 'index.html?test=perk&ceo=emperor&q=5&style=pixel'],
  ['memo-style', 'index.html?test=moves&ceo=emperor&q=5&style=memo'],
  ['gallery-basics', 'gallery.html'],
  ['gallery-perks', 'gallery.html?only=perk', true],
  ['gallery-moves', 'gallery.html?only=move', true],
  ['gallery-curveballs', 'gallery.html?only=curveball', true],
  ['gallery-compare', 'gallery.html?only=power&compare=memo'],
];

const { base, browser, device, close } = await openBrowser();
await mkdir(OUT, { recursive: true });
const context = await browser.newContext({ ...device, reducedMotion: 'reduce' });
const problems = [];
await Promise.all(SHOTS.filter(([name]) => !only || only.includes(name)).map(async ([name, url, full, playFor]) => {
  const page = await context.newPage();
  if (playFor) await page.emulateMedia({ reducedMotion: 'no-preference' });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`${name}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  await page.goto(base + url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  if (await page.locator('text=BAD TEST LINK').count()) problems.push(`${name}: bad test link`);
  if (playFor) { await page.locator('[data-act="end"]').click(); for (let i = 0; i < 12; i++) await page.locator('.tap-btn').tap(); await page.waitForTimeout(playFor); } // the quarter, part way through
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0 && !url.includes('compare')) problems.push(`${name}: scrolls sideways by ${wide}px`);
  if (full) { // fixed bars would float in the middle of a full-page shot
    await page.addStyleTag({ content: '.tabs,.plan-bar,.topbar,.money,.g-bar{position:static!important;transform:none!important}#app{padding-bottom:0!important}' });
  }
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: !!full });
  const touched = await page.evaluate(() => Object.keys(localStorage));
  if (touched.length) problems.push(`${name}: a test link wrote to localStorage: ${touched}`);
  await page.close();
}));
await close();
console.log(`${only ? only.length : SHOTS.length} screenshots in ${OUT}/`);
problems.forEach((p) => console.log(`✗ ${p}`));
process.exitCode = problems.length ? 1 : 0;
