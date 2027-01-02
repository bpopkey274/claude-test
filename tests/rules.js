// The rules, checked without a screen.   node tests/rules.js
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Game, QUARTERS, TARGETS, MONEY } from '../js/engine.js';
import { setsIn, SETS } from '../js/sets.js';
import { EXECUTIVES, EXEC_IDS, EDITIONS } from '../js/executives.js';
import { DIRECTORS, WORDS, ITEMS, ITEM_IDS, PRODUCTS, CEOS } from '../js/content.js';
import { STAFF } from '../js/people.js';
import { missing } from '../art/index.js';
import { openTest, TESTS } from '../js/testlinks.js';
import { BOTS, play } from './bots.js';

let n = 0;
const check = (name, fn) => { try { fn(); n++; } catch (e) { console.log(`✗ ${name}\n  ${e.message}`); process.exitCode = 1; } };
const T = (text) => text.split(' ').map((x, i) => ({ id: i + 1, name: `P${i}`, dept: { t: 'tech', s: 'sales', o: 'ops', l: 'legal' }[x[0]], level: Number(x.slice(1)), look: {}, face: 'calm' }));
/** A game where the hand is exactly these people. */
const table = (text, { chairs = [], ...more } = {}) => { const g = Game.start({ seed: 't' }); const team = T(text); Object.assign(g.s, { people: [...team, ...g.s.people.map((e) => ({ ...e, id: e.id + 100 }))], hand: team.map((e) => e.id), draw: [], nextId: 999, chairs: chairs.map((id) => (typeof id === 'string' ? { id, ed: null } : id)), ...more }); g.s.draw = g.s.people.filter((e) => e.id > 100).map((e) => e.id); return g; };
const score = (text, more) => { const g = table(text, more); const r = g.score(g.s.hand); return [r.rev, r.hype, r.set]; };
const has = (text, set, o) => setsIn(T(text), o).includes(set);

