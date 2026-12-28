// The screens. Draws whatever state the rules are in and turns taps into calls on the game. Decides nothing itself.
import { Game, RULES, SAVE_VERSION } from './engine.js';
import { PEOPLE, STYLES, CARDS, cardOf, cardText } from './cards.js';
import { THEM, ROOMS, EVENTS, REST } from './meetings.js';
import { pic, behind, face, ceo, icon } from './art.js';
import * as sound from './sound.js';

const app = document.getElementById('app'); const over = document.getElementById('over');
const params = new URLSearchParams(location.search); const testing = params.has('test'); const KEY = 'ceo-climb-save'; const still = matchMedia('(prefers-reduced-motion: reduce)');
let g = null; let view = 'start'; let sheet = null; let at = 0; // which card in the hand is in front
 let person = null; let busy = false; let dragged = false;

const save = () => { if (testing || !g) return; try { localStorage.setItem(KEY, JSON.stringify(g.s)); } catch { /* private mode: play on without */ } };
const load = () => { if (testing) return null; try { const s = JSON.parse(localStorage.getItem(KEY)); return s?.v === SAVE_VERSION && s.phase !== 'over' ? new Game(s) : null; } catch { return null; } };
const learnt = () => { try { return localStorage.getItem('ceo-climb-learnt'); } catch { return null; } };

const attrs = (o) => Object.entries(o).map(([k, v]) => ` data-${k}="${v}"`).join('');
const btn = (label, o, cls = '', off = false) => `<button class="btn ${cls}"${attrs(o)}${off ? ' disabled' : ''}>${label}</button>`;
const kind = (s) => (s.junk ? 'junk' : s.hit || s.blockHit ? 'hits' : s.block ? 'blocks' : 'other');
const bar = (n, of, cls, block = 0) => `<div class="bar ${cls}"><i style="width:${(100 * n) / of}%"></i><b>${n} / ${of}</b>${block ? `<span class="shield">${icon.block}<em>${block}</em></span>` : ''}</div>`;
const top = () => `<header class="top"><b>${g.s.row < 0 ? 'Lobby' : g.fight?.who === 'chair' ? 'Top floor' : `Floor ${g.s.row + 1}`}</b><span class="grow">${g.fight ? '' : bar(g.s.confidence, g.s.max, 'mine')}</span><button data-do="sheet" data-k="deck" aria-label="Your deck">${icon.deck}<small>${g.s.deck.length}</small></button><button data-do="sheet" data-k="menu" aria-label="Menu">${icon.menu}</button></header>`;
/** A card. `c` is one from the deck, or an id nobody has picked yet. */
function cardHtml(c, { o = null, live = false, cls = '', style = '' } = {}) {
  const x = typeof c === 'string' ? { id: c, up: false } : c; const s = cardOf(x); const no = live && !!g.whyNot(x); const cost = live ? g.costOf(x) : s.cost; const hit = live ? g.hitOf(x) : s.hit; const tag = o ? 'button' : 'div';
  return `<${tag}${style ? ` style="${style}"` : ''} class="card ${kind(s)} ${cls}${no ? ' no' : live && g.hot(x) ? ' hot' : ''}${s.rare ? ' rare' : ''}"${o ? attrs(o) : ''}><span class="cost">${cost}</span><span class="pic">${pic(x.id)}</span><span class="name">${s.name}${x.up ? '+' : ''}</span><span class="text">${cardText(s, hit)}</span>${live ? `<span class="flavour">${s.joke}</span>${no ? `<span class="why">${g.whyNot(x)}</span>` : ''}` : !s.style ? '' : `<span class="of${s.style === g.s.style ? ' yours' : ''}">${STYLES[s.style].name.slice(4)}</span>`}</${tag}>`;
}
const personRow = (id, o, off = false) => `<${o ? 'button' : 'div'} class="row"${o ? attrs(o) : ''}${off ? ' disabled' : ''}><span class="face">${face(id)}</span><span><h3>${PEOPLE[id].name}</h3><b>${PEOPLE[id].text}</b><p class="joke">${PEOPLE[id].joke}</p></span></${o ? 'button' : 'div'}>`;
const page = (body, foot = '', head = true) => `<div class="page${head ? '' : ' bare'}">${head ? top() : ''}<div class="scroll">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}</div>`;
const hero = (id) => `<div class="hero">${pic(id)}</div>`;

