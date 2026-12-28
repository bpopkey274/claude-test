#!/usr/bin/env node
// Plays whole years without a screen. Looks for crashes, broken saves and different games from the same seed, then says how often each
// kind of player wins.   node next/tests/sim.js [runs]
import { Game, RULES } from '../js/engine.js';
import { PEOPLE, ACTIONS, PERKS, PRODUCTS } from '../js/cards.js';
import { DIRECTORS, EVENTS } from '../js/rooms.js';

let noOvertime = false; export const banOvertime = (x) => { noOvertime = x; };
const RUNS = Number(process.argv[2] || 300);
const clone = (g) => new Game(JSON.parse(JSON.stringify(g.s)));
const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; }; };

function plays(g, ots = [false, true]) {
  if (noOvertime) ots = [false];
  const out = [];
  g.fight.hand.forEach((u) => { const c = g.card(u); if (g.whyNot(c)) return; if (!g.aims(c)) out.push([u, null, false]); else g.slots.forEach((sl, i) => { if (sl.left !== 0) ots.forEach((ot) => { if (!ot || c.kind === 'person') out.push([u, i, ot]); }); }); });
  return out;
}
/** Somebody who looks at the numbers on the cards, covers when it hurts, and never plans further than this month. */
const casual = {
  fight(g, r) {
    const f = g.fight; const ball = g.curveball; const need = ball.hit - f.cover; const last = f.month === f.months;
    const left = f.type === 'board' ? 1e9 : f.goal - f.profit;
    const value = ([u, i, ot]) => {
      const c = g.card(u); const st = g.stat(c); const slot = i === null ? null : g.slots[i]; const w = g.worth(c, slot, ot);
      if (w >= left) return 100 - (ot ? 20 : 0);
      let v = w + Math.min(Math.max(0, need), g.coverOf(c, slot, ot)) * 1.1 + (st.hype || 0) * 3 + (st.draw || 0) * 2 + (st.heal || 0) + (st.stays ? (last ? 0 : 6) : 0) + (st.train ? 6 : 0) - (st.skeleton || 0) * 3;
      if (c.kind === 'skeleton') v = 3;
      if (f.type === 'board') v += slot ? (40 - slot.left) * 0.1 : 0;
      if (ot) v -= f.type === 'board' ? 4 : last ? 10 : 16;
      return v / Math.max(0.6, st.cost) + r() * 2;
    };
    const best = plays(g).map((p) => [value(p), p]).sort((a, b) => b[0] - a[0])[0];
    return best && best[0] > 0 ? best[1] : null;
  },
};
const random = { fight(g, r) { const list = plays(g, [false]); return r() < 0.1 || !list.length ? null : list[Math.floor(r() * list.length)]; }, dumb: true };
/** Tries out every order of this month's cards it can think of, a few plays deep. */
const careful = {
  fight(g, r) {
    const score = (h) => {
      if (h.s.phase === 'over') return h.s.over.won ? 1e5 : -1e5;
      const { s } = h; const hurt = s.confidence * (s.confidence < 20 ? 2 : 1.2); const deck = h.people.reduce((a, c) => a + c.plus * 1.5 - (c.burned ? 7 + h.stat(c).earn : 0) - (c.unhappy ? 3 : 0), 0) - h.skeletons * 4 + s.cash * 0.6 - s.stats.quit * 15;
      if (!h.fight) return 60 + hurt + deck + (s.room.hit ? 25 : -20);
      const f = h.fight; const ball = h.curveball; const through = Math.max(0, ball.hit - f.cover); const left = f.months - f.month;
      const done = f.type === 'board' ? f.directors.map((d) => d.left).sort((a, b) => a - b).slice(0, 2).reduce((a, x) => a - x, 0) + 80 : -(Math.max(0, f.goal - f.profit - left * 17)) * 1.2 + f.profit * 0.8;
      return done + hurt - through * (s.confidence - through <= 0 ? 50 : 1.2) + deck + f.hype * (left ? 2.5 : 0) + f.stays.length * left * 5 + f.next.hours * (left ? 5 : 0);
    };
    let beam = [{ g: clone(g), first: null, v: score(g) }]; let best = beam[0];
    for (let d = 0; d < 4; d++) {
      const next = [];
      beam.forEach((b) => { if (b.g.s.phase !== 'fight') return; plays(b.g).forEach((p) => { const h = clone(b.g); h.play(...p); next.push({ g: h, first: b.first || p, v: score(h) }); }); });
      beam = next.sort((a, b) => b.v - a.v).slice(0, 8); if (beam[0] && beam[0].v > best.v) best = beam[0];
    }
    return best.first;
  },
};