check('sets', () => {
  const best = (text) => setsIn(T(text)).sort((a, b) => SETS[b].hype - SETS[a].hype)[0];
  for (const [text, set] of [['t1 s5 o9', 'patch'], ['t5 s5', 'update'], ['t5 s5 o9 l9', 'bundle'], ['t5 s5 o5', 'feature'], ['t1 t3 t5 t8 t9', 'dept'], ['t3 s4 o5 l6 t7', 'roadmap'], ['t5 s5 o5 l2 t2', 'merger'], ['t5 s5 o5 l5', 'flagship'], ['l3 l4 l5 l6 l7', 'moonshot'], ['t5 s5 o5 l5 t5', 'monopoly']]) assert.equal(best(text), set, text);
  assert(!has('t1 t2 t3 t4', 'dept')); assert(has('s1 o3 s5 o8 s9', 'dept', { merge: true })); assert(!has('s1 t3 s5 o8 s9', 'dept', { merge: true }));
  assert(has('t1 s3 o5 l7 t9', 'roadmap', { skip: true })); assert(!has('t1 s4 o5 l7 t9', 'roadmap', { skip: true }));
});
check('every executive does what it says', () => {
  const pair = 't5 s5'; // $10M × 2
  const t = (id, want, text = pair, more = {}) => assert.deepEqual(score(text, { ...more, chairs: [].concat(id) }), want, String(id));
  t('people', [10, 8, 'update'], pair, { fired: 3 }); t('loyalty', [10, 4, 'update']); t('loyalty', [10, 2, 'update'], pair, { fired: 1 }); t('memory', [34, 2, 'update'], pair, { lastFired: 8 });
  t('exit', [10, 4.5, 'update'], pair, { parachutes: 2 }); t('humility', [10, 8, 'update']); t('stage', [20, 2, 'update']); t('technology', [16, 2, 'update']); t('sales', [10, 4, 'update']);
  t('legal', [6, 2, 'patch'], 'l1 l2 l3'); t('alignment', [10, 2, 'patch'], 't1 s2 o3 l4'); t('intern', [24, 1, 'patch'], 't1 s3'); t('seniority', [17, 7, 'patch'], 't8 s9'); t('copy', [10, 8, 'update']); t('copy', [3, 1, 'patch'], 't1 s2');
  t('minimalism', [10, 5, 'update']); t('sequel', [10, 10, 'update'], pair, { last: 'update' }); t('novelty', [10, 3.5, 'update']); t('novelty', [10, 2, 'update'], pair, { done: ['update'] }); t('financial', [10, 8, 'update'], pair, { cash: 11 });
  t('impressions', [10, 17, 'update']); t('deadline', [10, 6, 'update'], pair, { launches: 1 }); t('vacancy', [10, 2 * 1.4 ** 4, 'update'].map((x) => (typeof x === 'number' ? Math.round(x * 100) / 100 : x)));
  t(['humility', 'yes'], [10, 14, 'update']); t(['yes', 'humility'], [10, 8, 'update']); t(['impressions', 'deadline'], [10, 51, 'update'], pair, { launches: 1 }); t(['deadline', 'impressions'], [10, 21, 'update'], pair, { launches: 1 });
  t('vision', [25, 7, 'roadmap'], 't1 s3 o5 l7 t9'); t('synergy', [26, 6, 'dept'], 's1 o3 s5 o8 s9');
  const thin = table(pair, { chairs: ['efficiency'] }); thin.s.people = thin.s.people.slice(0, 30); assert(Math.abs(thin.score(thin.s.hand).hype - 2.645) < 0.01);
  const d = table('t3 s9', { chairs: ['delegation'] }); d.launch([1, 2]); assert.deepEqual([d.person(1).level, d.person(2).level], [4, 9]);
  const a = table('t3 s5', { chairs: ['applause'] }); a.launch([1, 2]); assert.equal(a.person(2).level, 7);
  const h = table('t3 s5', { chairs: ['humility'] }); h.launch([1, 2]); assert.equal(h.person(2).level, 5);
  const o = table('o3 s5', { chairs: ['operations'] }); o.launch([1, 2]); assert(o.s.hand.concat(o.s.draw).includes(1) && !o.s.hand.concat(o.s.draw).includes(2)); o.s.hand = [1]; o.s.draw = o.s.draw.filter((x) => x !== 1); o.launch([1]); assert(!o.s.hand.concat(o.s.draw).includes(1), 'twice, not three times');
  const s = table('t8 s5', { chairs: ['shredding'], cash: 0 }); s.fire([1, 2]); assert.equal(s.s.cash, 4 + 2 * MONEY.wages);
  const r = table('t8 s5', { chairs: ['replacement'] }); r.fire([1]); assert.equal(r.s.hand.length, 4); r.fire([2]); assert.equal(r.s.hand.length, 4);
  const p = table('o10 s5', { chairs: ['succession', 'people', 'sales', 'copy', 'memory'] }); const before = p.s.people.length; p.launch([1, 2]); assert.equal(p.s.parachutes, 1); assert.equal(p.s.people.length, before + 1); assert.equal(p.s.people.filter((e) => e.dept === 'ops' && e.level === 7).length, 3);
  const untested = EXEC_IDS.filter((id) => !readFileSync(new URL(import.meta.url), 'utf8').includes(`'${id}'`)); assert.deepEqual(untested, []);
});
check('editions', () => { const e = (ed) => score('t5 s5', { chairs: [{ id: 'vision', ed }] }); assert.deepEqual([e('watch'), e('cover'), e('cult'), e('remote')].map((x) => x.slice(0, 2)), [[35, 2], [10, 10], [10, 3], [10, 2]]); const g = table('t5', { chairs: [{ id: 'vision', ed: 'remote' }] }); assert.equal(g.freeChairs, 5); });
check('directors', () => {
  const g = (id, text = 't5 s5', more) => { const x = table(text, more); x.s.board[1] = [id]; return x; };
  assert.equal(g('finch').launchesMax, 3); assert.equal(g('gerald').score([1, 2]).profit, 0); assert(g('vander').whyNotFire([1])); assert.equal(g('todd', 't5 s5', { done: ['update'] }).score([1, 2]).profit, 0); assert.equal(g('todd').score([1, 2]).profit, 20);
  assert.equal(g('okoro').score([1, 2]).rev, 5); assert.equal(g('lindqvist', 'l5 s5').score([1, 2]).rev, 5); assert.equal(g('tran', 't8 s7').score([1, 2]).rev, 7); assert.equal(g('pip', 't5 s5', { chairs: ['humility', 'yes'] }).score([1, 2]).hype, 2);
});
check('firing', () => { const g = Game.start({ seed: 'f' }); const ids = g.s.hand.slice(0, 3); assert(g.fire(ids)); assert.equal(g.s.hand.length, 8); assert.equal(g.s.people.length, 37); assert(!g.s.people.some((e) => ids.includes(e.id))); const all = [...g.s.hand]; g.s.draw = []; assert(!g.fire(all), 'somebody stays'); });
check('a chair for somebody of your own', () => { const g = table('t10 s5'); g.launch([1, 2]); assert(g.s.seat); assert(!g.launch(g.s.hand.slice(0, 1))); g.takeSeat(1); assert.equal(g.s.chairs[0].who.name, 'P0'); assert(!g.person(1)); assert.equal(g.s.parachutes, 0); });
check('every item', () => { for (const id of ITEM_IDS) { const g = Game.start({ seed: id }); g.s.chairs = [{ id: 'people', ed: null }]; g.fire(g.s.hand.slice(0, 4)); g.beat(); g.proceed(); g.s.phase = 'shop'; g.s.shop ||= {}; g.s.shop.open = null; g.s.cash = 20; g.s.shop.items = [{ id }]; assert(g.buy(0), id); if (g.s.shop.open) assert(g.use(g.s.shop.open.people.slice(0, 1)), id); assert(g.s.people.every((e) => e.level >= 1 && e.level <= 10)); } });
check('texts', () => {
  for (const [k, list] of Object.entries({ EXECUTIVES, EDITIONS, DIRECTORS, WORDS, ITEMS, SETS })) for (const [id, x] of Object.entries(list)) { assert(x.name && x.desc.endsWith('.'), `${k} ${id}`); assert(!/!/.test(x.desc + (x.joke || '')), `${id} shouts`); }
  assert.equal(EXEC_IDS.length, 30); assert.equal(STAFF.length, 40); assert.equal(new Set(STAFF.map((e) => e.name)).size, 40); assert.equal(TARGETS.length, QUARTERS);
  assert.deepEqual(missing([...EXEC_IDS, ...ITEM_IDS, 'training', ...Object.keys(PRODUCTS).map((x) => `product:${x}`), ...Object.keys(DIRECTORS).map((x) => `director:${x}`)]), []); assert(CEOS.interim.ready);
  for (const f of readdirSync(new URL('../js/', import.meta.url))) if (/engine|sets|executives|people|content/.test(f)) { const s = readFileSync(new URL(`../js/${f}`, import.meta.url), 'utf8'); assert(!/document|window\.|localStorage/.test(s), `${f} has DOM`); assert((s.match(/Math\.random/g) || []).length <= (f === 'engine.js' ? 1 : 0), `${f} rolls its own dice`); }
});
check('words and looks stay apart', () => { for (const f of ['engine', 'sets', 'executives', 'content']) assert(!/#[0-9a-fA-F]{3,8}\b|\p{Extended_Pictographic}/u.test(readFileSync(new URL(`../js/${f}.js`, import.meta.url), 'utf8')), `${f}.js says how something looks: that belongs in art/ or style.css`); });
check('every test link opens', () => { for (const name of TESTS) assert('game' in openTest(name, new URLSearchParams()), name); });
check('whole runs', () => {
  for (const bot of ['casual', 'random', 'alwaysfires', 'noshop']) for (let i = 0; i < 12; i++) {
    const g = play(bot, `w${i}`, { watch(x) {
      const { s } = x; const ids = s.people.map((e) => e.id); assert.equal(new Set(ids).size, ids.length); const dealt = [...s.hand, ...s.draw]; assert.equal(new Set(dealt).size, dealt.length); assert(dealt.every((id) => ids.includes(id)), 'somebody is dealt who left');
      assert.deepEqual(JSON.parse(JSON.stringify(s)), s, 'state is JSON'); assert(Number.isFinite(s.cash) && s.cash >= 0 && Number.isFinite(s.total)); assert(s.chairs.filter((c) => c.ed !== 'remote').length <= x.chairs);
      if (s.phase === 'launch' && !s.seat) { assert(s.launches > 0 && s.hand.length > 0, 'nothing left to do'); const a = new Game(JSON.parse(JSON.stringify(s))); const b = new Game(JSON.parse(JSON.stringify(s))); const r = a.score(s.hand.slice(0, 5)); const l = b.launch(s.hand.slice(0, 5)); assert.equal(r.profit, l.profit); assert.equal(b.s.total, s.total + r.profit); }
    } });
    assert(g.s.over, `${bot} w${i} never ends`); assert.deepEqual(play(bot, `w${i}`).s, g.s, 'same seed, same run');
  }
});
console.log(process.exitCode ? 'Something is wrong.' : `✓ ${n} groups of checks passed`);
