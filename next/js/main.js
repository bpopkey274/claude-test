// The screens. Draws whatever state the rules are in, and turns taps into calls on the game. Decides nothing itself.
import { Game, RULES, SAVE_VERSION } from './engine.js';
import { PEOPLE, PRODUCTS, PERKS, STYLES, cardText, cardTag } from './cards.js';
import { DIRECTORS, BOARD, ROOMS, LINES } from './rooms.js';
import { pic, face, wall, ceo, cardPic, icon } from './art.js';
import * as sound from './sound.js';

const app = document.getElementById('app'); const over = document.getElementById('over');
const params = new URLSearchParams(location.search); const testing = params.has('test');
const KEY = 'ceo-year-one-save'; const still = matchMedia('(prefers-reduced-motion: reduce)');
let g = null; let sheet = null; let picked = null; let ot = false; let busy = false; let view = 'start';

// ---------------------------------------------------------------- saving. Test links never touch the saved year.
const save = () => { if (testing || !g) return; try { localStorage.setItem(KEY, JSON.stringify(g.s)); } catch { /* private mode: play on without */ } };
const load = () => { if (testing) return null; try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === SAVE_VERSION && s.phase !== 'over' ? new Game(s) : null; } catch { return null; } };

// ---------------------------------------------------------------- bits
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const attrs = (o) => Object.entries(o).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
const btn = (label, o, cls = '', off = false) => `<button class="btn ${cls}"${attrs(o)}${off ? ' disabled' : ''}>${label}</button>`;
const money = (n) => `$${n}M`;
const top = () => `<header class="top"><button class="conf" data-do="how" aria-label="Confidence ${g.s.confidence} of ${g.s.max}"><span class="label">Confidence</span><span class="bar"><i id="confbar" style="width:${(100 * g.s.confidence) / g.s.max}%"></i></span><b id="confnum">${g.s.confidence}</b></button><span class="label cash"><b>$${g.s.cash}</b></span><button class="ic" data-do="company" aria-label="Your company">${icon.deck}</button><button class="ic" data-do="menu" aria-label="Menu">${icon.menu}</button></header>`;
/** What a card is worth right now, for the small numbers: with everything it has learned. */
const numbers = (c, st, inFight = false) => {
  const earn = inFight ? (st.gamble ? 0 : g.worth(c)) : st.earn + (c.plus || 0) - (c.unhappy ? RULES.unhappy : 0);
  return [earn ? `<span class="earn">${money(earn)}</span>` : '', st.cover ? `<span class="cover">${icon.cover}${st.cover}</span>` : '', st.hype ? `<span class="hype">${icon.hype}${st.hype}</span>` : ''].join('');
};
/** A card to read: in rewards, at the vendor, in your company. `c` may be an id nobody has hired yet. */
function cardRow(c, { o = null, price = null, off = false, sold = false, extra = '', promo } = {}) {
  const card = typeof c === 'string' ? { id: c, kind: PEOPLE[c] ? 'person' : 'action', plus: 0, promo: null } : c;
  const st = g.stat(card, promo === undefined ? card.promo : promo); const text = cardText({ ...st, hype: 0 });
  const tag = o ? 'button' : 'div';
  return `<${tag} class="row${o ? ' pickable' : ''}${sold ? ' sold' : ''}"${o ? attrs(o) : ''}${off ? ' disabled' : ''}><span class="pic"><b class="hours">${st.cost}</b>${cardPic(card)}</span><span class="say" style="display:block">${price !== null ? `<span class="price">$${price}</span>` : ''}<h3>${st.name}</h3>${st.title ? `<div class="sub">${st.title}</div>` : ''}<div class="nums">${numbers(card, { ...st })}</div>${text ? `<div class="does">${text}</div>` : ''}${extra || `<div class="joke">${st.joke}</div>`}</span></${tag}>`;
}
const thing = (picture, name, sub, does, joke, { o = null, price = null, off = false, sold = false } = {}) => `<${o ? 'button' : 'div'} class="row${o ? ' pickable' : ''}${sold ? ' sold' : ''}"${o ? attrs(o) : ''}${off ? ' disabled' : ''}><span class="pic">${picture}</span><span class="say" style="display:block">${price !== null ? `<span class="price">$${price}</span>` : ''}<h3>${name}</h3>${sub ? `<div class="sub">${sub}</div>` : ''}<div class="does">${does}</div><div class="joke">${joke}</div></span></${o ? 'button' : 'div'}>`;
const perkRow = (id, opt) => { const p = PERKS[id]; return thing(pic(`perk:${id}`), p.name, p.style ? STYLES[p.style] : '', p.text, p.joke, opt); };
const productRow = (id, opt) => { const p = PRODUCTS[id]; return thing(pic(`product:${id}`), p.name, 'Product', `${p.rule}.`, p.joke, opt); };
const hero = (c) => `<div class="hero face" style="background:${wall(c.id)}">${face(c.id, c)}</div>`;
const page = (body, foot = '', bar = true) => `<div class="page${bar ? '' : ' nobar'}">${bar ? top() : ''}<div class="scroll">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}</div>`;