export const BOTS = { random, casual, careful };
export function playRun(seed, who, log = {}) {
  const g = Game.newRun(seed); const r = hash(`${seed}bot`); const pick = (l) => l[Math.floor(r() * l.length)]; let steps = 0;
  const count = (k, id) => { (log[k] ??= []).push(id); };
  while (g.s.phase !== 'over') {
    if (++steps > 2000) throw new Error(`stuck in ${g.s.phase} (${seed})`);
    const { s } = g;
    if (steps % 40 === 0) { const h = clone(g); if (JSON.stringify(h.s) !== JSON.stringify(s)) throw new Error('state is not JSON'); }
    if (s.phase === 'offer') { const i = Math.floor(r() * 3); count('perk', s.offer[i]); g.takeOffer(i); } else if (s.phase === 'map') {
      if (!who.dumb && g.people.some((c) => c.unhappy) && r() < 0.15) { const c = g.people.find((x) => x.unhappy); g.fire(c.uid); }
      const ch = g.choices; if (ch[0] === 'board') { log.atBoard = { conf: s.confidence, deck: s.deck.length }; g.goto('board'); } else { const t = (c) => g.nodeType(s.map[s.row + 1][c]); const like = { deal: 3, crisis: s.confidence > 32 ? 4 : 0, hire: 3, vendor: s.cash > 7 ? 3 : 1, offsite: s.confidence < 35 ? 5 : 2, event: 2, word: 3 }; g.goto(who.dumb ? pick(ch) : [...ch].sort((a, b) => like[t(b)] - like[t(a)] + (r() - 0.5) * 2)[0]); if (g.fight) (log.rooms ??= []).push({ row: s.row, conf: s.confidence }); }
    } else if (s.phase === 'fight') { const p = who.fight(g, r); if (p) { if (p[2]) log.ot = (log.ot || 0) + 1; const id = g.card(p[0]).id; if (!g.play(...p)) throw new Error(`refused ${id}`); count('play', id); } else if (!who.dumb && g.fight.pivots && g.fight.hours && g.fight.hand.length > 2) g.pivot(); else g.endMonth(); } else if (s.phase === 'reward') { const l = s.room.cards || s.room.perks; if (!s.room.hit) g.reward(null); else { const i = Math.floor(r() * l.length); count(s.room.cards ? 'take' : 'perk', l[i]); g.reward(i); } } else if (s.phase === 'hire') { const i = Math.floor(r() * 3); count('take', s.room.who[i]); g.hire(i); } else if (s.phase === 'vendor') {
      if (s.room.placing) g.place(Math.floor(r() * 3)); else if (!((g.buy('perk') && (count('perk', s.room.perk.id), 1)) || g.buy('product') || g.buy('card', 0) || (s.deck.find((c) => c.id === 'warranty' || c.kind === 'skeleton') && r() < 0.5 && g.shred((s.deck.find((c) => c.kind === 'skeleton') || s.deck.find((c) => c.id === 'warranty')).uid)))) g.leave();
    } else if (s.room.promoting) g.promote(r() < 0.5 ? 0 : 1);
    else if (s.phase === 'offsite') { const c = g.people.filter((x) => x.promo === null); if (s.confidence < 34 || !c.length) g.offsite('rest'); else g.offsite('promote', pick(c).uid); } else if (s.room.done) g.leave(); else if (s.room.product) g.placeProduct(Math.floor(r() * 3)); else { const ch = g.eventNow.choices.map((c, i) => [c, i]).filter(([c]) => !c.why); g.choose(pick(ch)[1]); }
  }
  log.steps = steps;
  return g;
}

