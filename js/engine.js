// Core game engine. No DOM access here so it can be run headless (see tests/evals.js).
import { CEOS } from './ceos.js';
import { ACTIONS, EVENTS, SCANDAL_EVENT, PENDING, companyName } from './content.js';
import { PERKS } from './perks.js';
import { BOARD_APPROACHES } from './board.js';
import { countTaps, tapMoney } from './contribution.js';
import * as Staff from './staff.js';

export const MAX_QUARTERS = 12;
/** Bump when old saves can't load into the new rules. */
export const SAVE_VERSION = 5;
const BASE_TARGET = 1.5;     // $M profit expected in Q1
const TARGET_GROWTH = 1.17;  // Wall Street wants 17% more profit every quarter
const COST_CREEP = 0.02;     // bloat: recurring costs creep up every quarter
const GROWTH_FLOOR = 0.01;   // growth drifts back toward this every quarter (market saturation)
const GROWTH_DECAY = 0.2;
const GROWTH_SOFTCAP = 0.06;  // growth above this only counts at half strength (markets saturate)
const SAME_STYLE_WEIGHT = 1.8;  // Perks from a playstyle you already have show up this much more often
const RATCHET = 0.4;         // after a big quarter, Wall Street raises the bar 40% of the way toward what you just made

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r2 = (v) => Math.round(v * 100) / 100;

export function randomSeed() {
  return Math.floor(Math.random() * 1e9).toString(36);
}

function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return h >>> 0;
}

export class Game {
  constructor(state) {
    this.s = state;
    this.src = null; // catalog id of whatever is happening right now, so log entries know their picture
  }

  static newRun(classId, seed = randomSeed()) {
    const cls = CEOS[classId];
    const s = {
      version: SAVE_VERSION,
      seed,
      rngState: hashSeed(seed + ':' + classId),
      classId,
      company: '',
      quarter: 1,
      cash: 20,
      revenue: 10,
      growth: 0.01,
      costs: 4,
      varCost: 0.35,
      morale: 60,
      rep: 50,
      skeletons: 0,
      strikes: 0,
      maxStrikes: cls.maxStrikes || 3,
      targetMult: 1,
      apMax: 2,
      ap: 2,
      handSize: 5,
      hand: [],
      perks: [],
      perkChoices: null,
      perkData: {},      // what a Perk remembers for the whole run (scapegoats so far...)
      perkUsed: {},      // Perk id -> quarter it was last used, for once-a-quarter Perks
      perkMoney: {},     // Perk id -> profit it made this quarter, for the results screen
      results: null,     // step-by-step breakdown of the last quarter, for the results screen
      phase: 'plan',
      event: null,
      staff: [],
      slots: {},
      unitBonus: {},
      pending: [],
      staffNews: [],
      board: null,
      targetAdj: 0,
      nextTargetAdj: 0,
      handcuffsUntil: 0,
      bonusScore: 0,
      candidates: [],
      forecasts: [],
      empSeq: 0,
      legendsSeen: [],
      recentEvents: [],
      tempRev: 0,
      tempCost: 0,
      breakdown: [],
      deferredRevHit: 0,
      announced: false,
      lockedOut: false,
      quarterLosses: { morale: 0, rep: 0 },
      abilityLast: {},
      history: [],
      log: [],
      totalProfit: 0,
      comp: 2,
      c: {},
      over: null,
    };
    const g = new Game(s);
    s.company = companyName(g);
    cls.init(g);
    Staff.startingStaff(g);
    g.log(`You are now CEO of ${s.company}. Wall Street expects more profit every single quarter. Good luck.`, 'system', g.ceoId);
    g.startQuarter();
    s.perkChoices = g.rollDraft();
    s.phase = 'draft';
    return g;
  }

  get cls() { return CEOS[this.s.classId]; }

