// Puts every card at the front of every size of hand, on three phones: does the text fit?   node next/tests/hands.js
import { openBrowser } from '../../tests/browser.js'; const { base, browser, device, close } = await openBrowser(); const bad = new Set();
await Promise.all([['ip', device], ['se', { viewport: { width: 375, height: 553 } }], ['big', { viewport: { width: 430, height: 800 } }]].map(async ([n, d]) => {
  const p = await (await browser.newContext(d)).newPage(); await p.goto(`${base}next/index.html?test=fight`); await p.evaluate(() => document.fonts.ready);
  (await p.evaluate(async () => {
    const { CARDS, cardOf, cardText } = await import('./js/cards.js'); const out = []; const hand = document.querySelector('.hand'); const t = hand.querySelector('.front').outerHTML;
    for (const k of [1, 5, 7]) for (const up of [false, true]) for (const no of [false, true]) for (const id in CARDS) {
      hand.style.setProperty('--n', k); hand.innerHTML = t; const c = hand.firstChild; c.style.setProperty('--i', 0); const s = cardOf({ id, up });
      c.querySelector('.name').textContent = s.name + (up ? '+' : ''); c.querySelector('.text').innerHTML = cardText(s, s.hit ? 24 : 12); c.querySelector('.flavour').textContent = s.joke;
      if (no) c.insertAdjacentHTML('beforeend', '<span class="why">Not enough coffee.</span>');
      const room = c.querySelector('.pic').offsetHeight;
      if (c.scrollHeight > c.clientHeight + 1 || c.scrollWidth > c.clientWidth + 1 || room < 50) out.push(`hand of ${k}: ${id}${up ? '+' : ''}, ${c.scrollHeight - c.clientHeight} high, picture ${room}px`);
    }
    return out;
  })).forEach((x) => bad.add(`${n} ${x}`));
}));
await close(); console.log([...bad].map((b) => `✗ ${b}`).join('\n') || '✓ every card fits every hand'); process.exitCode = bad.size ? 1 : 0;
