#!/usr/bin/env node
// Plays whole years by tapping, on an iPhone 13 screen, the way a person would. Fails on a console error, a dead end, or a screen that's
// wider than the phone.   node next/tests/browser-play.js [years] [folder for screenshots]
import { openBrowser } from '../../tests/browser.js';

const years = Number(process.argv[2] || 3); const shots = process.argv[3];
const { base, browser, device, close } = await openBrowser(); const problems = [];
async function playYear(y) {
  const page = await (await browser.newContext(device)).newPage();
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); }); page.on('pageerror', (e) => problems.push(e.message));
  await page.goto(`${base}next/index.html?fast&seed=play${y}`); await page.locator('[data-do="new"]').tap();
  let taps = 0; let last = ''; const seen = new Set();
  const tap = async (sel, n = 0) => { const l = page.locator(sel); if (await l.count() <= n) return false; await l.nth(n).tap({ timeout: 4000 }); taps++; return true; };
  for (; taps < 900;) {
    await page.waitForFunction(() => !document.querySelector('[aria-busy]'));
    const now = await page.evaluate(() => { const has = (d) => !!document.querySelector(`#app [data-do="${d}"]:not([disabled])`); return { wide: document.documentElement.scrollWidth > innerWidth || [...document.querySelectorAll('.info, .ball, .client .name, .scroll')].some((e) => e.scrollWidth > e.clientWidth + 1), cut: [...document.querySelectorAll('.info, .ball, .spot .t, .card .n')].filter((e) => e.scrollHeight > e.clientHeight + 3 || (e.closest('.spot') && e.getBoundingClientRect().bottom > e.closest('.spot').getBoundingClientRect().bottom + 1) || (e.closest('.client') && e.getBoundingClientRect().bottom > e.closest('.client').getBoundingClientRect().bottom + 1)).map((e) => e.textContent.trim().slice(0, 70)), title: document.querySelector('h1, .client .name, .board b')?.textContent, over: !!document.querySelector('.scroll h1') && has('new'), fight: !!document.querySelector('.fight'), map: !!document.querySelector('.pad'), aim: !!document.querySelector('.spot.aim'), play: has('play') }; });
    if (now.wide) problems.push(`too wide: ${now.title}`); now.cut.forEach((t) => problems.push(`cut off: ${t}`));
    if (shots && !seen.has(now.title)) { seen.add(now.title); await page.screenshot({ path: `${shots}/play${y}-${String(seen.size).padStart(2, '0')}.png` }); }
    last = now.title;
    if (now.over) break;
    if (now.map) { if (!await tap('.node.go', taps % 2)) if (!await tap('.node.go')) await tap('[data-do="goto"]'); if (await page.locator('.sheetup').count()) await tap('.sheetup [data-do="goto"]'); continue; }
    if (now.fight) {
      if (now.aim) { if (taps % 4 === 0) await tap('[data-do="ot"]'); await tap('.spot.aim', taps % 2 ? 1 : 0) || await tap('.spot.aim'); continue; }
      if (now.play) { await tap('[data-do="play"]'); continue; }
      if (!await tap('.card:not(.no):not(.on)')) await tap('[data-do="end"]');
      continue;
    }
    if (!await tap('.scroll .pickable:not([disabled]), .scroll .choice:not([disabled]):not([data-do="shredder"])')) await tap('.foot .btn');
  }
  if (taps >= 900) problems.push(`stuck at "${last}" (year ${y})`);
  console.log(`year ${y}: ${taps} taps, ended with "${last}"`); await page.context().close();
}
for (let y = 0; y < years; y += 4) await Promise.all([0, 1, 2, 3].map((i) => y + i).filter((n) => n < years).map(playYear));
await close();
[...new Set(problems)].forEach((p) => console.log(`✗ ${p}`)); if (!problems.length) console.log('✓ no errors, no dead ends, nothing cut off'); process.exitCode = problems.length ? 1 : 0;