const screens = {
  start() { const s = load(); return `<div class="start"><div class="poster">${ceo()}</div><div class="words"><h1>CEO Simulator</h1><p>The Board wants to see you. It is nine floors up, and everyone on the way wants a quick word.</p></div><div class="foot">${s ? btn('Back to work', { do: 'continue' }) : ''}${btn(s ? 'Start over' : 'Go up', { do: 'new' }, s ? 'plain' : '')}</div></div>`; },
  style: () => page(`<h1>What kind of CEO are you?</h1><p>You start with these three cards.</p>${g.s.styles.map((id) => `<button class="kind" data-do="style" data-id="${id}"><h3>${STYLES[id].name}</h3><b>${STYLES[id].text}</b><span class="kit">${STYLES[id].first.map((c) => `<span><i>${pic(c)}</i>${CARDS[c].name}</span>`).join('')}</span></button>`).join('')}`),
  map() {
    const { map, row, path } = g.s; const X = [20, 50, 80]; const H = 88; const head = 150; const h = head + map.length * H + 34; const y = (r) => head + 40 + (map.length - 1 - r) * H; const can = g.choices;
    const reach = map.map(() => new Set()); if (can[0] !== 'chair') { can.forEach((c) => reach[row + 1].add(c)); for (let r = row + 1; r < map.length - 1; r++) reach[r].forEach((c) => map[r][c].to.forEach((t) => reach[r + 1].add(t))); }
    const line = (x1, y1, x2, y2, on) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${on ? '#dd3b25' : '#1d1a2b'}" stroke-width="${on ? 5 : 2}" stroke-linecap="round" vector-effect="non-scaling-stroke"${on ? '' : ' stroke-dasharray="1 7"'}/>`;
    const lines = map.flatMap((ns, r) => ns.flatMap((n, c) => (r < map.length - 1 ? n.to.map((t) => line(X[c], y(r), X[t], y(r + 1), path[r] === c && path[r + 1] === t)) : [line(X[c], y(r), 50 + (c - 1) * 12, 120, false)]))).join('');
    const nodes = map.flatMap((ns, r) => ns.map((n, c) => { const go = r === row + 1 && can.includes(c); return `<button class="node ${n.type}${go ? ' go' : path[r] === c ? ' past' : reach[r].has(c) ? '' : ' off'}" style="left:${X[c]}%;top:${y(r)}px"${go ? ` data-do="goto" data-c="${c}"` : ' disabled'}><i>${icon[n.type]}</i><span>${ROOMS[n.type].name}</span></button>`; })).join('');
    return `<div class="page">${top()}<div class="pad" id="pad"><div class="floors" style="height:${h}px"><svg viewBox="0 0 100 ${h}" preserveAspectRatio="none">${lines}</svg><button class="boss" data-do="sheet" data-k="chair">${`<span>${pic('chair')}</span>`}<b>The Chair<small>of the Board</small></b></button>${nodes}</div></div>${can[0] === 'chair' ? `<div class="foot">${btn('Go in', { do: 'goto', c: 'chair' })}</div>` : `<div class="team small">${team(false)}</div>`}</div>`;
  },
  fight() {
    const f = g.fight; const d = THEM[f.who]; const m = g.coming; const left = Math.max(0, m.total - f.block);
    at = Math.max(0, Math.min(at, f.hand.length - 1));
    const does = [m.hit ? `<span class="hit${f.dodged ? ' gone' : ''}">${icon.hit}${m.hit}${m.times > 1 ? `×${m.times}` : ''}</span>` : '', m.block ? `<span class="blk">${icon.block}${m.block}</span>` : '', m.ego ? `<span class="eg">${icon.ego}+${m.ego}</span>` : '', m.rattle ? `<span class="eg">${icon.rattled}${m.rattle}</span>` : '', m.todo ? `<span class="eg">+${m.todo} Action Item${m.todo > 1 ? 's' : ''}</span>` : ''].join('');
    const marks = (ego, rat) => `<span class="marks">${ego ? `<span>${icon.ego}${ego} Ego</span>` : ''}${rat ? `<span>${icon.rattled}Rattled ${rat}</span>` : ''}</span>`;
    const tip = learnt() ? null : f.turn === 1 && !f.played ? 'Swipe your cards. Tap the front one to use it.' : f.turn === 1 && left ? `They are about to do ${m.total}. Blue cards block it.` : f.turn === 2 && !f.dodged && m.hit ? 'In trouble? Tap one of your people and blame them. It works once each.' : null;
    const who = person && PEOPLE[person]; const why = g.whyNotBlame();
    const note = who ? `<div class="blame"><span><b>${who.name}.</b> ${who.text}</span>${btn(why || `Blame ${who.name}<small>${who.stays && !g.s.bevUsed ? 'Stays, this once' : 'Cancels the hit. Gone for good'}</small>`, { do: 'blame', id: person }, 'red', !!why)}</div>` : tip ? `<p class="tip">${tip}</p>` : f.dodged ? `<p>${PEOPLE[f.dodged].name} did it. Nothing hits you this turn.</p>` : d.rule && f.turn === 1 && !f.played ? `<p>${d.rule}</p>` : '';
    return `<div class="fight">${top()}<div class="them" id="them" style="background:${behind(f.who)}"><div class="who-pic">${pic(f.who)}</div><button class="next" data-do="sheet" data-k="them"><b>${does}</b>${m.says}</button>${note ? `<div class="note">${note}</div>` : ''}</div><div class="plate"><h2>${d.name}</h2>${marks(f.theirEgo, f.theirRattled)}${bar(f.patience, f.of, 'theirs', f.theirBlock)}</div>
      <div class="team">${team(true)}</div>
      <div class="me" id="me"><span class="who">You</span>${bar(g.s.confidence, g.s.max, 'mine', f.block)}${marks(f.ego, f.rattled)}</div>
      <div class="hand" style="--n:${f.hand.length}">${f.hand.map((u, i) => cardHtml(g.card(u), { live: true, o: { do: 'card', u, i }, cls: place(i), style: `--i:${i};z-index:${20 - Math.abs(i - at)}` })).join('')}</div>
      <div class="desk"><span class="cups" aria-label="${f.coffee} coffee">${icon.coffee}<b>${f.coffee}</b></span>${btn(`End turn<small>${m.hit && !f.dodged ? (left ? `You lose ${left}` : 'All blocked') : 'Nothing hits you'}</small>`, { do: 'end' }, f.hand.some((u) => !g.whyNot(g.card(u))) ? 'plain' : '')}</div></div>`;
  },
  reward() { const r = g.s.room; const d = THEM[r.beat]; return page(`<h1>${d.name} has left the meeting</h1><p>${r.who ? 'Somebody was impressed. Pick who joins your people.' : 'Add one card to your deck.'}</p>${r.who ? r.who.map((id, i) => personRow(id, { do: 'reward', i })).join('') : `<div class="two">${r.cards.map((id, i) => cardHtml(id, { o: { do: 'reward', i } })).join('')}</div>`}`, btn('Take nothing', { do: 'reward', i: -1 }, 'plain')); },
  hire: () => page(`${hero('hire')}<h1>Hire somebody</h1><p>${g.chairFree ? 'They help for as long as they are here.' : 'All five chairs are taken.'}</p>${g.s.room.who.map((id) => personRow(id, { do: 'hire', id }, !g.chairFree)).join('')}`, btn('Hire nobody', { do: 'hire', id: '' }, 'plain')),
  rest() { if (g.s.room.pick) return pickScreen(); return page(`${hero('rest')}<h1>Break Room</h1><p>Somebody has microwaved fish. You have time for one thing.</p><button class="choice" data-do="rest" data-w="rest"><b>Sit down</b>+${REST} Confidence.</button><button class="choice" data-do="rest" data-w="improve"><b>Practise in the mirror</b>Improve a card, for good.</button>`); },
  event() { if (g.s.room.pick) return pickScreen(); const e = EVENTS[g.s.room.id]; return page(`${hero(g.s.room.id)}<h1>${e.title}</h1><p>${e.text}</p>${e.choices.map((c, i) => { const off = c.needsChair && !g.chairFree; return `<button class="choice" data-do="choose" data-i="${i}"${off ? ' disabled' : ''}><b>${c.label}</b>${off ? 'All five chairs are taken.' : c.text}</button>`; }).join('')}`); },
  over() { const { won, who } = g.s.over; const n = g.s.blamed.length; return page(`<div class="hero tall">${ceo()}</div><h1>${won ? 'You kept the job' : 'You have been let go'}</h1><p>${won ? 'The Chair has been sat on. The Board calls this decisive.' : who ? `${THEM[who].name} had one more question. Your badge stopped working before your phone did.` : 'You ran out of Confidence between floors.'}</p><p>${g.s.beaten} meetings survived.${n ? ` You blamed ${g.s.blamed.map((id) => PEOPLE[id].name).join(', ')}.` : ' You blamed nobody. Nobody noticed.'}</p>`, btn(won ? 'Do it again' : 'Update your résumé', { do: 'new' }), false); },
};
const team = (inFight) => g.s.people.map((id) => `<button class="person${person === id ? ' on' : ''}" data-do="person" data-id="${id}" id="p-${id}"><span>${face(id)}</span>${PEOPLE[id].name}</button>`).join('') + (inFight && !g.s.people.length ? '<p class="joke">There is nobody left to blame.</p>' : '');
const pickScreen = () => page(`<h1>${g.s.room.pick === 'remove' ? 'Let which one go?' : 'Practise which one?'}</h1><div class="two">${g.pickable.map((c) => cardHtml(g.s.room.pick === 'remove' ? c : { ...c, up: true }, { o: { do: 'pick', u: c.uid } })).join('')}</div>`);
const sheets = {
  menu: () => `<h2>How it works</h2><ul><li>Every room is a <b>meeting</b>. Run down their Patience before they run down your Confidence.</li><li>You always see <b>what they do next</b>, top left.</li><li>Red cards hit, blue cards <b>block</b>. Block lasts one turn.</li><li><b>Rattled:</b> takes half again as much from every hit.</li><li><b>Ego:</b> every hit does 1 more for each Ego.</li><li>A card with a <b>gold edge</b> is doing more than usual.</li><li><b>Swipe</b> your cards to flip through them. Tap the front one, or flick it up, to use it.</li><li><b>Your people</b> each help a little. Blame one, and what is coming never lands. They do not come back.</li></ul>${btn(`Sound: ${sound.on ? 'on' : 'off'}`, { do: 'sound' }, 'plain')}${btn('Quit to the start', { do: 'quit' }, 'plain')}`,
  deck: () => `<h2>Your deck</h2><div class="two">${[...g.s.deck].sort((a, b) => a.id.localeCompare(b.id)).map((c) => cardHtml(c)).join('')}</div>`,
  person: () => personRow(sheet.id), chair: () => { const d = THEM.chair; return `${hero('chair')}<h2>${d.name}</h2><p class="joke">${d.joke}</p><p>${d.patience} Patience. ${d.rule}</p>`; },
  them: () => { const m = g.coming; const d = THEM[g.fight.who]; const out = [m.hit && `Hits you for ${m.hit}${m.times > 1 ? `, ${m.times} times` : ''}.`, m.block && `Blocks ${m.block} of what you do next turn.`, m.ego && `Gets ${m.ego} Ego: every hit does that much more.`, m.rattle && `You are Rattled for ${m.rattle} turn${m.rattle > 1 ? 's' : ''}: you take half again as much.`, m.todo && `Puts ${m.todo} Action Item${m.todo > 1 ? 's' : ''} in your deck until the meeting is over.`].filter(Boolean); return `<h2>${m.says}</h2>${out.map((x) => `<p>${x}</p>`).join('')}<p class="joke">${d.joke}</p>${d.rule ? `<p>${d.rule}</p>` : ''}`; },
};