// ---------------------------------------------------------------- screens
const screens = {
  start() {
    const saved = load();
    return `<div class="start"><div class="poster">${ceo()}</div><div class="words"><h1>CEO Simulator</h1><p>You are the Pivot King. You have one year, ten cards and a Board that can see you.</p></div><div class="foot">${saved ? btn('Back to work', { do: 'continue' }) : ''}${btn(saved ? 'Start over' : 'Start the year', { do: 'new' }, saved ? 'plain' : '')}${btn('How it works', { do: 'how' }, 'plain')}</div></div>`;
  },
  offer: () => page(`<h1>You're hired</h1><p>The offer letter has one line left blank. Pick a Perk. It changes the rules, all year.</p>${g.s.offer.map((id, i) => perkRow(id, { o: { do: 'offer', i } })).join('')}`, '', false),
  map: mapScreen,
  fight: fightScreen,
  reward() {
    const r = g.s.room; const line = (r.hit ? LINES.hit : LINES.missed)[(g.s.row + g.s.stats.closed) % (r.hit ? LINES.hit : LINES.missed).length]; const who = ROOMS[r.kind].name;
    if (!r.hit) return page(`<div class="hero">${pic(`curveball:${r.who}`)}</div><h1>Goal missed</h1><p>You made ${money(r.profit)} of ${money(r.goal)}. That cost you <b class="bad">${r.short} Confidence</b>, one for every million.</p><p class="joke">${line}</p>`, btn('Move on', { do: 'reward', i: -1 }));
    return page(`<h1>${who} closed in month ${r.month}</h1><p>${money(r.profit)} made, <b>$${r.pay}</b> into petty cash. ${line}</p><h2 style="font-size:22px">${r.cards ? 'Add one card' : 'Pick a Perk'}</h2>${r.cards ? r.cards.map((id, i) => cardRow(id, { o: { do: 'reward', i } })).join('') : r.perks.map((id, i) => perkRow(id, { o: { do: 'reward', i } })).join('')}`, btn('Take nothing', { do: 'reward', i: -1 }, 'plain'));
  },
  hire: () => page(`<h1>Hire somebody</h1><p>Three people have sent in a résumé. One of them spelled your name right.</p>${g.s.room.who.map((id, i) => cardRow(id, { o: { do: 'hire', i } })).join('')}`, btn('Hire nobody', { do: 'hire', i: -1 }, 'plain')),
  vendor() {
    const r = g.s.room; const { cash } = g.s; const can = (x) => ({ price: x.price, off: cash < x.price, sold: !!x.sold });
    if (r.placing) return page(`<h1>No room on the table</h1><p>Three products is the limit. One of them has to go.</p>${productRow(r.placing)}<h2 style="font-size:22px">Replace</h2>${g.s.products.map((p, i) => productRow(p.id, { o: { do: 'place', i } })).join('')}`, btn('Leave it in the van', { do: 'place', i: -1 }, 'plain'));
    const junk = g.s.deck.filter((c) => c.kind !== 'person');
    return page(`<div class="hero" style="height:130px">${pic(ROOMS.vendor.pic)}</div><h1>The vendor</h1><p>You have <b>$${cash}</b> of petty cash. He takes it in cash, and petty.</p>${r.perk?.id ? perkRow(r.perk.id, { o: { do: 'buy', what: 'perk' }, ...can(r.perk) }) : ''}${r.product ? productRow(r.product.id, { o: { do: 'buy', what: 'product' }, ...can(r.product) }) : ''}${r.cards.map((c, i) => cardRow(c.id, { o: { do: 'buy', what: 'card', i }, ...can(c) })).join('')}<button class="choice" data-do="shredder"${cash < g.shredPrice || !junk.length ? ' disabled' : ''}><b>Use his shredder: $${g.shredPrice}</b>An Action or a Skeleton leaves your deck, for good.</button>`, btn('Leave', { do: 'leave' }));
  },
  offsite: () => { if (g.s.room.promoting) return promoteScreen(); const can = g.people.some((c) => c.promo === null); return page(`<div class="hero">${pic(ROOMS.offsite.pic)}</div><h1>Team offsite</h1><p>${ROOMS.offsite.text} You have time for one thing.</p><button class="choice" data-do="offsite" data-what="rest"><b>Rest</b>+${RULES.rest} Confidence.</button><button class="choice" data-do="promoting"${can ? '' : ' disabled'}><b>Promote somebody</b>A new title, and a better card.</button><button class="choice" data-do="offsite" data-what="truce"><b>Apologise to everyone</b>Nobody is Unhappy or burned out anymore. +5 Confidence.</button>`); },
  event: eventScreen, word: eventScreen,
  over() {
    const { won, why } = g.s.over; const st = g.s.stats; const left = g.people;
    return page(`<div class="hero" style="height:210px;background:#9a7be0">${ceo()}</div><h1>${won ? 'You kept the job' : 'You have been let go'}</h1><p>${won ? LINES.won : LINES.lost[why]}</p><div class="choice"><b>Your year</b>${st.closed} closed, ${st.missed} missed. Best single play: ${money(st.best)}. ${st.burned} burned out, ${st.fired} fired, ${st.quit} quit.</div>${left.length ? `<div class="choice"><b>Still here</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${left.map((c) => `<span style="width:46px;height:46px;border-radius:6px;overflow:hidden">${face(c.id, c)}</span>`).join('')}</div></div>` : ''}`, btn(won ? 'Do it again' : 'Update your résumé', { do: 'new' }), false);
  },
};
function promoteScreen() {
  const c = g.card(g.s.room.promoting);
  return page(`<h1>Promote ${g.def(c).name}</h1><p>Same desk, longer signature. Pick what they turn into.</p>${[0, 1].map((i) => cardRow(c, { promo: i, o: { do: 'promote', i }, extra: ' ' })).join('')}<h2 style="font-size:22px">What they are now</h2>${cardRow(c)}`);
}
function eventScreen() {
  const r = g.s.room; if (r.promoting) return promoteScreen();
  if (r.product) return page(`<h1>It has a name now</h1><p>Three products is the limit. One of them has to go.</p>${productRow(r.product)}<h2 style="font-size:22px">Replace</h2>${g.s.products.map((p, i) => productRow(p.id, { o: { do: 'placeProduct', i } })).join('')}`, btn('Send it back', { do: 'placeProduct', i: -1 }, 'plain'));
  if (r.done) return page(r.got.perk ? `<h1>You have a new Perk</h1>${perkRow(r.got.perk)}` : r.got.product ? `<h1>You have a new product</h1>${productRow(r.got.product)}` : `<h1>One duck has gone</h1><p>It took this with it.</p>${cardRow(r.got.lost)}`, btn('Move on', { do: 'leave' }));
  const e = g.eventNow;
  return page(`${e.pic ? `<div class="hero">${pic(e.pic)}</div>` : hero(e.card)}<h1>${e.title}</h1><p>${e.text}</p>${e.choices.map((c, i) => `<button class="choice" data-do="choose" data-i="${i}"${c.why ? ' disabled' : ''}><b>${c.label}</b>${c.desc}${c.why ? ` <span class="bad">${c.why}.</span>` : ''}</button>`).join('')}`);
}

