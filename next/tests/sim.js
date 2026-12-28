#!/usr/bin/env node
// Plays whole climbs without a screen: crashes, saves, same seed same climb, and how often each kind of player wins.   node next/tests/sim.js [runs]
import { Game, RULES } from '../js/engine.js';
import { CARDS, PEOPLE, cardOf } from '../js/cards.js';
import { THEM } from '../js/meetings.js';

const copy = (g) => new Game(JSON.parse(JSON.stringify(g.s)));
const dice = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296; }; };
const options = (g) => g.fight.hand.filter((u) => !g.whyNot(g.card(u)));
export const BOTS = {
  random: { turn(g, r) { const o = options(g); if (o.length && r() > 0.1) g.play(o[Math.floor(r() * o.length)]); else g.endTurn(); } },
  // Blocks what's coming, then hits with what's left. Blames somebody only when it would otherwise be over.
  casual: { turn(g, r) {
    const f = g.fight; const need = g.coming.total - f.block;
    const best = options(g).map((u) => { const c = g.card(u); const s = cardOf(c); if (s.sack && f.who !== 'chair') return [0, u]; const hit = g.hitOf(c) * (s.times || 1); if (hit >= f.patience + f.theirBlock) return [999, u]; return [(hit + Math.min(Math.max(0, need), s.block || 0) * 1.2 + (s.rattle || 0) * 3 + (s.ego || 0) * 5 + (s.stays ? (f.turn < 4 ? 14 : 2) : 0) + (s.coffee || 0) * 5 + (s.draw || 0) * 3 + (s.heal || 0) + (s.double ? f[{ ego: 'ego', block: 'block', rattle: 'theirRattled' }[s.double]] : 0) * 2 + (s.next || s.bingo || s.calm ? 6 : 0) + (s.junk || s.shuffle ? 2 : 0) + r()) / Math.max(0.5, s.cost), u]; }).sort((a, b) => b[0] - a[0])[0];
    if (best && best[0] > 1) { g.play(best[1]); return; }
    if (g.s.people.length && !g.whyNotBlame() && !g.noBlame && need >= g.s.confidence) { g.blame(g.s.people[0]); return; }
    g.endTurn();
  } },
  // Tries the plays a few cards deep before touching anything.
  careful: { turn(g) {
    const score = (h) => { if (h.s.phase === 'over') return h.s.over.won ? 1e6 : -1e6; if (!h.fight) return 1e4 + h.s.confidence * 10; const f = h.fight; const lost = Math.max(0, h.coming.total - f.block); return -f.patience - f.theirBlock * 0.5 - lost * (lost >= h.s.confidence ? 500 : 1.4) + h.s.confidence + f.ego * 5 + f.theirRattled * 4 + f.stays.ego * 14 + f.stays.block * 2 + f.stays.rattle * 10 + f.stays.sting * 5 + f.stays.keep * 6 + f.next * 5 - f.theirEgo * 3 - h.s.blamed.length * 12; };
    let beam = [{ g, first: null, v: score(g) }]; let best = beam[0];
    for (let d = 0; d < 5; d++) { const next = []; beam.forEach((b) => { if (b.g.s.phase !== 'fight') return; options(b.g).forEach((u) => { const h = copy(b.g); h.play(u); next.push({ g: h, first: b.first ?? u, v: score(h) }); }); }); beam = next.sort((a, b) => b.v - a.v).slice(0, 6); if (beam[0]?.v > best.v) best = beam[0]; }
    if (best.first !== null) { g.play(best.first); return; }
    const lost = g.coming.total - g.fight.block; const boss = g.fight.who === 'chair';
    if (g.s.people.length && !g.whyNotBlame() && !g.noBlame && (lost >= g.s.confidence || lost > (boss ? 9 : 22))) { g.blame(g.s.people[0]); return; }
    g.endTurn();
  } },
};
export function climb(seed, bot, { noBlame = false } = {}) {
  const g = Game.newRun(seed); g.noBlame = noBlame; const r = dice(`${seed}bot`); const any = (l) => l[Math.floor(r() * l.length)]; const log = { turns: [], cards: [], lost: {} }; let steps = 0; let was = null;
  while (g.s.phase !== 'over') {
    if (++steps > 3000) throw new Error(`stuck in ${g.s.phase} (${seed})`);
    const { s } = g; if (steps % 50 === 0 && JSON.stringify(copy(g).s) !== JSON.stringify(s)) throw new Error('state is not JSON');
    if (s.phase === 'style') g.takeStyle(any(s.styles)); else if (s.phase === 'map') { if (g.choices[0] === 'chair') log.atChair = s.confidence; const want = { rest: s.confidence < 40 ? 6 : 2, hire: 5, big: s.confidence > 45 ? 4 : 0, event: 3, meeting: 3 }; g.goto(g.choices[0] === 'chair' ? 'chair' : bot === BOTS.random ? any(g.choices) : [...g.choices].sort((a, b) => want[s.map[s.row + 1][b].type] - want[s.map[s.row + 1][a].type])[0]); } else if (s.phase === 'fight') { was = [s.fight.who, s.fight.turn, s.confidence]; bot.turn(g, r); if (!g.fight) { log.turns.push([was[0], was[1]]); } } else if (s.room.pick) { const p = g.pickable; g.pickCard((p.find((c) => CARDS[c.id].starter) || p[0]).uid); } else if (s.phase === 'reward') { const i = Math.floor(r() * (s.room.who || s.room.cards).length); if (!s.room.who) log.cards.push(s.room.cards[i]); g.reward(i); } else if (s.phase === 'hire') g.hire(g.chairFree ? s.room.who[0] : null); else if (s.phase === 'rest') g.rest(s.confidence < 38 ? 'rest' : 'improve'); else { const ok = [0, 1]; g.choose(any(ok)); if (s.phase === 'event' && !s.room?.pick) g.choose(1); }
  }
  return { g, log };
}
if (process.argv[1]?.endsWith('sim.js')) {
  const RUNS = Number(process.argv[2] || 300); const bad = []; const check = (ok, what) => { if (!ok) bad.push(what); };
  Object.entries({ ...CARDS, ...PEOPLE, ...THEM }).forEach(([id, x]) => check(x.name && x.joke && !x.joke.includes('!'), `${id} needs a name and a joke, without an exclamation mark`));
  Object.entries(CARDS).forEach(([id, c]) => [c, { ...c, ...c.up }].forEach((x) => check(x.cost > 0 || x.once || !(x.draw || x.coffee || x.shuffle || x.ifRattled?.coffee), `${id} is free and keeps going: it could be played forever`)));
  check(JSON.stringify(climb('same', BOTS.careful).g.s) === JSON.stringify(climb('same', BOTS.careful).g.s), 'the same seed gave two different climbs');
  const art = await import('../js/art.js'); Object.keys(CARDS).forEach((id) => check(art.PICS[id], `${id} has no picture`)); art.missing().forEach((id) => check(false, `${id} points at a picture that isn't there`)); check(new Set(Object.values(art.PICS)).size === Object.keys(art.PICS).length, 'two things share a picture');
  const pct = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`;
  for (const [name, n, opt] of [['random', RUNS, {}], ['casual', RUNS, {}], ['careful', Math.ceil(RUNS / 3), {}], ['careful', Math.ceil(RUNS / 3), { noBlame: true }]]) {
    let won = 0; let chair = 0; let conf = 0; let blamed = 0; const died = {}; const styles = {}; const turns = {}; const by = {};
    for (let i = 0; i < n; i++) { const { g, log } = climb(`s${i}`, BOTS[name], opt); const w = g.s.over.won; won += w; const z = (styles[g.s.style] ??= [0, 0]); z[0] += w; z[1]++; blamed += g.s.blamed.length; if (log.atChair) { chair++; conf += log.atChair; } if (!w) { const k = g.s.over.who || 'a room'; died[k] = (died[k] || 0) + 1; } log.turns.forEach(([who, t]) => { (turns[who] ??= []).push(t); }); new Set(log.cards).forEach((id) => { const x = (by[id] ??= [0, 0]); x[0] += w; x[1]++; }); }
    console.log(`\n${name}${opt.noBlame ? ', never blames' : ''}: wins ${pct(won, n)}, reaches the Chair ${pct(chair, n)} with ${Math.round(conf / Math.max(1, chair))} Confidence, blames ${(blamed / n).toFixed(1)} people\n  lost to: ${Object.entries(died).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${pct(v, n)}`).join(', ')}\n  turns: ${Object.entries(turns).map(([k, t]) => `${k} ${(t.reduce((a, x) => a + x, 0) / t.length).toFixed(1)}`).join(', ')}`);
    console.log(`  by style: ${Object.entries(styles).map(([k, x]) => `${k} ${pct(...x)}`).join(', ')}`);
    if (name === 'casual') console.log(`  wins with: ${Object.entries(by).sort((a, b) => b[1][0] / b[1][1] - a[1][0] / a[1][1]).map(([id, x]) => `${id} ${pct(...x)}`).join(', ')}`);
  }
  bad.forEach((b) => console.log(`✗ ${b}`)); if (!bad.length) console.log('\n✓ no crashes, saves are JSON, the same seed gives the same climb'); process.exitCode = bad.length ? 1 : 0;
}
