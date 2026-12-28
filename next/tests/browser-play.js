#!/usr/bin/env node
// Plays whole climbs by tapping, on an iPhone 13 screen. Fails on a console error, a dead end, or text that's cut off.
//   node next/tests/browser-play.js [climbs]
import { openBrowser } from '../../tests/browser.js';

const climbs = Number(process.argv[2] || 4); const problems = new Set(); const { base, browser, device, close } = await openBrowser();
async function climb(n) {
  const page = await (await browser.newContext(device)).newPage(); page.setDefaultTimeout(5000);
  page.on('console', (m) => { if (m.type() === 'error') problems.add(m.text()); }); page.on('pageerror', (e) => problems.add(e.message));
  await page.goto(`${base}next/index.html?fast&seed=tap${n}`); await page.locator('[data-do="new"]').tap(); let taps = 0; let end = 'stuck';
  for (; taps < 900; taps++) {
    await page.waitForFunction(() => !document.querySelector('[aria-busy]') && !document.getAnimations().some((a) => a.constructor.name === 'Animation' && a.playState === 'running'));
    const now = await page.evaluate(() => {
      const q = (s) => document.querySelector(s); const num = (s) => Number(q(s)?.textContent.split('/')[0] || 0);
      const cut = [...document.querySelectorAll('.card.front, .two .card, .note, .fight, .row, .next')].filter((e) => e.scrollHeight > e.clientHeight + 2 || e.scrollWidth > e.clientWidth + 2).map((e) => `cut off: ${e.textContent.trim().slice(0, 60)} (${e.className}, ${e.parentElement.className}, ${e.scrollHeight - e.clientHeight} high, ${e.scrollWidth - e.clientWidth} wide)`);
      const lose = Number(q('[data-do="end"] small')?.textContent.match(/lose (\d+)/)?.[1] || 0);
      return { cut, fight: !!q('.fight'), map: !!q('.pad'), over: !q('.top') && q('.scroll h1')?.textContent, lose, mine: num('.me .mine b') };
    });
    now.cut.forEach((c) => problems.add(c));
    // a card further back in the stack can only be touched on the edge that sticks out
    const tap = async (sel) => { const l = page.locator(sel); if (!await l.count()) return false; const el = l.first(); const side = await el.evaluate((e) => (e.classList.contains('left') ? 0 : e.classList.contains('right') ? 1 : null)); if (side === null) await el.tap(); else { const b = await el.boundingBox(); await el.tap({ position: { x: side ? b.width - 8 : 8, y: 60 } }); } return true; };
    if (now.over) { end = now.over; break; }
    if (now.map) await tap('[data-do="goto"]');
    else if (now.fight) {
      if (now.lose >= now.mine && await tap('.person')) { if (await tap('[data-do="blame"]:not([disabled])')) continue; }
      // tap a card to bring it to the front, then tap it again
      if (now.lose > 4 && await tap('.hand .blocks:not(.no)')) continue;
      if (!await tap('.hand .card:not(.no):not(.blocks)')) await tap('[data-do="end"]');
    } else if (!await tap('.scroll [data-do]:not([disabled])')) await tap('.foot .btn');
  }
  if (end === 'stuck') problems.add(`climb ${n} never ended`);
  console.log(`climb ${n}: ${taps} taps, "${end}"`); await page.context().close();
}
for (let n = 0; n < climbs; n += 4) await Promise.all([0, 1, 2, 3].map((i) => n + i).filter((i) => i < climbs).map(climb));
await close(); [...problems].forEach((p) => console.log(`✗ ${p}`)); if (!problems.size) console.log('✓ no errors, no dead ends, nothing cut off'); process.exitCode = problems.size ? 1 : 0;