// ---------- the map
const X = [23, 54, 85]; const ROWH = 86; const HEADH = 196;
function mapScreen() {
  const { map, row, col, path } = g.s; const h = HEADH + map.length * ROWH + 8; const y = (r) => HEADH + (map.length - 1 - r) * ROWH; const choices = g.choices;
  const reach = map.map(() => new Set()); if (choices[0] !== 'board') { choices.forEach((c) => reach[row + 1].add(c)); for (let r = row + 1; r < map.length - 1; r++) reach[r].forEach((c) => map[r][c].to.forEach((t) => reach[r + 1].add(t))); }
  const wob = (r, c) => ((r * 7 + c * 13) % 5) - 2;
  const link = (x1, y1, x2, y2, on, k) => `<path d="M${x1} ${y1}Q${(x1 + x2) / 2 + k} ${(y1 + y2) / 2} ${x2} ${y2}" fill="none" stroke="${on ? '#dd3b25' : '#1d1a2b'}" stroke-width="${on ? 5 : 2}" stroke-linecap="round" vector-effect="non-scaling-stroke"${on ? '' : ' stroke-dasharray="1 7" opacity=".75"'}/>`;
  const lines = map.flatMap((nodes, r) => nodes.flatMap((n, c) => (r < map.length - 1 ? n.to.map((t) => link(X[c], y(r) - 4, X[t], y(r + 1) + 4, path[r] === c && path[r + 1] === t, wob(r, c))) : [link(X[c], y(r) - 4, X[c], 128, false, 0)]))).join('');
  const nodes = map.flatMap((ns, r) => ns.map((n, c) => {
    const type = g.nodeType(n); const go = r === row + 1 && choices.includes(c); const past = path[r] === c; const who = type === 'word' ? g.card(n.who) : null;
    return `<button class="node ${type}${go ? ' go' : past ? ' past' : reach[r].has(c) ? '' : ' off'}" style="left:${X[c]}%;top:${y(r)}px" data-do="look" data-r="${r}" data-c="${c}"><i>${who ? face(who.id, who) : icon[type]}</i><span>${who ? PEOPLE[who.id].name : ROOMS[type].name}</span></button>`;
  })).join('');
  const notes = `<span class="pen" style="left:33px;top:${y(0) + 52}px">me, day one</span><span class="pen" style="right:14px;top:140px;transform:rotate(-3deg)">wear the good headset</span>`;
  const foot = choices[0] === 'board' ? btn('Walk into the boardroom', { do: 'goto', c: 'board' }) : '';
  return `<div class="page">${top()}<div class="pad" id="pad"><div class="sheet" style="height:${h}px"><svg class="paths" viewBox="0 0 100 ${h}" preserveAspectRatio="none">${lines}</svg><button class="board" data-do="board"><b>Board Meeting<small>Win over 2 of 3</small></b><span class="who">${g.s.directors.map((id) => `<span>${pic(`director:${id}`)}<span style="display:block">${DIRECTORS[id].name}<br>${g.patience(id)}</span></span>`).join('')}</span></button>${nodes}${notes}</div></div>${foot ? `<div class="foot">${foot}</div>` : ''}</div>`;
}

