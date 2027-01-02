// The rules. A run is 8 quarters; a quarter is Plan (see the Curveball coming, place people, launch or relaunch one, play your
// hand of Actions), Run (13 weeks that stop for the Curveball and a Staff Drama) and After (results, somebody to hire, a Perk). No DOM. Everything in `g.s` survives JSON, and every bit of
// luck goes through g.rand(), so the same seed plays the same game.
//
// How a product earns (g.earns): its size x its Demand x how well its people cover what it needs x headcount x morale x rep x its odd rule
// x its matching set x bonuses. A bonus in % adds up with the other ones in %. A bonus with an × multiplies everything, the other ×s too.
// Profit is what the products earn, minus pay, plus one-offs. Actions are paid for in cash, never out of profit.
import { CEOS } from './ceos.js';
import { ACTIONS, dealActions, redraw, rollRecruits, hireCost } from './actions.js';
import { EVENTS, SCANDAL_EVENT, companyName } from './content.js';
import { STAFF_NEWS, pickDrama } from './dramas.js';
import { PERKS } from './perks.js';
import { PRODUCTS, MAX_PRODUCTS, RELAUNCH, START, BOOM, ROCK, SKILL_IDS, def, stageOf, demandMult, productName } from './products.js';
import {
  MAX_PEOPLE, TEAM, MAX_LEVEL, CHARACTERS, PROMOTIONS, QUIRKS, makeCharacter, makeOwn, payOf, coverage, skillsOn, bestSkill, isSpecialist, feelsAbout, canLeave, levelUp,
} from './people.js';
import { BOARD_QUARTERS, ROUNDS, NEEDED, DIRECTORS, PITCHES, rollDirectors, openBoard, argument } from './board.js';
import { AGENDAS, rollAgendas } from './agendas.js';
import { countTaps, tapMoney } from './contribution.js';
import { r1, r2, clamp, sum, fmt } from './util.js';

export { fmt };
export const SAVE_VERSION = 9;
export const MAX_QUARTERS = 8;
export const WEEKS = 13;
export const HEADS = 240;       // headcount on day one
const SCALE = 0.62;             // $M: how big one unit of product size is
const HEAD_PAY = 0.005;         // $M a quarter for one person of headcount
const BASE_TARGET = 5.4;          // Q1
const CLIMB = 1.3;             // each quarter's Target is this much higher. They're known from day one: a good quarter never raises the next one
const PRICE_RISE = 0.38;         // everything costs this much more every quarter
const PAY_RISE = 0.2;           // and so does everybody
const KEEP = 0.5;               // how much of a profit you may spend; shareholders get the rest. Losses are all yours.
const LEARN = 0.3;              // levels a quarter on a product; more on their specialty, less without a product
const HOLD = 0.8;               // a team that covers this much of the needs keeps Demand where it is
const PULL = 80;                // how hard it moves away from that: covering everything is +16 a quarter, covering half is −24
const FIT = [0.65, 0.65];       // earnings with nobody useful on a product, and what covering all its needs adds
const SPARE = 0.03;             // every skill point over a need is worth this much more money
const SQUEEZED = 30;            // what a subscription costs in Demand
const MATCH = 0.1;              // what a product earns more for every other product from its line
const PIPELINE = 5;             // Demand a quarter that a product with `feeds` gives to all the others
const PAYROLL = [10, 2];        // levels you may have on the payroll: this many, and this many more every quarter
const VETOES = 2;               // on day one. Every Target you beat gives one more
const HANDLED = 0.2;            // share of a quarter that the right Action pays when you play it on a Curveball
const TIERS = 3;                // a Perk can be picked again until it's Epic

// ---------------------------------------------------------------- seeded randomness (mulberry32)
function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return h >>> 0;
}
export const randomSeed = () => Math.random().toString(36).slice(2, 8);

export class Game {
  constructor(state) { this.s = state; }

  /** `vps`: people who made Vice President in earlier runs. One of them can turn up. Left out for a shared seed. */
  static newRun(classId, seed, { vps = [] } = {}) {
    const g = new Game({
      v: SAVE_VERSION, seed, rngState: hashSeed(`${seed}|${classId}`), classId, company: '', quarter: 1, phase: 'draft',
      cash: 9, morale: 60, rep: 50, skeletons: 5, headcount: HEADS, headPay: 1,
      products: [], graveyard: [], floors: MAX_PRODUCTS, people: [], nextId: 1, vps, vpMade: [],
      offers: [], launchable: [], ap: 3, apMax: 3, extraOffers: 0, releases: 1, moreReleases: 0, vetoes: VETOES, curveballs: [], ahead: null, recruits: null,
      mult: 1, times: 1, qmult: 1, targetMult: 1, targetOnce: {}, tagged: [], flatPay: 0, moraleDrift: 0, did: {}, fired: 0, handcuffs: 0, pending: [],
      week: 0, banked: 0, made: {}, extras: [], bills: 0, stops: [], stop: null, seg: null, seenEvents: [], seenDramas: [],
      perks: [], tiers: {}, banished: [], perkChoices: null, perkUsed: {}, perkData: {}, perkPicks: 3, morePerks: 0, agenda: null, nextAgenda: null, agendaChoices: null, report: null, queue: [],
      strikes: 0, maxStrikes: 3, board: null, nextBoard: null, boardBonus: 0, history: [], log: [], totalProfit: 0, comp: 0, c: { meter: 0, cd: {} }, over: null,
    });
    const { s, cls } = g;
    s.company = companyName(g);
    s.maxStrikes = cls.maxStrikes || 3;
    cls.start.products.forEach(([id, age]) => s.products.push(g.makeProduct(id, age)));
    if (cls.founder) g.join({ ...makeOwn(g, { quirk: 'founder', best: 'tech', specialty: 'gadgets', level: 3 }), name: 'You', title: 'The Founder', founder: true, promos: ['headstart'], look: {} });
    const cast = g.shuffle(CHARACTERS.map((c) => c.key));
    cls.start.people.forEach((skill) => {
      const key = cast.find((k) => CHARACTERS.find((c) => c.key === k).skills.indexOf(3) === SKILL_IDS.indexOf(skill));
      cast.splice(cast.indexOf(key), 1);
      g.join(makeCharacter(g, key, 2));
    });
    s.cast = cast; // everyone who could still be hired
    cls.init?.(g);
    rollDirectors(g, BOARD_QUARTERS[0]);
    g.startQuarter();
    s.phase = 'draft';
    g.rollPerks(true);
    return g;
  }

  get cls() { return CEOS[this.s.classId]; }
  get ceoId() { return `ceo:${this.s.classId}`; }