if (process.argv[1]?.endsWith('sim.js')) {
  const fails = [];
  const check = (ok, what) => { if (!ok) fails.push(what); };
  Object.entries(PEOPLE).forEach(([id, p]) => { check(p.promos?.length === 2, `${id} needs two promotions`); check(p.friend === null || PEOPLE[p.friend], `${id} has a friend nobody knows`); });
  [...Object.entries(PEOPLE).flatMap(([id, p]) => p.promos.map((x) => [id, { ...p, ...x }])), ...Object.entries(ACTIONS)].forEach(([id, c]) => check(c.cost > 0 || c.once || !(c.draw || c.returns), `${id} is free and draws: it can be played forever`));
  [PEOPLE, ACTIONS, PERKS, PRODUCTS, DIRECTORS].forEach((set) => Object.entries(set).forEach(([id, x]) => check(x.name && x.joke && !/!/.test(x.joke), `${id} needs a name and a joke without an exclamation mark`)));
  const a = playRun('same', careful); const b = playRun('same', careful); check(JSON.stringify(a.s) === JSON.stringify(b.s), 'the same seed played two different years');
  const pct = (n, d) => `${Math.round((100 * n) / Math.max(1, d))}%`;
  for (const [name, who, runs] of [['random', random, RUNS], ['casual', casual, RUNS], ['careful', careful, Math.ceil(RUNS / 4)]]) {
    let won = 0; let board = 0; const ends = {}; const rows = {}; const by = {}; const s = { closed: 0, missed: 0, burned: 0, fired: 0, conf: 0, plays: 0, deck: 0, months: 0 };
    for (let i = 0; i < runs; i++) {
      const log = {}; const g = playRun(`s${i}`, who, log); const w = g.s.over.won; won += w; if (log.atBoard) { board++; s.conf += log.atBoard.conf; s.deck += log.atBoard.deck; }
      if (!w) { const k = g.s.row > 7 ? 'board' : `room ${g.s.row + 1}`; ends[k] = (ends[k] || 0) + 1; }
      ['closed', 'missed', 'burned', 'fired'].forEach((k) => { s[k] += g.s.stats[k]; }); s.plays += (log.play || []).length;
      ['perk', 'take'].forEach((k) => new Set(log[k]).forEach((id) => { const x = (by[id] ??= [0, 0]); x[0] += w; x[1]++; }));
    }
    console.log(`\n${name.padEnd(8)} wins ${pct(won, runs)} · reaches the Board ${pct(board, runs)} (with ${Math.round(s.conf / Math.max(1, board))} Confidence, ${Math.round(s.deck / Math.max(1, board))} cards) · per year: ${(s.closed / runs).toFixed(1)} closed, ${(s.missed / runs).toFixed(1)} missed, ${(s.burned / runs).toFixed(1)} burned out, ${(s.plays / runs).toFixed(0)} cards played`);
    console.log(`         lost at: ${Object.entries(ends).sort().map(([k, v]) => `${k} ×${v}`).join(' · ')}`);
    if (name === 'casual') console.log(`         wins with: ${Object.entries(by).filter(([, x]) => x[1] >= 12).sort((p, q) => q[1][0] / q[1][1] - p[1][0] / p[1][1]).map(([id, x]) => `${id} ${pct(...x)}`).join(' · ')}`);
  }
  fails.forEach((f) => console.log(`✗ ${f}`)); console.log(fails.length ? '' : '\n✓ no crashes, saves are JSON, the same seed plays the same year'); process.exitCode = fails.length ? 1 : 0;
}