// ---------- a Deal, a Crisis, the Board
const first = () => g.s.row === 0 && g.s.stats.closed === 0;
function fightScreen() {
  const f = g.fight; const board = f.type === 'board'; const d = board ? null : g.client(); const ball = g.curveball; const through = Math.max(0, ball.hit - f.cover);
  const c = picked && f.hand.includes(picked) ? g.card(picked) : (picked = null); const st = c && g.stat(c); const why = c && g.whyNot(c); const aims = c && !why && g.aims(c); const over2 = ot || (f.crunch && c?.kind === 'person');
  const spot = (x, i) => {
    const live = aims && x.left !== 0; const n = live && !st.gamble ? g.worth(c, x, over2 && c.kind === 'person') : 0; const cov = live ? g.coverOf(c, x, over2 && c.kind === 'person') : 0;
    const gain = live ? `<span class="gain">${st.gamble ? '?' : `${board ? '−' : '+'}${n}`}</span>${cov ? `<span class="shield">${icon.cover}${cov}</span>` : ''}` : '';
    if (board) { const dd = DIRECTORS[x.id]; return `<button class="spot dir${live ? ' aim' : ''}${x.left ? '' : ' done'}" data-do="spot" data-i="${i}" id="spot${i}"><span class="pic" style="display:block">${pic(`director:${x.id}`)}</span>${gain}<span class="t"><b>${dd.name}</b>${x.left ? (dd.ear ? dd.rule.split('.')[0] : 'Listening') : 'Won over'}</span><span class="left"><i style="width:${x.left ? (100 * x.left) / x.of : 100}%"></i><b>${x.left ? `${x.left} left` : 'Yes'}</b></span></button>`; }
    const p = PRODUCTS[x.id];
    return `<button class="spot${live ? ' aim' : ''}" data-do="spot" data-i="${i}" id="spot${i}"><span class="pic" style="display:block">${pic(`product:${x.id}`)}</span>${gain}<span class="t"><b>${p.name}</b>${p.rule}</span></button>`;
  };
  let info;
  if (c) {
    const text = cardText(st); const quit = c.unhappy && !f.crunch; const name = g.def(c).name;
    info = `<div><b>${name}</b>${st.title ? ` · ${st.title}` : ''}<br>${why ? `<span class="bad">${why}.</span> ` : ''}${st.kind === 'action' && st.earn ? `Earns ${money(g.worth(c))}. ` : ''}${st.kind === 'action' && st.cover ? `+${st.cover} Cover. ` : ''}${over2 && c.kind === 'person' && !why ? '' : text || `<span class="joke">${st.joke}</span>`} ${why ? '' : over2 && c.kind === 'person' ? `<span class="bad">${f.crunch ? 'Overtime, and nobody burns out.' : quit ? `${name} will quit.` : st.lifer ? 'Back after this room.' : `${name} burns out, misses the next one and comes back ${g.has('nappods') ? 'better' : 'Unhappy'}.`}</span>` : aims ? `<b class="joke" style="font:600 17px/1.1 var(--body)">Tap ${board ? 'a director' : 'a product'}.</b>` : ''}</div>`
      + (why ? '' : c.kind === 'person' ? (f.crunch ? '' : `<button class="ot${ot ? ' on' : ''}" data-do="ot"><b>Overtime ×${g.has('burning') ? 3 : 2}</b>${quit ? 'Then they quit' : st.lifer ? 'Out for the room' : 'Then they burn out'}</button>`) : aims ? '' : btn('Play', { do: 'play' }, 'act'));
  } else if (first() && f.month === 1 && !f.played) info = `<div><b>Make ${money(f.goal)} in three months.</b><br>Tap somebody in your hand, then the product they should work on. The number in the corner is what it costs in Hours.</div>`;
  else if (first() && f.month === 1 && f.played && through) info = `<div><b>That red number is coming for your Confidence.</b><br>Cover blocks it: look for the blue shield. Cover all of it and nothing happens.</div>`;
  else if (first() && f.hours === 0) info = '<div><b>Out of Hours.</b><br>End the month. Whatever you did not cover lands, then you draw five new cards.</div>';
  else info = `<div>${f.hours ? (board ? 'Talk two of them down to zero.' : `${money(Math.max(0, f.goal - f.profit))} to go. ${f.month === f.months ? 'This is the last month: every million short costs 1 Confidence.' : `<span class="joke">${d.joke}</span>`}`) : 'Out of Hours.'}</div>`;
  const cards = f.hand.map((u) => { const x = g.card(u); const s = g.stat(x); return `<button class="card ${x.kind}${u === picked ? ' on' : ''}${g.whyNot(x) ? ' no' : ''}" data-do="card" data-u="${u}" id="c${u}" aria-label="${esc(s.name)}, ${s.cost} Hours. ${esc(cardText(s))}"><b class="hours">${s.cost}</b><span class="pic" style="display:block">${cardPic(x)}</span><span class="n">${s.name}</span><span class="v">${numbers(x, s, true)}</span><span class="g">${x.unhappy ? '<span class="bad">Unhappy</span>' : cardTag(s)}</span></button>`; }).join('');
  const pct = board ? 0 : Math.min(100, (100 * f.profit) / f.goal);
  return `<div class="fight">${top()}<div class="client" id="client"><span class="face">${pic(board ? 'action:pa_dinner' : `curveball:${f.who}`)}</span><b class="name">${board ? 'The Board Meeting' : d.name}</b><button class="ball" data-do="ball" id="ball"><span class="hit${through ? '' : ' none'}">${f.cover && ball.hit ? `<s>−${ball.hit}</s>` : ''}${through ? `−${through}` : ball.hit ? 'Covered' : '0'}</span><span>${ball.name}${ball.notes.length ? `<em>${ball.notes.map((n, i) => (i ? n : n[0].toUpperCase() + n.slice(1))).join(', ')}</em>` : ''}</span></button></div>
    <div class="goal" id="goal">${board ? `<span><b>Win over 2 of 3</b><b class="mid">Item ${f.month} of ${f.months}</b><b>${f.directors.filter((x) => !x.left).length} so far</b></span>` : `<i id="goalbar" style="width:${pct}%"></i><span><b>${money(f.profit)}</b><b class="mid">Month ${f.month} of ${f.months}</b><b>Goal ${money(f.goal)}</b></span>`}</div>
    <div class="spots">${g.slots.map(spot).join('')}${!board && g.slots.length < RULES.maxProducts ? '<div class="spot empty">Room for one more</div>' : ''}</div>
    <div class="info">${info}</div><div class="hand${f.hand.length > 6 ? ' many' : ''}">${cards}</div>
    <div class="desk"><span class="meter" aria-label="${f.hours} Hours left">${icon.hour}${f.hours}${f.hype ? `<span class="hy">${icon.hype}${f.hype}</span>` : ''}</span>${btn(`Pivot!${f.pivots > 1 ? ` ×${f.pivots}` : ''}<small></small>`, { do: 'pivot' }, 'plain', !f.pivots || !f.hand.length)}${btn(`<span>End ${board ? 'item' : 'month'}<small>${through || g.inHand('skeleton').length ? `Lose ${through + (g.has('skeletoncrew') ? 0 : g.inHand('skeleton').length * RULES.skeleton)} Confidence` : 'Nothing gets through'}</small></span>`, { do: 'end' }, f.hours && f.hand.some((u) => !g.whyNot(g.card(u))) ? '' : 'hot')}</div></div>`;
}

