// The rules. One year: a map of rooms, then the Board. No DOM in here. Everything in `g.s` is plain JSON, and every bit of luck goes
// through g.rand(), so the same seed and the same taps play the same year.
//
// A Deal is three months. Each month you see the Curveball, draw 5 cards and spend 3 Hours. Reach the goal and the room is over on the
// spot; miss it after month three and you lose Confidence for every $1M you were short.
import { PEOPLE, ACTIONS, SKELETON, PRODUCTS, PERKS } from './cards.js';
import { CLIENTS, CRISES, DIRECTORS, BOARD, EVENTS, WORD } from './rooms.js';

export const SAVE_VERSION = 1;
export const RULES = {
  confidence: 50, cash: 6, hours: 3, hand: 5, months: 3, maxProducts: 3,
  goal: [1.15, 1.3, 1.42, 1.52, 1.72, 1.85, 2, 2], hit: [1, 1.1, 1.25, 1.35, 1.5, 1.6, 1.75, 1.75], // how much bigger things are in each row of the map
  pay: { deal: 6, crisis: 10 }, rest: 16, unhappy: 2, skeleton: 3, prices: { card: 5, perk: 13, product: 8, shred: 4 },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Game {
  constructor(state) { this.s = state; this.fx = []; }

  static newRun(seed = String(Date.now() % 1e6)) {
    const g = new Game({
      v: SAVE_VERSION, seed: String(seed), rng: [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261), uid: 1,
      phase: 'offer', confidence: RULES.confidence, max: RULES.confidence, cash: RULES.cash, perks: [], products: [], deck: [], row: -1, col: 1, path: [],
      stats: { fired: 0, burned: 0, missed: 0, closed: 0, quit: 0, overtime: 0, best: 0 }, gone: [], fight: null, room: null, saved: false,
    });
    Object.entries(PEOPLE).filter(([, p]) => p.starter).forEach(([id]) => g.addCard(id));
    Object.entries(ACTIONS).filter(([, a]) => a.starter).forEach(([id, a]) => { for (let i = 0; i < a.starter; i++) g.addCard(id); });
    g.addProduct('chair'); g.addProduct('toaster');
    g.s.directors = g.sample(Object.keys(DIRECTORS), 3);
    g.s.map = g.makeMap();
    const styles = g.sample(['axe', 'closet', 'tiny', 'candle', 'any'], 3);
    g.s.offer = styles.map((st) => g.pick(Object.keys(PERKS).filter((id) => (PERKS[id].style || 'any') === st)));
    return g;
  }

  // ---------------------------------------------------------------- luck
  rand() { let t = (this.s.rng = (this.s.rng + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  chance(p) { return this.rand() < p; }
  pick(list) { return list[Math.floor(this.rand() * list.length)]; }
  shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  sample(list, n) { return this.shuffle(list).slice(0, n); }

  // ---------------------------------------------------------------- what you have
  get fight() { return this.s.fight; }
  get skeletons() { return this.s.deck.filter((c) => c.kind === 'skeleton').length; }
  get people() { return this.s.deck.filter((c) => c.kind === 'person'); }
  has(id) { return this.s.perks.includes(id); }
  card(uid) { return this.s.deck.find((c) => c.uid === uid); }
  def(c) { return c.kind === 'person' ? PEOPLE[c.id] : c.kind === 'action' ? ACTIONS[c.id] : SKELETON; }
  /** A card with its promotion worked in: what the screen shows and the rules use. */
  stat(c, promo = c.promo) { const d = this.def(c); return { id: c.id, kind: c.kind, earn: 0, cover: 0, ...d, ...(promo !== null && promo !== undefined ? d.promos[promo] : {}) }; }
  addCard(id) { const kind = PEOPLE[id] ? 'person' : ACTIONS[id] ? 'action' : 'skeleton'; const c = { uid: this.s.uid++, id, kind, ...(kind === 'person' ? { plus: 0, promo: null, unhappy: false, burned: false, away: false } : {}) }; this.s.deck.push(c); return c; }
  addSkeleton() { this.fx.push({ t: 'skeleton' }); return this.addCard('skeleton'); }
  addProduct(id, replace = null) { const p = { uid: this.s.uid++, id }; if (replace !== null) this.s.products[replace] = p; else this.s.products.push(p); return p; }
  cash(n) { this.s.cash = Math.max(0, this.s.cash + n); }
  heal(n) { const was = this.s.confidence; this.s.confidence = clamp(was + n, 0, this.s.max); this.fx.push({ t: 'heal', n: this.s.confidence - was }); }
  hurt(n) {
    this.s.confidence = Math.max(0, this.s.confidence - n);
    if (n > 0) this.fx.push({ t: 'hurt', n });
    if (this.s.confidence > 0) return;
    if (this.has('loyal_cfo') && !this.s.saved) { this.s.saved = true; this.s.confidence = 15; this.fx.push({ t: 'say', text: 'Loyal CFO: you stay on.' }); return; }
    this.end(false, 'confidence');
  }
  end(won, why) { this.s.phase = 'over'; this.s.over = { won, why }; }
  givePerk(id) { this.s.perks.push(id); }
  get perkPool() { return Object.keys(PERKS).filter((id) => !this.has(id)); }
  randomPerk() { const id = this.pick(this.perkPool); if (id) { this.givePerk(id); this.s.room = { ...this.s.room, got: { perk: id } }; } }
  randomProduct() { this.s.room = { ...this.s.room, product: this.pick(this.newProducts) }; if (this.s.products.length < RULES.maxProducts) this.placeProduct(null); }
  get newProducts() { return Object.keys(PRODUCTS).filter((id) => !this.s.products.some((p) => p.id === id)); }
  /** Puts the new product on the table: in a free spot, or in place of number `i`. -1 leaves it in the van. */
  placeProduct(i) { const { room } = this.s; if (!room.product) return; if (i !== -1) { this.addProduct(room.product, i); room.got = { product: room.product }; } room.product = null; this.wrapUp(); }
  dropAction() { const c = this.pick(this.s.deck.filter((x) => x.kind === 'action')); if (c) { this.s.deck = this.s.deck.filter((x) => x !== c); this.s.room = { ...this.s.room, got: { lost: c.id } }; } }

  // ---------------------------------------------------------------- the offer, and the map
  takeOffer(i) { if (this.s.phase !== 'offer') return; this.givePerk(this.s.offer[i]); this.s.offer = null; this.s.phase = 'map'; }
  /** Eight rows of three rooms. Every room leads to one or two in the next row, and no two paths cross. */
  makeMap() {
    const soft = () => this.sample(['hire', 'event', 'vendor', 'offsite'], 3);
    const rows = [
      ['deal', 'deal', 'deal'], ['hire', 'event', 'deal'], ['deal', 'deal', this.pick(['event', 'vendor'])], ['word', ...soft().slice(0, 2)],
      ['crisis', 'deal', this.pick(['hire', 'event'])], soft(), ['deal', 'crisis', 'deal'], ['offsite', 'offsite', 'vendor'],
    ];
    const deals = this.shuffle(Object.keys(CLIENTS)); const crises = this.shuffle(Object.keys(CRISES));
    const events = this.shuffle(Object.keys(EVENTS).filter((id) => !EVENTS[id].cond));
    const next = (list) => { const x = list.shift(); list.push(x); return x; };
    return rows.map((row, r) => this.shuffle(row).map((type, c) => {
      const node = { type, to: [c] };
      if (type === 'deal') node.who = next(deals);
      if (type === 'crisis') node.who = next(crises);
      if (type === 'event') node.who = next(events);
      if (type === 'word') node.who = this.pick(this.people).uid;
      return node;
    })).map((row, r, all) => {
      if (r === all.length - 1) return row;
      [0, 1].forEach((c) => { if (this.chance(0.75)) { if (this.chance(0.5)) row[c].to.push(c + 1); else row[c + 1].to.push(c); } });
      return row;
    });
  }
  /** Which rooms you can go to now: columns in the next row, or the Board. */
  get choices() { const { row, col, map } = this.s; if (row < 0) return [0, 1, 2]; if (row === map.length - 1) return ['board']; return [...map[row][col].to].sort(); }
  nodeType(n) { return n.type === 'word' && !this.card(n.who) ? 'event' : n.type; } // they left before they could have the word
  goto(col) {
    const { s } = this;
    if (s.phase !== 'map' || !this.choices.includes(col)) return false;
    this.fx = [];
    s.row += 1;
    if (col === 'board') { this.startBoard(); return true; }
    s.map[s.row].forEach((n, c) => { if (c !== col && n.type === 'word' && this.card(n.who)) { this.card(n.who).unhappy = true; s.snubbed = PEOPLE[this.card(n.who).id].name; } });
    s.col = col; s.path.push(col);
    const node = s.map[s.row][col]; const type = this.nodeType(node);
    if (type === 'deal' || type === 'crisis') this.startFight(type, node.who);
    else if (type === 'hire') s.room = { type, who: this.sample(this.newPeople, 3) };
    else if (type === 'vendor') s.room = { type, cards: this.sample(this.newActions, 3).map((id) => ({ id, price: RULES.prices.card })), perk: { id: this.pick(this.perkPool), price: RULES.prices.perk }, product: { id: this.pick(this.newProducts), price: RULES.prices.product }, shreds: 0 };
    else if (type === 'offsite') s.room = { type };
    else if (type === 'word') s.room = { type, who: node.who };
    else {
      const id = this.skeletons && this.chance(0.35) ? 'scandal' : EVENTS[node.who] ? node.who : 'box';
      s.room = EVENTS[id].who && !this.people.length ? { type: 'event', id: 'box', who: null } : { type: 'event', id, who: EVENTS[id].who ? this.pick(this.people).uid : null };
    }
    if (s.phase === 'map') s.phase = s.room.type;
    return true;
  }
  get newPeople() { return Object.keys(PEOPLE).filter((id) => !this.s.deck.some((c) => c.id === id) && !this.s.gone.includes(id)); }
  get newActions() { return Object.keys(ACTIONS).filter((id) => !ACTIONS[id].starter && !this.s.deck.some((c) => c.id === id)); }
  leave() { this.s.room = null; this.s.phase = 'map'; }

  // ---------------------------------------------------------------- rooms without a fight
  hire(i) { const { room } = this.s; if (this.s.phase !== 'hire') return; if (i !== null) this.addCard(room.who[i]); this.leave(); }
  buy(what, i = 0) {
    const { room } = this.s; const item = what === 'card' ? room.cards[i] : room[what];
    if (this.s.phase !== 'vendor' || !item || item.sold || this.s.cash < item.price) return false;
    this.cash(-item.price); item.sold = true;
    if (what === 'card') this.addCard(item.id); else if (what === 'perk') this.givePerk(item.id); else { room.product = null; room.placing = item.id; if (this.s.products.length < RULES.maxProducts) this.place(null); }
    return true;
  }
  place(i) { const { room } = this.s; if (i !== -1) this.addProduct(room.placing, i); room.placing = null; }
  get shredPrice() { return RULES.prices.shred + 2 * (this.s.room?.shreds || 0); }
  shred(uid) { const c = this.card(uid); if (this.s.phase !== 'vendor' || !c || c.kind === 'person' || this.s.cash < this.shredPrice) return false; this.cash(-this.shredPrice); this.s.room.shreds += 1; this.s.deck = this.s.deck.filter((x) => x !== c); return true; }
  offsite(what, uid) {
    if (this.s.phase !== 'offsite') return;
    if (what === 'rest') { this.heal(RULES.rest); this.leave(); }
    if (what === 'truce') { this.people.forEach((c) => { c.unhappy = false; c.burned = false; }); this.heal(5); this.leave(); }
    if (what === 'promote') this.promoteNext(this.card(uid));
  }
  promoteNext(c) { if (c.promo === null) this.s.room = { ...this.s.room, promoting: c.uid }; }
  promote(i) { const { room } = this.s; const c = this.card(room.promoting); c.promo = i; c.unhappy = false; this.leave(); }
  /** What a choice in a ??? room looks like: { label, desc, why } where `why` says why it's locked. */
  get eventNow() {
    const { room } = this.s; const d = room.type === 'word' ? WORD : EVENTS[room.id]; const c = room.who ? this.card(room.who) : null; const name = c && PEOPLE[c.id].name;
    return { pic: d.pic, card: c, title: typeof d.title === 'function' ? d.title(name) : d.title, text: d.text(name), choices: d.choices.map((x) => { const ok = x.can ? x.can(this, c) : true; return { label: x.label, desc: x.desc(name), why: ok === true ? null : ok }; }) };
  }
  choose(i) {
    const { room } = this.s; if (!['event', 'word'].includes(this.s.phase) || room.done) return false;
    if (this.eventNow.choices[i].why) return false;
    const d = room.type === 'word' ? WORD : EVENTS[room.id];
    this.fx = [];
    d.choices[i].run(this, room.who ? this.card(room.who) : null);
    if (this.s.phase !== 'over') this.wrapUp();
    return true;
  }
  /** Out of the room, unless there's still something to show or decide. */
  wrapUp() { const { room } = this.s; if (!room || room.promoting || room.product) return; if (room.got) room.done = true; else this.leave(); }
  /** Between rooms you can let anybody go. Their friend minds. */
  get severance() { return this.has('severance') ? -5 : 2 + this.s.stats.fired; }
  friendOf(c) { const f = PEOPLE[c.id].friend; return this.people.find((x) => x.id === f || (PEOPLE[x.id].friend === c.id && !this.people.some((y) => y.id === f))) || null; }
  whyNotFire(c) { return this.s.phase !== 'map' ? 'Between rooms only' : this.people.length <= 1 ? 'Somebody has to work here' : this.severance > this.s.cash ? `Needs $${this.severance}` : null; }
  fire(uid) {
    const c = this.card(uid); if (!c || c.kind !== 'person' || this.whyNotFire(c)) return false;
    const friend = this.friendOf(c);
    this.fx = []; this.cash(-this.severance); this.s.stats.fired += 1; this.s.gone.push(c.id);
    this.s.deck = this.s.deck.filter((x) => x !== c);
    if (friend) friend.unhappy = true;
    if (this.has('severance')) this.heal(4);
    return true;
  }

  // ---------------------------------------------------------------- a Deal, a Crisis or the Board
  client(f = this.fight) { return f.type === 'deal' ? CLIENTS[f.who] : CRISES[f.who]; }
  startFight(type, who) {
    const { s } = this; const d = type === 'deal' ? CLIENTS[who] : CRISES[who];
    this.begin({ type, who, goal: Math.round(d.goal * RULES.goal[s.row]), months: RULES.months, scale: RULES.hit[s.row] });
  }
  startBoard() { this.begin({ type: 'board', months: BOARD.months, directors: this.s.directors.map((id) => { const of = this.patience(id); return { id, of, left: of }; }) }); }
  patience(id) { return BOARD.patience + (DIRECTORS[id].more?.(this) || 0); }
  begin(f) {
    const { s } = this;
    s.phase = 'fight'; s.room = null;
    this.people.forEach((c) => { c.away = c.burned; c.burned = false; });
    s.fight = {
      ...f, month: 0, profit: 0, cover: 0, hype: this.has('hypeman') ? 2 : 0, hours: 0, hand: [], discard: [], stays: [], boost: {}, total: {}, worked: {}, played: 0, workers: 0,
      draw: this.shuffle(s.deck.filter((c) => !c.away).map((c) => c.uid)), next: { hours: 0, draw: 0, weak: 0 }, pivots: this.has('mulligan') ? 2 : 1, bonus: 0, weak: 0, lastAction: null,
    };
    this.startMonth();
  }
  startMonth() {
    const f = this.fight; const n = f.next;
    f.month += 1;
    if (f.month > 1) { if (f.stays.includes('mascot')) f.hype += 1; else f.hype = Math.max(0, f.hype - 1); }
    Object.assign(f, { hours: Math.max(0, RULES.hours + n.hours + (this.has('extra_ap') && f.month === 1 ? 2 : 0) + (this.has('hats') && this.s.deck.length <= 10 ? 1 : 0)), cover: this.has('prfirm') ? 3 : 0, weak: n.weak, worked: {}, played: 0, workers: 0, bonus: 0, crunch: false, bundle: false, lastAction: null, next: { hours: 0, draw: 0, weak: 0 } });
    this.draw(Math.max(1, RULES.hand + n.draw + (this.has('think_tank') ? 1 : 0)));
    this.fx.push({ t: 'month', n: f.month });
  }
  draw(n) {
    const f = this.fight;
    for (let i = 0; i < n && f.hand.length < 8; i++) {
      if (!f.draw.length) { if (!f.discard.length) return; f.draw = this.shuffle(f.discard); f.discard = []; }
      f.hand.push(f.draw.pop());
    }
  }
  /** What's coming at the end of this month: { name, hit, notes[] }. */
  get curveball() {
    const f = this.fight;
    if (f.type === 'board') { const against = f.directors.filter((d) => d.left > 0).length; return { name: BOARD.names[f.month - 1], hit: against * BOARD.hits[f.month - 1], notes: [`${BOARD.hits[f.month - 1]} for each director against you`] }; }
    const m = this.client().moves[f.month - 1];
    const hit = Math.round(m.hit * f.scale) + (m.perSkeleton || 0) * this.skeletons + (m.perPerson || 0) * f.workers;
    const notes = [];
    if (m.perSkeleton) notes.push(`+${m.perSkeleton} for every Skeleton in your deck`);
    if (m.perPerson) notes.push(`+${m.perPerson} for everyone who works this month`);
    if (m.skeletons) notes.push('a Skeleton in your deck');
    if (m.lose) notes.push(`−$${this.loss(m)}M profit`);
    if (m.hours) notes.push(`${m.hours} less Hour next month`);
    if (m.draw) notes.push(`${m.draw} less card next month`);
    if (m.weak) notes.push(`everyone earns $${m.weak}M less next month`);
    if (m.unhappy) notes.push('somebody is Unhappy');
    return { name: m.name, hit, notes, move: m };
  }
  loss(m) { return Math.round(m.lose * this.fight.scale); }

  /** Whether a card has to be played on something: a product, or a director. */
  aims(c) { return this.fight.type === 'board' ? c.kind === 'person' || this.earnsAt(c) : c.kind === 'person'; }
  earnsAt(c) { const st = this.stat(c); return !!(st.earn || st.gamble || st.layoff || st.buyback || st.dinner); }
  get slots() { return this.fight.type === 'board' ? this.fight.directors : this.s.products; }
  inHand(kind, not) { return this.fight.hand.map((u) => this.card(u)).filter((c) => c.kind === kind && c.uid !== not); }
  /** What a card would earn there, and why. `slot` is a product or a director. */
  worth(c, slot = null, overtime = false, roll = null) {
    const f = this.fight; const st = this.stat(c); const board = f.type === 'board'; const ear = board && slot ? DIRECTORS[slot.id].ear : null;
    let n = st.earn + (st.gamble ? roll ?? (st.gamble[0] + st.gamble[1]) / 2 : 0) + (st.layoff || 0) * this.inHand('person', c.uid).length + (st.buyback ? f.cover : 0) + (st.dinner || 0) * this.skeletons;
    if (this.has('synergy') && f.played % 3 === 2) n += 6;
    if (c.kind === 'person') {
      n += c.plus + (f.boost[c.uid] || 0) + f.bonus + (st.axe || 0) * this.s.stats.fired + (st.crowd || 0) * f.workers + (st.lots || 0) * this.inHand('action').length;
      if (ear !== 'nohype') n += f.hype;
      if (this.has('scapegoat')) n += this.s.stats.fired;
      if (this.has('skeletoncrew')) n += 3 * this.inHand('skeleton').length;
      if (this.has('lonewolf') && !f.workers) n += 3;
      if (!board && slot) (f.bundle ? this.s.products : [slot]).forEach((p) => { n += PRODUCTS[p.id].bonus(this, p, c, overtime); });
      n -= f.weak + (c.unhappy ? RULES.unhappy : 0);
      n = Math.max(0, n) * (overtime ? (this.has('burning') ? 3 : 2) : 1);
    }
    if (ear === 'people' && c.kind === 'action') n /= 2;
    if (ear === 'first' && f.worked[slot.id]) n /= 2;
    return Math.max(0, Math.floor(n));
  }
  coverOf(c, slot = null, overtime = false) {
    const f = this.fight; let n = this.stat(c).cover || 0;
    if (c.kind !== 'person') return n;
    if (overtime) n *= 2;
    if (f.stays.includes('pingpong')) n += 3;
    if (f.type !== 'board' && slot) (f.bundle ? this.s.products : [slot]).forEach((p) => { n += PRODUCTS[p.id].cover || 0; });
    return n;
  }
  whyNot(c) { const st = this.stat(c); const f = this.fight; if (st.cost > f.hours) return `Needs ${st.cost} Hour${st.cost === 1 ? '' : 's'}`; if (st.fee && this.s.cash < st.fee) return `Needs $${st.fee} of petty cash`; return null; }
  /** Plays a card from your hand. `i`: which product or director. Overtime doubles somebody, and burns them out. */
  play(uid, i = null, overtime = false) {
    const f = this.fight; const c = this.card(uid); const { s } = this;
    if (s.phase !== 'fight' || !c || !f.hand.includes(uid) || this.whyNot(c)) return false;
    const slot = this.aims(c) ? this.slots[i] : null;
    if (this.aims(c) && (!slot || slot.left === 0)) return false;
    this.fx = [];
    const st = this.stat(c); const person = c.kind === 'person';
    const free = person && f.crunch; const ot = person && (overtime || free);
    const roll = st.gamble ? st.gamble[0] + Math.floor(this.rand() * (st.gamble[1] - st.gamble[0] + 1)) : null;
    const earned = this.worth(c, slot, ot, roll); const cover = this.coverOf(c, slot, ot);
    f.hours -= st.cost; f.hand = f.hand.filter((x) => x !== uid);
    if (st.fee) this.cash(-st.fee);
    // where the card goes
    let quits = false;
    if (ot && !free) { s.stats.overtime += 1; quits = c.unhappy; if (!st.lifer && !quits) { c.burned = true; s.stats.burned += 1; } }
    else if (!st.once) f.discard.push(uid);
    if (c.kind === 'skeleton' && this.has('shredder')) { s.deck = s.deck.filter((x) => x !== c); this.cash(2); }
    // what it does
    f.cover += cover;
    if (cover) this.fx.push({ t: 'cover', n: cover });
    if (st.layoff) { this.inHand('person').forEach((x) => { f.hand = f.hand.filter((u) => u !== x.uid); }); }
    if (st.ted) f.hype *= 2;
    if (st.stays) f.stays.push(st.stays);
    if (st.crunch) f.crunch = true; if (st.bundle) f.bundle = true;
    if (st.shred) { const bones = this.inHand('skeleton').map((x) => x.uid); f.hand = f.hand.filter((u) => !bones.includes(u)); s.deck = s.deck.filter((x) => !bones.includes(x.uid)); }
    if (st.train) this.inHand('person').forEach((x) => { x.plus += st.train; });
    if (st.teach) this.inHand('person').forEach((x) => { f.boost[x.uid] = (f.boost[x.uid] || 0) + st.teach; });
    if (st.heal) this.heal(st.heal);
    if (st.later) f.next.hours += st.later;
    if (st.skeleton) f.discard.push(this.addSkeleton().uid);
    if (person) {
      f.bonus = st.mentor || 0; if (free) f.crunch = false;
      if (st.learn) c.plus += st.learn;
      if (st.returns && f.lastAction && f.discard.includes(f.lastAction)) { f.discard = f.discard.filter((u) => u !== f.lastAction); f.hand.push(f.lastAction); }
      const spots = slot && f.type !== 'board' ? (f.bundle ? s.products : [slot]) : [];
      spots.forEach((p) => { if (PRODUCTS[p.id].hype && !f.worked[p.uid]) f.hype += PRODUCTS[p.id].hype; f.worked[p.uid] = (f.worked[p.uid] || 0) + 1; f.total[p.uid] = (f.total[p.uid] || 0) + 1; });
      f.workers += 1;
    } else if (c.kind === 'action') f.lastAction = uid;
    if (slot && f.type === 'board') f.worked[slot.id] = (f.worked[slot.id] || 0) + 1;
    f.played += 1;
    if (st.hype) f.hype += st.hype;
    if (st.draw) this.draw(st.draw);
    if (quits) { s.deck = s.deck.filter((x) => x !== c); s.gone.push(c.id); s.stats.quit += 1; this.fx.push({ t: 'say', text: `${PEOPLE[c.id].name} has quit. The exit interview was one word.` }); }
    if (earned) this.earn(earned, slot ? i : null);
    return true;
  }
  /** Profit, or patience talked down. Reaching the goal ends the room on the spot. */
  earn(n, i = null) {
    const f = this.fight; const { s } = this;
    s.stats.best = Math.max(s.stats.best, n);
    if (f.type === 'board') {
      const at = i ?? f.directors.reduce((a, d, k) => (d.left > 0 && (a < 0 || d.left < f.directors[a].left) ? k : a), -1);
      const d = f.directors[at]; if (!d) return;
      d.left = Math.max(0, d.left - n); this.fx.push({ t: 'earn', n, i: at });
      if (f.directors.filter((x) => x.left === 0).length >= BOARD.need) { this.closeFight(); this.end(true, 'board'); }
      return;
    }
    f.profit += n; this.fx.push({ t: 'earn', n, i });
    if (f.profit >= f.goal) this.finish(true);
  }
  /** The CEO Power. Throw the hand away, draw as many. */
  pivot() {
    const f = this.fight; if (this.s.phase !== 'fight' || !f.pivots || !f.hand.length) return false;
    this.fx = []; const n = f.hand.length;
    f.pivots -= 1; const old = f.hand; f.hand = []; this.draw(n); f.discard.push(...old); if (f.hand.length < n) this.draw(n - f.hand.length);
    f.hype += 1;
    return true;
  }
  endMonth() {
    const f = this.fight; const { s } = this; if (s.phase !== 'fight') return false;
    this.fx = [];
    if (f.stays.includes('ai')) for (let k = f.stays.filter((x) => x === 'ai').length; k > 0 && s.phase === 'fight'; k--) this.earn(5);
    if (f.type !== 'board') s.products.forEach((p, i) => { const { alone } = PRODUCTS[p.id]; if (alone && !f.worked[p.uid] && s.phase === 'fight') this.earn(alone, i); });
    if (s.phase !== 'fight') return true;
    const ball = this.curveball; const through = Math.max(0, ball.hit - f.cover);
    const bones = this.has('skeletoncrew') ? 0 : this.inHand('skeleton').length * RULES.skeleton;
    this.fx.push({ t: 'curveball', name: ball.name, hit: ball.hit, through, bones });
    if (through + bones) this.hurt(through + bones);
    if (s.phase !== 'fight') return true;
    if (through > 0 && ball.move) {
      const m = ball.move;
      for (let k = 0; k < (m.skeletons || 0); k++) f.discard.push(this.addSkeleton().uid);
      if (m.lose) f.profit = Math.max(0, f.profit - this.loss(m));
      if (m.unhappy && this.people.length) { const c = this.pick(this.people); c.unhappy = true; this.fx.push({ t: 'say', text: `${PEOPLE[c.id].name} is Unhappy.` }); }
      f.next.hours -= m.hours || 0; f.next.draw -= m.draw || 0; f.next.weak += m.weak || 0;
    }
    if (f.month >= f.months) { if (f.type === 'board') { this.closeFight(); this.end(false, 'board'); } else this.finish(false); return true; }
    f.discard.push(...f.hand); f.hand = [];
    this.startMonth();
    return true;
  }
  /** Everybody goes home. The ones who burned out before this room come back. */
  closeFight() { this.people.forEach((c) => { if (c.away) { c.away = false; if (this.has('nappods')) c.plus += 4; else c.unhappy = true; } }); this.s.last = this.s.fight; this.s.fight = null; }
  finish(hit) {
    const { s } = this; const f = s.fight; const short = f.goal - f.profit;
    this.closeFight(); s.last = null;
    if (hit) {
      s.stats.closed += 1; this.cash(RULES.pay[f.type]); if (this.has('kombucha')) this.heal(5);
      const people = this.sample(this.newPeople, 3); const actions = this.sample(this.newActions, 3);
      const cards = f.type === 'deal' ? this.shuffle([people[0], actions[0], this.chance(0.5) ? people[1] : actions[1]].filter(Boolean)) : null;
      s.room = { type: 'reward', hit, kind: f.type, who: f.who, profit: f.profit, goal: f.goal, month: f.month, pay: RULES.pay[f.type], cards, perks: cards ? null : this.sample(this.perkPool, 3) };
      s.phase = 'reward';
    } else {
      s.stats.missed += 1;
      this.hurt(short);
      if (s.phase === 'over') return;
      s.room = { type: 'reward', hit, kind: f.type, who: f.who, profit: f.profit, goal: f.goal, short }; s.phase = 'reward';
    }
  }
  reward(i) { const { s } = this; if (s.phase !== 'reward') return; if (i !== null && s.room.hit) { if (s.room.cards) this.addCard(s.room.cards[i]); else this.givePerk(s.room.perks[i]); } this.leave(); }
}
