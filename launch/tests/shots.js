// A picture of every screen on an iPhone 13 held sideways, and a check for errors.   node launch/tests/shots.js <dir> [name,name]
import { mkdirSync } from 'node:fs';
import { openBrowser } from '../../tests/browser.js';
const [dir = 'screenshots', only] = process.argv.slice(2); mkdirSync(dir, { recursive: true });
const five = 'chairs=people,sales:cover,deadline:cult,memory:watch,yes,copy:remote';
const LIST = { start: 'test=start', help: 'test=help', gallery: 'test=gallery', first: 'test=play&q=1&chairs=', play: `test=play&q=4&${five}`, picked: `test=picked&q=3&${five}`, last: 'test=picked&q=8', sets: 'test=sets', company: 'test=company', menu: 'test=menu', chair: 'test=chair', director: 'test=director&q=4', seat: 'test=seat', results: 'test=results', word: 'test=word&q=4', shop: 'test=shop', ware: 'test=ware', item: 'test=item', newcomer: 'test=newcomer', choose: 'test=choose', fired: 'test=fired', won: 'test=won', count: `test=picked&q=3&${five}`, upright: 'test=picked&q=3', wide: `test=picked&q=8&${five}`, wideshop: 'test=shop' };
const { base, browser, device, close } = await openBrowser(); let bad = 0;
const names = Object.keys(LIST).filter((n) => !only || only.split(',').includes(n));
await Promise.all([0, 1, 2].map(async (k) => {
  for (const name of names.filter((_, i) => i % 3 === k)) {
    const ctx = await browser.newContext({ ...device, ...(name === 'upright' ? { viewport: { width: 390, height: 664 } } : name.startsWith('wide') ? { viewport: { width: 844, height: 390 } } : {}) }); const page = await ctx.newPage();
    page.on('pageerror', (e) => { bad++; console.log(name, e.message); }); page.on('console', (m) => { if (m.type() === 'error') { bad++; console.log(name, m.text()); } });
    await page.goto(`${base}launch/index.html?${LIST[name]}`); await page.evaluate(() => document.fonts.ready);
    if (name === 'count') { await page.locator('[data-act=launch]').tap(); await page.waitForTimeout(2300); }
    await page.screenshot({ path: `${dir}/${name}.png` }); await ctx.close();
  }
}));
await close(); console.log(`${names.length} screenshots in ${dir}, ${bad} errors`); process.exit(bad ? 1 : 0);
