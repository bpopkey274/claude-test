// Whole runs by tapping, on an iPhone 13 held sideways.   node launch/tests/play.js
import { openBrowser } from '../../tests/browser.js';
const { base, browser, device, close } = await openBrowser(); let bad = 0; const seen = new Set();
await Promise.all(['a', 'b', 'c'].map(async (seed, k) => {
  const ctx = await browser.newContext({ ...device, reducedMotion: 'reduce' }); const page = await ctx.newPage();
  page.on('pageerror', (e) => { bad++; console.log(seed, e.message); }); page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log(seed, m.text()); } });
  await page.goto(`${base}launch/index.html?seed=${seed}`);
  const tap = async (sel, nth = 0) => { const l = page.locator(sel).nth(nth); if (!(await l.count())) return false; seen.add(sel); await l.tap({ timeout: 4000 }); return true; };
  await tap('[data-act=start]'); await tap('.sheet-x');
  let q = ''; let taps = 0; let fired = false; let reloaded = false; const once = new Set(); const first = (x) => !once.has(x) && once.add(x);
  for (; taps < 400; taps++) {
    if (await page.locator('.over').count()) break;
    if (await page.locator('#app.counting').count()) { await page.locator('.main').tap({ force: true }).catch(() => {}); await page.waitForTimeout(60); continue; }
    q = await page.locator('.chip').innerText();
    if (await tap('.offer [data-act=seat]')) continue;
    if (await tap('[data-act=word]')) continue;
    if (await page.locator('[data-act=use]').count()) { await tap('[data-act=choose]'); await tap('[data-act=use]'); continue; }
    if (await page.locator('.shop').count()) {
      if (first(`${q}x`) && await tap('.shop .exec')) { if (!(await tap('.sheet [data-act=hire]:not(:disabled)'))) await tap('.sheet-x'); continue; }
      if (first(`${q}i`) && await tap('.item')) { if (!(await tap('.sheet [data-act=buy]:not(:disabled)'))) await tap('.sheet-x'); continue; }
      if (first(`${q}p`) && await tap('.shop .person')) { if (!(await tap('.sheet [data-act=recruit]:not(:disabled)'))) await tap('.sheet-x'); continue; }
      if (first('reroll') && await tap('[data-act=reroll]:not(:disabled)')) continue;
    }
    if (await tap('[data-act=proceed]')) { fired = false; continue; }
    if (first('reload') && k === 0) { const was = await page.locator('.hand').innerText(); await page.reload(); await tap('[data-act=continue]'); if (was !== await page.locator('.hand').innerText()) { bad++; console.log('the run changed after a reload'); } reloaded = true; continue; }
    if (first('chair') && await tap('.chairs .exec')) { await tap('.sheet [data-act=dismiss]:not(:disabled)'); await tap('.sheet-x'); continue; }
    if (first('menu')) { for (const x of ['sets', 'company', 'help', 'gallery']) { await tap('.icon-btn'); await tap(`.menu [data-kind=${x}]`); await tap('.sheet-x'); } await tap('[data-act=sort]'); continue; }
    const n = await page.locator('.hand .person').count();
    if (!fired) { fired = true; for (let i = 0; i < Math.min(3, n - 1); i++) await tap('.hand .person', n - 1 - i); if (await tap('[data-act=fire]:not(:disabled)')) continue; for (let i = 0; i < Math.min(3, n - 1); i++) await tap('.hand .person', n - 1 - i); }
    // the best five there are, asked from the game's own rules
    const best = await page.evaluate(async () => { const { best: b } = await import('./tests/bots.js'); const { Game } = await import('./js/engine.js'); const g = new Game(JSON.parse(localStorage.getItem('ceo-launch-save'))); return b(g, false).ids; });
    for (const id of best) await tap(`.hand [data-id="${id}"]`);
    await tap('[data-act=launch]');
  }
  const over = await page.locator('.over h1').count() ? await page.locator('.over h1').innerText() : null; if (!over) { bad++; await page.screenshot({ path: `/tmp/stuck-${seed}.png` }); }
  console.log(`${seed}: ${over || 'STUCK'} in ${q} after ${taps} taps${reloaded ? ', reloaded once' : ''}`);
  await ctx.close();
}));
await close(); console.log([...seen].length, 'kinds of taps.', bad ? `✗ ${bad} problems` : '✓ no errors'); process.exit(bad ? 1 : 0);