// ---------------------------------------------------------------- sheets
const sheets = {
  how: () => `<h2>How it works</h2><div class="how"><ul><li><b>Pick a route</b> up the legal pad. The Board is at the top, and you can see who's coming.</li><li><b>A Deal</b> is a goal and three months to reach it. Each month you draw 5 cards and spend 3 Hours. Reach the goal and you walk out on the spot.</li><li><b>People work on products.</b> Each product has its own rule for who earns extra there.</li><li><b>Overtime</b> doubles what somebody does. Then they burn out, miss the next Deal and come back Unhappy. Work an Unhappy person Overtime and they quit. An offsite, a promotion or a raise cheers people up.</li><li><b>The Curveball</b> lands at the end of the month and costs Confidence. Cover blocks it. Cover all of it and none of it happens.</li><li><b>Hype</b> makes everyone earn $1M more each. It fades by 1 a month.</li><li><b>Pivot!</b> throws your hand away for a new one, and gives 1 Hype. Once a room.</li><li><b>Skeletons</b> come from cutting corners. In your hand at the end of a month: −3 Confidence.</li><li><b>Fire people</b> between rooms, from your company (the cards at the top). Their friend will mind.</li><li><b>Confidence</b> is the Board's, in you. At 0 you're out.</li></ul></div>`,
  menu: () => `<h2>Menu</h2>${btn('How it works', { do: 'how' }, 'plain')}${btn(`Sound: ${sound.on ? 'on' : 'off'}`, { do: 'sound' }, 'plain')}${btn('Quit to the start', { do: 'quit' }, 'plain')}<p class="joke">Year ${esc(g.s.seed)}. Your year is saved after every tap.</p>`,
  company() {
    const kinds = { person: 0, action: 1, skeleton: 2 }; const list = [...g.s.deck].sort((a, b) => kinds[a.kind] - kinds[b.kind] || a.id.localeCompare(b.id));
    const seen = {}; list.forEach((c) => { if (c.kind !== 'person') seen[c.id] = (seen[c.id] || 0) + 1; });
    const shown = list.filter((c, i) => c.kind === 'person' || list.findIndex((x) => x.id === c.id) === i);
    const state = (c) => { const f = g.fight; const b = c.away ? 'Burned out, misses this room' : c.burned ? (f ? 'On Overtime, misses the next one' : 'Burned out, misses the next Deal') : ''; return `${b ? `<span class="badge red">${b}</span> ` : ''}${c.unhappy ? `<span class="badge red">Unhappy: earns $${RULES.unhappy}M less</span> ` : ''}${seen[c.id] > 1 ? `<span class="badge">×${seen[c.id]}</span>` : ''}`; };
    return `<h2>Your company</h2><p>${g.s.deck.length} cards${g.fight ? `. ${g.fight.draw.length} left to draw, ${g.fight.discard.length} played or thrown away.` : '. Tap somebody to let them go.'}</p>${g.s.perks.map((id) => perkRow(id)).join('')}${shown.map((c) => cardRow(c, { o: c.kind === 'person' && g.s.phase === 'map' ? { do: 'person', u: c.uid } : null, extra: state(c).trim() || ' ' })).join('')}<h2 style="font-size:22px">On the table</h2>${g.s.products.map((p) => productRow(p.id)).join('')}`;
  },
  person() { const c = g.card(sheet.u); const why = g.whyNotFire(c); const f = g.friendOf(c); const n = g.def(c).name; const pay = g.severance; return `${cardRow(c)}<p>${f ? `${g.def(f).name} is a friend. If ${n} goes, ${g.def(f).name} will be Unhappy.` : `Nobody will say anything if ${n} goes.`}${g.s.directors.includes('vander') ? ' Mrs. Vanderpool will hear about it too.' : ''}</p>${btn(`<span>Let ${n} go<small>${why || (pay < 0 ? `Pays you $${-pay}` : `$${pay} severance`)}</small></span>`, { do: 'fire', u: c.uid }, '', !!why)}`; },
  look() {
    const n = g.s.map[sheet.r][sheet.c]; const type = g.nodeType(n); const R = ROOMS[type]; const go = sheet.r === g.s.row + 1 && g.choices.includes(sheet.c); const d = n.who && (type === 'deal' || type === 'crisis') ? g.client({ type, who: n.who }) : null; const who = type === 'word' ? g.card(n.who) : null;
    const goal = d && Math.round(d.goal * RULES.goal[sheet.r]); const hits = d && d.moves.map((m) => Math.round(m.hit * RULES.hit[sheet.r])).join(', ');
    return `${who ? hero(who) : `<div class="hero" style="height:150px">${pic(d ? `curveball:${n.who}` : R.pic)}</div>`}<h2>${d ? `${R.name}: ${d.name}` : who ? `${PEOPLE[who.id].name} wants a word` : R.name}</h2>${d ? `<p class="joke">${d.joke}</p><p><b>Goal ${money(goal)}</b> in 3 months. Hits for ${hits}${d.moves.some((m) => m.perSkeleton) ? ', more for every Skeleton' : ''}${d.moves.some((m) => m.perPerson) ? ', more for everyone who works' : ''}.</p>` : `<p>${R.text}</p>`}<p><b>You get:</b> ${R.gives}.</p>${go ? btn('Go in', { do: 'goto', c: sheet.c }) : `<p class="joke">${sheet.r <= g.s.row ? 'That was a while ago.' : 'You can’t get there from here yet.'}</p>`}`;
  },
  board: () => `<h2>Who's on the Board</h2><p>${BOARD.months} items on the agenda to talk two of them down to zero. No products in the boardroom: your people talk to a director instead.</p>${g.s.directors.map((id) => { const d = DIRECTORS[id]; return thing(pic(`director:${id}`), `${d.name}: ${g.patience(id)}`, d.more ? `Starts at ${BOARD.patience}` : '', `${d.rule}.`, d.joke); }).join('')}`,
  ball() { const b = g.curveball; const f = g.fight; return `<h2>${b.name}</h2><p>At the end of this month: <b class="bad">−${b.hit} Confidence</b>${b.notes.length ? `, and: ${b.notes.join(', ')}` : ''}.</p><p>You have <b class="cover">${f.cover} Cover</b>. Cover all of it and none of it happens. Reach the goal first and it never arrives.</p>`; },
  spot() { const x = g.slots[sheet.i]; if (g.fight.type !== 'board') return productRow(x.id); const d = DIRECTORS[x.id]; return thing(pic(`director:${x.id}`), d.name, '', `${d.rule}.`, d.joke); },
  promoting: () => `<h2>Who gets a promotion?</h2>${g.people.filter((c) => c.promo === null).map((c) => cardRow(c, { o: { do: 'offsite', what: 'promote', u: c.uid }, extra: ' ' })).join('')}`,
  shredder: () => { const seen = new Set(); return `<h2>What goes in?</h2>${g.s.deck.filter((c) => c.kind !== 'person' && !seen.has(c.id) && seen.add(c.id)).map((c) => cardRow(c, { o: { do: 'shred', u: c.uid }, extra: ' ' })).join('')}`; },
};