  // ---------------------------------------------------------------- luck
  rand() {
    let t = (this.s.rngState = (this.s.rngState + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  chance(p) { return this.rand() < p; }
  /** A gamble you chose to take. The Founder can make it a sure thing. */
  luck(p) { if (this.s.c.armed) { this.s.c.armed = false; return true; } return this.chance(p); }
  pick(list) { return list[Math.floor(this.rand() * list.length)]; }
  shuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  weightedPick(list, weight) {
    let r = this.rand() * sum(list, weight);
    return list.find((x) => (r -= weight(x)) < 0) ?? list[list.length - 1];
  }

  // ---------------------------------------------------------------- the feed
  log(msg, kind = 'info', id = this.source || this.ceoId) { this.s.log.push({ q: this.s.quarter, msg, kind, id }); if (this.s.log.length > 200) this.s.log.shift(); }
  /** Everything logged or earned inside `fn` is marked as coming from `id`. */
  from(id, fn) { const before = this.source; this.source = id; try { return fn(); } finally { this.source = before; } }
  has(perk) { return this.s.perks.includes(perk); }
  /** 1, 2 (Rare) or 3 (Epic): how often you picked this Perk. */
  tier(perk) { return this.s.tiers[perk] || 1; }
  /** The number a Perk works with, at the tier you have it. */
  power(perk, tier = this.tier(perk)) { return PERKS[perk].tiers[tier - 1]; }
  count(what, n = 1) { this.s.did[what] = (this.s.did[what] || 0) + n; }

  // ---------------------------------------------------------------- the things effects can do
  morale(n) { this.s.morale = clamp(r1(this.s.morale + n), this.has('kombucha') ? 25 : 0, 100); }
  rep(n) {
    let v = n;
    if (n < 0) {
      if (this.has('prfirm')) v /= 2;
      if (this.s.people.some((e) => this.can(e, 'shield'))) v /= 2;
      if (this.cls.shrugOff && this.chance(this.cls.shrugOff)) { this.log('Cult of Personality: nobody minded.', 'class', this.ceoId); return; }
    }
    this.s.rep = clamp(r1(this.s.rep + v), 0, this.cls.repCap || 100);
  }
  skeletons(n) { this.s.skeletons = clamp(r1(this.s.skeletons + (n > 0 && this.has('fixer') ? n / 2 : n)), 0, 100); }
  meter(n) { this.s.c.meter = clamp(r1(this.s.c.meter + n), 0, 100); }
  /** Profit, right now, once. Negative is a loss. It goes into the quarter that's running. */
  earn(amount, label, id = this.source) {
    const v = r2(amount);
    if (!v) return;
    this.s.banked = r2(this.s.banked + v);
    this.s.extras.push({ label, id, amount: v, week: this.s.week });
  }
  cash(n) { this.s.cash = r2(this.s.cash + n); }
  /** What something costs this quarter. Prices rise, and some CEOs are feared. */
  cost(base) { return r1(this.worth(base) * (this.cls.spendMult || 1) * (this.has('loyal_cfo') ? 0.9 : 1)); }
  /** An amount that keeps up with prices. */
  worth(base) { return r1(base * (1 + PRICE_RISE) ** (this.s.quarter - 1)); }
  canPay(base) { return this.s.cash >= this.cost(base); }
  pay(base) { this.cash(-this.cost(base)); }
  /** Every product, for the rest of the run or only this quarter. */
  all(by, { quarter = false } = {}) { if (quarter) this.s.qmult = r2(this.s.qmult + by); else this.s.mult = r2(this.s.mult + by); }
  /** One product, for the rest of the run or only this quarter. */
  boost(p, by, { quarter = false } = {}) { if (quarter) p.q = r2(p.q + by); else p.mult = r2(p.mult + by); }
  bigger(p, by) { p.big = r2(p.big + by); }
  /** A share of what the products earn in a full quarter: how one-offs keep up with the company. */
  slice(share) { return Math.max(0.3, r1(sum(this.s.products, (p) => this.earns(p)) * share)); }
  heads(n) { this.s.headcount = Math.max(20, this.s.headcount + Math.round(n)); }
  /** Lay off headcount. The Axe has opinions about this. */
  layoff(n, { morale = 10 } = {}) {
    const { s } = this;
    const gone = Math.min(Math.round(n), s.headcount - 20);
    if (gone <= 0) return 0;
    s.headcount -= gone;
    s.fired += gone;
    this.count('layoffs');
    this.mark(['cuts']);
    if (!this.has('openfloor')) this.morale(-morale * (s.people.some((e) => this.can(e, 'liaison')) ? 0.5 : 1));
    if (this.has('severance')) {
      const room = 0.3 - (s.perkData.shippedQ === s.quarter ? s.perkData.shipped : 0);
      const share = Math.min(room, (gone / 20) * 0.1);
      if (share > 0) { this.from('perk:severance', () => this.earn(this.slice(share), 'Severance Package')); s.perkData = { ...s.perkData, shippedQ: s.quarter, shipped: 0.3 - room + share }; }
    }
    this.cls.onLayoff?.(this, gone);
    return gone;
  }
  /** What The Axe is worth so far, without a limit. */
  get goats() { return this.power('scapegoat') ** Math.floor(this.s.fired / 20); }

  // ---------------------------------------------------------------- people
  team(p) { return this.s.people.filter((e) => e.on === p.uid); }
  person(id) { return this.s.people.find((e) => e.id === id); }
  can(e, what) { return e.quirk === what || e.promos.includes(what); }
  isOut(e) { return e.out === this.s.quarter; }
  isStar(e) { return this.has('tenx') && this.star?.id === e.id; }
  get star() { return [...this.s.people].filter((e) => !e.founder).sort((a, b) => b.level - a.level || (a.id < b.id ? -1 : 1))[0]; }
  bestOther(e) { const o = this.s.products.filter((p) => p.uid !== e.on); return o.sort((a, b) => this.sizeOf(b) - this.sizeOf(a))[0]?.uid; }
  /** Somebody joins and sits down where they help most. */
  join(e) {
    if (this.s.people.length >= MAX_PEOPLE) return false;
    this.s.people.push(e);
    this.seat(e);
    return true;
  }
  seat(e) {
    const spots = this.s.products.filter((p) => p.uid !== e.on && this.team(p).length < TEAM);
    if (!spots.length) return;
    const total = () => sum(this.s.products, (x) => this.earns(x) * (1 + this.step(x) / 60)); // a product on its way up is worth more than it earns
    const was = e.on;
    const best = spots.map((p) => { e.on = p.uid; const v = total(); e.on = was; return [p, v]; }).sort((a, b) => b[1] - a[1])[0][0];
    e.on = best.uid;
  }
  move(id, uid) {
    const e = this.person(id);
    if (!e || !['plan', 'draft'].includes(this.s.phase)) return false;
    const p = this.product(uid);
    if (uid && (!p || (e.on !== uid && this.team(p).length >= TEAM))) return false;
    e.on = uid || null;
    return true;
  }
  /** You let somebody go. No Action, but everyone hears about it. */
  letGo(id) {
    const e = this.person(id);
    if (!e || e.founder || this.s.phase !== 'plan' || this.s.people.length <= 1) return false;
    this.leave(e, `${e.name} has been let go. Their mug has not.`, { force: true });
    this.morale(-4);
    return true;
  }
  canLeave(e) { return canLeave(this, e); }
  /** Gone for the run. Returns false for the ones who can't. */
  leave(e, msg, { force = false } = {}) {
    if (!force && !this.canLeave(e)) { this.log(`${e.name} is staying. It was never a question.`, 'good', `quirk:${e.quirk}`); return false; }
    this.s.people = this.s.people.filter((x) => x.id !== e.id);
    if (msg) this.log(msg, 'bad', 'ui:quit');
    return true;
  }
  /** One step up or down: Unhappy, fine, Happy. Beyond Happy they learn a bit; beyond Unhappy is the door. */
  feel(e, by) {
    if (by > 0) {
      if (e.mood > 0) { this.learn(e, 0.25); e.happyUntil = this.s.quarter + 1; return 'learn'; }
      e.mood += 1; e.happyUntil = this.s.quarter + 1;
      return e.mood > 0 ? 'happy' : 'fine';
    }
    if (['fan', 'founder'].includes(e.quirk)) return 'fine';
    if (e.mood < 0) return this.leave(e, `${e.name} has left. The exit interview was one word.`) ? 'left' : 'unhappy';
    e.mood -= 1;
    if (e.mood === 0) return 'fine';
    return 'unhappy';
  }
  /** `n` is in levels: 0.5 is halfway to the next one. */
  learn(e, n) {
    if (e.level >= MAX_LEVEL) return;
    e.xp = r2(e.xp + n);
    while (e.xp >= 1 && e.level < MAX_LEVEL) { const over = r2(e.xp - 1); this.levelUp(e); e.xp = e.level < MAX_LEVEL ? over : 0; }
  }
  /** What they'd learn next: whatever their product is most short of. */
  lesson(e) {
    const p = this.product(e.on);
    if (!p) return null;
    const { need, have } = this.cover(p);
    return [...SKILL_IDS].sort((a, b) => (need[b] - have[b]) - (need[a] - have[a]) || need[b] - need[a] || SKILL_IDS.indexOf(a) - SKILL_IDS.indexOf(b));
  }
  levelUp(e, n = 1) { if (e.level >= MAX_LEVEL) return; for (let i = 0; i < n; i++) levelUp(e, this.lesson(e)); if (e.level === MAX_LEVEL && !e.vp && !e.founder) { e.vp = true; this.s.vpMade.push({ name: e.name, title: e.title, skill: bestSkill(e), specialty: e.specialty, quirk: e.quirk, look: e.look, face: e.face, key: e.key, loves: e.loves, hates: e.hates, joke: e.joke }); this.log(`${e.name} is a Vice President now. They can turn up in your next runs.`, 'good', 'ui:growth'); } }
  /** Out for the whole of next quarter. */
  burn(e, msg) {
    if (!e || e.quirk === 'loyal' || e.founder || e.out > this.s.quarter) return false;
    if (e.on && this.product(e.on)?.id === 'hammock') return false;
    e.out = this.s.quarter + 1;
    this.count('burnouts');
    if (this.has('offbooks')) this.from('perk:offbooks', () => this.cash(this.slice(0.15)));
    this.log(msg || `${e.name} is burned out. They miss next quarter.`, 'bad', 'drama:burnout');
    return true;
  }
  /** Somebody at random, for bad luck. */
  anyone(ok = () => true) { const list = this.s.people.filter((e) => !e.founder && !this.isOut(e) && ok(e)); return list.length ? this.pick(list) : null; }

  // ---------------------------------------------------------------- products
  product(uid) { return this.s.products.find((p) => p.uid === uid); }
  makeProduct(id, age = 0) { return { uid: `f${this.s.nextId++}`, id, version: 1, age, demand: PRODUCTS[id].forever ? ROCK : age ? BOOM : START, extra: 0, big: 0, mult: 1, q: 1, slow: 1, born: this.s.quarter }; }
  /** Products you could still make, in a random order. Killed ones only come back when there is nothing else. */
  unseen(not = []) {
    const { s } = this;
    const taken = [...s.products.map((p) => p.id), ...not];
    const dead = s.graveyard.map((x) => x.id);
    const list = this.shuffle(Object.keys(PRODUCTS).filter((id) => !taken.includes(id)));
    return [...list.filter((id) => !dead.includes(id)), ...list.filter((id) => dead.includes(id))];
  }
  get freeFloors() { return this.s.floors - this.s.products.length; }
  /** What launching this product costs, before the price rise. */
  launchCost(id) { return PRODUCTS[id].cost; }
  addProduct(id, { age = 0, big = 0 } = {}) { // past its first quarter it comes in Boom
    if (this.freeFloors <= 0) return null;
    const p = this.makeProduct(id, age);
    this.bigger(p, big + (this.has('compost') && this.s.graveyard.length ? this.power('compost') : 0));
    def(p).start?.(this, p);
    this.s.products.push(p);
    this.s.launchable = this.s.launchable.filter((x) => x !== id);
    this.count('launches');
    this.mark(['launch']);
    this.cls.onLaunch?.(this, p);
    this.s.people.filter((e) => !e.on).forEach((e) => this.seat(e));
    return p;
  }
  relaunchCost(p) {
    if (def(p).freeRelaunch || this.team(p).some((e) => this.can(e, 'warranty') || this.can(e, 'boxes'))) return 0;
    return 2 * (this.cls.relaunchMult || 1);
  }
  relaunch(p) {
    if (this.has('undead')) this.s.graveyard.push({ id: p.id, version: p.version, q: this.s.quarter });
    p.version += 1;
    this.restart(p);
    this.bigger(p, def(p).relaunch || RELAUNCH);
    this.count('relaunches');
    this.mark(['launch']);
    if (this.has('sequel')) this.s.perkData = { ...this.s.perkData, sequels: (this.s.perkData.sequels || 0) + 1 };
    if (this.has('defense')) this.from('perk:defense', () => { this.skeletons(8); this.earn(this.slice(0.25), PERKS.defense.name); });
    this.cls.onRelaunch?.(this, p);
  }
  /** Back to Launch: Demand and needs start over. */
  restart(p) { Object.assign(p, { age: 0, extra: 0, squeezed: false }); if (!def(p).forever) p.demand = START; }
  /** To the graveyard. Its people wait for a new floor, or take the best free seat. */
  kill(p, msg = `${productName(p)} is gone. There was a cake.`) {
    const { s } = this;
    const team = this.team(p);
    const worth = this.slice(this.power('wake'));
    const made = this.earns(p);
    s.products = s.products.filter((x) => x.uid !== p.uid);
    s.graveyard.push({ id: p.id, version: p.version, q: s.quarter });
    this.count('kills');
    if (this.has('wake')) this.from('perk:wake', () => this.earn(worth, 'Estate Sale'));
    const seller = team.find((e) => this.can(e, 'auctioneer'));
    if (seller) this.from('quirk:auctioneer', () => this.earn(made, `${seller.name}, Auctioneer`));
    if (this.has('pallbearers')) this.from('perk:pallbearers', () => this.layoff(40));
    this.cls.onKill?.(this, p);
    team.forEach((e) => { e.on = null; this.seat(e); });
    if (msg) this.log(msg, 'info', `product:${p.id}`);
  }

  /** { need, have, total, fit }: what it needs from its people, and what it gets. */
  cover(p) { return coverage(this, p); }
  skillsOn(e, p) { return skillsOn(this, e, p); }
  isSpecialist(e, p) { return isSpecialist(this, e, p); }
  sizeOf(p) { return r2(def(p).size * (1 + p.big)); }
  /** What one product earns in a full quarter, before pay. `why` collects the reasons, for the product's sheet. */
  earns(p, why = null) {
    const { s } = this;
    const d = def(p);
    const st = stageOf(p);
    const parts = [
      ['demand', demandMult(p)],
      ['people', FIT[0] + FIT[1] * this.cover(p).fit],
      ['spare', 1 + SPARE * this.cover(p).spare],
      ['crew', 0.5 + 0.5 * Math.sqrt(s.headcount / HEADS)],
      ['mood', (1 + (s.morale - 50) / 220) * (1 + (s.rep - 50) / 280)],
      ['rule', (d.mult?.(this, p) ?? 1) * (d.alone && !this.team(p).length ? d.alone : 1)],
      ['set', this.matching(p)],
      ['ceo', this.cls.earnMult?.(this, p, st) ?? 1],
      ['bonus', Math.max(0.1, 1 + sum(this.bonuses(p, st), (x) => x.by))],
      ['times', this.multipliers().reduce((a, x) => a * x.x, 1)],
      ['quarter', Math.max(0.1, s.qmult + p.q - 1)],
    ];
    if (why) parts.forEach(([k, v]) => { why[k] = v; });
    return Math.max(0, r2(this.sizeOf(p) * SCALE * parts.reduce((a, [, v]) => a * v, 1) + (d.flat?.(this, p) || 0)));
  }
  /** A matching set: products from the same line help each other. */
  matching(p) { return 1 + MATCH * this.s.products.filter((x) => x.uid !== p.uid && def(x).line === def(p).line).length; }
  /** The bonuses with an ×, for every product. They multiply each other, which is how a build takes off. */
  multipliers() {
    const { s } = this;
    const out = [];
    const add = (id, x) => { if (this.has(id) && x !== 1) out.push({ id: `perk:${id}`, x }); };
    add('scapegoat', this.goats);
    add('skeletoncrew', this.power('skeletoncrew') ** (s.skeletons / 10));
    add('hats', this.power('hats') ** Math.max(0, MAX_PEOPLE - s.people.length));
    add('hamster', this.power('hamster'));
    add('sequel', this.power('sequel') ** (s.perkData.sequels || 0));
    add('uncancelled', this.power('uncancelled') ** s.graveyard.length);
    if (s.people.length <= 4) add('awake', 1.25 ** s.people.filter((e) => this.isOut(e)).length);
    if (s.times !== 1) out.push({ id: 'agenda:bet', x: s.times });
    return out;
  }
  /** Every bonus in % on this product: Perks, people, and what Actions did for good. These add up. */
  bonuses(p, st = stageOf(p)) {
    const { s } = this;
    const out = [];
    const add = (id, by) => { if (by) out.push({ id, by: r2(by) }); };
    const any = (what) => this.team(p).find((e) => this.can(e, what) && (!this.isOut(e) || this.has('burning')));
    const all = (what) => s.people.some((e) => this.can(e, what) && !this.isOut(e));
    add('run:all', s.mult - 1);
    add('run:product', p.mult - 1);
    if (this.has('ribbon') && st === 'launch') add('perk:ribbon', this.power('ribbon'));
    if (st === 'boom' && any('closer')) add('quirk:closer', 0.25);
    if (st === 'boom' && any('upsell')) add('quirk:upsell', 0.3);
    if (st === 'launch' && any('prototype')) add('quirk:prototype', 0.5);
    if (st === 'launch' && any('headstart')) add('quirk:headstart', 0.6);
    if (st === 'fading' && any('curator')) add('quirk:curator', 0.6);
    if (all('receipts')) add('quirk:receipts', 0.02 * Math.floor(s.skeletons / 10));
    if (all('mourner')) add('quirk:mourner', 0.03 * s.graveyard.length);
    if (all('bodies')) add('quirk:bodies', 0.05 * s.graveyard.length);
    if (all('patent')) add('quirk:patent', 0.08);
    if (all('whales')) add('quirk:whales', 0.05 * s.products.filter((x) => stageOf(x) === 'boom').length);
    return out;
  }
  /** Bills and income that aren't a product: lawyers, ping-pong tables. */
  flats() {
    const out = [];
    const ceo = this.cls.flat?.(this);
    if (ceo) out.push({ id: this.ceoId, label: this.cls.flatLabel, amount: r2(ceo) });
    if (this.s.flatPay) out.push({ id: 'action:pingpong', label: 'Culture Initiative', amount: -r2(this.s.flatPay) });
    return out;
  }
  headPayroll() { return r2(this.s.headcount * HEAD_PAY * this.s.headPay * (1 + PAY_RISE) ** (this.s.quarter - 1) * (this.s.people.some((e) => this.can(e, 'bargain')) ? 0.8 : 1)); }
  payOf(e) { return r2(payOf(this, e) * (1 + PAY_RISE) ** (this.s.quarter - 1)); }
  peoplePay() { return r2(sum(this.s.people, (e) => this.payOf(e))); }
  payroll() { return r2(this.headPayroll() + this.peoplePay()); }
  /** What a full quarter looks like right now. Always adds up: products + flats - pay = total. */
  rate() {
    const products = this.s.products.map((p) => ({ uid: p.uid, amount: this.earns(p) }));
    const flats = this.flats();
    const pay = this.payroll();
    return { products, flats, pay, total: r2(sum(products, (x) => x.amount) + sum(flats, (x) => x.amount) - pay) };
  }
  /** The profit this quarter ends on if nothing else happens. */
  forecast() { return r2(this.s.banked + (this.rate().total * (WEEKS - this.s.week)) / WEEKS); }
  /** The forecast after `fn`, on a copy. The run doesn't notice. */
  whatIf(fn) { const copy = new Game(JSON.parse(JSON.stringify(this.s))); fn(copy); return copy.forecast(); }

  /** The same for moving somebody: the forecast, and where that product's Demand would go. */
  ifMoved(id, uid) { const copy = new Game(JSON.parse(JSON.stringify(this.s))); copy.move(id, uid); return { forecast: copy.forecast(), step: copy.step(copy.product(uid)) }; }

  // ---------------------------------------------------------------- Target
  target(q = this.s.quarter) {
    const { s } = this;
    const climb = BASE_TARGET * CLIMB ** (q - 1) * (1 + (this.cls.targetClimb || 0) * (q - 1));
    return r1(climb * s.targetMult * (this.cls.targetMult || 1) * (s.targetOnce[q] || 1));
  }

  // ---------------------------------------------------------------- Plan
  startQuarter() {
    const { s } = this;
    Object.assign(s, { phase: 'plan', ap: s.apMax, week: 0, banked: 0, made: {}, extras: [], bills: 0, stops: [], stop: null, seg: null, qmult: 1, tagged: [], report: null, board: null, agenda: s.nextAgenda, nextAgenda: null, agendaChoices: null });
    s.products.forEach((p) => { p.q = 1; p.squeezed = false; def(p).start?.(this, p); });
    s.people.forEach((e) => { if (e.mood > 0 && e.happyUntil < s.quarter) e.mood = 0; });
    s.launchable = this.unseen().slice(0, 3);
    s.pending.filter((x) => x.q === s.quarter).forEach((x) => this.from(x.id, () => ACTIONS[x.id.split(':')[1]].later(this, x)));
    s.pending = s.pending.filter((x) => x.q > s.quarter);
    this.from(this.ceoId, () => this.cls.onStart?.(this));
    if (s.agenda) this.from(`agenda:${s.agenda}`, () => AGENDAS[s.agenda].start?.(this));
    s.releases = (this.cls.releases || 1) + s.moreReleases;
    s.moreReleases = 0;
    s.curveballs = [this.pickCurveball()];
    if (AGENDAS[s.agenda]?.curveballs === 2) s.curveballs.push(this.pickCurveball(false));
    if (!s.ahead && s.quarter < MAX_QUARTERS) s.ahead = this.nextCurveball();
    dealActions(this, s.offers.filter((o) => o.held && !o.done));
  }
  later(id, quarters, data = {}) { if (this.s.quarter + quarters <= MAX_QUARTERS) this.s.pending.push({ id, q: this.s.quarter + quarters, ...data }); }

  /** Why an Action can't be taken now, or null. `target`: the product or person it's for. */
  whyNot(a, target = null) {
    const { s } = this;
    if (s.phase !== 'plan') return 'Not now';
    if (a.release ? s.releases <= 0 : !a.free && s.ap <= 0) return a.release ? 'No release left' : 'No Actions left';
    const base = typeof a.cost === 'function' ? a.cost(this, target) : a.cost || 0;
    if (base && !this.canPay(base)) return `Needs ${fmt(this.cost(base))}`;
    if (a.target && !this.targetsOf(a).length) return a.target === 'product' ? 'No product for this' : 'Nobody for this';
    const ok = a.can?.(this, target) ?? true;
    return ok === true ? null : ok;
  }
  targetsOf(a) {
    if (a.target === 'product') return this.s.products.filter((p) => a.ok?.(this, p) ?? true);
    if (a.target === 'person') return this.s.people.filter((e) => a.ok?.(this, e) ?? true);
    return [];
  }
  targetFor(a, id) { return a.target === 'product' ? this.product(id) : a.target === 'person' ? this.person(id) : null; }
  /** Remembers what kind of thing happened this quarter, for the Actions that work better after it. */
  mark(tags) { this.s.tagged = [...new Set([...this.s.tagged, ...tags])]; }
  /** Whether an Action would be a Combo now: what it wants to come after has happened this quarter. */
  isCombo(a) { return !!a.combo && this.s.tagged.includes(a.combo.after); }
  /** Takes an Action: pays, does it, and lets everybody have feelings. */
  act(a, id, targetId = null) {
    const target = this.targetFor(a, targetId);
    if (a.target && (!target || !this.targetsOf(a).includes(target))) return false;
    if (this.whyNot(a, target)) return false;
    const base = typeof a.cost === 'function' ? a.cost(this, target) : a.cost || 0;
    if (a.release) this.s.releases -= 1; else if (!a.free) this.s.ap -= 1;
    if (base) this.pay(base);
    const combo = this.isCombo(a);
    this.from(id, () => {
      a.run(this, target, combo);
      this.mark(a.tags || []);
      if (combo) this.count('combos');
      if ((a.tags || []).includes('stunts')) this.count('stunts');
      this.feelings(a.tags, target).forEach(({ e, by }) => this.feel(this.person(e), by));
      if (!a.free && !a.release) this.synergy();
      this.cls.onAction?.(this, id, a);
    });
    this.cls.check?.(this);
    return true;
  }
  /** Who loves it and who hates it, and what that does to them. */
  feelings(tags = []) {
    return this.s.people.map((e) => ({ e: e.id, by: feelsAbout(this, e, tags) })).filter((x) => x.by)
      .map((x) => { const e = this.person(x.e); return { ...x, then: x.by > 0 ? (e.mood > 0 ? (e.level < MAX_LEVEL ? 'learn' : 'happy') : e.mood < 0 ? 'fine' : 'happy') : e.mood < 0 ? (this.canLeave(e) ? 'left' : 'unhappy') : e.mood > 0 ? 'fine' : 'unhappy' }; });
  }
  synergy() { if (this.has('synergy')) this.from('perk:synergy', () => this.earn(this.slice(this.power('synergy')), 'Synergy')); }
  /** One of the Actions in your hand. */
  take(i, targetId = null) {
    const offer = this.s.offers[i];
    if (!offer || offer.done) return false;
    const a = ACTIONS[offer.id];
    if (!this.act(a, `action:${offer.id}`, targetId)) return false;
    offer.done = true;
    this.log(`${a.name}: done.`, 'event', `action:${offer.id}`);
    return true;
  }
  /** The next Curveball you could still do something about. */
  get ball() { return this.s.curveballs.find((b) => !b.handled) || null; }
  ballDef(id) { return id === 'scandal' ? SCANDAL_EVENT : [...EVENTS, ...this.cls.events].find((e) => e.id === id); }
  /** Whether an Action is what the Curveball is weak against. */
  get handledPay() { return this.slice(HANDLED); }
  counters(a, ball = this.ball) { return !!ball && (a.tags || []).includes(this.ballDef(ball.id).weak); }
  /** Plays an Action on the Curveball instead of doing what it says. Any one makes it go away, the right kind also pays. */
  counter(i) {
    const { s, ball } = this;
    const offer = s.offers[i];
    if (!offer || offer.done || !ball || s.phase !== 'plan' || s.ap <= 0) return false;
    const a = ACTIONS[offer.id];
    const d = this.ballDef(ball.id);
    const right = this.counters(a, ball);
    s.ap -= 1;
    offer.done = true;
    ball.handled = true;
    this.count('handled');
    this.from(`curveball:${ball.id}`, () => { if (right) this.earn(this.slice(HANDLED), `Handled: ${d.title}`); });
    this.mark(a.tags || []);
    this.synergy();
    this.log(`${a.name} was played on ${d.title}. It has gone to bother somebody else.`, 'good', `curveball:${ball.id}`);
    return true;
  }
  /** Keeps one Action you haven't played for the next quarter, on top of the new hand. */
  hold(i) {
    const offer = this.s.offers[i];
    if (!offer || offer.done || this.s.phase !== 'plan') return false;
    const { held } = offer;
    this.s.offers.forEach((o) => { o.held = false; });
    offer.held = !held;
    return true;
  }

  // ---------------------------------------------------------------- Vetoes: another draw of whatever you were offered
  veto(fn) { if (this.s.vetoes <= 0) return false; this.s.vetoes -= 1; this.count('vetoes'); fn(); return true; }
  get choosingPerk() { return this.s.phase === 'draft' || this.now?.kind === 'perk'; }
  vetoAction(i) { const o = this.s.offers[i]; return !!o && !o.done && this.s.phase === 'plan' && this.veto(() => redraw(this, i)); }
  vetoRecruits() { return this.now?.kind === 'recruit' && this.veto(() => rollRecruits(this)); }
  vetoPerks() { return this.choosingPerk && this.veto(() => this.rollPerks(this.s.phase === 'draft', this.s.perkChoices)); }
  /** Never offered again this run, and something else takes its place. */
  banish(id) {
    const { s } = this;
    const at = s.perkChoices?.indexOf(id) ?? -1;
    if (at < 0 || !this.choosingPerk) return false;
    return this.veto(() => { s.banished.push(id); const others = s.perkChoices; s.perkPicks = 1; this.rollPerks(s.phase === 'draft', others); s.perkChoices = others.flatMap((x, i) => (i === at ? s.perkChoices : [x])); });
  }
  whyNotOffer(i) { const o = this.s.offers[i]; return o.done ? 'Done' : this.whyNot(ACTIONS[o.id]); }

  // What you can always do with a product: one launch or relaunch a quarter, and saying goodbye
  launch(id) {
    if (!this.s.launchable.includes(id) || this.whyNot(LAUNCH(this, id))) return false;
    return this.act(LAUNCH(this, id), `product:${id}`) && (this.log(`${PRODUCTS[id].name} is out. It is on a table with a cloth over it.`, 'event', `product:${id}`), true);
  }
  whyNotLaunch(id) { return this.whyNot(LAUNCH(this, id)); }
  whyNotRelaunch(p) { return this.whyNot(RELAUNCH_ACTION(this, p)); }
  doRelaunch(uid) { const p = this.product(uid); if (!p) return false; const ok = this.act(RELAUNCH_ACTION(this, p), `product:${p.id}`); if (ok) this.log(`Say hello to ${productName(p)}. You have met.`, 'event', `product:${p.id}`); return ok; }
  /** What the parts are worth. */
  scrap(p) { return r1(this.earns(p) * 0.5); }
  bury(uid) { const p = this.product(uid); if (!p || this.s.phase !== 'plan' || this.s.products.length <= 1) return false; this.cash(this.scrap(p)); this.kill(p); return true; }

  // ---------------------------------------------------------------- CEO Powers
  powers(when) { return this.cls.abilities.filter((a) => a.when.includes(when)); }
  whyNotPower(a) {
    const { s } = this;
    if (s.c.cd[a.id] > s.quarter) return `Ready in Q${s.c.cd[a.id]}`;
    if (!a.when.includes(s.stop ? 'stop' : s.phase)) return a.when.includes('stop') && !a.when.includes('plan') ? 'For a Curveball' : 'For the Plan';
    const base = a.cost || 0;
    if (base && !this.canPay(base)) return `Needs ${fmt(this.cost(base))}`;
    if (a.target && !this.targetsOf(a).length) return 'No product for this';
    const ok = a.can?.(this) ?? true;
    return ok === true ? null : ok;
  }
  usePower(id, targetId = null) {
    const a = this.cls.abilities.find((x) => x.id === id);
    if (!a || this.whyNotPower(a)) return false;
    const target = this.targetFor(a, targetId);
    if (a.target && !target) return false;
    this.s.c.cd[id] = this.s.quarter + (a.cooldown || 1);
    if (a.cost) this.pay(a.cost);
    const atStop = !!this.s.stop;
    this.from(`power:${id}`, () => a.run(this, target));
    this.cls.check?.(this);
    if (atStop) this.goOn();
    return true;
  }

  // ---------------------------------------------------------------- Run
  /** Starts the quarter and plays it to the first stop. */
  run() {
    const { s } = this;
    if (s.phase !== 'plan') return false;
    s.phase = 'run';
    if (this.has('fallguys')) this.from('perk:fallguys', () => s.curveballs.forEach(() => { this.layoff(20); this.skeletons(8); }));
    s.stops = s.curveballs.filter((b) => !b.handled).map((b, i) => ({ week: i ? 7 : 4 + Math.floor(this.rand() * 3), kind: 'curveball', id: b.id, on: b.on })); // week 7 is between the latest first one and the earliest Staff Drama
    if (s.people.length && this.chance(0.85)) s.stops.push({ week: 8 + Math.floor(this.rand() * 4), kind: 'drama' });
    if (this.has('hamster')) { const e = this.anyone(); if (e) this.from('perk:hamster', () => this.burn(e, `${e.name} has come off the wheel. They miss next quarter.`)); }
    s.people.filter((e) => this.can(e, 'lucky') && !this.isOut(e)).forEach((e) => { if (this.chance(0.25)) { this.from('quirk:lucky', () => this.earn(this.slice(0.15), `${e.name}, Lucky`)); this.log(`${e.name} closed a deal while looking for the bathroom.`, 'good', 'quirk:lucky'); } });
    this.from(this.ceoId, () => this.cls.onRun?.(this));
    this.goOn();
    return true;
  }
  /** Plays on to the next stop, or to the end of week 13. s.seg says what that stretch looked like. */
  goOn() {
    const { s } = this;
    s.stop = null;
    const next = s.stops[0];
    const to = next ? next.week : WEEKS;
    const share = (to - s.week) / WEEKS;
    const rate = this.rate();
    const already = s.seg ? s.seg.extras : 0;
    const start = s.seg ? s.seg.end : 0;
    const before = { ...s.made };
    rate.products.forEach((x) => { s.made[x.uid] = r2((s.made[x.uid] || 0) + x.amount * share); });
    rate.flats.forEach((x) => { const k = `${x.id}|${x.label}`; s.made[k] = r2((s.made[k] || 0) + x.amount * share); });
    s.bills = r2(s.bills + rate.pay * share);
    s.banked = r2(s.banked + rate.total * share);
    s.seg = { from: s.week, to, start, end: s.banked, pay: r2(rate.pay * share), moments: s.extras.slice(already), extras: s.extras.length, products: Object.fromEntries(rate.products.map((x) => [x.uid, [before[x.uid] || 0, s.made[x.uid]]])) };
    s.week = to;
    if (!next) return;
    s.stops.shift();
    s.stop = next.kind === 'curveball' ? this.arrives(next) : pickDrama(this);
    if (s.stop) return;
    const a = s.seg; // nobody had a story: play on, and show both stretches as one
    this.goOn();
    const b = s.seg;
    s.seg = { ...b, from: a.from, start: a.start, pay: r2(a.pay + b.pay), moments: [...a.moments, ...b.moments], products: Object.fromEntries(Object.entries(b.products).map(([uid, [from, to]]) => [uid, [a.products[uid]?.[0] ?? from, to]])) };
  }
  /** What fits the company and hasn't been seen. */
  nextCurveball() {
    const { s } = this;
    const fits = [...EVENTS, ...this.cls.events].filter((e) => !s.seenEvents.includes(e.id) && this.fits(e));
    const e = fits.length ? this.weightedPick(fits, (x) => (this.cls.events.includes(x) ? 3 : 1)) : EVENTS[0];
    s.seenEvents.push(e.id);
    return e.id;
  }
  fits(e) { return !(this.cls.immune || []).includes(e.id) && (!e.cond || e.cond(this)) && (!e.on || !!this.eventProduct(e)); }
  /** This quarter's Curveball, known before you plan: the one you saw coming, unless a skeleton gets there first. */
  pickCurveball(skeletons = true) {
    const { s } = this;
    if (skeletons && s.quarter > 1 && this.chance(s.skeletons / 100)) { s.skeletons = r1(s.skeletons / 2); return { id: 'scandal', on: null }; }
    const id = skeletons && s.ahead && this.fits(this.ballDef(s.ahead)) ? s.ahead : this.nextCurveball();
    if (skeletons) s.ahead = null;
    const e = this.ballDef(id);
    return { id, on: e.on ? this.eventProduct(e).uid : null };
  }
  /** It's here. If the product it was about is gone, it finds another one. */
  arrives({ id, on }) {
    const e = this.ballDef(id);
    if (e.on && !this.s.products.length) return null;
    if (id === 'scandal' && this.has('badpress')) this.from('perk:badpress', () => this.earn(this.slice(this.power('badpress')), 'No Such Thing as Bad Press'));
    return { kind: 'curveball', id, on: e.on ? (this.product(on) || this.eventProduct(e) || this.s.products[0]).uid : null };
  }
  eventProduct(e) { const list = this.s.products.filter((p) => e.on === true || e.on(this, p)); return list.sort((a, b) => this.earns(b) - this.earns(a))[0]; }
  /** What's stopping the quarter: { kind, id, def, p, e }. */
  stopNow() {
    const { stop } = this.s;
    if (!stop) return null;
    const d = stop.kind === 'drama' ? STAFF_NEWS[stop.id] : this.ballDef(stop.id);
    const ctx = { p: stop.on ? this.product(stop.on) : null, e: stop.emp ? this.person(stop.emp) : null };
    if (ctx.e && !ctx.p) ctx.p = this.product(ctx.e.on) || null;
    return { ...stop, def: d, ...ctx, title: d.title || d.name, text: typeof d.text === 'function' ? d.text(this, ctx) : d.text };
  }
  /** A Curveball that hasn't arrived yet, as if it had: { id, def, p, title, text }. */
  look(ball) {
    const d = this.ballDef(ball.id);
    const on = ball.on && this.product(ball.on);
    const p = on || (d.on ? this.eventProduct(d) || this.s.products[0] : null);
    return { ...ball, def: d, p, title: d.title, text: typeof d.text === 'function' ? d.text(this, { p }) : d.text };
  }
  choices(now = this.stopNow()) {
    if (!now) return [];
    return now.def.choices.filter((c) => !c.cond || c.cond(this, now)).map((c) => ({
      c, label: typeof c.label === 'function' ? c.label(this, now) : c.label, desc: typeof c.desc === 'function' ? c.desc(this, now) : c.desc, locked: !!c.cost && !this.canPay(c.cost),
    }));
  }
  answer(i) {
    const now = this.stopNow();
    const pick = now && this.choices()[i];
    if (!pick || pick.locked) return false;
    this.log(`${now.title}: ${pick.label}.`, 'event', `${now.kind}:${now.id}`);
    if (pick.c.cost) this.pay(pick.c.cost);
    this.from(`${now.kind}:${now.id}`, () => pick.c.run?.(this, now));
    this.cls.check?.(this);
    this.goOn();
    return true;
  }
  /** Makes the stop go away without an answer. usePower() plays on afterwards. */
  dismiss(msg) { this.log(msg, 'class'); this.s.stop = null; }

  // ---------------------------------------------------------------- After
  endQuarter(taps = 0) {
    const { s } = this;
    if (s.phase !== 'run' || s.stop || s.week < WEEKS) return false;
    const n = countTaps(taps);
    const earned = tapMoney(n);
    s.banked = Math.round((s.banked + earned) * 1000) / 1000;
    const profit = s.banked;
    const target = this.target();
    const hit = profit >= target;
    s.report = {
      profit, target, hit, taps: n, earned,
      products: s.products.map((p) => ({ uid: p.uid, id: p.id, name: productName(p), amount: s.made[p.uid] || 0 })),
      flats: Object.entries(s.made).filter(([k]) => k.includes('|')).map(([k, amount]) => ({ id: k.split('|')[0], label: k.split('|')[1], amount })),
      extras: s.extras.map(({ label, id, amount }) => ({ label, id, amount })), pay: s.bills,
    };
    s.history.push({ q: s.quarter, profit: r2(profit), target, hit });
    s.totalProfit = r2(s.totalProfit + profit);
    s.report.kept = r2(profit > 0 ? profit * KEEP : profit);
    this.cash(s.report.kept);
    s.comp = r1(s.comp + Math.max(1, Math.abs(profit) * 0.12) * (hit ? 1 : 1.5));
    const agenda = AGENDAS[s.agenda];
    if (hit) s.vetoes += 1;
    if (!hit) { s.strikes += agenda?.strikes || 1; if (!this.cls.calm) this.morale(-6); }
    this.log(hit ? `Q${s.quarter}: ${fmt(profit)} against a Target of ${fmt(target)}. Beat.` : `Q${s.quarter}: ${fmt(profit)} against a Target of ${fmt(target)}. Strike ${s.strikes}.`, hit ? 'good' : 'bad', hit ? 'ui:hit' : 'ui:miss');
    this.settle();
    this.from(this.ceoId, () => this.cls.onEnd?.(this, hit));
    if (agenda?.won) {
      s.report.agenda = { id: s.agenda, paid: hit };
      if (hit) this.from(`agenda:${s.agenda}`, () => agenda.won(this));
    }
    this.cls.check?.(this);
    if (s.cash < 0) return this.gameOver(false, 'Bankrupt. The office plants have been collected by a man with a list.');
    if (s.strikes >= s.maxStrikes) return this.gameOver(false, `Fired after ${s.strikes} Strikes. Your badge stopped working before your phone did.`);
    s.phase = 'after';
    s.queue = this.afterwards();
    this.openNext();
    return true;
  }
  /** What a quarter does to people and products. */
  settle() {
    const { s } = this;
    s.products.forEach((p) => { p.step = this.step(p); p.stepNeeds = this.needsGrowth(p); });
    for (const e of [...s.people]) {
      if (this.isOut(e)) { if (this.has('nappods')) this.levelUp(e); if (this.has('burning')) this.morale(-3); continue; }
      const p = this.product(e.on);
      const learn = (e.quirk === 'rising' ? 2 : 1) * (p && def(p).learn ? 2 : 1) * (p && this.team(p).some((x) => x.id !== e.id && x.quirk === 'scholar') ? 2 : 1);
      this.learn(e, (p ? (isSpecialist(this, e, p) ? 1.4 : 1) : 0.3) * LEARN * learn);
      if (this.can(e, 'auditor')) this.skeletons(-6);
      if (this.can(e, 'counsel')) this.skeletons(-8);
      if (this.can(e, 'snake')) this.skeletons(4);
      if (this.can(e, 'vibes')) this.morale(4);
      if (this.can(e, 'comms')) this.morale(4);
      if (this.can(e, 'press')) this.rep(4);
      if (this.can(e, 'diva') && p) this.rep(3);
    }
    s.products.forEach((p) => def(p).end?.(this, p));
    this.morale((50 - s.morale) * 0.08 + s.moraleDrift);
    if (s.morale < 25) { const e = this.anyone((x) => x.mood >= 0 && x.quirk !== 'fan'); if (e) { e.mood = -1; this.log(`Morale is under 25. ${e.name} is unhappy.`, 'bad', 'ui:quit'); } }
    if (this.has('think_tank')) this.meter(6);
  }
  /** Good news comes one screen at a time: a promotion, the Board, somebody new, a Perk, the next Agenda. */
  afterwards() {
    const { s } = this;
    const queue = [];
    const due = s.people.filter((e) => !e.founder && (e.level >= 3) + (e.level >= 5) > e.promos.length).sort((a, b) => b.level - a.level)[0];
    if (due && s.quarter < MAX_QUARTERS) queue.push({ kind: 'promote', emp: due.id, picks: this.promotionsFor(due) });
    if (BOARD_QUARTERS.includes(s.quarter)) queue.push({ kind: 'board' });
    if (s.quarter < MAX_QUARTERS) queue.push({ kind: 'recruit' });
    if (s.quarter < MAX_QUARTERS) for (let i = 0; i <= s.morePerks; i++) queue.push({ kind: 'perk' });
    s.morePerks = 0;
    if (s.quarter < MAX_QUARTERS - 1) queue.push({ kind: 'agenda' });
    return queue;
  }
  promotionsFor(e) {
    const mine = Object.keys(PROMOTIONS).filter((id) => PROMOTIONS[id].skill === bestSkill(e) && !this.can(e, id));
    const [a, b] = this.shuffle(mine);
    return this.chance(0.25) && !e.promos.includes('twothings') ? [a, 'twothings'] : [a, b];
  }
  get now() { return this.s.queue[0] || null; }
  openNext() {
    const { s } = this;
    if (this.now?.kind === 'board') openBoard(this);
    if (this.now?.kind === 'recruit') rollRecruits(this);
    if (this.now?.kind === 'perk') this.rollPerks();
    if (this.now?.kind === 'agenda') rollAgendas(this);
    if (!this.now) this.nextQuarter();
    return s.phase;
  }
  /** Done with the news on screen. */
  proceed() { this.s.queue.shift(); this.openNext(); }
  /** What the next quarter is about. */
  chooseAgenda(id) {
    const { s } = this;
    if (this.now?.kind !== 'agenda' || !s.agendaChoices?.includes(id)) return false;
    s.nextAgenda = id;
    this.log(`On the agenda: ${AGENDAS[id].name}.`, 'event', `agenda:${id}`);
    this.from(`agenda:${id}`, () => AGENDAS[id].pick?.(this));
    this.proceed();
    return true;
  }
  promote(i) {
    const { now } = this;
    if (now?.kind !== 'promote' || !now.picks[i]) return false;
    const e = this.person(now.emp);
    e.promos.push(now.picks[i]);
    this.log(`${e.name} is now ${PROMOTIONS[now.picks[i]].name}.`, 'good', 'ui:growth');
    this.proceed();
    return true;
  }
  /** Levels on the payroll, and how many there may be next quarter. */
  get levels() { return sum(this.s.people.filter((e) => !e.founder), (e) => e.level); }
  get payrollMax() { return PAYROLL[0] + PAYROLL[1] * (this.s.quarter + (this.s.phase === 'after' ? 1 : 0)); }
  hireCost(e) { return hireCost(e); }
  /** Why a candidate can't join, or null. `out`: who would leave to make room. */
  whyNotRecruit(who, out = null) {
    const e = out && this.person(out);
    if (out && (!e || e.founder)) return 'Not them';
    if (this.s.people.length - (e ? 1 : 0) >= MAX_PEOPLE) return `You already know ${MAX_PEOPLE} people`;
    if (this.levels - (e ? e.level : 0) + who.level > Math.max(this.payrollMax, e ? this.levels : 0)) return 'Over the payroll limit'; // people learn past it, and a straight swap is always fine
    const base = hireCost(who);
    return base && !this.canPay(base) ? `Needs ${fmt(this.cost(base))}` : null;
  }
  /** One of the candidates joins, and `out` leaves if you had to choose. */
  recruit(i, out = null) {
    const { s, now } = this;
    const who = now?.kind === 'recruit' && s.recruits?.[i];
    if (!who || this.whyNotRecruit(who, out)) return false;
    if (out) { const e = this.person(out); this.leave(e, `${e.name} has been let go. Their mug has not.`, { force: true }); this.morale(-4); }
    if (hireCost(who)) this.pay(hireCost(who));
    s.cast = s.cast.filter((k) => k !== who.key);
    this.join({ ...who, joined: s.quarter });
    if (who.own && !who.back) this.heads(-1);
    this.count('recruits');
    this.log(`${who.name} has joined.`, 'good', 'ui:hire');
    return this.passRecruits();
  }
  passRecruits() { if (this.now?.kind !== 'recruit') return false; this.s.recruits = null; this.proceed(); return true; }

  // ---------------------------------------------------------------- the Board
  sway(d, n) { d.left = clamp(d.left - n, 0, 9); d.of = Math.max(d.of, d.left); }
  argue(emp, i) {
    const { board } = this.s;
    const e = this.person(emp); const d = board?.directors[i];
    if (!e || !d || d.left <= 0 || board.result || board.spoke.includes(e.id) || this.isOut(e)) return false;
    const n = argument(this, e, d);
    this.sway(d, n);
    board.spoke.push(e.id);
    board.last = { who: e.id, name: e.name, n, to: d.id };
    board.round += 1;
    this.judge();
    return true;
  }
  pitch(id, i = 0) {
    const { board } = this.s;
    const a = PITCHES[id]; const d = board?.directors[i];
    if (!a || !d || board.pitched || board.result || !board.pitches.includes(id) || (!a.all && d.left <= 0) || (a.can && a.can(this) !== true)) return false;
    const before = board.directors.map((x) => x.left);
    board.pitched = true;
    this.from(`board:${id}`, () => a.run(this, d));
    const n = a.all ? before[i] - d.left : before[i] - d.left;
    board.last = { who: null, name: a.name, n, to: a.all ? null : d.id };
    this.judge();
    return true;
  }
  judge() {
    const { board } = this.s;
    const won = board.directors.filter((d) => d.left <= 0).length;
    const nobody = !this.s.people.some((e) => !board.spoke.includes(e.id) && !this.isOut(e));
    if (won >= NEEDED) board.result = 'won';
    else if ((board.round > ROUNDS || nobody) && (board.pitched || board.gaveUp || !board.pitches.some((id) => !PITCHES[id].can || PITCHES[id].can(this) === true))) board.result = 'lost';
    if (board.result) this.verdict(board.result === 'won');
  }
  /** Out of people and not pitching: take the loss. */
  concede() { const { board } = this.s; if (!board || board.result) return false; board.gaveUp = true; board.round = ROUNDS + 1; this.judge(); return true; }
  verdict(won) {
    const { s } = this;
    const last = s.quarter >= MAX_QUARTERS;
    s.boardBonus = 0;
    if (won) {
      if (s.strikes) s.strikes -= 1; else this.rep(8);
      s.moreReleases += 1;
      this.log(last ? 'The Board says yes. They would like it noted that they always would have.' : 'The Board says yes. Two of them clap. One of them is looking for a light switch.', 'good', 'ui:board');
    } else if (!last) {
      const best = [...s.products].sort((a, b) => this.earns(b) - this.earns(a))[0];
      if (best && s.products.length > 1) {
        const name = productName(best);
        s.board.lost = name;
        const team = this.team(best);
        s.products = s.products.filter((p) => p.uid !== best.uid);
        team.forEach((e) => { e.on = null; this.seat(e); });
        this.cash(this.cost(3));
        this.log(`The Board says no. ${name} has been sold to a competitor.`, 'bad', 'ui:board');
      } else { s.strikes += 1; this.log('The Board says no. There was nothing left to sell, so they gave you a strike.', 'bad', 'ui:board'); }
      this.cls.onBoardLost?.(this);
    }
  }
  /** After the last word: on to the next quarter, the bell, or the car park. */
  leaveBoard() {
    const { s } = this;
    if (!s.board?.result) return false;
    if (s.quarter >= MAX_QUARTERS) {
      if (s.board.result === 'won') this.gameOver(true, 'You rang the bell. It was louder than expected. You have asked for a smaller bell.');
      else this.gameOver(false, 'The Board took the company public without you. They kept your chair. It is doing well.');
      return true;
    }
    if (s.strikes >= s.maxStrikes) { this.gameOver(false, `Fired after ${s.strikes} Strikes. Your badge stopped working before your phone did.`); return true; }
    rollDirectors(this, BOARD_QUARTERS.find((q) => q > s.quarter));
    this.proceed();
    return true;
  }

  // ---------------------------------------------------------------- Perks
  /** Three to choose from, or more after some Agendas. Before Q1: three playstyles. Later: more of what you already have, a
   *  higher tier of something you own, or a Duo Perk once you have both its playstyles. `not`: what was just turned down. */
  rollPerks(first = false, not = []) {
    const { s } = this;
    const styles = s.perks.map((id) => PERKS[id].style).filter(Boolean);
    const pool = Object.keys(PERKS).filter((id) => {
      const p = PERKS[id];
      if (s.banished.includes(id) || not.includes(id) || (p.cls && p.cls !== s.classId)) return false;
      if (first) return !!p.style;
      if (this.has(id)) return !!p.tiers && this.tier(id) < TIERS;
      return !p.duo || p.duo.every((x) => styles.includes(x));
    });
    const out = [];
    while (out.length < s.perkPicks && pool.length) {
      const id = this.weightedPick(pool, (x) => (PERKS[x].weight || 1) * (PERKS[x].duo ? 5 : styles.includes(PERKS[x].style) ? 2.2 : 1));
      pool.splice(pool.indexOf(id), 1);
      if (first && [...out, ...(s.perkPicks === 1 ? not : [])].some((o) => PERKS[o].style === PERKS[id].style)) continue;
      out.push(id);
    }
    s.perkChoices = out;
    s.perkPicks = 3;
  }
  choosePerk(id) {
    const { s } = this;
    if (!s.perkChoices?.includes(id)) return false;
    s.perkChoices = null;
    if (this.has(id)) {
      s.tiers[id] = this.tier(id) + 1;
      this.log(this.tier(id) === TIERS ? `${PERKS[id].name} is Epic now.` : `${PERKS[id].name} is Rare now.`, 'good', `perk:${id}`);
    } else {
      s.perks.push(id);
      this.from(`perk:${id}`, () => PERKS[id].apply?.(this));
      this.log(`Perk: ${PERKS[id].name}.`, 'good', `perk:${id}`);
    }
    if (s.phase === 'draft') { s.phase = 'plan'; if (['bigger_hand', 'extra_ap'].includes(id)) dealActions(this); return true; }
    this.proceed();
    return true;
  }
  whyNotPerk(id) {
    const { use } = PERKS[id];
    if (!use) return 'Always on';
    if (this.s.perkUsed[id] === this.s.quarter) return 'Used this quarter';
    if (this.s.phase !== 'plan') return 'For the Plan';
    if (use.target && !this.targetsOf(use).length) return 'No product for this';
    const ok = use.can?.(this) ?? true;
    return ok === true ? null : ok;
  }
  usePerk(id, targetId = null) {
    if (!this.has(id) || this.whyNotPerk(id)) return false;
    const { use } = PERKS[id];
    const target = this.targetFor(use, targetId);
    if (use.target && !target) return false;
    this.s.perkUsed[id] = this.s.quarter;
    this.from(`perk:${id}`, () => use.run(this, target));
    return true;
  }

  // ---------------------------------------------------------------- on to the next one
  nextQuarter() {
    const { s } = this;
    s.products.forEach((p) => this.grow(p));
    s.quarter += 1;
    this.startQuarter();
  }
  /** A quarter older: Demand has moved, and the market wants more. Fixed in settle(), so that news in between doesn't change it. */
  grow(p, by = p.step ?? this.step(p)) {
    this.demand(p, by);
    p.extra = r2(p.extra + (p.stepNeeds ?? this.needsGrowth(p)));
    p.age += 1;
    delete p.step; delete p.stepNeeds;
  }
  /** Demand moves on its own only at the end of a quarter; Actions and Curveballs push it right away. */
  demand(p, n) { if (!def(p).forever) p.demand = clamp(Math.round(p.demand + n), 0, 100); }
  /** How Demand moves at the end of this quarter: up when the needs are covered, down when they're not. */
  step(p) {
    const d = def(p);
    if (d.forever) return 0;
    const team = this.team(p).filter((e) => !this.isOut(e) || this.has('burning'));
    const any = (what) => team.some((e) => this.can(e, what));
    let by = d.alone && !this.team(p).length ? 0 : (this.cover(p).fit - HOLD) * PULL;
    if (by < 0 && any('formalin')) by /= 2;
    if (any('lap')) by += 6;
    if (p.age < 1 && any('visionary')) by += 25;
    if (p.squeezed) by -= SQUEEZED;
    by += PIPELINE * this.s.products.filter((x) => x.uid !== p.uid && def(x).feeds).length;
    return clamp(Math.round(by), -p.demand, 100 - p.demand);
  }
  /** How much its main need grows after this quarter. */
  needsGrowth(p) {
    const d = def(p);
    if (d.forever || this.team(p).some((e) => this.can(e, 'workaholic') && !this.isOut(e))) return 0;
    return (this.cls.needs || 1) * p.slow * (d.slow || 1);
  }
  gameOver(win, reason) {
    const { s } = this;
    s.over = { win, reason };
    s.phase = 'over';
    s.stop = null;
    this.log(reason, win ? 'good' : 'bad', win ? 'ui:hit' : 'ui:miss');
    return true;
  }
  score() { return r1(Math.max(0, this.s.totalProfit) * (this.s.over?.win ? 1.5 : 1)); }
}

// ---------------------------------------------------------------- releases: one launch or relaunch a quarter
const LAUNCH = (g, id) => ({ release: true, cost: PRODUCTS[id].cost, can: (x) => x.freeFloors > 0 || 'Every floor is taken', run: (x) => x.addProduct(id) });
const RELAUNCH_ACTION = (g, p) => ({ release: true, cost: g.relaunchCost(p), can: () => p.age > 0 || 'It only just came out', run: (x) => x.relaunch(p) });
export { QUIRKS, DIRECTORS, NEEDED, argument };
