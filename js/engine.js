// The rules. A run is 8 quarters. A quarter is Plan (see the Curveball coming, place people, launch or relaunch one, play up to three
// of your five Actions), Run (it stops for the Curveball and sometimes a Staff Drama, and then everything is counted) and After
// (results, the shop, the Agenda). No DOM. Everything in `g.s` survives JSON, and every bit of luck goes through g.rand(), so the
// same seed plays the same game.
//
// The count (g.tally): profit = Revenue x Hype. Revenue is in thousands, and comes from products: size x Demand x how well its people
// cover what it needs x headcount x its odd rule x what Actions did for it, minus pay, plus one-offs. Hype starts at 10. The Play,
// people, morale, the CEO add to it, and then the Perks go off from left to right: a + adds, an x multiplies what is there by then.
// Cash is something else: a budget that hardly depends on profit, so that a huge quarter doesn't buy the whole shop.
import { CEOS } from './ceos.js';
import { ACTIONS, dealActions, redraw, rollRecruits, hireCost } from './actions.js';
import { PLAYS, playOf, playName, playHype } from './plays.js';
import { EXPENSES, rollExpenses } from './expenses.js';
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
export const SAVE_VERSION = 10;
export const MAX_QUARTERS = 8;
export const WEEKS = 13;
export const HEADS = 240;       // headcount on day one
const SCALE = 75;               // Revenue, in thousands: one unit of product size
const HEAD_PAY = 0.4;           // what one person of headcount takes off Revenue, in thousands
export const HYPE = 10;         // where Hype starts, every quarter
const BASE_TARGET = 10;         // Q1, in $M
const CLIMB = 1.28;             // each quarter's Target is this much higher. They're known from day one: a good quarter never raises the next one
const COST = 0.6;               // what Actions, launches and answers cost, as a share of the number in the content files
const LEARN = 0.3;              // levels a quarter on a product; more on their specialty, less without a product
const HOLD = 0.8;               // a team that covers this much of the needs keeps Demand where it is
const PULL = 80;                // how hard it moves away from that: covering everything is +16 a quarter, covering half is −24
const FIT = [0.65, 0.65];       // earnings with nobody useful on a product, and what covering all its needs adds
const SPARE = 0.03;             // every skill point over a need is worth this much more money
const SQUEEZED = 30;            // what a subscription costs in Demand
const MATCH = 1;                // Hype for every two products from the same line
const PIPELINE = 5;             // Demand a quarter that a product with `feeds` gives to all the others
const PAYROLL = [10, 2];        // levels you may have on the payroll: this many, and this many more every quarter
const HANDLED = 0.2;            // share of a quarter that the right Action pays when you play it on a Curveball
const TIERS = 3;                // a Perk can be bought again until it's Epic
export const SLOTS = 5;         // Perks you can have
const HAND = 5;                 // Actions you draw...
const PLAYED = 3;               // ...and how many of them you may play
const SWAPS = 2;                // times a quarter that you may turn in Actions for others
const DRAMA = 0.35;             // how often a quarter has a Staff Drama
export const BUDGET = { hit: 5, miss: 3, unused: 0.5, per: 5, most: 4 }; // $M after a quarter: for the Target, for each Action you didn't play, and interest: 1 for every `per` you have, up to `most`
export const RAISE = { by: 1.2, pays: [2, 3, 4] }; // raising your own Target: how much higher each time, and the $M it adds to your budget if you beat it
const PRICES = { perk: 5, duo: 7, reroll: 2, banish: 1 }; // $M. A reroll costs 1 more every time, until the next shop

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
      cash: 6, morale: 60, rep: 50, skeletons: 5, headcount: HEADS, headPay: 1,
      products: [], graveyard: [], floors: MAX_PRODUCTS, people: [], nextId: 1, vps, vpMade: [],
      offers: [], launchable: [], ap: PLAYED, played: [], plays: {}, swaps: SWAPS, raised: 0, releases: 1, moreReleases: 0, payrollExtra: 0, curveballs: [], ahead: null, shop: null,
      runHype: 0, times: 1, nowHype: 0, targetMult: 1, targetOnce: {}, tagged: [], flatPay: 0, moraleDrift: 0, did: {}, fired: 0, handcuffs: 0, pending: [],
      week: 0, extras: [], stops: [], stop: null, seenEvents: [], seenDramas: [],
      perks: [], tiers: {}, banished: [], perkChoices: null, perkUsed: {}, perkData: {}, perkPicks: 3, freePerks: 0, agenda: null, nextAgenda: null, agendaChoices: null, report: null, queue: [],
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
    s.perkChoices = g.rollPerks(true);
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
  /** Revenue, once, in thousands. Negative is a loss. Hype still goes over it at the end of the quarter. */
  earn(amount, label, id = this.source) { const v = Math.round(amount); if (v) this.s.extras.push({ label, id, amount: v }); }
  cash(n) { this.s.cash = r2(this.s.cash + n); }
  /** What something costs: some CEOs are feared. */
  cost(base) { return base ? Math.max(0.1, r1(base * COST * this.discount)) : 0; }
  /** What something in the shop costs. */
  price(base) { return Math.max(0.5, r1(base * this.discount)); }
  get discount() { return (this.cls.spendMult || 1) * (this.has('loyal_cfo') ? 0.9 : 1); }
  /** An amount of cash from a text. */
  worth(base) { return r1(base); }
  canPay(base) { return this.s.cash >= this.cost(base); }
  pay(base) { this.cash(-this.cost(base)); }
  /** Hype, for the rest of the run or only this quarter. */
  hype(n, { quarter = false } = {}) { if (quarter) this.s.nowHype = r1(this.s.nowHype + n); else this.s.runHype = r1(this.s.runHype + n); }
  /** One product, for the rest of the run or only this quarter. */
  boost(p, by, { quarter = false } = {}) { if (quarter) p.q = r2(p.q + by); else p.mult = r2(p.mult + by); }
  bigger(p, by) { p.big = r2(p.big + by); }
  /** A share of the Revenue that the products make in a quarter: how one-offs keep up with the company. */
  slice(share) { return Math.max(5, Math.round(sum(this.s.products, (p) => this.earns(p)) * share)); }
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
    const total = () => sum(this.s.products, (x) => this.earns(x) * (1 + this.step(x) / 60)) + sum(this.triggers(), (x) => x.hype) * 20; // a product on its way up is worth more than it earns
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
    if (this.has('offbooks')) this.from('perk:offbooks', () => this.cash(1));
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
  /** The Revenue one product makes in a quarter, in thousands. `why` collects the reasons, for the product's sheet.
   *  `team`: with only some of its people, to see what each one adds. */
  earns(p, why = null, team = undefined) {
    const { s } = this;
    const d = def(p);
    const { fit, spare } = coverage(this, p, team);
    const launch = stageOf(p) === 'launch';
    const parts = [
      ['demand', demandMult(p)],
      ['people', FIT[0] + FIT[1] * fit],
      ['spare', 1 + SPARE * spare],
      ['crew', 0.5 + 0.5 * Math.sqrt(s.headcount / HEADS)],
      ['rule', (d.mult?.(this, p) ?? 1) * (d.alone && !this.team(p).length ? d.alone : 1)],
      ['run', Math.max(0.1, p.mult)],
      ['quarter', Math.max(0.1, p.q)],
      ['board', this.rule === 'nonew' && launch ? 0 : this.rule === 'old' && !launch ? 0.8 : 1],
    ];
    if (why) parts.forEach(([k, v]) => { why[k] = v; });
    return Math.max(0, Math.round(this.sizeOf(p) * SCALE * parts.reduce((a, [, v]) => a * v, 1)));
  }
  /** People who add Hype: what they do on their own product, or just by being around. */
  triggers() {
    const { s } = this;
    const out = [];
    for (const e of s.people) {
      const p = this.product(e.on);
      const out1 = this.isOut(e);
      for (const id of [e.quirk, ...e.promos]) {
        const q = QUIRKS[id] || PROMOTIONS[id];
        const add = (n) => { if (n > 0.04) out.push({ id: `quirk:${id}`, e: e.id, uid: p?.uid || null, hype: r1(n) }); };
        if (q.stage) { if (p && stageOf(p) === q.stage && (!out1 || this.has('burning'))) add(q.hype); } else if (out1) continue;
        else if (id === 'receipts') add(0.5 * Math.floor(s.skeletons / 10));
        else if (id === 'mourner') add(0.5 * s.graveyard.length);
        else if (id === 'bodies') add(s.graveyard.length);
        else if (id === 'patent') add(1.5);
        else if (id === 'whales') add(s.products.filter((x) => stageOf(x) === 'boom').length);
      }
    }
    return out;
  }
  /** Pairs of products from the same line, as [product, the other one]. */
  pairs() { const { products } = this.s; return products.flatMap((p, i) => products.slice(i + 1).filter((x) => def(x).line === def(p).line).map((x) => [p, x])); }
  /** Bills and income that aren't a product, in thousands: lawyers, ping-pong tables. */
  flats() {
    const out = [];
    const ceo = this.cls.flat?.(this);
    if (ceo) out.push({ id: this.ceoId, label: this.cls.flatLabel, amount: ceo });
    if (this.s.flatPay) out.push({ id: 'action:pingpong', label: 'Culture Initiative', amount: -this.s.flatPay });
    return out;
  }
  get payTimes() { return this.rule === 'pay' ? 2 : 1; }
  headPayroll() { return Math.round(this.s.headcount * HEAD_PAY * this.s.headPay * this.payTimes * (this.s.people.some((e) => this.can(e, 'bargain')) ? 0.8 : 1)); }
  payOf(e) { return Math.round(payOf(this, e) * this.payTimes); }
  peoplePay() { return sum(this.s.people, (e) => this.payOf(e)); }
  payroll() { return this.headPayroll() + this.peoplePay(); }
  /** What your Actions add up to this quarter: { id, topic, hype, name }, or null. */
  get play() { return this.playWith([]); }
  /** The same, if you played these as well. */
  playWith(ids) { const p = playOf([...this.s.played, ...ids]); return p && { ...p, name: playName(p), hype: playHype(p.id, this.s.plays[p.id] || 1) }; }

  /**
   * The count: everything that makes this quarter's profit, in the order it goes off. Each step: { id, rev | hype | x, at: { rev, hype } },
   * with `uid` or `e` when it belongs to a product or a person. `at` is where the two numbers are after it.
   *   perks: false stops before the Perks: that is what the Plan shows. people: true splits a product into what each person adds.
   */
  tally({ perks = true, people = false } = {}) {
    const { s } = this;
    const steps = [];
    let rev = 0; let hype = this.rule === 'cold' ? HYPE / 2 : HYPE;
    const step = (id, what, more = {}) => {
      if (what.rev) rev = Math.round(rev + what.rev);
      else if (what.hype) hype = r1(hype + r1(what.hype));
      else if (what.x && Math.abs(what.x - 1) > 0.001) hype = r1(hype * what.x); else return;
      steps.push({ id, ...what, ...more, at: { rev, hype } });
    };
    const { play } = this;
    if (play && this.rule !== 'noplay') step(`play:${play.id}`, { hype: play.hype }, { label: play.name });
    const triggers = this.triggers();
    for (const p of s.products) {
      const all = this.earns(p);
      if (people) {
        const team = this.team(p);
        let was = this.earns(p, null, []);
        if (all) step(`product:${p.id}`, { rev: was }, { uid: p.uid });
        team.forEach((e, i) => { const now = i === team.length - 1 ? all : this.earns(p, null, team.slice(0, i + 1)); step(`person:${e.id}`, { rev: now - was }, { uid: p.uid, e: e.id }); was = now; });
      } else step(`product:${p.id}`, { rev: all }, { uid: p.uid });
      triggers.filter((x) => x.uid === p.uid).forEach((x) => step(x.id, { hype: x.hype }, { uid: p.uid, e: x.e }));
    }
    triggers.filter((x) => !x.uid).forEach((x) => step(x.id, { hype: x.hype }, { e: x.e }));
    this.pairs().forEach(([p, x]) => step('set', { hype: MATCH }, { uid: p.uid, also: x.uid }));
    step('pay', { rev: -this.payroll() });
    [...this.flats(), ...s.extras].forEach((x) => step(x.id || 'extra', { rev: x.amount }, { label: x.label }));
    step('morale', { hype: (s.morale - 50) / 20 });
    step('rep', { hype: (s.rep - 50) / 25 });
    step('run', { hype: s.runHype + s.nowHype });
    step(this.ceoId, { hype: this.cls.hype?.(this) || 0 });
    if (perks) {
      s.perks.forEach((id, i) => { if (!(i === 0 && this.rule === 'first')) step(`perk:${id}`, PERKS[id].score?.(this) || {}); });
      step('agenda:bet', { x: s.times });
    }
    return { steps, rev, hype, profit: r2((rev * Math.max(0, hype)) / 1000) };
  }
  /** What this quarter ends on if nothing else happens. The Plan doesn't show this one: it shows `paper`. */
  forecast() { return this.tally().profit; }
  /** Revenue and Hype before the Perks go off. */
  paper() { return this.tally({ perks: false }); }
  /** What something would do to that, on a copy. The run doesn't notice. */
  whatIf(fn) { const copy = new Game(JSON.parse(JSON.stringify(this.s))); fn(copy); return copy; }
  /** The same for moving somebody: before the Perks, and where that product's Demand would go. */
  ifMoved(id, uid) { const copy = this.whatIf((g) => g.move(id, uid)); return { paper: copy.paper().profit, step: copy.step(copy.product(uid)) }; }

  // ---------------------------------------------------------------- Target
  target(q = this.s.quarter) {
    const { s } = this;
    const climb = BASE_TARGET * CLIMB ** (q - 1) * (1 + (this.cls.targetClimb || 0) * (q - 1));
    return r1(climb * s.targetMult * (this.cls.targetMult || 1) * (s.targetOnce[q] || 1));
  }

  /** Your own idea: a higher Target for a bigger budget. Only before you play anything, and there's no way back. */
  whyNotRaise() { const { s } = this; return s.phase !== 'plan' ? 'Not now' : s.raised >= RAISE.pays.length ? 'That is as high as it goes' : s.played.length ? 'Only before your first Action' : null; }
  raiseTarget() {
    const { s } = this;
    if (this.whyNotRaise()) return false;
    s.raised += 1;
    s.targetOnce[s.quarter] = (s.targetOnce[s.quarter] || 1) * RAISE.by;
    this.log(`You raised your own Target to ${fmt(this.target())}. Nobody had asked.`, 'event', 'ui:stats');
    return true;
  }
  get raisePays() { return sum(RAISE.pays.slice(0, this.s.raised)); }
  /** What the Board changes about this quarter, or null. The director at the head of the table decides. */
  get rule() { const nb = this.s.nextBoard; return nb && nb.quarter === this.s.quarter ? DIRECTORS[nb.ids[0]].rule : null; }

  // ---------------------------------------------------------------- Plan
  get apMax() { return PLAYED + (this.has('extra_ap') ? 1 : 0) - (this.rule === 'two' ? 1 : 0); }
  get handSize() { return HAND + (this.has('extra_ap') ? 1 : 0) + (this.has('bigger_hand') ? 2 : 0) + (this.s.people.some((e) => this.can(e, 'organizer')) ? 1 : 0); }
  get swapsMax() { return SWAPS + (this.has('bigger_hand') ? 1 : 0); }
  startQuarter() {
    const { s } = this;
    Object.assign(s, { phase: 'plan', ap: this.apMax, played: [], swaps: this.swapsMax, raised: 0, week: 0, extras: [], stops: [], stop: null, nowHype: 0, tagged: [], report: null, board: null, agenda: s.nextAgenda, nextAgenda: null, agendaChoices: null });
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
    if (a.release) this.s.releases -= 1; else if (!a.free) { this.s.ap -= 1; this.s.played.push(id.split(':')[1]); }
    if (base) this.pay(base);
    const combo = this.isCombo(a);
    this.from(id, () => {
      a.run(this, target, combo);
      this.mark(a.tags || []);
      if (combo) this.count('combos');
      if ((a.tags || []).includes('stunts')) this.count('stunts');
      this.feelings(a.tags, target).forEach(({ e, by }) => this.feel(this.person(e), by));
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
    s.played.push(offer.id);
    offer.done = true;
    ball.handled = true;
    this.count('handled');
    this.from(`curveball:${ball.id}`, () => { if (right) this.earn(this.slice(HANDLED), `Handled: ${d.title}`); });
    this.mark(a.tags || []);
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

  /** Turn in any number of Actions for others. Counts as one Swap. */
  swap(which) {
    const { s } = this;
    const list = [...new Set(which)].filter((i) => s.offers[i] && !s.offers[i].done);
    if (!list.length || s.swaps <= 0 || s.phase !== 'plan') return false;
    s.swaps -= 1;
    this.count('swaps');
    redraw(this, list);
    return true;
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
  scrap(p) { return r1(this.sizeOf(p) * 0.7); }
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
  /** Starts the quarter, and goes to the first thing that stops it. */
  run() {
    const { s } = this;
    if (s.phase !== 'plan') return false;
    s.phase = 'run';
    if (this.has('fallguys')) this.from('perk:fallguys', () => s.curveballs.forEach(() => { this.layoff(20); this.skeletons(8); }));
    s.stops = s.curveballs.filter((b) => !b.handled).map((b, i) => ({ week: i ? 7 : 4 + Math.floor(this.rand() * 3), kind: 'curveball', id: b.id, on: b.on })); // week 7 is between the latest first one and the earliest Staff Drama
    if (s.people.length && this.chance(DRAMA)) s.stops.push({ week: 8 + Math.floor(this.rand() * 4), kind: 'drama' });
    if (this.has('hamster')) { const e = this.anyone(); if (e) this.from('perk:hamster', () => this.burn(e, `${e.name} has come off the wheel. They miss next quarter.`)); }
    s.people.filter((e) => this.can(e, 'lucky') && !this.isOut(e)).forEach((e) => { if (this.chance(0.25)) { this.from('quirk:lucky', () => this.earn(this.slice(0.15), `${e.name}, Lucky`)); this.log(`${e.name} closed a deal while looking for the bathroom.`, 'good', 'quirk:lucky'); } });
    this.from(this.ceoId, () => this.cls.onRun?.(this));
    this.goOn();
    return true;
  }
  /** On to the next stop. When there are none left it's week 13, and time to count. */
  goOn() {
    const { s } = this;
    s.stop = null;
    while (!s.stop && s.stops.length) {
      const next = s.stops.shift();
      s.week = next.week;
      s.stop = next.kind === 'curveball' ? this.arrives(next) : pickDrama(this);
    }
    if (!s.stop) s.week = WEEKS;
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
    const { steps, rev, hype, profit: made } = this.tally({ people: true });
    const profit = Math.round((made + earned) * 1000) / 1000;
    const target = this.target();
    const hit = profit >= target;
    s.report = {
      profit, target, hit, taps: n, earned, rev, hype, steps, play: this.play?.name || null,
      products: s.products.map((p) => ({ uid: p.uid, id: p.id, name: productName(p), amount: this.earns(p) })),
    };
    s.history.push({ q: s.quarter, profit: r2(profit), target, hit });
    s.totalProfit = r2(s.totalProfit + profit);
    const interest = Math.min(BUDGET.most, Math.floor(Math.max(0, s.cash) / BUDGET.per));
    s.report.budget = [
      { id: hit ? 'hit' : 'miss', amount: hit ? BUDGET.hit : BUDGET.miss },
      { id: 'unused', n: s.ap, amount: r1(s.ap * BUDGET.unused) },
      { id: 'interest', amount: interest },
      { id: 'raised', amount: hit ? this.raisePays : 0 },
    ].filter((x) => x.amount);
    s.report.kept = r1(sum(s.report.budget, (x) => x.amount));
    this.cash(s.report.kept);
    s.comp = r1(s.comp + Math.max(1, Math.abs(profit) * 0.12) * (hit ? 1 : 1.5));
    const agenda = AGENDAS[s.agenda];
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
  /** Good news comes one screen at a time: a promotion, the Board, the shop, the next Agenda. */
  afterwards() {
    const { s } = this;
    const queue = [];
    const due = s.people.filter((e) => !e.founder && (e.level >= 3) + (e.level >= 5) > e.promos.length).sort((a, b) => b.level - a.level)[0];
    if (due && s.quarter < MAX_QUARTERS) queue.push({ kind: 'promote', emp: due.id, picks: this.promotionsFor(due) });
    if (BOARD_QUARTERS.includes(s.quarter)) queue.push({ kind: 'board' });
    if (s.quarter < MAX_QUARTERS) queue.push({ kind: 'shop' });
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
    if (this.now?.kind === 'shop') this.openShop();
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
  get payrollMax() { return PAYROLL[0] + PAYROLL[1] * (this.s.quarter + (this.s.phase === 'after' ? 1 : 0)) + this.s.payrollExtra; }
  hireCost(e) { return hireCost(e) ? this.price(hireCost(e)) : 0; }
  /** Why a candidate can't join, or null. `out`: who would leave to make room. */
  whyNotRecruit(who, out = null) {
    const e = out && this.person(out);
    if (out && (!e || e.founder)) return 'Not them';
    if (this.s.people.length - (e ? 1 : 0) >= MAX_PEOPLE) return `You already know ${MAX_PEOPLE} people`;
    if (this.levels - (e ? e.level : 0) + who.level > Math.max(this.payrollMax, e ? this.levels : 0)) return 'Over the payroll limit'; // people learn past it, and a straight swap is always fine
    return this.hireCost(who) > this.s.cash ? `Needs ${fmt(this.hireCost(who))}` : null;
  }
  /** One of the candidates joins, and `out` leaves if you had to choose. */
  recruit(i, out = null) {
    const { s } = this;
    const at = this.shop?.people[i];
    if (!at || at.sold || this.whyNotRecruit(at.who, out)) return false;
    const { who } = at;
    if (out) { const e = this.person(out); this.leave(e, `${e.name} has been let go. Their mug has not.`, { force: true }); this.morale(-4); }
    this.cash(-this.hireCost(who));
    s.cast = s.cast.filter((k) => k !== who.key);
    this.join({ ...who, joined: s.quarter });
    if (who.own && !who.back) this.heads(-1);
    this.count('recruits');
    this.log(`${who.name} has joined.`, 'good', 'ui:hire');
    at.sold = true;
    return true;
  }

  // ---------------------------------------------------------------- the shop: Perks, people and expenses, for cash
  get shop() { return this.now?.kind === 'shop' ? this.s.shop : null; }
  openShop() { this.s.shop = { rerolls: 0 }; this.stock(); }
  /** Fills the shelves. */
  stock() {
    const { s } = this;
    const perks = this.rollPerks(false, (s.shop.perks || []).map((x) => x.id));
    Object.assign(s.shop, { perks: perks.map((id) => ({ id })), people: rollRecruits(this).map((who) => ({ who })), expenses: rollExpenses(this) });
  }
  get rerollCost() { return this.price(PRICES.reroll + this.s.shop.rerolls); }
  reroll() {
    if (!this.shop || this.s.cash < this.rerollCost) return false;
    this.cash(-this.rerollCost);
    this.s.shop.rerolls += 1;
    this.count('rerolls');
    this.stock();
    return true;
  }
  basePrice(id) { return PERKS[id].cost || (PERKS[id].duo ? PRICES.duo : PRICES.perk); }
  perkPrice(id) { return this.s.freePerks ? 0 : this.price(this.basePrice(id)); }
  /** What you get back: half, for every time you bought it. */
  sellPrice(id) { return r1((this.basePrice(id) * this.tier(id)) / 2); }
  get freeSlots() { return Math.max(0, SLOTS - this.s.perks.length); }
  whyNotBuy(id) { return !this.has(id) && !this.freeSlots ? 'No free Perk slot' : this.perkPrice(id) > this.s.cash ? `Needs ${fmt(this.perkPrice(id))}` : null; }
  buyPerk(id) {
    const at = this.shop?.perks.find((x) => x.id === id && !x.sold);
    if (!at || this.whyNotBuy(id)) return false;
    this.cash(-this.perkPrice(id));
    if (this.s.freePerks) this.s.freePerks -= 1;
    at.sold = true;
    this.gain(id);
    return true;
  }
  get canRearrange() { return this.s.phase === 'plan' || !!this.shop; }
  sellPerk(id) {
    if (!this.has(id) || !this.canRearrange) return false;
    this.cash(this.sellPrice(id));
    this.s.perks = this.s.perks.filter((x) => x !== id);
    delete this.s.tiers[id];
    if (this.s.phase === 'plan') { this.s.ap = Math.max(0, Math.min(this.s.ap, this.apMax - this.s.played.length)); this.s.swaps = Math.min(this.s.swaps, this.swapsMax); }
    this.log(`${PERKS[id].name} has been sold for parts.`, 'info', `perk:${id}`);
    return true;
  }
  /** One place to the left (−1) or to the right (1): they go off in that order. */
  movePerk(id, by) {
    const { perks } = this.s;
    const i = perks.indexOf(id); const j = i + by;
    if (i < 0 || j < 0 || j >= perks.length || !this.canRearrange) return false;
    [perks[i], perks[j]] = [perks[j], perks[i]];
    return true;
  }
  get banishCost() { return this.price(PRICES.banish); }
  /** Never for sale again this run, and something else takes its place. */
  banish(id) {
    const at = this.shop?.perks.findIndex((x) => x.id === id && !x.sold) ?? -1;
    if (at < 0 || this.s.cash < this.banishCost) return false;
    this.cash(-this.banishCost);
    this.s.banished.push(id);
    this.s.perkPicks = 1;
    const [other] = this.rollPerks(false, this.s.shop.perks.map((x) => x.id));
    if (other) this.s.shop.perks[at] = { id: other }; else this.s.shop.perks.splice(at, 1);
    return true;
  }
  whyNotExpense(i) {
    const x = this.shop?.expenses[i]; const d = x && EXPENSES[x.id];
    return !x || x.sold ? 'Sold' : this.price(d.cost) > this.s.cash ? `Needs ${fmt(this.price(d.cost))}` : d.target && !this.targetsOf(d).length ? 'Nothing to use it on' : null;
  }
  buyExpense(i, targetId = null) {
    if (this.whyNotExpense(i)) return false;
    const x = this.s.shop.expenses[i]; const d = EXPENSES[x.id];
    const target = this.targetFor(d, targetId);
    if (d.target && (!target || !this.targetsOf(d).includes(target))) return false;
    this.cash(-this.price(d.cost));
    x.sold = true;
    this.count('expenses');
    this.from(`expense:${x.id}`, () => d.run(this, target, x));
    this.log(`Bought: ${d.name}.`, 'event', `expense:${x.id}`);
    return true;
  }
  leaveShop() { if (!this.shop) return false; this.s.shop = null; this.proceed(); return true; }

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
  /** Three ids to choose from, or more after some Agendas. Before Q1: three playstyles. Later: more of what you already have, a
   *  higher tier of something you own, or a Duo Perk once you have both its playstyles. `not`: what was just there. */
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
      if (first && out.some((o) => PERKS[o].style === PERKS[id].style)) continue;
      out.push(id);
    }
    s.perkPicks = 3;
    return out;
  }
  /** The one you start with. */
  choosePerk(id) {
    const { s } = this;
    if (s.phase !== 'draft' || !s.perkChoices?.includes(id)) return false;
    s.perkChoices = null;
    this.gain(id);
    s.phase = 'plan';
    return true;
  }
  /** A new Perk goes on the right. One you have goes up a tier and stays where it is. */
  gain(id) {
    const { s } = this;
    if (this.has(id)) {
      s.tiers[id] = this.tier(id) + 1;
      this.log(this.tier(id) === TIERS ? `${PERKS[id].name} is Epic now.` : `${PERKS[id].name} is Rare now.`, 'good', `perk:${id}`);
    } else {
      s.perks.push(id);
      this.from(`perk:${id}`, () => PERKS[id].apply?.(this));
      this.log(`Perk: ${PERKS[id].name}.`, 'good', `perk:${id}`);
    }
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
  /** The run's score, not a quarter's. */
  score() { return r1(Math.max(0, this.s.totalProfit) * (this.s.over?.win ? 1.5 : 1)); }
}

// ---------------------------------------------------------------- releases: one launch or relaunch a quarter
const LAUNCH = (g, id) => ({ release: true, cost: PRODUCTS[id].cost, can: (x) => x.freeFloors > 0 || 'Every floor is taken', run: (x) => x.addProduct(id) });
const RELAUNCH_ACTION = (g, p) => ({ release: true, cost: g.relaunchCost(p), can: () => p.age > 0 || 'It only just came out', run: (x) => x.relaunch(p) });
export { QUIRKS, DIRECTORS, NEEDED, argument, PLAYS };
