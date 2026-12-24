#!/usr/bin/env node
// Phone-sized pictures of the gallery and the main screens, in every style. Also fails on any page error.
//   node tests/screenshots.cjs [out-folder]        (needs Playwright; CI installs it)
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = path.resolve(process.argv[2] || 'screenshots');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' };
const GALLERY = ['perk', 'event', 'move', 'basics'];
const SCREENS = ['staff', 'curveball', 'moves', 'perk', 'board'];

const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  return fs.createReadStream(file).pipe(res);
});

(async () => {
  const { STYLES } = await import('../art/index.js');
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const problems = [];
  await Promise.all(STYLES.map(async (style) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const shot = async (name, url, height) => {
      const errors = [];
      const onError = (e) => errors.push(e.message);
      page.on('pageerror', onError);
      await page.goto(`${base}/${url}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (wide > 0) errors.push(`${wide}px wider than the phone`);
      if (!(await page.locator('#app > *').count())) errors.push('page is empty');
      const full = await page.evaluate(() => document.documentElement.scrollHeight);
      await page.screenshot({ path: path.join(OUT, `${style.id}-${name}.png`), fullPage: true, clip: { x: 0, y: 0, width: 390, height: Math.min(full, height) } });
      page.off('pageerror', onError);
      errors.forEach((e) => problems.push(`${style.id} ${name}: ${e}`));
    };
    for (const g of GALLERY) await shot(`gallery-${g}`, `gallery.html?style=${style.id}&show=${g}`, 2400);
    for (const t of SCREENS) await shot(`screen-${t}`, `index.html?test=${t}&ceo=technoking&q=5&style=${style.id}${t === 'curveball' ? '&event=scandal' : ''}`, 1400);
    await page.close();
  }));
  await browser.close();
  server.close();
  problems.forEach((p) => console.log(`✗ ${p}`));
  console.log(problems.length ? `${problems.length} problem(s)` : `✓ ${fs.readdirSync(OUT).length} screenshots in ${OUT}`);
  process.exit(problems.length ? 1 : 0);
})();