/** Where a card sits in the stack: in front, or peeking out to one side. */
const place = (i) => (i === at ? 'front' : i < at ? 'left' : 'right');
function stack() {
  document.querySelectorAll('.hand .card').forEach((el, i) => { el.classList.remove('front', 'left', 'right'); el.classList.add(place(i)); el.style.zIndex = 20 - Math.abs(i - at); el.style.setProperty('--i', i); });
}
function flip(to) { const n = g.fight.hand.length; const next = Math.max(0, Math.min(n - 1, to)); if (next === at) return; at = next; stack(); sound.play('tap'); }
function render() {
  const old = document.getElementById('pad')?.scrollTop;
  app.innerHTML = (view === 'start' || !g ? screens.start() : screens[g.s.phase]()) + (sheet ? `<div class="shade" data-do="close"><div class="sheet" role="dialog" aria-modal="true"><div class="scroll">${sheets[sheet.k]()}</div><div class="foot">${btn('Close', { do: 'close' })}</div></div></div>` : '');
  if (view === 'game' && g?.fight) stack();
  const pad = document.getElementById('pad'); if (pad) pad.scrollTop = old ?? 190 + (7 - Math.max(0, g.s.row + 1)) * 88 - pad.clientHeight + 90;
}
const wait = (ms) => new Promise((r) => { setTimeout(r, still.matches || params.has('fast') ? Math.min(ms, 40) : ms); });
function float(text, cls, id, i = 0) {
  const a = document.getElementById(id)?.getBoundingClientRect(); if (!a) return; const o = over.getBoundingClientRect(); const el = document.createElement('div'); el.className = `float ${cls}`; el.innerHTML = text; over.append(el);
  el.style.left = `${a.left - o.left + a.width / 2 - el.offsetWidth / 2 + (i % 3 - 1) * 46 * (i ? 1 : 0)}px`; el.style.top = `${a.top - o.top + a.height * 0.45 - 20}px`;
  el.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.2)', opacity: 1, offset: 0.2 }, { transform: 'scale(1)', opacity: 1, offset: 0.6 }, { transform: 'translateY(-46px)', opacity: 0 }], { duration: 850, delay: i * 90, fill: 'backwards', easing: 'ease-out' }).onfinish = () => el.remove();
}
const shake = (id) => { if (!still.matches) document.getElementById(id)?.animate([0, -9, 7, -5, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 300 }); };
/** Does something in a meeting, then shows it. */
async function act(fn) {
  if (busy || !fn()) { render(); return; }
  busy = true; app.setAttribute('aria-busy', 'true'); person = null; save(); const { fx } = g; const ended = g.s.phase !== 'fight';
  try {
    const them = fx.find((x) => x.t === 'them');
    if (them) { if (them.n) { sound.play('hurt'); shake('app'); float(`−${them.n}`, 'bad', 'me'); } else { sound.play('cover'); float(them.dodged ? 'Not you' : 'Blocked', 'blk', 'me'); } await wait(620); }
    if (!ended) render();
    const hits = fx.filter((x) => x.t === 'hit'); hits.forEach((x, i) => float(x.n ? `−${x.n}` : 'Blocked', x.n ? 'hit' : 'blk', 'them', i)); if (hits.length) { shake('them'); sound.play('earn', hits.reduce((a, x) => a + x.n, 0)); } else if (!them) sound.play('card');
    const b = fx.filter((x) => x.t === 'block').reduce((a, x) => a + x.n, 0); if (b) { float(`${icon.block}+${b}`, 'blk', 'me'); if (!hits.length) sound.play('cover'); }
    if (!ended) fx.filter((x) => x.t === 'heal' && x.n).forEach((x) => float(`+${x.n}`, 'good', 'me'));
    if (ended) { const good = g.s.phase === 'reward' || g.s.over?.won; if (good) { try { localStorage.setItem('ceo-climb-learnt', '1'); } catch { /* fine */ } document.querySelector('.theirs i')?.style.setProperty('width', '0'); const t = document.querySelector('.theirs b'); if (t) t.textContent = '0'; } sound.play(good ? 'close' : 'lose'); await wait(260); const el = document.createElement('div'); el.className = 'stamp'; el.textContent = good ? 'Meeting over' : 'Let go'; over.append(el); el.animate([{ transform: 'translate(-50%,0) rotate(-12deg) scale(2.2)', opacity: 0 }, { transform: 'translate(-50%,0) rotate(-6deg)', opacity: 1 }], { duration: 170 }); await wait(950); el.remove(); render(); }
  } finally { busy = false; app.removeAttribute('aria-busy'); }
}
const go = (fn) => { fn(); sheet = null; person = null; save(); sound.play('tap'); render(); };
const show = (k, more = {}) => { sheet = { k, ...more }; render(); };
const DO = {
  new: () => { g = Game.newRun(params.get('seed') || undefined); view = 'game'; go(() => {}); }, continue: () => { g = load(); view = g ? 'game' : 'start'; render(); }, quit: () => { view = 'start'; sheet = null; render(); },
  sheet: (d) => show(d.k), close: () => { sheet = null; render(); }, sound: () => { sound.toggle(); render(); },
  style: (d) => go(() => g.takeStyle(d.id)), goto: (d) => go(() => { at = 0; g.goto(d.c === 'chair' ? 'chair' : +d.c); }), reward: (d) => go(() => g.reward(+d.i < 0 ? null : +d.i)), hire: (d) => go(() => g.hire(d.id || null)), rest: (d) => go(() => g.rest(d.w)), choose: (d) => go(() => g.choose(+d.i)), pick: (d) => go(() => g.pickCard(+d.u)),
  card: (d) => { const u = +d.u; if (person) { person = null; at = +d.i; render(); } else if (+d.i !== at) flip(+d.i); else if (g.whyNot(g.card(u))) shake('me'); else act(() => g.play(u)); },
  person: (d) => { if (!g.fight) { show('person', { id: d.id }); return; } person = person === d.id ? null : d.id; sound.play('tap'); render(); },
  blame: (d) => act(() => g.blame(d.id)), end: () => { at = 0; act(() => g.endTurn()); },
};
app.addEventListener('click', (ev) => {
  if (dragged) { dragged = false; return; }
  const el = ev.target.closest('[data-do]'); if (!el || el.disabled || busy || (el.classList.contains('shade') && ev.target !== el)) return;
  DO[el.dataset.do](el.dataset);
});
// Sliding sideways flips through the stack; dragging a card up plays it.
app.addEventListener('pointerdown', (ev) => {
  const hand = ev.target.closest('.hand'); if (!hand || busy) return; const el = ev.target.closest('.card');
  const x0 = ev.clientX; const y0 = ev.clientY; const from = at; let way = null; let dy = 0;
  const move = (e) => {
    const dx = e.clientX - x0; dy = e.clientY - y0;
    if (!way && Math.max(Math.abs(dx), Math.abs(dy)) > 10) way = Math.abs(dx) > Math.abs(dy) ? 'flip' : el && dy < 0 ? 'up' : null;
    if (way === 'flip') flip(from - (Math.abs(dx) > 24 ? Math.sign(dx) * (1 + Math.floor((Math.abs(dx) - 24) / 70)) : 0));
    if (way === 'up') { el.style.transition = 'none'; el.style.zIndex = 30; el.style.transform = `translate(${dx}px, ${Math.min(0, dy)}px)`; }
  };
  const done = (e) => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', done); removeEventListener('pointercancel', done);
    if (!way) return; dragged = true; setTimeout(() => { dragged = false; }, 50);
    if (way !== 'up') return;
    if (e.type === 'pointerup' && dy < -70 && !el.classList.contains('no')) { at = +el.dataset.i; act(() => g.play(+el.dataset.u)); } else render();
  };
  addEventListener('pointermove', move); addEventListener('pointerup', done); addEventListener('pointercancel', done);
});