// ---------------------------------------------------------------- drawing
function render() {
  const old = document.getElementById('pad')?.scrollTop;
  app.innerHTML = (view === 'start' || !g ? screens.start() : (screens[g.s.phase] || screens.event)()) + (sheet ? `<div class="shade" data-do="close"><div class="sheetup" role="dialog" aria-modal="true"><div class="scroll">${sheets[sheet.kind]()}</div><div class="foot">${btn('Close', { do: 'close' }, 'plain')}</div></div></div>` : '');
  const pad = document.getElementById('pad');
  if (pad && old === undefined && g.s.row < 0 && !g.s.toured) { // the first look: who's at the top, then where you start
    g.s.toured = true; save(); pad.scrollTop = 0; if (!still.matches) setTimeout(() => document.getElementById('pad')?.scrollTo({ top: 9999, behavior: 'smooth' }), 900); else pad.scrollTop = 9999;
  } else if (pad) { const at = HEADH + (7 - (g.s.row + 1)) * ROWH - pad.clientHeight + 190; pad.scrollTop = old ?? Math.max(0, at); }
}
const wait = (ms) => new Promise((r) => { setTimeout(r, still.matches || params.has('fast') ? Math.min(ms, 60) : ms); });
const box = (id) => { const el = document.getElementById(id); if (!el) return null; const a = el.getBoundingClientRect(); const o = over.getBoundingClientRect(); return { x: a.left - o.left + a.width / 2, y: a.top - o.top + a.height / 2, el }; };
function put(html) { const d = document.createElement('div'); d.innerHTML = html; const el = d.firstElementChild; over.append(el); return el; }
function fly(text, cls, from, to) {
  if (!from) return; const el = put(`<div class="fly ${cls}">${text}</div>`); const w = el.offsetWidth / 2; const at = (p, k) => `translate(${Math.max(4, Math.min(over.clientWidth - 2 * w - 4, p.x - w))}px, ${p.y - 20}px) scale(${k})`;
  const end = to || { x: from.x, y: from.y - 44 };
  el.animate([{ transform: at(from, 0.4), opacity: 0 }, { transform: at(from, 1.15), opacity: 1, offset: 0.2 }, { transform: at(from, 1), opacity: 1, offset: 0.55 }, { transform: at(end, 0.6), opacity: 0 }], { duration: still.matches ? 500 : 850, easing: 'ease-out' }).onfinish = () => el.remove();
}
/** A sentence somebody should get to read. */
function say(text) { const el = put(`<div class="said">${text}</div>`); el.animate([{ transform: 'translateY(-110%)' }, { transform: 'none' }], { duration: still.matches ? 1 : 180, easing: 'ease-out' }); setTimeout(() => el.remove(), 2600); }
const shake = (el) => { if (!still.matches) el?.animate([0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 320 }); };
const grow = (el, from, to) => el?.animate([{ width: from }, { width: to }], { duration: 380, easing: 'ease-out' });