  // ---------- randomness (seeded, serialisable) ----------
  rand() {
    let a = (this.s.rngState + 0x6d2b79f5) | 0;
    this.s.rngState = a;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  chance(p) { return this.rand() < p; }
  /** A shuffled copy. Never shuffle with sort(): browsers sort differently, so a seed would stop meaning one game. */
  shuffle(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  between(a, b) { return a + (b - a) * this.rand(); }
  pick(arr) { return arr[Math.floor(this.rand() * arr.length)]; }
  weightedPick(items, weight) {
    const ws = items.map(weight);
    const total = ws.reduce((a, b) => a + b, 0);
    let roll = this.rand() * total;
    for (let i = 0; i < items.length; i++) {
      roll -= ws[i];
      if (roll <= 0) return items[i];
    }
    return items[items.length - 1];
  }

  // ---------- helpers used by content ----------
  /** `id` is the catalog id of what caused this (e.g. 'move:launch'); by default, whatever is running right now. */
  log(msg, kind = 'info', id = this.src) { this.s.log.push({ q: this.s.quarter, msg, kind, id }); }
  /** Runs `fn` with log entries attributed to a catalog id. */
  from(id, fn) {
    const prev = this.src;
    this.src = id;
    try { return fn(); } finally { this.src = prev; }
  }
  get ceoId() { return `ceo:${this.s.classId}`; }
  has(perkId) { return this.s.perks.includes(perkId); }
  /** Profit target: the base curve, raised part of the way toward last quarter's profit if you blew past it. */
  target(q = this.s.quarter) {
    const curve = BASE_TARGET * Math.pow(TARGET_GROWTH, q - 1) * this.s.targetMult * (1 + (this.cls.targetClimb || 0) * (q - 1));
    const last = this.s.lastProfit || 0;
    const t = last > curve ? curve + (last - curve) * RATCHET : curve;
    return r2(t * (q === this.s.quarter ? 1 + (this.s.targetAdj || 0) : 1));
  }

  costOf(x) { return r2(x * (this.cls.spendMult || 1)); }
  canAfford(x) { return this.s.cash >= this.costOf(x); }
  /** One-off expense: hits cash now and this quarter's profit. */
  spend(x, label) {
    const v = this.costOf(x);
    this.s.tempCost += v;
    this.s.cash -= v;
    if (label) this.s.breakdown.push({ label, amount: -v });
    return v;
  }
  /** Mandatory overhead (not discounted by Fear Premium). Negative = savings. */
  overhead(x, label) {
    this.s.tempCost += x;
    this.s.cash -= x;
    if (label) this.s.breakdown.push({ label, amount: -x });
  }
  /** Capital: cash only, doesn't touch profit (acquisitions, fundraising). */
  cash(x) { this.s.cash += x; }
  tempRev(x, label) {
    this.s.tempRev += x;
    if (label) this.s.breakdown.push({ label, amount: x });
  }
  tempRevPct(p, label) { this.tempRev(this.s.revenue * p, label); }
  revPct(p) { this.s.revenue = Math.max(1, this.s.revenue * (1 + p)); }
  growth(d) { this.s.growth = clamp(this.s.growth + d, -0.15, 0.4); }
  costsPct(p) { this.s.costs = Math.max(1, this.s.costs * (1 + p)); }
  costs(d) { this.s.costs = Math.max(1, this.s.costs + d); }

  morale(d) {
    const floor = this.has('kombucha') ? 20 : 0;
    const before = this.s.morale;
    this.s.morale = clamp(before + d, floor, 100);
    const delta = this.s.morale - before;
    if (delta < 0) this.s.quarterLosses.morale -= delta;
    return delta;
  }
  rep(d) {
    if (d < 0 && this.has('prfirm')) d *= 0.7;
    if (d < 0 && this.cls.shrugOffChance && this.chance(this.cls.shrugOffChance)) {
      this.log('Cult of Personality: your followers dismiss it as "mainstream media cope." No reputation damage.', 'good', this.ceoId);
      return 0;
    }
    const cap = this.cls.repCap || 100;
    const before = this.s.rep;
    let next = before + d;
    if (d > 0 && next > cap) {
      next = Math.max(before, cap);
      this.log(`The Weirdo Ceiling: the public will never like you more than ${cap}. No consultant can fix it.`, 'bad', this.ceoId);
    }
    this.s.rep = clamp(next, 0, 100);
    const delta = this.s.rep - before;
    if (delta < 0) this.s.quarterLosses.rep -= delta;
    return delta;
  }
  skeletons(d) {
    if (d > 0 && this.has('fixer')) d *= 0.5;
    this.s.skeletons = clamp(this.s.skeletons + d, 0, 60);
  }
  meter(d) {
    this.s.c.meter = clamp((this.s.c.meter ?? 0) + d, 0, 100);
  }

  /** Emperor's Founder Override can be "armed" to force the next risky roll to succeed. */
  consumeOverride() {
    if (this.s.c.overrideArmed) {
      this.s.c.overrideArmed = false;
      this.log('Founder Override: you personally overrule reality. It works.', 'class', 'power:override');
      return true;
    }
    return false;
  }

  // ---------- quarter flow ----------
  startQuarter() {
    const s = this.s;
    s.tempRev = 0;
    s.tempCost = 0;
    s.breakdown = [];
    s.announced = false;
    s.quarterLosses = { morale: 0, rep: 0 };
    s.perkMoney = {};
    s.lockedOut = false;
    s.ap = s.apMax;
    s.unitBonus = {};
    s.staffNews = [];
    s.board = null;
    s.targetAdj = s.nextTargetAdj || 0;
    s.nextTargetAdj = 0;

    if (s.deferredRevHit) {
      this.tempRev(-s.deferredRevHit, 'Accounting Magic reversal');
      this.log('Last quarter\'s "Accounting Magic" comes due.', 'bad', 'move:accounting');
      s.deferredRevHit = 0;
    }

    Staff.recoveries(this);

    // delayed effects from earlier Moves (moonshots, partnerships...)
    const due = (s.pending || []).filter((p) => p.q === s.quarter);
    s.pending = (s.pending || []).filter((p) => p.q !== s.quarter);
    due.forEach((p) => PENDING[p.id] && this.from(`move:${p.id}`, () => PENDING[p.id](this, p)));

    this.from(this.ceoId, () => this.cls.onQuarterStart?.(this));
    if (s.over) return;
    if (s.lockedOut) s.ap = 0;

    this.drawHand();
    Staff.rollIntel(this);
    Staff.rollCandidates(this);
    if (!s.lockedOut) Staff.rollStaffNews(this);
    s.phase = 'plan';
    if (s.lockedOut) {
      this.pickEvent();
      s.phase = 'event';
      // Nobody is in charge: the interim committee picks something at random.
      const ev = this.currentEvent();
      const choices = ev.choices.filter((c) => !c.cond || c.cond(this));
      const idx = Math.floor(this.rand() * choices.length);
      this.log(`With no CEO, an interim committee handles "${ev.title}" and picks: ${choices[idx].label}.`, 'bad', this.ceoId);
      this.applyChoice(choices[idx]);
    }
  }

  // ---------- Perks ----------
  /** Money a Perk makes (or saves) this quarter. Goes straight to profit and is credited to the Perk on the results screen. */
  perkProfit(id, x) {
    this.overhead(-x, PERKS[id].name);
    this.credit(id, x);
  }
  credit(id, x) { this.s.perkMoney[id] = (this.s.perkMoney[id] || 0) + x; }
  /** Perks with a once-a-quarter button. Returns { ok, why }. */
  perkState(id) {
    const u = PERKS[id]?.use;
    if (!u || !this.has(id) || this.s.over) return { ok: false, why: '' };
    if (this.s.perkUsed[id] === this.s.quarter) return { ok: false, why: 'Used this quarter' };
    if (!u.phases.includes(this.s.phase)) return { ok: false, why: u.when };
    const r = u.can ? u.can(this) : true;
    return r === true ? { ok: true, why: '' } : { ok: false, why: r };
  }
  usePerk(id) {
    if (!this.perkState(id).ok) return false;
    this.s.perkUsed[id] = this.s.quarter;
    this.from(`perk:${id}`, () => PERKS[id].use.run(this));
    return true;
  }

  // ---------- planning (staffing) ----------
  confirmPlan() {
    if (this.s.phase !== 'plan' || this.unresolvedNews()) return false;
    this.pickEvent();
    this.s.phase = 'event';
    return true;
  }
  unresolvedNews() {
    return (this.s.staffNews || []).filter((n) => n.done === undefined).length;
  }
  resolveNews(idx, choice) {
    if (this.s.phase !== 'plan') return false;
    return Staff.resolveStaffNews(this, idx, choice);
  }
  buySlot(unitId) {
    if (this.s.phase !== 'plan') return false;
    return Staff.buySlot(this, unitId);
  }
  fillEmpty() {
    if (this.s.phase === 'plan') Staff.fillEmpty(this);
  }
  /** Schedule a delayed effect `quarters` from now (handled by PENDING in content.js). */
  schedule(id, quarters, data = {}) {
    this.s.pending.push({ id, q: this.s.quarter + quarters, ...data });
  }
  assignStaff(empId, unitId) {
    if (this.s.phase !== 'plan') return false;
    return Staff.assign(this, empId, unitId);
  }
  autoStaff() {
    if (this.s.phase === 'plan') Staff.autoAssign(this);
  }
  hireCandidate(idx) {
    if (this.s.phase !== 'plan') return false;
    return Staff.hire(this, idx);
  }
  fireStaff(empId) {
    if (this.s.phase !== 'plan') return;
    Staff.fire(this, empId);
  }

  /**
   * What this quarter looks like if you ended it now: money in, money out, profit and what each department adds.
   * The middle of five simulated endings. Curveballs and unplayed Moves aren't in it. Null outside plan, event and actions.
   */
  forecast() {
    const s = this.s;
    if (!['plan', 'event', 'actions'].includes(s.phase)) return null;
    const runs = [];
    const base = JSON.stringify({ ...s, log: [], history: [] });
    for (let k = 0; k < 5; k++) {
      const h = new Game(JSON.parse(base));
      h.s.rngState = (h.s.rngState + (k + 1) * 104729) | 0;
      h.s.event = null;
      h.s.phase = 'actions';
      h.endQuarter();
      if (h.s.history.length) runs.push({ last: h.s.history[h.s.history.length - 1], steps: h.s.results.steps });
    }
    runs.sort((a, b) => a.last.profit - b.last.profit);
    const { last, steps } = runs[Math.floor(runs.length / 2)];
    return {
      in: last.revenue,
      out: r2(last.revenue - last.profit),
      profit: last.profit,
      depts: Object.fromEntries(steps.filter((x) => x.kind === 'dept').map((x) => [x.id, x.gross])),
    };
  }

  drawHand() {
    const s = this.s;
    const pool = Object.keys(ACTIONS).filter((id) => (!ACTIONS[id].cls || ACTIONS[id].cls === s.classId) && (!ACTIONS[id].cond || ACTIONS[id].cond(this)));
    const hand = [];
    while (hand.length < s.handSize && hand.length < pool.length) {
      const id = this.weightedPick(pool.filter((p) => !hand.includes(p)), (p) => ACTIONS[p].weight || (ACTIONS[p].cls ? 1.8 : 1));
      hand.push(id);
    }
    s.hand = hand;
  }

  pickEvent() {
    const s = this.s;
    if (this.chance(s.skeletons / 100)) {
      s.event = { id: SCANDAL_EVENT.id };
      s.skeletons = Math.max(0, s.skeletons - 20);
      if (this.has('badpress')) {
        const rev = s.revenue * 0.25;
        this.tempRev(rev, PERKS.badpress.name);
        this.credit('badpress', rev * (1 - s.varCost));
        this.log('The scandal is good for business. Sales has asked when the next one is.', 'good', 'perk:badpress');
      }
      return;
    }
    const immune = this.cls.immuneTags || [];
    const all = [...EVENTS, ...(this.cls.events || [])].filter(
      (e) => (!e.cond || e.cond(this)) && !s.recentEvents.includes(e.id)
    );
    let ev = this.weightedPick(all, (e) => e.weight || 1);
    if (ev.tags && ev.tags.some((t) => immune.includes(t))) {
      this.log(`Institutional Memory: "${ev.title}"? You tried that in 1994. Disaster averted before it started.`, 'class', this.ceoId);
      const safe = all.filter((e) => !(e.tags || []).some((t) => immune.includes(t)));
      ev = this.weightedPick(safe, (e) => e.weight || 1);
    }
    s.event = { id: ev.id };
    s.recentEvents.push(ev.id);
    if (s.recentEvents.length > 5) s.recentEvents.shift();
  }

  currentEvent() {
    if (!this.s.event) return null;
    const id = this.s.event.id;
    if (id === SCANDAL_EVENT.id) return SCANDAL_EVENT;
    return [...EVENTS, ...(this.cls.events || [])].find((e) => e.id === id);
  }

  visibleChoices() {
    const ev = this.currentEvent();
    return ev ? ev.choices.filter((c) => !c.cond || c.cond(this)) : [];
  }

  chooseEvent(idx) {
    if (this.s.phase !== 'event') return;
    const choice = this.visibleChoices()[idx];
    if (!choice) return;
    if (choice.cost && !this.canAfford(choice.cost)) return;
    this.applyChoice(choice);
  }

  applyChoice(choice) {
    const ev = this.currentEvent();
    this.log(`${ev.title} → ${choice.label}`, 'event', `curveball:${ev.id}`);
    this.from(`curveball:${ev.id}`, () => choice.effect(this));
    this.afterEvent();
  }

  dismissEvent(reason) {
    const ev = this.currentEvent();
    this.log(`${ev.title} → ${reason}`, 'class');
    this.afterEvent();
  }

  afterEvent() {
    const s = this.s;
    s.event = null;
    s.phase = 'actions';
    if (s.lockedOut) this.endQuarter();
  }

  canPlay(id) {
    const a = ACTIONS[id];
    if (this.s.phase !== 'actions' || this.s.ap < 1) return false;
    if (a.cost && !this.canAfford(a.cost(this))) return false;
    if (a.capital && this.s.cash < this.costOf(a.capital(this))) return false;
    if (a.cond && !a.cond(this)) return false; // the situation may have changed since the hand was drawn
    return true;
  }

  playCard(handIdx) {
    const s = this.s;
    const id = s.hand[handIdx];
    if (!id || !this.canPlay(id)) return;
    const a = ACTIONS[id];
    s.ap -= 1;
    s.hand.splice(handIdx, 1);
    this.from(`move:${id}`, () => a.play(this));
    if (this.has('synergy')) { this.tempRev(0.4, PERKS.synergy.name); this.credit('synergy', 0.4 * (1 - s.varCost)); }
    this.from(this.ceoId, () => this.cls.onCard?.(this, id));
  }

  abilityState(ab) {
    const s = this.s;
    if (s.over) return { ok: false, why: '' };
    if (!ab.phases.includes(s.phase)) return { ok: false, why: ab.phases.includes('event') ? 'Use during a curveball' : 'Use during the action phase' };
    if (s.lockedOut) return { ok: false, why: 'You are not in the building' };
    const last = s.abilityLast[ab.id];
    const cd = ab.cooldown || 1;
    if (last !== undefined && s.quarter - last < cd) {
      const left = cd - (s.quarter - last);
      return { ok: false, why: left === 1 && cd === 1 ? 'Used this quarter' : `Ready in ${left} quarter${left > 1 ? 's' : ''}` };
    }
    if (ab.canUse) {
      const r = ab.canUse(this);
      if (r !== true) return { ok: false, why: typeof r === 'string' ? r : 'Unavailable' };
    }
    return { ok: true, why: '' };
  }

  useAbility(id) {
    const ab = (this.cls.abilities || []).find((a) => a.id === id);
    if (!ab || !this.abilityState(ab).ok) return;
    this.s.abilityLast[id] = this.s.quarter;
    this.from(`power:${id}`, () => ab.use(this));
  }

  /** How this quarter ends if the CEO does nothing, with the same rolls the real one will use. Doesn't change the run. */
  rehearse() {
    const h = new Game(JSON.parse(JSON.stringify(this.s)));
    h.endQuarter();
    return h.s.results;
  }

  /** `taps`: how often the player tapped while the quarter played out. Each one is worth very little (contribution.js). */
  endQuarter(taps = 0) {
    const s = this.s;
    if (s.phase !== 'actions') return;
    const counted = s.lockedOut ? 0 : countTaps(taps);
    const earned = tapMoney(counted);

    const staff = Staff.applyStaff(this);
    const staffGrowth = staff.growth;
    this.from(this.ceoId, () => this.cls.onEndQuarter?.(this));
    if (this.has('think_tank')) this.meter(5);
    if (earned) this.overhead(-earned, 'Your personal contribution');

    // Low morale = attrition
    if (s.morale < 15) {
      this.growth(-0.01);
      this.log('Morale is in the basement. People are quietly leaving; growth slips.', 'bad', 'ui:quit');
    }

    const softcap = (x) => (x > GROWTH_SOFTCAP ? GROWTH_SOFTCAP + (x - GROWTH_SOFTCAP) * 0.5 : x);
    const otherGrowth = s.growth + (s.morale - 50) / 1000 + (s.rep - 50) / 1000 + (this.cls.growthBonus ? this.cls.growthBonus(this) : 0);
    const effGrowth = softcap(otherGrowth + staffGrowth);
    const productRev = s.revenue * (effGrowth - softcap(otherGrowth));
    s.revenue = Math.max(1, s.revenue * (1 + effGrowth));
    s.costs = s.costs * (1 + COST_CREEP);
    s.growth += (GROWTH_FLOOR - s.growth) * GROWTH_DECAY;

    const qRev = s.revenue + s.tempRev;
    const cogs = Math.max(0, qRev) * s.varCost;
    const profit = qRev - cogs - s.costs - s.tempCost;
    s.cash += qRev - cogs - s.costs;
    const target = this.target();
    const hit = profit >= target;

    s.history.push({ q: s.quarter, revenue: r2(qRev), costs: r2(cogs + s.costs + s.tempCost), cogs: r2(cogs), fixed: r2(s.costs), oneOff: r2(s.tempCost), profit: r2(profit), target, hit, growth: effGrowth });
    s.results = { ...this.breakdownSteps(profit, target, productRev, staff, earned), taps: counted, earned, moments: staff.moments };
    s.totalProfit += profit;
    s.lastProfit = profit;
    const oldComp = s.comp;
    s.comp = r2(s.comp * 1.25 + 0.5);

    if (hit) {
      this.log(`Q${s.quarter}: profit ${fmt(profit)} beat the ${fmt(target)} target.`, 'good', 'ui:hit');
      this.morale(4);
    } else {
      s.strikes += 1;
      this.log(`Q${s.quarter}: profit ${fmt(profit)} missed the ${fmt(target)} target. Board strike ${s.strikes}/${s.maxStrikes}.`, 'bad', 'ui:miss');
      if (!this.cls.noMissPanic) {
        this.morale(-8);
        this.rep(-5);
      } else {
        this.log('Long Game Strategist: "Quarterly earnings are a mental illness." No panic.', 'class', this.ceoId);
      }
    }
    this.from(this.ceoId, () => this.cls.onAfterResults?.(this, hit));
    this.log(`Golden Parachute: regardless of all that, your personal compensation rose from ${fmt(oldComp)} to ${fmt(s.comp)}.`, 'system', 'ui:pay');

    // Bankruptcy ends the run immediately; strikes go to the board meeting first.
    if (!s.over && s.cash < 0) {
      s.over = { win: false, reason: 'Bankrupt. The company ran out of cash. Your parachute deploys flawlessly.' };
    }
    if (!s.over) s.perkChoices = this.rollPerks(); // hit or miss
    // The board meets when you have strikes and either beat the target (a chance to clear one)
    // or are about to be fired (one last pitch to survive).
    if (!s.over && s.strikes > 0 && (hit || s.strikes >= s.maxStrikes)) {
      s.board = { lastChance: s.strikes >= s.maxStrikes, profit, target, done: false };
      s.phase = 'report';
      return;
    }
    this.finishQuarter();
  }

  /** The quarter as a list of steps that add up exactly to the profit: the bills first, then everything that pays them. */
  breakdownSteps(profit, target, productRev, { scores, parts, sales, ops }, earned) {
    const s = this.s;
    const net = 1 - s.varCost;
    const perkSteps = Object.entries(s.perkMoney).map(([id, amount]) => ({ kind: 'perk', id, amount }));
    const perkSum = perkSteps.reduce((a, p) => a + p.amount, 0);
    const amounts = { product: productRev * net, sales: sales * net, ops, legal: 0 };
    const gross = { product: productRev, sales, ops, legal: 0 }; // before cost of goods: how it shows in money in and out
    const depts = Staff.UNIT_IDS.map((u) => ({ kind: 'dept', id: u, score: scores[u], perks: parts[u], gross: gross[u], amount: amounts[u], text: Staff.unitEffectText(this, u, scores[u]) }));
    const business = (s.revenue - productRev) * net;
    const deptSum = depts.reduce((a, d) => a + d.amount, 0);
    const perkRev = ['badpress', 'synergy'].reduce((a, id) => a + (s.perkMoney[id] || 0), 0); // already inside tempRev
    const deals = (s.tempRev - sales) * net - perkRev;
    const steps = [
      { kind: 'bills', amount: profit - business - deals - deptSum - perkSum - earned },
      { kind: 'business', amount: business },
      ...(Math.abs(deals) > 0.005 ? [{ kind: 'deals', amount: deals }] : []),
      ...depts,
      ...perkSteps,
      ...(earned ? [{ kind: 'you', amount: earned }] : []),
    ];
    return { profit, target, hit: profit >= target, steps: steps.map((x) => ({ ...x, amount: r2(x.amount), ...(x.kind === 'dept' ? { gross: r2(x.gross) } : {}) })) };
  }

  /** After results (and any board meeting): decide if the run is over. */
  finishQuarter() {
    const s = this.s;
    if (!s.over) {
      if (s.strikes >= s.maxStrikes) {
        s.over = { win: false, reason: `Fired. The board ran out of patience after ${s.strikes} strikes.` };
      } else if (s.quarter >= MAX_QUARTERS) {
        s.over = { win: true, reason: 'You survived 12 quarters and rang the IPO bell. Somehow.' };
      }
    }
    s.phase = s.over ? 'over' : 'report';
  }

  // ---------- board meeting ----------
  boardOptions() {
    const s = this.s;
    if (!s.board || s.board.done) return [];
    return BOARD_APPROACHES.filter((a) => (!a.cls || a.cls === s.classId) && (!a.cond || a.cond(this)))
      .map((a) => ({ id: a.id, name: a.name, scene: a.scene, desc: a.desc(this), odds: a.odds(this) }));
  }

  boardChoose(id) {
    const s = this.s;
    if (!s.board || s.board.done) return;
    if (id === 'skip') {
      s.board.done = true;
      s.board.result = 'skipped';
      this.log('You skip the board meeting. The strikes stay on the record.', 'info', 'ui:board');
      return this.finishQuarter();
    }
    const a = BOARD_APPROACHES.find((x) => x.id === id && (!x.cls || x.cls === s.classId) && (!x.cond || x.cond(this)));
    if (!a) return;
    const ok = this.chance(a.odds(this));
    this.from(`board:${id}`, () => a.apply(this, ok));
    s.board.done = true;
    s.board.result = ok ? 'won' : 'lost';
    s.board.approach = a.name;
    s.board.approachId = a.id;
    if (ok) {
      s.strikes = Math.max(0, s.strikes - 1);
      this.log(`BOARD MEETING (${a.name}): it works. One strike removed (${s.strikes}/${s.maxStrikes}).`, 'good', 'ui:board');
    } else {
      this.morale(-4);
      this.log(`BOARD MEETING (${a.name}): it doesn't land. The board's faces say everything.`, 'bad', 'ui:board');
    }
    this.finishQuarter();
  }

  rollPerks() {
    const pool = Object.keys(PERKS).filter(
      (id) => !this.s.perks.includes(id) && (!PERKS[id].cls || PERKS[id].cls === this.s.classId)
    );
    const styles = new Set(this.s.perks.map((id) => PERKS[id].style).filter(Boolean));
    const out = [];
    while (out.length < 3 && pool.length) {
      const id = this.weightedPick(pool, (p) => (PERKS[p].weight || 1) * (styles.has(PERKS[p].style) ? SAME_STYLE_WEIGHT : 1));
      out.push(id);
      pool.splice(pool.indexOf(id), 1);
    }
    return out;
  }

  /** Before Q1: three Perks from three different playstyles. */
  rollDraft() {
    const styles = [...new Set(Object.values(PERKS).map((p) => p.style).filter(Boolean))];
    styles.splice(Math.floor(this.rand() * styles.length), 1);
    return styles.map((st) => this.pick(Object.keys(PERKS).filter((id) => PERKS[id].style === st)));
  }

  choosePerk(id) {
    const s = this.s;
    if (!s.perkChoices || !s.perkChoices.includes(id)) return;
    s.perks.push(id);
    this.from(`perk:${id}`, () => PERKS[id].apply?.(this));
    this.log(`Perk acquired: ${PERKS[id].name}`, 'good', `perk:${id}`);
    s.perkChoices = null;
    if (s.phase === 'draft') s.phase = 'plan';
  }

  nextQuarter() {
    const s = this.s;
    if (s.phase !== 'report' || s.perkChoices || (s.board && !s.board.done)) return;
    s.quarter += 1;
    this.startQuarter();
  }

  score() {
    const s = this.s;
    return r2(s.totalProfit * (s.over && s.over.win ? 1.5 : 1) + (s.bonusScore || 0));
  }

  /** Called by content when something ends the run immediately. */
  gameOver(win, reason) {
    this.s.over = { win, reason };
    this.s.phase = 'over';
  }
}

export function fmt(m) {
  const neg = m < 0;
  const a = Math.abs(m);
  const str = a >= 1000 ? `$${(a / 1000).toFixed(2)}B` : a >= 100 ? `$${a.toFixed(0)}M` : `$${a.toFixed(1)}M`;
  return (neg ? '-' : '') + str;
}
