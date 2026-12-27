#!/usr/bin/env node
// Phone-sized screenshots of the main screens and the gallery (emulated iPhone 13), and a check for console errors.
//   node tests/screenshots.js [outDir] [--only perk,actions]
// Needs Playwright with Chromium. CI runs this on every pull request (.github/workflows/screenshots.yml).
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { openBrowser } from './browser.js';

const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1].split(',') : null;
const OUT = args[0] && !args[0].startsWith('--') ? args[0] : 'screenshots';
const SCREENS = [ // [name, address, whole page?, milliseconds to let the quarter play]
  ['start', 'test=start', true],
  ['collection', 'test=collection', true],
  ['collection-perks', 'test=collection&id=perk', true],
  ['collection-item', 'test=collection&id=action:marketing'],
  ['draft', 'test=draft&ceo=pivot', true],
  ['plan', 'test=plan&ceo=pivot&q=5', true],
  ['product', 'test=product&ceo=pivot&q=5'],
  ['person', 'test=person&ceo=pivot&q=5'],
  ['place', 'test=place&ceo=pivot&q=5'],
  ['launch', 'test=launch&ceo=emperor&q=5'],
  ['plan-screen', 'test=plan&ceo=technoking&q=4'],
  ['ball', 'test=ball&ceo=pivot&q=5', true],
  ['action', 'test=action&ceo=pivot&q=5'],
  ['recruit', 'test=recruit&ceo=technoking&q=5', true],
  ['hire', 'test=hire&ceo=patriarch&q=3'],
  ['swap', 'test=swap&ceo=patriarch&q=5'],
  ['run', 'test=run&ceo=emperor&q=5', false, 2500],
  ['curveball', 'test=curveball&ceo=technoking&q=5&id=whale', true],
  ['staff-drama', 'test=drama&ceo=technoking&q=5&id=jetski', true],
  ['results', 'test=results&ceo=emperor&q=5', true],
  ['missed', 'test=missed&ceo=emperor&q=5', true],
  ['promote', 'test=promote&ceo=pivot&q=5'],
  ['board', 'test=board&ceo=patriarch&q=4', true],
  ['boardwon', 'test=boardwon&ceo=patriarch&q=4', true],
  ['perk', 'test=perk&ceo=technoking&q=5', true],
  ['agenda', 'test=agenda&ceo=emperor&q=4', true],
  ['targets', 'test=targets&ceo=emperor&q=5'],
  ['perk-details', 'test=owned&ceo=patriarch&q=5&id=shredder'],
  ['stats', 'test=stats&ceo=patriarch&q=8', true],
  ['feed', 'test=feed&ceo=technoking&q=8', true],
  ['won', 'test=won&ceo=pivot', true],
  ['lost', 'test=lost&ceo=patriarch', true],
];
const SHOTS = [
  ...SCREENS.map(([name, query, ...rest]) => [name, `index.html?${query}`, ...rest]),
  ...SCREENS.map(([name, query, ...rest]) => [`korean-${name}`, `index.html?${query}&lang=ko`, ...rest]),
  ['pixel-style', 'index.html?test=perk&ceo=emperor&q=5&style=pixel'],
  ['memo-style', 'index.html?test=plan&ceo=emperor&q=5&style=memo'],
  ['gallery-basics', 'gallery.html'],
  ['gallery-products', 'gallery.html?only=product', true],
  ['gallery-actions', 'gallery.html?only=action', true],
  ['gallery-perks', 'gallery.html?only=perk', true],
  ['gallery-curveballs', 'gallery.html?only=curveball', true],
  ['gallery-compare', 'gallery.html?only=power&compare=memo'],
];

const { base, browser, device, close } = await openBrowser();
await mkdir(OUT, { recursive: true });
const context = await browser.newContext({ ...device, reducedMotion: 'reduce' });
const problems = [];
const queue = SHOTS.filter(([name]) => !only || only.includes(name));
async function shoot([name, url, full, playFor]) {
  const page = await context.newPage();
  if (playFor) await page.emulateMedia({ reducedMotion: 'no-preference' });
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push(`${name}: ${m.text()}`); });
  page.on('pageerror', (e) => problems.push(`${name}: ${e.message}`));
  await page.goto(base + url, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  if (await page.locator('text=BAD TEST LINK').count()) problems.push(`${name}: bad test link`);
  if (playFor) { for (let i = 0; i < 12; i++) await page.locator('.tap-btn').dispatchEvent('pointerdown'); await page.waitForTimeout(playFor); } // the quarter, part way through
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  if (wide > 0 && !url.includes('compare')) problems.push(`${name}: scrolls sideways by ${wide}px`);
  if (url.includes('lang=ko')) { // whatever still reads as English, apart from names and words Korean writes that way too
    const english = await page.evaluate(() => {
      const known = [...document.querySelectorAll('.languages button')].map((el) => el.textContent);
      const walk = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
      const found = [];
      while (walk.nextNode()) {
        if (walk.currentNode.parentElement.closest('svg, .ceo-line small') || // that one has the company's name
           walk.currentNode.textContent.startsWith('Test link') || walk.currentNode.textContent.includes('"o p ny"')) continue;
        const text = known.reduce((a, name) => a.replaceAll(name, ''), walk.currentNode.textContent);
        if (/[a-z]{2,}/i.test(text.replace(/\b(CEO|SIM|IPO|AI|MBA|TED|DJ|NFT|GIF|SEC|test)\b/g, ''))) found.push(text.trim());
      }
      return found;
    });
    english.forEach((x) => problems.push(`${name}: still in English: "${x}"`));
  }
  if (full) { // fixed bars would float in the middle of a full-page shot
    await page.addStyleTag({ content: '.topbar,.bar,.g-bar{position:static!important}' });
  }
  await page.screenshot({ path: join(OUT, `${name}.png`), fullPage: !!full });
  const touched = await page.evaluate(() => Object.keys(localStorage));
  if (touched.length) problems.push(`${name}: a test link wrote to localStorage: ${touched}`);
  await page.close();
}
await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await shoot(queue.shift()); })); // six at a time
await close();
console.log(`${only ? only.length : SHOTS.length} screenshots in ${OUT}/`);
problems.forEach((p) => console.log(`✗ ${p}`));
process.exitCode = problems.length ? 1 : 0;