/** Does something in a fight and shows what happened, before the screen moves on. */
async function act(fn, { spot = null, card = null } = {}) {
  const f0 = g.fight; const was = { profit: f0.profit, goal: f0.goal, conf: g.s.confidence, type: f0.type }; const from = card ? box(`c${card}`) : null; const at = spot !== null ? box(`spot${spot}`) : null; const goal = box('goal'); const ball = box('ball');
  if (!fn()) return;
  busy = true; app.setAttribute('aria-busy', 'true'); picked = null; ot = false; save();
  const fx = g.fx; const ended = g.s.phase !== 'fight'; const curve = fx.find((x) => x.t === 'curveball');
  try {
    if (curve) {
      const total = curve.through + curve.bones; sound.play(total ? 'hurt' : 'cover');
      const el = put(`<div class="banner${total ? '' : ' ok'}"><h2>${curve.name}</h2><b>${total ? `−${total} Confidence` : curve.hit ? 'Covered' : 'Nothing happens'}</b>${curve.bones ? `${curve.bones} of that is Skeletons` : ''}</div>`);
      el.animate([{ transform: 'translateX(-100%)' }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      if (total) shake(app);
      await wait(1050); el.remove();
    }
    const earns = fx.filter((x) => x.t === 'earn'); const sumEarned = earns.reduce((a, x) => a + x.n, 0);
    if (!ended) render();
    earns.forEach((x) => fly(`${was.type === 'board' ? '−' : '+'}${was.type === 'board' ? x.n : money(x.n)}`, '', x.i !== null && x.i !== undefined ? box(`spot${x.i}`) || at : from || goal, was.type === 'board' ? null : goal));
    if (sumEarned) sound.play('earn', sumEarned); else if (!curve) sound.play('card');
    fx.filter((x) => x.t === 'cover').forEach((x) => { fly(`+${x.n} Cover`, 'cover', from || at, ball); sound.play('cover'); });
    fx.filter((x) => x.t === 'heal' && x.n > 0).forEach((x) => fly(`+${x.n} Confidence`, 'dark', from || goal));
    fx.filter((x) => x.t === 'say').forEach((x) => say(x.text));
    if (fx.some((x) => x.t === 'skeleton')) fly('+1 Skeleton', 'bad', from || ball);
    if (sumEarned && was.goal) { const bar = document.getElementById('goalbar'); const pct = (n) => `${Math.min(100, (100 * n) / was.goal)}%`; grow(bar, pct(was.profit), pct(ended ? was.goal : g.fight.profit)); if (ended && bar) { bar.style.width = pct(was.profit + sumEarned); document.querySelector('#goal b').textContent = money(was.profit + sumEarned); } }
    if (ended) {
      const good = g.s.phase === 'reward' ? g.s.room.hit : g.s.over?.won; await wait(sumEarned ? 520 : 100);
      const el = put(`<div class="stamp">${good ? (was.type === 'board' ? 'Renewed' : 'Closed') : was.type === 'board' ? 'Adjourned' : g.s.phase === 'over' ? 'Fired' : 'Missed'}</div>`); el.style.transform = 'translate(-50%, 0) rotate(-7deg)';
      el.animate([{ transform: 'translate(-50%, 0) rotate(-14deg) scale(2.4)', opacity: 0 }, { transform: 'translate(-50%, 0) rotate(-7deg) scale(1)', opacity: 1 }], { duration: 180, easing: 'ease-in' });
      sound.play(good ? 'close' : 'lose'); await wait(1150); el.remove(); render();
    }
  } finally { busy = false; app.removeAttribute('aria-busy'); }
}
const start = (seed) => { g = Game.newRun(seed); view = 'game'; sheet = null; save(); };
const did = () => { save(); sound.play('tap'); if (g.s.phase === 'over') sound.play('lose'); };

const DO = {
  new: () => { start(params.get('seed') || undefined); },
  continue: () => { g = load(); view = g ? 'game' : 'start'; },
  quit: () => { view = 'start'; sheet = null; },
  how: () => { sheet = { kind: 'how' }; }, menu: () => { sheet = { kind: 'menu' }; }, company: () => { sheet = { kind: 'company' }; }, board: () => { sheet = { kind: 'board' }; }, ball: () => { sheet = { kind: 'ball' }; }, promoting: () => { sheet = { kind: 'promoting' }; }, shredder: () => { sheet = { kind: 'shredder' }; },
  person: (d) => { sheet = { kind: 'person', u: +d.u }; }, look: (d) => { sheet = { kind: 'look', r: +d.r, c: +d.c }; },
  close: () => { sheet = null; }, sound: () => { sound.toggle(); },
  offer: (d) => { g.takeOffer(+d.i); did(); },
  goto: (d) => { sheet = null; picked = null; g.goto(d.c === 'board' ? 'board' : +d.c); did(); const n = g.s.snubbed; g.s.snubbed = null; if (n) say(`${n} saw you walk past. ${n} is Unhappy.`); },
  fire: (d) => { const n = g.def(g.card(+d.u)).name; if (g.fire(+d.u)) { sheet = null; did(); say(`${n} has left the building. ${n} still has a key.`); } },
  reward: (d) => { g.reward(+d.i < 0 ? null : +d.i); did(); }, hire: (d) => { g.hire(+d.i < 0 ? null : +d.i); did(); },
  buy: (d) => { g.buy(d.what, +(d.i || 0)); did(); }, place: (d) => { g.place(+d.i); did(); }, placeProduct: (d) => { g.placeProduct(+d.i); did(); }, leave: () => { g.leave(); did(); },
  shred: (d) => { g.shred(+d.u); sheet = null; did(); }, offsite: (d) => { sheet = null; g.offsite(d.what, +d.u); did(); }, promote: (d) => { g.promote(+d.i); did(); }, choose: (d) => { g.choose(+d.i); did(); },
  card: (d) => { picked = picked === +d.u ? null : +d.u; ot = false; sound.play('tap'); }, ot: () => { ot = !ot; sound.play('tap'); },
  play: () => { act(() => g.play(picked), { card: picked }); return false; },
  spot: (d) => { const c = picked && g.card(picked); if (c && g.aims(c) && !g.whyNot(c) && g.slots[+d.i].left !== 0) { act(() => g.play(picked, +d.i, ot), { card: picked, spot: +d.i }); return false; } sheet = { kind: 'spot', i: +d.i }; return true; },
  pivot: () => { act(() => g.pivot()); return false; }, end: () => { act(() => g.endMonth()); return false; },
};
document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-do]'); if (!el || el.disabled || busy) return;
  if (el.dataset.do === 'close' && el.classList.contains('shade') && ev.target !== el) return; // a tap inside the sheet isn't a tap beside it
  if (DO[el.dataset.do](el.dataset) !== false) render();
});