// ---------- test links: ?test=style, map, fight&who=whale&hand=review,audit, reward, big, hire, rest, improve, event&id=goat, won, lost. They never touch a saved climb.
if (testing) {
  g = Game.newRun(params.get('seed') || 'test'); view = 'game'; if (params.get('test') !== 'style') g.takeStyle(params.get('style') || 'ego'); const t = params.get('test'); const room = (type, more) => { g.s.row = 2; g.s.phase = type; g.s.room = { type, ...more }; };
  if (params.has('team')) ['gus', 'margot', 'bev'].forEach((id) => g.join(id));
  if (t === 'fight') { g.s.row = 0; g.startFight(params.get('who') || 'copycat'); if (params.has('hand')) { g.fight.hand = params.get('hand').split(',').map((id) => { g.add(id); return g.s.deck.at(-1).uid; }); g.fight.theirRattled = 3; } if (params.has('full')) { g.add('email'); g.add('slides'); g.fight.hand.push(...g.s.deck.slice(-2).map((c) => c.uid)); g.fight.hand = g.fight.hand.slice(-7); g.fight.theirRattled = 2; g.fight.ego = 3; g.fight.block = 12; g.fight.theirBlock = 6; g.fight.rattled = 1; } if (params.has('pick')) at = +params.get('pick'); if (params.has('blame')) person = g.s.people[0]; } else if (t === 'reward' || t === 'big') { g.startFight(t === 'big' ? 'shark' : 'copycat'); g.win(); } else if (t === 'hire') room('hire', { who: ['gus', 'chad'] }); else if (t === 'rest') room('rest'); else if (t === 'improve') room('rest', { pick: 'improve' }); else if (t === 'event') room('event', { id: params.get('id') || 'goat' }); else if (t === 'won' || t === 'lost') { g.s.blamed = ['kevin', 'goat']; g.startFight('chair'); g.end(t === 'won'); }
  if (params.has('sheet')) sheet = { k: params.get('sheet'), id: 'kevin' };
}
render();
