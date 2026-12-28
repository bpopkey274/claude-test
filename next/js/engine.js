// The rules. Climb the building, one meeting at a time. No DOM; everything in g.s is plain JSON; all luck goes through g.rand().
//
// A meeting: you have Confidence, they have Patience. Every turn you see what they'll do, draw 5 cards and spend 3 coffee.
// Your people help. Blame one and what's coming is cancelled, and that person is gone.
import { CARDS, PEOPLE, STYLES, cardOf } from './cards.js';
import { THEM, EVENTS, REST } from './meetings.js';

export const SAVE_VERSION = 3;
export const RULES = { confidence: 60, coffee: 3, hand: 5, maxHand: 7, chairs: 5, rattled: 1.5 };

export class Game {
  constructor(state) { this.s = state; this.fx = []; }
  static newRun(seed = String(Date.now() % 1e6)) {
    const g = new Game({ v: SAVE_VERSION, seed: String(seed), rng: [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261), uid: 1, phase: 'map', confidence: RULES.confidence, max: RULES.confidence, deck: [], people: [], met: [], blamed: [], beaten: 0, row: -1, col: 1, path: [], room: null, fight: null });
    Object.entries(CARDS).forEach(([id, c]) => { for (let i = 0; i < (c.starter || 0); i++) g.add(id); });
    Object.keys(PEOPLE).filter((id) => PEOPLE[id].starter).forEach((id) => g.join(id));
    g.s.map = g.makeMap();
    g.s.phase = 'style'; g.s.styles = g.shuffle(Object.keys(STYLES)).slice(0, 3);
    return g;
  }