// ---------------------------------------------------------------- test links: ?test=map, late, fight, crowd, crisis, board, reward, hire, vendor, offsite, event, word, promote, won, lost
function openTest(name) {
  start(params.get('seed') || 'test'); if (name === 'offer') return; g.takeOffer(0);
  const into = (type, who, row = 0) => { g.s.row = row - 1; g.s.col = 1; g.s.path = Array(row).fill(1); g.s.map[row][0] = { type, who, to: [0] }; if (row) g.s.map[row - 1][1].to = [0, 1]; g.goto(0); };
  const id = params.get('id'); const row = Number(params.get('row') || 0);
  if (name === 'fight') into('deal', id || 'rat', row); else if (name === 'crisis') into('crisis', id || 'activist', row || 4);
  else if (name === 'board') { ['nadia', 'margot', 'corners'].forEach((x) => g.addCard(x)); g.s.row = 7; g.s.path = [1, 1, 1, 1, 1, 1, 1, 1]; g.goto('board'); } else if (name === 'reward') { into('deal', id || 'whale', row); g.earn(99); } else if (name === 'missed') { into('deal', 'clone', row); g.finish(false); } else if (['hire', 'vendor', 'offsite'].includes(name)) { g.s.cash = 14; into(name); } else if (name === 'event') into('event', id || 'jetski'); else if (name === 'word') into('word', g.people[0].uid); else if (name === 'promote') { into('offsite'); g.offsite('promote', g.people[1].uid); } else if (name === 'won' || name === 'lost') g.end(name === 'won', 'board'); else if (name === 'crowd') { ['tyler', 'rhonda', 'lund', 'consultants', 'skeleton', 'ingrid'].forEach((x) => g.addCard(x)); g.addProduct('robot'); g.card(1).unhappy = true; into('crisis', id || 'regulator', 6); g.draw(4); g.fight.hype = 12; } else if (name === 'late') { g.s.row = 4; g.s.col = 1; g.s.path = [1, 1, 1, 1, 1]; }
}
if (testing) { openTest(params.get('test')); if (params.get('sheet')) sheet = { kind: params.get('sheet'), u: g.people[0].uid, r: 0, c: 0, i: 0 }; if (params.has('pick')) picked = g.fight.hand[+params.get('pick')]; }
render();
