// The rules. No DOM. State is plain JSON in g.s, and all luck goes through g.rand(), so the same seed is the same run.
import { SETS, SET_IDS, DEPT_IDS, DEPT_LAUNCH, TOP, setsIn } from './sets.js';
import { EXECUTIVES, EXEC_IDS, EDITIONS, EDITION_IDS, PLAIN } from './executives.js';
import { STAFF, NEWCOMERS, LOOKS } from './people.js';
import { CEOS, DIRECTORS, BOARD, PRODUCTS, WORDS, ITEMS, ITEM_IDS } from './content.js';

export const SAVE_VERSION = 1;
export const QUARTERS = 8;
export const TARGETS = [300, 550, 950, 1700, 3000, 5000, 8500, 13500]; // $M
export const TEAM = 5;       // people on a launch
const HAND = 8;
const LAUNCHES = 4;
const CHAIRS = 5;
const FULL = STAFF.length;
export const MONEY = { start: 6, quarter: 5, director: 7, unused: 1, per: 5, most: 3, reroll: 2, wages: 0.5 }; // $M. wages: what you save on everyone you fire. Interest: 1 for every `per`, up to `most`

export const randomSeed = () => Math.random().toString(36).slice(2, 8);
const hash = (text) => [...String(text)].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

export class Game {
  constructor(s) { this.s = s; }
  static start({ seed = randomSeed(), ceo = 'interim' } = {}) {
    const g = new Game({
      v: SAVE_VERSION, seed, rng: hash(seed), ceo, quarter: 0, phase: 'launch', product: 'rock', version: 0, words: [], people: [], nextId: 1, hand: [], draw: [], twice: [],
      cash: MONEY.start, chairs: [], sets: {}, launches: 0, total: 0, fired: 0, lastFired: 0, done: [], last: null, parachutes: 0, gone: [], alumni: 0, seat: null, shop: null, offers: null, income: null, history: [], best: null, board: {}, over: null,
    });
    STAFF.forEach((e) => g.join(e));
    g.s.product = g.pick(Object.keys(PRODUCTS));
    const order = g.shuffle(Object.keys(DIRECTORS));
    for (const [q, n] of Object.entries(BOARD)) g.s.board[q] = order.splice(0, n);
    const odd = ['finch', 'gerald']; // both of these on the last day would leave two launches
    if (odd.every((id) => g.s.board[8].includes(id))) [g.s.board[8][0], g.s.board[2][0]] = [g.s.board[2][0], g.s.board[8][0]];
    g.startQuarter();
    return g;
  }