  // ---------------------------------------------------------------- luck
  rand() { let t = (this.s.rng = (this.s.rng + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  chance(p) { return this.rand() < p; }
  pick(list) { return list[Math.floor(this.rand() * list.length)]; }
  shuffle(list) { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  // ---------------------------------------------------------------- what you have
  get fight() { return this.s.fight; }
  card(uid) { return this.s.deck.find((c) => c.uid === uid) || this.fight?.extra.find((c) => c.uid === uid); }
  add(id) { this.s.deck.push({ uid: this.s.uid++, id, up: false }); }
  join(id) { if (this.s.people.length < RULES.chairs) { this.s.people.push(id); this.s.met.push(id); } }
  get strangers() { return Object.keys(PEOPLE).filter((id) => !PEOPLE[id].only && !this.s.met.includes(id)); }
  get chairFree() { return this.s.people.length < RULES.chairs; }
  heal(n) { const was = this.s.confidence; this.s.confidence = Math.min(this.s.max, was + n); this.fx.push({ t: 'heal', n: this.s.confidence - was }); }
  hurt(n) { this.s.confidence = Math.max(0, this.s.confidence - n); this.fx.push({ t: 'hurt', n }); if (!this.s.confidence) this.end(false); }
  end(won) { this.s.phase = 'over'; this.s.over = { won, who: this.fight?.who || null }; this.s.fight = null; }

  // ---------------------------------------------------------------- the building: 8 floors of 3 rooms, then the Chair
  makeMap() {
    const rows = [['meeting', 'meeting', 'meeting'], ['meeting', 'event', 'meeting'], ['hire', 'meeting', 'event'], ['meeting', 'big', 'meeting'], ['rest', 'hire', 'event'], ['meeting', 'meeting', 'event'], ['big', 'meeting', 'hire'], ['rest', 'rest', 'rest']];
    return rows.map((row) => this.shuffle(row).map((type, c) => ({ type, to: [c] }))).map((row, r) => {
      if (r < rows.length - 1) [0, 1].forEach((c) => { if (this.chance(0.75)) { if (this.chance(0.5)) row[c].to.push(c + 1); else row[c + 1].to.push(c); } });
      return row;
    });
  }
  /** Which rooms you can walk into: columns on the next floor, or the Chair. */
  get choices() { const { row, col, map } = this.s; if (row < 0) return [0, 1, 2]; return row === map.length - 1 ? ['chair'] : [...map[row][col].to].sort(); }
  goto(col) {
    const { s } = this; if (s.phase !== 'map' || !this.choices.includes(col)) return false;
    this.fx = []; s.row += 1;
    if (col === 'chair') { this.startFight('chair'); return true; }
    s.col = col; s.path.push(col);
    const { type } = s.map[s.row][col];
    if (type === 'meeting' || type === 'big') {
      const pool = Object.keys(THEM).filter((id) => !THEM[id].boss && !!THEM[id].big === (type === 'big') && (type === 'big' || !!THEM[id].late === s.row > 1));
      const fresh = pool.filter((id) => !(s.seen ??= []).includes(id)); const who = this.pick(fresh.length ? fresh : pool);
      s.seen.push(who); this.startFight(who);
    } else {
      s.phase = type; s.room = { type };
      if (type === 'hire') s.room.who = this.shuffle(this.strangers).slice(0, 2);
      if (type === 'event') { const fresh = Object.keys(EVENTS).filter((id) => !(s.events ??= []).includes(id)); s.room.id = this.pick(fresh.length ? fresh : ['post', 'mba']); s.events.push(s.room.id); }
    }
    return true;
  }
  /** What kind of CEO you are: three cards to start with, and more like them on the way up. */
  takeStyle(id) { if (this.s.phase !== 'style') return; this.s.style = id; STYLES[id].first.forEach((c) => this.add(c)); this.s.phase = 'map'; }
  /** Cards to choose from. One is always your kind; rare ones are rare, except after a big meeting. */
  offer(n, big = false) {
    const out = []; const pool = Object.keys(CARDS).filter((id) => !CARDS[id].starter && !CARDS[id].junk);
    for (let i = 0; i < n; i++) { const rare = this.chance(big ? 0.75 : 0.12); const ok = pool.filter((id) => !out.includes(id) && !!CARDS[id].rare === rare && (i || CARDS[id].style === this.s.style)); out.push(this.pick(ok)); }
    return this.shuffle(out);
  }
  leave() { this.s.room = null; this.s.phase = 'map'; }

  // ---------------------------------------------------------------- rooms without a meeting
  hire(id) { if (id && this.s.room.who.includes(id)) this.join(id); this.leave(); }
  rest(what) { this.fx = []; if (what === 'rest') { this.heal(REST); this.leave(); } else this.s.room.pick = what; }
  choose(i) {
    const c = EVENTS[this.s.room.id].choices[i]; if (c.needsChair && !this.chairFree) return;
    this.fx = []; c.run?.(this); if (this.s.phase === 'over') return;
    if (c.pick) this.s.room.pick = c.pick; else this.leave();
  }
  /** One of each: nobody needs to choose between five of the same card. */
  get pickable() { const seen = new Set(); return this.s.deck.filter((c) => (this.s.room.pick === 'remove' || (!c.up && CARDS[c.id].up)) && !seen.has(c.id + c.up) && seen.add(c.id + c.up)); }
  pickCard(uid) { const c = this.card(uid); if (this.s.room.pick === 'improve') c.up = true; else this.s.deck = this.s.deck.filter((x) => x !== c); this.leave(); }
  reward(i) { const { room } = this.s; if (i !== null) { if (room.who) this.join(room.who[i]); else this.add(room.cards[i]); } if (room.who) room.who = null; else this.leave(); }

  // ---------------------------------------------------------------- a meeting
  startFight(who) {
    const { s } = this; const d = THEM[who];
    s.phase = 'fight'; s.room = null;
    s.fight = { who, patience: d.patience, of: d.patience, move: 0, turn: 0, block: 0, ego: 0, rattled: 0, theirBlock: 0, theirEgo: 0, theirRattled: 0, coffee: 0, hand: [], discard: [], extra: [], stays: { ego: 0, block: 0, rattle: 0, keep: 0, sting: 0 }, used: {}, next: 0, played: 0, hits: 0, dodged: null, draw: this.shuffle(s.deck.map((c) => c.uid)) };
    this.startTurn();
  }
  startTurn() {
    const f = this.fight; f.turn += 1;
    Object.assign(f, { block: (f.stays.keep ? f.block : 0) + f.stays.block, coffee: RULES.coffee + f.next, next: 0, played: 0, dodged: null }); f.ego += f.stays.ego; f.theirRattled += f.stays.rattle;
    let n = RULES.hand;
    this.s.people.forEach((id) => { const p = PEOPLE[id]; f.block += p.turn?.block || 0; if (f.turn > 1 || !p.start) return; f.coffee += p.start.coffee || 0; f.block += p.start.block || 0; f.ego += p.start.ego || 0; f.theirRattled += p.start.rattle || 0; n += p.start.draw || 0; });
    this.draw(n);
  }
  draw(n) { const f = this.fight; for (let i = 0; i < n && f.hand.length < RULES.maxHand; i++) { if (!f.draw.length) { if (!f.discard.length) return; f.draw = this.shuffle(f.discard); f.discard = []; } f.hand.push(f.draw.pop()); } }
  /** What they'll do at the end of this turn. `hit` is what each hit really does. */
  get coming() {
    const f = this.fight; const d = THEM[f.who]; const m = d.moves[f.move % d.moves.length];
    const hit = m.hit ? Math.floor(Math.max(1, m.hit + f.theirEgo + (d.grudge || 0) * this.s.blamed.length) * (f.rattled ? RULES.rattled : 1)) : 0;
    return { ...m, hit, times: m.times || 1, total: f.dodged ? 0 : hit * (m.times || 1) };
  }
  perOf(st) { const f = this.fight; const count = { played: f.played, person: this.s.people.length, blamed: this.s.blamed.length, rattle: f.theirRattled, used: f.used[st.id] || 0 }; return Object.entries(st.per || {}).reduce((a, [k, n]) => a + n * count[k], 0); }
  /** What a card costs, and why it can't be used now. */
  costOf(c) { return c.free ? 0 : cardOf(c).cost; }
  whyNot(c) { return this.costOf(c) > this.fight.coffee ? 'Not enough coffee.' : cardOf(c).sack && !this.s.people.length ? 'There is nobody left.' : null; }
  damage(n) { const f = this.fight; const through = Math.max(0, n - f.theirBlock); f.theirBlock = Math.max(0, f.theirBlock - n); f.patience = Math.max(0, f.patience - through); this.fx.push({ t: 'hit', n: through }); }
  /** Is the card's own condition met? Then it's worth pointing out. */
  hot(c) { const st = cardOf(c); const f = this.fight; return !!(st.ifRattled && f.theirRattled) || this.perOf(st) >= 6 || (st.egoTimes && f.ego > 1) || (st.blockHit && f.block > 9); }
  /** What one hit of this card does right now. */
  hitOf(c) {
    const f = this.fight; const st = cardOf(c); if (!st.hit && !st.blockHit) return 0;
    let n = (st.hit || 0) + (st.blockHit ? f.block : 0) + this.perOf(st) + f.ego * (st.egoTimes || 1);
    if (!f.hits) n += this.s.people.reduce((a, id) => a + (PEOPLE[id].first || 0), 0);
    return Math.floor(n * (f.theirRattled ? RULES.rattled : 1));
  }
  play(uid) {
    const f = this.fight; const c = this.card(uid); if (this.s.phase !== 'fight' || !f.hand.includes(uid)) return false;
    const st = cardOf(c); if (this.whyNot(c)) return false;
    this.fx = []; f.coffee -= this.costOf(c); f.hand = f.hand.filter((x) => x !== uid);
    const soft = f.theirRattled > 0 ? st.ifRattled || {} : {};
    const block = (st.block || 0) + (soft.block || 0) + (st.double === 'block' ? f.block : 0); if (block) { f.block += block; this.fx.push({ t: 'block', n: block }); }
    if (st.hit || st.blockHit) for (let i = 0; i < (st.times || 1) && f.patience > 0; i++) {
      const n = this.hitOf(c); f.hits += 1; this.damage(n);
    }
    if (st.sack) { const id = this.s.people.pop(); this.s.blamed.push(id); this.fx.push({ t: 'sack', id }); }
    if (f.stays.sting && f.patience > 0) this.damage(Math.floor(f.stays.sting * (f.theirRattled ? RULES.rattled : 1)));
    if (!f.patience && st.trophy) { this.s.max += st.trophy; this.s.confidence += st.trophy; }
    if (!f.patience) { this.win(); return true; }
    f.played += 1; f.used[c.id] = (f.used[c.id] || 0) + 1;
    if (st.double === 'ego') f.ego *= 2; if (st.double === 'rattle') f.theirRattled *= 2;
    if (st.calm) f.theirEgo -= st.calm;
    if (st.next) f.next += st.next.coffee;
    if (st.hurt) { this.hurt(st.hurt); if (this.s.phase !== 'fight') return true; }
    if (st.todo) this.todo(st.todo);
    if (st.rattle) f.theirRattled += st.rattle;
    if (st.ego) f.ego += st.ego;
    f.coffee += (st.coffee || 0) + (soft.coffee || 0);
    if (st.heal) this.heal(st.heal);
    if (st.stays) Object.entries(st.stays).forEach(([k, n]) => { f.stays[k] += n; if (k === 'block') f.block += n; if (k === 'ego') f.ego += n; if (k === 'rattle') f.theirRattled += n; });
    if (st.shuffle) { const old = f.hand; f.hand = []; this.draw(old.length); f.discard.push(...old); }
    if (st.bingo) for (let i = 0; i < st.bingo && f.hand.length < RULES.maxHand; i++) { const x = { uid: this.s.uid++, id: this.pick(Object.keys(CARDS).filter((id) => CARDS[id].style && !CARDS[id].bingo && !CARDS[id].sack)), up: false, free: true }; f.extra.push(x); f.hand.push(x.uid); }
    if (st.draw || soft.draw) this.draw((st.draw || 0) + (soft.draw || 0));
    if (!c.free && !st.once && !st.stays) f.discard.push(uid);
    return true;
  }
  todo(n) { const f = this.fight; for (let i = 0; i < n; i++) { const c = { uid: this.s.uid++, id: 'todo' }; f.extra.push(c); f.discard.push(c.uid); } }
  /** Somebody else's fault: whatever they were going to hit you with is cancelled. */
  whyNotBlame() { const f = this.fight; return f.dodged ? 'Already blamed' : !this.coming.hit ? 'Nothing is coming' : null; }
  blame(id) {
    const { s } = this; const f = this.fight; if (s.phase !== 'fight' || !s.people.includes(id) || this.whyNotBlame()) return false;
    this.fx = []; f.dodged = id;
    if (PEOPLE[id].stays && !s.bevUsed) s.bevUsed = true; else { s.people = s.people.filter((x) => x !== id); s.blamed.push(id); }
    return true;
  }
  endTurn() {
    const f = this.fight; const { s } = this; if (s.phase !== 'fight') return false;
    this.fx = []; const m = this.coming; f.theirBlock = 0;
    if (m.hit && !f.dodged) { const all = m.hit * m.times; const n = Math.max(0, all - f.block); this.fx.push({ t: 'them', n, blocked: all - n }); if (n) this.hurt(n); if (s.phase !== 'fight') return true; } else this.fx.push({ t: 'them', n: 0, blocked: 0, dodged: f.dodged });
    if (f.rattled) f.rattled -= 1; if (f.theirRattled) f.theirRattled -= 1;
    f.theirBlock += m.block || 0; f.theirEgo += m.ego || 0; f.rattled += m.rattle || 0;
    this.todo(m.todo || 0);
    f.discard.push(...f.hand.filter((u) => !this.card(u).free)); f.hand = []; f.move += 1; this.startTurn();
    return true;
  }
  win() {
    const { s } = this; const { who } = this.fight; const d = THEM[who]; s.beaten += 1;
    if (d.boss) { this.end(true); return; }
    s.fight = null; const n = s.people.reduce((a, id) => a + (PEOPLE[id].after || 0), 0); if (n) this.heal(n);
    s.room = { type: 'reward', beat: who }; s.phase = 'reward';
    const people = this.shuffle(this.strangers).slice(0, 2);
    if (d.big && this.chairFree && people.length) s.room.who = people;
    s.room.cards = this.offer(3 + s.people.reduce((a, id) => a + (PEOPLE[id].choice || 0), 0), d.big);
  }
}
