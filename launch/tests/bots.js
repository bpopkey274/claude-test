// Simulated players. `casual` stands for a person who plays by feel, so don't make it cleverer to make a number pass.
//   fire  how many times a launch it's willing to fire for something better
//   full  counts executives before choosing. Without it, only what the table says: levels times the set
//   shop  'think' tries everything out on a few hands, 'grab' buys what it can pay for, 'none' buys nothing
import { Game, TEAM } from '../js/engine.js';
import { ITEMS } from '../js/content.js';

export const BOTS = {
  casual: { fire: 1, full: false, shop: 'grab' },
  careful: { fire: 2, full: true, shop: 'think' },
  prunes: { fire: 2, prune: 26, full: true, shop: 'think' }, // lets the weakest go early, for a smaller and better company
  neverfires: { fire: 0, full: true, shop: 'think' },
  alwaysfires: { fire: 6, full: true, shop: 'think' },
  random: { fire: 0, full: false, shop: 'random' },
  noshop: { fire: 2, full: true, shop: 'none' },
};
const SUBSETS = {};
const subsets = (n) => (SUBSETS[n] ||= Array.from({ length: 2 ** n - 1 }, (_, i) => Array.from({ length: n }, (_, k) => k).filter((k) => (i + 1) & (1 << k))).filter((x) => x.length <= TEAM));
const copy = (g) => new Game(structuredClone(g.s));

export function best(g, plain) {
  const hand = g.s.hand; let top = null;
  for (const at of subsets(hand.length)) {
    const ids = at.map((k) => hand[k]);
    if (at.length < Math.min(TEAM, hand.length) && plain) { if (at.length < 2) continue; }
    const r = g.score(ids, { plain });
    if (plain && g.rule('todd') && g.dud(r.set)) r.profit = 0; // even by feel, you don't show Todd the same thing twice
    if (!top || r.profit > top.profit) top = { ...r, ids };
  }
  return top || { ids: [hand[0]], profit: 0, set: 'patch' };
}
/** Who doesn't belong in the hand: keep the department or the level there's most of. */
function misfits(g) {
  const { hand } = g; const by = (f) => Object.values(hand.reduce((a, e) => { (a[f(e)] ||= []).push(e); return a; }, {})).sort((a, b) => b.length - a.length);
  const [dept] = by((e) => e.dept); const levels = by((e) => e.level).filter((x) => x.length > 1).flat();
  const keep = dept.length >= 4 ? dept : levels.length >= 2 ? levels : dept;
  return hand.filter((e) => !keep.includes(e)).sort((a, b) => a.level - b.level).slice(0, 4).map((e) => e.id);
}
/** What a company is worth: the best launch from a few hands it could be dealt. */
function worth(g, hands, full) {
  let all = 0; const c = copy(g); const fired = g.s.quarter ? Math.round(g.s.alumni / g.s.quarter) : 0;
  for (let i = 0; i < hands; i++) {
    c.s.rng = 1000 + i * 7919; c.s.phase = 'launch'; c.s.board = {}; c.s.launches = 1 + (i % 4); c.s.done = i % 4 === 3 ? [] : ['patch']; c.s.fired = i % 2 ? fired : 0;
    c.s.hand = c.shuffle(c.s.people.map((e) => e.id)).slice(0, c.handSize);
    all += Math.log(1 + best(c, !full).profit);
  }
  return all / hands;
}
function shop(g, bot, luck) {
  const { s } = g;
  if (bot.shop === 'none') return;
  if (bot.shop === 'think') {
    for (let round = 0; round < 6; round++) {
      const now = worth(g, 8, true); let pick = null;
      const tryOut = (cost, act) => { const c = copy(g); if (act(c) === false) return; const gain = (worth(c, 8, true) - now) / (1 + cost * 0.05); if (gain > 0.02 && (!pick || gain > pick.gain)) pick = { gain, act }; };
      s.shop.executives.forEach((x, i) => { if (!x.sold && s.cash >= g.execPrice(x)) { tryOut(g.execPrice(x), (c) => c.hire(i)); if (!g.freeChairs) s.chairs.forEach((_, k) => { if (s.cash >= g.execPrice(x) + g.severance(s.chairs[k])) tryOut(g.execPrice(x) + g.severance(s.chairs[k]), (c) => c.dismiss(k) && c.hire(i)); }); } });
      s.shop.items.forEach((x, i) => { if (x.training && !x.sold && s.cash >= 3) tryOut(3, (c) => c.buy(i)); });
      if (!pick) break;
      pick.act(g);
    }
    for (let i = 0; i < s.chairs.length - 1; i++) { const c = copy(g); c.move(i, 1); if (worth(c, 6, true) > worth(g, 6, true)) g.move(i, 1); }
    while (s.people.length < 34 && s.shop.people.some((x, i) => g.recruit(i)));
    return;
  }
  for (const i of [0, 1, 2]) if (bot.shop === 'grab' || luck() < 0.4) g.hire(i);
  for (const i of [0, 1]) if (luck() < 0.5 && g.buy(i) && s.shop.open) g.use(s.shop.open.people.slice(0, ITEMS[s.shop.open.id].pick));
  if (s.people.length < 32) for (const i of [0, 1]) g.recruit(i);
}
export function play(name, seed, { watch } = {}) {
  const bot = BOTS[name]; const g = Game.start({ seed }); const { s } = g;
  let n = 7; const luck = () => { n = (n * 16807) % 2147483647; return n / 2147483647; }; // the bot's own luck, apart from the game's
  for (let i = 0; i < [...seed].length; i++) n += seed.charCodeAt(i) * 31 ** i;
  for (let guard = 0; s.phase !== 'over' && guard < 3000; guard++) {
    watch?.(g);
    if (s.seat) { g.takeSeat(0); continue; }
    if (s.phase === 'launch') {
      if (name === 'random') { const ids = g.shuffle([...s.hand]).slice(0, 1 + Math.floor(luck() * 5)); if (!g.launch(ids)) g.launch(best(g, true).ids); continue; }
      let plan = best(g, !bot.full);
      for (let k = 0; k < bot.fire; k++) {
        const ids = misfits(g); const need = (g.target - s.total) / s.launches;
        const spare = s.draw.length - TEAM * (s.launches - 1);
        if (!ids.length || g.whyNotFire(ids) || (bot.fire < 6 && (plan.profit >= need || spare < ids.length)) || s.draw.length < ids.length) break;
        g.fire(ids); plan = best(g, !bot.full);
      }
      if (bot.prune) {
        const room = Math.min(s.people.length - bot.prune, s.draw.length - TEAM * (s.launches - 1));
        const ids = g.hand.filter((e) => !plan.ids.includes(e.id) && e.level <= 5).sort((a, b) => a.level - b.level).slice(0, Math.max(0, room)).map((e) => e.id);
        if (ids.length && g.fire(ids)) plan = best(g, false);
      }
      g.launch(plan.ids);
      continue;
    }
    if (s.phase === 'word') { g.chooseWord(s.offers[0]); continue; }
    if (s.phase === 'shop') shop(g, bot, luck);
    g.proceed();
  }
  return g;
}