  // ---------------------------------------------------------------- luck
  rand() { let t = (this.s.rng = (this.s.rng + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  int(a, b) { return a + Math.floor(this.rand() * (b - a + 1)); }
  pick(list) { return list[Math.floor(this.rand() * list.length)]; }
  shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = this.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------------------------------------------------------------- looking things up
  person(id) { return this.s.people.find((e) => e.id === id); }
  get hand() { return this.s.hand.map((id) => this.person(id)); }
  get short() { return Math.max(0, Math.floor((FULL - this.s.people.length) / 5)); }
  get target() { return TARGETS[this.s.quarter - 1]; }
  get directors() { return this.s.board[this.s.quarter] || []; }
  rule(id) { return this.directors.includes(id); }
  word(what) { return this.s.words.reduce((n, id) => n + (WORDS[id][what] || 0), 0); }
  get chairs() { return CHAIRS + this.word('chairs'); }
  get freeChairs() { return Math.max(0, this.chairs - this.s.chairs.filter((x) => x.ed !== 'remote').length); }
  get handSize() { return HAND + this.word('hand'); }
  get launchesMax() { return LAUNCHES + this.word('launches') - (this.rule('finch') ? 1 : 0); }
  cash(n) { this.s.cash = Math.max(0, Math.round((this.s.cash + n) * 10) / 10); }
  /** The job each chair does right now: a Yes Officer does the one to their left, and a director can switch the first one off. */
  jobs() {
    const out = [];
    this.s.chairs.forEach((x, i) => out.push(i === 0 && this.rule('pip') ? null : x.id === 'yes' ? out[i - 1] ?? null : x.id));
    return out;
  }
  count(id) { return this.jobs().filter((x) => x === id).length; }
  has(id) { return this.count(id) > 0; }
  productName(version = this.s.version) {
    const of = (after) => this.s.words.filter((id) => !!WORDS[id].after === after).map((id) => WORDS[id].name);
    return [...of(false), PRODUCTS[this.s.product], version > 1 ? version : '', ...of(true)].filter(Boolean).join(' ');
  }

  // ---------------------------------------------------------------- people
  join(e) { const who = { ...e, look: { ...e.look }, id: this.s.nextId++ }; this.s.people.push(who); return who; }
  newcomer(from = 1, to = TOP) {
    const look = {}; for (const k of ['skin', 'hair', 'style', 'shirt']) look[k] = this.pick(LOOKS[k]);
    const taken = this.s.people.map((e) => e.name); const free = NEWCOMERS.filter((n) => !taken.includes(n));
    return { name: this.pick(free.length ? free : NEWCOMERS), dept: this.pick(DEPT_IDS), level: this.int(from, to), look, face: this.pick(LOOKS.face) };
  }
  remove(id) { const { s } = this; for (const k of ['hand', 'draw', 'twice']) s[k] = s[k].filter((x) => x !== id); s.people = s.people.filter((e) => e.id !== id); }
  deal(n = this.handSize - this.s.hand.length) { const { s } = this; s.hand.push(...s.draw.splice(0, Math.max(0, n))); }

  // ---------------------------------------------------------------- a quarter
  startQuarter() {
    const { s } = this;
    Object.assign(s, { quarter: s.quarter + 1, phase: 'launch', total: 0, fired: 0, done: [], twice: [], hand: [], shop: null, offers: null, income: null });
    s.launches = this.launchesMax;
    s.draw = this.shuffle(s.people.map((e) => e.id));
    this.deal();
  }
  whyNotFire(ids) {
    const { s } = this;
    if (s.phase !== 'launch' || s.seat) return 'Not now';
    if (this.rule('vander')) return `${DIRECTORS.vander.name} won't have it`;
    return !ids.length ? 'Nobody chosen' : s.hand.length + s.draw.length - ids.length < 1 ? 'Somebody has to work here' : null;
  }
  /** For good. Somebody else comes in from what's left of the company. */
  fire(ids) {
    if (this.whyNotFire(ids) || !ids.every((id) => this.s.hand.includes(id))) return false;
    const { s } = this;
    const first = s.fired === 0;
    if (first) this.cash(this.count('shredding') * this.person(ids[0]).level / 2);
    for (const id of ids) {
      const e = this.person(id);
      s.lastFired = e.level; s.fired += 1; s.alumni += 1;
      s.gone = [...s.gone, e].slice(-60);
      this.cash(MONEY.wages);
      this.remove(id);
    }
    this.deal(ids.length + (first ? 2 * this.count('replacement') : 0));
    if (!s.hand.length) this.deal();
    return true;
  }

  // ---------------------------------------------------------------- a launch
  setHype(id) { return SETS[id].hype + SETS[id].up[0] * (this.s.sets[id] || 0); }
  setRev(id) { return SETS[id].up[1] * (this.s.sets[id] || 0); }
  /** The best set these people form, by what it's worth to you now. */
  setOf(team) {
    const all = setsIn(team, { merge: this.has('synergy'), skip: this.has('vision') });
    const worth = (id) => this.setHype(id) * (this.setRev(id) + 30);
    return all.reduce((a, b) => (worth(b) >= worth(a) ? b : a));
  }
  setName(id, team = []) { return id === 'dept' && team.length ? DEPT_LAUNCH[team[0].dept] : SETS[id].name; }
  /** Who presents it, and takes the credit: the highest level, the first one you picked if there are two. */
  presenter(team) { return team.reduce((a, b) => (this.has('delegation') ? b.level < a.level : b.level > a.level) ? b : a); }
  brings(e) {
    if ((this.rule('okoro') && e.dept === 'sales') || (this.rule('lindqvist') && e.dept === 'legal') || (this.rule('tran') && e.level >= 8)) return 0;
    return this.has('intern') && e.level <= 3 ? 12 : e.level;
  }
  /** The director who makes this launch worth nothing, if there is one. */
  dud(set) { return this.rule('gerald') && !this.s.done.length ? 'gerald' : this.rule('todd') && this.s.done.includes(set) ? 'todd' : null; }
  whyNotLaunch(ids) {
    const { s } = this;
    if (s.phase !== 'launch' || s.seat) return 'Not now';
    if (!ids.length) return 'Choose up to five people';
    if (ids.length > TEAM) return 'Five people at most';
    return null;
  }
  /** What a launch brings in, step by step: { steps, rev, hype, profit, set }. `plain`: without words and executives. */
  score(ids, { plain = false } = {}) {
    const { s } = this;
    const team = ids.map((id) => this.person(id));
    const set = this.setOf(team); const star = this.presenter(team);
    const steps = []; let rev = 0; let hype = 0;
    const step = (at, { rev: r = 0, add = 0, x = 1 }) => {
      if (!r && !add && x === 1) return;
      rev += r; hype = Math.round((hype + add) * x * 100) / 100;
      steps.push({ ...at, rev: r, add, x, now: [rev, hype] });
    };
    step({ set }, { rev: this.setRev(set), add: this.setHype(set) });
    for (const e of team) step({ person: e.id }, { rev: this.brings(e) * (e === star ? 1 + 2 * this.count('stage') : 1) });
    if (!plain) {
      for (const id of s.words) step({ word: id }, WORDS[id]);
      const has = (id) => setsIn(team).includes(id);
      const jobs = this.jobs();
      s.chairs.forEach((x, i) => {
        const job = jobs[i];
        const out = job && EXECUTIVES[job].score?.({ g: this, team, set, star, has, last: s.last });
        if (out) step({ chair: i }, out);
        if (x.ed && EDITIONS[x.ed].score && !(i === 0 && this.rule('pip'))) step({ chair: i, edition: x.ed }, EDITIONS[x.ed].score);
      });
      const dud = this.dud(set);
      if (dud) { steps.push({ director: dud, rev: 0, add: 0, x: 0, now: [rev, 0] }); hype = 0; }
    }
    return { steps, rev, hype, profit: Math.round(rev * hype), set, name: this.setName(set, team), star: star.id };
  }
  launch(ids) {
    if (this.whyNotLaunch(ids) || !ids.every((id) => this.s.hand.includes(id))) return null;
    const { s } = this;
    const r = this.score(ids);
    s.total += r.profit; s.launches -= 1; s.version += 1; s.done.push(r.set); s.last = r.set;
    r.version = s.version; r.productName = this.productName();
    if (!s.best || r.profit > s.best.profit) s.best = { profit: r.profit, name: r.productName, set: r.name, quarter: s.quarter };
    s.hand = s.hand.filter((id) => !ids.includes(id));
    for (const id of ids) if (this.has('operations') && this.person(id).dept === 'ops' && !s.twice.includes(id)) { s.twice.push(id); s.draw.splice(this.int(0, s.draw.length), 0, id); }
    r.credit = this.credit(this.person(r.star));
    if (!s.seat) this.goOn();
    return r;
  }
  /** One level up. Past the top there's a chair for them, if one is free, or else a golden parachute. */
  credit(e) {
    if (this.has('humility')) return null;
    const to = e.level + 1 + this.count('applause');
    if (e.level < TOP) { e.level = Math.min(TOP, to); return { id: e.id, name: e.name, level: e.level }; }
    if (this.freeChairs) { this.s.seat = { id: e.id, offers: this.rollExecutives(3) }; return { id: e.id, name: e.name, seat: true }; }
    this.parachute(e);
    return { id: e.id, name: e.name, parachute: true };
  }
  parachute(e) {
    this.s.parachutes += 1;
    this.remove(e.id);
    for (let i = 0; i < 2 * this.count('succession'); i++) this.join({ ...this.newcomer(7, 7), dept: e.dept });
  }
  /** Somebody of your own gets a chair. Without `i` they leave, with the money. */
  takeSeat(i = null) {
    const { s } = this; const { seat } = s;
    if (!seat) return false;
    const e = this.person(seat.id);
    if (i === null) this.parachute(e);
    else { const x = seat.offers[i]; if (!x) return false; s.chairs.push({ ...x, who: { name: e.name, look: e.look, face: e.face, dept: e.dept } }); this.remove(e.id); }
    s.seat = null;
    this.goOn();
    return true;
  }
  /** After a launch: the next one, or the end of the quarter. */
  goOn() {
    const { s } = this;
    if (s.total >= this.target) return this.beat();
    this.deal();
    if (!s.launches || !s.hand.length) this.end(false);
  }
  beat() {
    const { s } = this;
    s.history.push({ quarter: s.quarter, total: s.total, target: this.target, launches: this.launchesMax - s.launches });
    if (s.quarter === QUARTERS) return this.end(true);
    s.income = { quarter: this.directors.length ? MONEY.director : MONEY.quarter, unused: s.launches * MONEY.unused, interest: Math.min(MONEY.most, Math.floor(s.cash / MONEY.per)), words: this.word('income') };
    this.cash(Object.values(s.income).reduce((a, b) => a + b, 0));
    s.phase = 'results';
  }
  end(win) { this.s.phase = 'over'; this.s.over = { win, quarter: this.s.quarter, missed: Math.max(0, this.target - this.s.total) }; }
  /** Your own pay. It goes up either way. */
  get pay() { const { s } = this; return Math.round((12 + 4 * s.quarter + 0.35 * s.alumni + (s.over?.win ? 20 : 0)) * 10) / 10; }

  // ---------------------------------------------------------------- between quarters
  proceed() {
    const { s } = this;
    if (s.phase === 'results' && this.directors.length) { s.phase = 'word'; s.offers = this.shuffle(Object.keys(WORDS).filter((id) => !s.words.includes(id))).slice(0, 3); return true; }
    if (s.phase === 'results' || s.phase === 'word') { s.phase = 'shop'; s.shop = { rerolls: 0 }; this.stock(); return true; }
    if (s.phase === 'shop') { this.startQuarter(); return true; }
    return false;
  }
  chooseWord(id) { if (this.s.phase !== 'word' || !this.s.offers.includes(id)) return false; this.s.words.push(id); return this.proceed(); }

  rollEdition() {
    let n = this.rand() * (PLAIN + EDITION_IDS.reduce((a, id) => a + EDITIONS[id].weight, 0));
    for (const id of EDITION_IDS) { n -= EDITIONS[id].weight; if (n < 0) return id; }
    return null;
  }
  rollExecutives(n, not = []) {
    const free = EXEC_IDS.filter((id) => !this.s.chairs.some((x) => x.id === id) && !not.includes(id));
    return this.shuffle(free).slice(0, n).map((id) => ({ id, ed: this.rollEdition() }));
  }
  stock() {
    const { s } = this;
    const before = (s.shop.executives || []).map((x) => x.id);
    const items = this.shuffle(ITEM_IDS.filter((id) => ITEMS[id].pick || !ITEMS[id].can || ITEMS[id].can(this)));
    const known = SET_IDS.filter((id) => id !== 'monopoly' || s.sets.monopoly);
    Object.assign(s.shop, {
      executives: this.rollExecutives(3, before), people: [1, 2].map(() => ({ who: this.newcomer() })),
      items: [{ training: this.pick(known) }, { id: items[0] }], open: null,
    });
  }
  get rerollCost() { return MONEY.reroll + this.s.shop.rerolls; }
  reroll() { if (this.s.phase !== 'shop' || this.s.cash < this.rerollCost) return false; this.cash(-this.rerollCost); this.s.shop.rerolls += 1; this.stock(); return true; }

  execPrice(x) { return Math.max(1, EXECUTIVES[x.id].cost + (x.ed ? EDITIONS[x.ed].cost : 0) - this.word('off')); }
  severance(x) { return Math.ceil((EXECUTIVES[x.id].cost + (x.ed ? EDITIONS[x.ed].cost : 0)) / 2); }
  personPrice(e) { return e.level <= 3 ? 1 : e.level <= 7 ? 2 : 3; }
  itemPrice(x) { return x.training ? 3 : ITEMS[x.id].cost; }
  whyNotHire(x) { return x.ed !== 'remote' && !this.freeChairs ? 'No free chair' : this.s.cash < this.execPrice(x) ? 'Not enough cash' : null; }
  hire(i) {
    const x = this.s.shop?.executives[i];
    if (!x || x.sold || this.whyNotHire(x)) return false;
    this.cash(-this.execPrice(x)); this.s.chairs.push({ id: x.id, ed: x.ed }); x.sold = true;
    return true;
  }
  recruit(i) {
    const x = this.s.shop?.people[i];
    if (!x || x.sold || this.s.cash < this.personPrice(x.who)) return false;
    this.cash(-this.personPrice(x.who)); this.join(x.who); x.sold = true;
    return true;
  }
  /** Buys an item. If it's for somebody, eight people come in to choose from, and use() does the rest. */
  buy(i) {
    const { s } = this; const x = s.shop?.items[i];
    if (!x || x.sold || s.shop.open || s.cash < this.itemPrice(x)) return false;
    this.cash(-this.itemPrice(x)); x.sold = true;
    if (x.training) s.sets[x.training] = (s.sets[x.training] || 0) + 1;
    else if (ITEMS[x.id].pick) s.shop.open = { id: x.id, people: this.shuffle(s.people.filter((e) => !ITEMS[x.id].can || ITEMS[x.id].can(this, e)).map((e) => e.id)).slice(0, 8) };
    else ITEMS[x.id].run(this);
    return true;
  }
  use(ids) {
    const open = this.s.shop?.open;
    if (!open || ids.length > ITEMS[open.id].pick || !ids.every((id) => open.people.includes(id))) return false;
    if (ids.length) ITEMS[open.id].run(this, ids.map((id) => this.person(id)));
    this.s.shop.open = null;
    return true;
  }
  get canRearrange() { return !this.s.seat && ['launch', 'shop'].includes(this.s.phase); }
  move(i, by) { const c = this.s.chairs; if (!this.canRearrange || !c[i] || !c[i + by]) return false; [c[i], c[i + by]] = [c[i + by], c[i]]; return true; }
  whyNotDismiss(i) { const x = this.s.chairs[i]; return !x || !(this.canRearrange || this.s.seat) ? 'Not now' : this.s.cash < this.severance(x) ? 'You can\'t afford their severance' : null; }
  /** Executives want severance. */
  dismiss(i) { if (this.whyNotDismiss(i)) return false; this.cash(-this.severance(this.s.chairs[i])); this.s.chairs.splice(i, 1); return true; }
}
export const fmt = (m) => { const a = Math.abs(m); const n = (v) => (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10); return a >= 1e9 ? `$${(m / 1e9).toExponential(1).replace('e+', 'e')}Q` : a >= 1e6 ? `$${n(m / 1e6)}T` : a >= 1000 ? `$${n(m / 1000)}B` : `$${Math.round(m * 10) / 10}M`; };
