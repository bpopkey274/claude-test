// Every screen, as HTML. Nothing here changes the game. `ui` is what main.js remembers: { game, view, picked, sheet, sort, note, armed, music, saved }.
import { SETS, SET_IDS, DEPTS, DEPT_IDS } from './sets.js';
import { EXECUTIVES, EXEC_IDS, EDITIONS, EDITION_IDS } from './executives.js';
import { CEOS, DIRECTORS, WORDS, ITEMS } from './content.js';
import { QUARTERS, TARGETS, MONEY, TEAM, fmt } from './engine.js';
import { pic, ceo, face, icon } from '../art/index.js';
import { t } from './i18n.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (n) => (n >= 1e6 ? n.toExponential(1).replace('e+', 'e') : n >= 1000 ? Math.round(n).toLocaleString('en') : `${Math.round(n * 10) / 10}`);
const btn = (act, label, { cls = '', data = '', off = false } = {}) => `<button class="btn ${cls}" data-act="${act}" ${data} ${off ? 'disabled' : ''}>${label}</button>`;

// ---------------------------------------------------------------- cards
/** One of your people. `on`: chosen. `star`: would take the credit. */
export const personCard = (e, { on = false, star = false, act = 'pick', data = '', price = '', off = false } = {}) => `<button class="person is-${e.dept} ${on ? 'on' : ''}" data-act="${act}" data-id="${e.id ?? ''}" ${data} ${off ? 'disabled' : ''} aria-pressed="${on}" aria-label="${esc(t`${e.name}, ${t(DEPTS[e.dept])}, level ${e.level}`)}">
  <span class="pic">${face(e)}</span><b class="level">${e.level}</b><i class="dept">${icon[e.dept]}</i>${star ? `<i class="crown">${icon.star}</i>` : ''}<span class="name">${esc(e.name.split(' ').pop())}</span>${price ? `<em class="price">${price}</em>` : ''}</button>`;
/** An executive: in a chair, in the shop, or in the list of all of them. */
export const execCard = (x, { act = 'sheet', data = '', price = '', off = false, cls = '', rule = false } = {}) => `<button class="exec ${x.ed ? `ed-${x.ed}` : ''} ${off ? 'off' : ''} ${cls}" data-act="${act}" ${data}>
  <span class="pic">${pic(x.id)}</span>${x.who ? `<span class="badge">${face(x.who)}</span>` : ''}<b class="name">${esc(t(EXECUTIVES[x.id].name))}</b>${rule ? `<span class="does">${esc(t(EXECUTIVES[x.id].desc))}</span>` : ''}${x.ed ? `<i class="ed">${esc(t(EDITIONS[x.ed].name))}</i>` : ''}${price ? `<em class="price">${price}</em>` : ''}</button>`;
const chairs = (g) => {
  const jobs = g.jobs();
  return `<div class="chairs">${g.s.chairs.map((x, i) => execCard(x, { data: `data-kind="chair" data-i="${i}" data-chair="${i}"`, off: !jobs[i] })).join('')}${Array.from({ length: g.freeChairs }, () => `<div class="chair-empty"><span>${t`Empty chair`}</span></div>`).join('')}</div>`;
};

// ---------------------------------------------------------------- the left side: the sum, always
function side({ game: g, picked }) {
  const { s } = g;
  const team = s.phase === 'launch' ? picked : [];
  const r = team.length && team.length <= TEAM ? g.score(team, { plain: true }) : null;
  const shown = Math.min(100, (100 * s.total) / g.target);
  return `<aside class="side">
    <div class="side-top"><b class="chip">${t`Q${s.quarter}/${QUARTERS}`}</b><button class="icon-btn" data-act="sheet" data-kind="menu" aria-label="${t`Menu`}">${icon.menu}</button></div>
    ${g.directors.map((id) => `<button class="watcher" data-act="sheet" data-kind="director" data-id="${id}"><span class="pic">${pic(`director:${id}`)}</span><span>${esc(t(DIRECTORS[id].desc))}</span></button>`).join('')}
    <div class="target"><small>${t`TARGET`}</small><b>${fmt(g.target)}</b><span class="bar"><i data-bar style="width:${shown}%"></i></span><small class="sofar">${t`So far`} <strong data-total>${fmt(s.total)}</strong></small></div>
    ${s.phase !== 'launch' || s.seat ? '' : `<div class="sum"><span class="rev"><small>${t`REVENUE`}</small><b data-rev>${r ? fmt(r.rev) : '–'}</b></span><i>×</i><span class="hype"><small>${t`HYPE`}</small><b data-hype>${r ? num(r.hype) : '–'}</b></span></div>`}
    <div class="foot-line"><span><small>${t`LAUNCHES`}</small><b>${s.launches}</b></span><span><small>${t`CASH`}</small><b class="gold" data-cash>${fmt(s.cash)}</b></span></div>
  </aside>`;
}
export const sumText = { rev: fmt, hype: num };

// ---------------------------------------------------------------- a quarter
function launchScreen(ui) {
  const { game: g, picked, sort, note } = ui; const { s } = g;
  const team = picked.map((id) => g.person(id)); const crowd = team.length > TEAM;
  const r = team.length && !crowd ? g.score(picked, { plain: true }) : null; const dud = r && g.dud(r.set);
  const star = r && !g.has('humility') ? g.presenter(team).id : null;
  const hand = [...g.hand].sort((a, b) => (sort === 'dept' ? DEPT_IDS.indexOf(a.dept) - DEPT_IDS.indexOf(b.dept) || b.level - a.level : b.level - a.level || DEPT_IDS.indexOf(a.dept) - DEPT_IDS.indexOf(b.dept)));
  const why = g.whyNotLaunch(picked); const whyFire = g.whyNotFire(picked);
  const product = g.productName(s.version + 1);
  return `${chairs(g)}
    <div class="stage"><span class="pic product">${pic(`product:${s.product}`)}</span>
      <div class="stage-text" data-stage>${r ? `<small>${esc(product)}</small><button class="set" data-act="sheet" data-kind="sets"><b>${esc(t(r.name))}</b></button><small class="credit ${dud ? 'bad' : ''}">${dud ? t`Worth nothing: ${t(DIRECTORS[dud].name)} is watching` : star ? t`${esc(g.person(star).name)} takes the credit` : t`Nobody takes the credit`}</small>`
        : crowd ? `<b class="next-up">${t`${team.length} people`}</b><small class="credit">${t`Too many for a launch. Any number can be fired.`}</small>`
        : note ? note : `<small>${t`NEXT UP`}</small><b class="next-up">${esc(product)}</b><small class="credit">${t`Choose up to ${TEAM} people to launch it`}</small>`}</div>
      <div class="stage-do">${btn('launch', why && picked.length ? esc(t(why)) : t`LAUNCH`, { cls: 'primary', off: !!why })}${btn('fire', whyFire && picked.length ? esc(t(whyFire)) : picked.length ? t`FIRE ${picked.length}` : t`FIRE`, { cls: 'danger', off: !!whyFire })}</div></div>
    <div class="hand" style="--n:${hand.length}">${hand.map((e) => personCard(e, { on: picked.includes(e.id), star: e.id === star })).join('')}</div>
    <div class="hand-foot"><button data-act="sort">${sort === 'dept' ? t`Sorted by department` : t`Sorted by level`}</button><button data-act="sheet" data-kind="company">${t`${s.draw.length} more people in the building`}</button></div>`;
}

// ---------------------------------------------------------------- after a quarter
function resultsScreen({ game: g }) {
  const { s } = g; const i = s.income;
  const line = (label, n) => (n ? `<p class="line"><span>${label}</span><b>+${fmt(n)}</b></p>` : '');
  return `<div class="center-page"><small>${t`Q${s.quarter}`}</small><h1 class="good">${t`TARGET BEATEN`}</h1><p class="big">${fmt(s.total)} <small>${t`of ${fmt(g.target)}`}</small></p>
    <div class="lines">${line(t`For the shop`, i.quarter)}${line(s.launches === 1 ? t`One launch you didn't need` : t`${s.launches} launches you didn't need`, i.unused)}${line(t`Interest on your cash`, i.interest)}${line(t`Subscriptions`, i.words)}</div>
    ${btn('proceed', g.directors.length ? t`MEET THE MARKETING TEAM ▸` : t`TO THE SHOP ▸`, { cls: 'primary' })}</div>`;
}
function wordScreen({ game: g }) {
  const name = (id) => { g.s.words.push(id); const n = g.productName(1); g.s.words.pop(); return n; };
  return `<div class="page"><h1>${t`WHAT IS IT CALLED FROM NOW ON?`}</h1><p class="muted">${t`The Board is impressed. Marketing adds a word, and it does this all run.`}</p>
    <div class="words">${g.s.offers.map((id) => `<button class="word" data-act="word" data-id="${id}"><b>${esc(name(id))}</b><span>${esc(t(WORDS[id].desc))}</span></button>`).join('')}</div></div>`;
}
function shopScreen({ game: g }) {
  const { s } = g; const { shop } = s; const q = s.quarter + 1;
  const buyable = (p) => (s.cash >= p ? '' : 'dear');
  if (shop.open) return '';
  return `${chairs(g)}
    <div class="shop"><div class="shelf execs">${shop.executives.map((x, i) => (x.sold ? '<div class="sold"></div>' : execCard(x, { data: `data-kind="ware" data-i="${i}"`, rule: true, price: fmt(g.execPrice(x)), cls: buyable(g.execPrice(x)) }))).join('')}</div>
      <div class="shelf small">${shop.people.map((x, i) => (x.sold ? '<div class="sold"></div>' : personCard(x.who, { act: 'sheet', data: `data-kind="newcomer" data-i="${i}"`, price: fmt(g.personPrice(x.who)) }))).join('')}
      ${shop.items.map((x, i) => (x.sold ? '<div class="sold"></div>' : `<button class="item ${buyable(g.itemPrice(x))}" data-act="sheet" data-kind="item" data-i="${i}"><span class="pic">${pic(x.training ? 'training' : x.id)}</span><b class="name">${esc(itemName(x))}</b><em class="price">${fmt(g.itemPrice(x))}</em></button>`)).join('')}</div></div>
    <div class="shop-foot"><p><b>${t`Q${q}: ${fmt(TARGETS[q - 1])}`}</b> ${(s.board[q] || []).map((id) => `<span class="bad">${esc(t(DIRECTORS[id].name))}: ${esc(t(DIRECTORS[id].desc))}</span>`).join(' ') || `<span class="muted">${t`Nobody from the Board is watching.`}</span>`}</p>${btn('reroll', t`NEW STOCK ${fmt(g.rerollCost)}`, { off: s.cash < g.rerollCost })}${btn('proceed', t`START Q${q} ▸`, { cls: 'primary' })}</div>`;
}
const itemName = (x) => (x.training ? t`Training: ${t(SETS[x.training].name)}` : t(ITEMS[x.id].name));
const pickScreen = ({ game: g, picked }) => {
  const { id, people } = g.s.shop.open; const d = ITEMS[id];
  return `<div class="page"><h1>${esc(t(d.name))}</h1><p class="rule">${esc(t(d.desc))}</p><div class="hand" style="--n:${people.length}">${people.map((p) => personCard(g.person(p), { on: picked.includes(p), act: 'choose' })).join('')}</div>
    <div class="page-foot">${btn('use', picked.length ? t`DO IT` : t`NEVER MIND`, { cls: 'primary' })}</div></div>`;
};
function seatScreen({ game: g }) {
  const { seat } = g.s; const e = g.person(seat.id);
  return `<div class="page"><h1>${t`${esc(e.name)} WANTS A CHAIR`}</h1><p class="muted">${t`There is nothing above level 10 but you. Give them a title, or a golden parachute.`}</p>
    <div class="seat">${personCard(e, { act: 'none' })}<div class="shelf execs">${seat.offers.map((x, i) => `<div class="offer">${execCard(x, { act: 'seat', data: `data-i="${i}"` })}<p>${esc(t(EXECUTIVES[x.id].desc))}${x.ed ? ` <span class="gold">${esc(t(EDITIONS[x.ed].desc))}</span>` : ''}</p></div>`).join('')}</div></div>
    <div class="page-foot">${btn('seat', t`GOLDEN PARACHUTE: THEY LEAVE`, { data: 'data-i="no"' })}</div></div>`;
}
function overScreen({ game: g }) {
  const { s } = g; const { win } = s.over;
  const fact = (label, v) => `<div><small>${label}</small><b>${v}</b></div>`;
  return `<div class="over"><div class="pic who ${win ? '' : 'grey'}">${ceo(s.ceo)}</div><div class="over-text"><h1 class="${win ? 'good' : 'bad'}">${win ? t`STILL INTERIM` : t`YOU'RE FIRED`}</h1>
    <p>${win ? t`Eight quarters. The Board has decided to keep you, in the interim.` : t`${fmt(s.over.missed)} short in Q${s.quarter}. They have found somebody permanent.`}</p>
    <div class="facts">${fact(t`YOUR PAY`, `<span class="gold">${fmt(g.pay)}</span>`)}${fact(t`PEOPLE YOU FIRED`, s.alumni)}${fact(t`GOLDEN PARACHUTES`, s.parachutes)}${fact(t`BEST LAUNCH`, fmt(s.best?.profit || 0))}</div>
    <p class="muted">${s.version ? t`Last seen on sale: ${esc(g.productName())}.` : ''} ${s.gone.length ? t`No longer with us: ${esc(s.gone.slice(-12).map((e) => e.name).join(', '))}${s.alumni > 12 ? t` and ${s.alumni - 12} more` : ''}.` : t`You fired nobody. HR has questions.`}</p>
    <div class="do">${btn('home', t`BACK`, {})}${btn('start', t`PLAY AGAIN`, { cls: 'primary', data: `data-id="${s.ceo}"` })}</div></div></div>`;
}

// ---------------------------------------------------------------- sheets: one thing, up close
const sheetBox = ({ picture = '', main, foot = '' }) => `<div class="sheet-back" data-act="close"></div><div class="sheet" role="dialog"><button class="icon-btn sheet-x" data-act="close" aria-label="${t`Close`}">${icon.close}</button>${picture ? `<div class="sheet-pic">${picture}</div>` : ''}<div class="sheet-body"><div class="sheet-main">${main}</div>${foot ? `<div class="sheet-foot">${foot}</div>` : ''}</div></div>`;
const aboutExec = (x, g) => { const d = EXECUTIVES[x.id]; const ed = EDITIONS[x.ed];
  return `<h1>${esc(t(d.name))}</h1>${x.who ? `<p class="muted">${t`${esc(x.who.name)}, who worked their way up.`}</p>` : ''}<p class="rule">${esc(t(d.desc))}</p>${ed ? `<p class="edition"><b>${esc(t(ed.name))}</b> ${esc(t(ed.desc))} <span class="muted">${esc(t(ed.joke))}</span></p>` : ''}${g && d.now ? `<p class="gold">${t`Right now: ${esc(t(d.now(g)))}`}</p>` : ''}<p class="joke">${esc(t(d.joke))}</p>`; };
const big = (x) => `<div class="exec big ${x.ed ? `ed-${x.ed}` : ''}"><span class="pic">${pic(x.id)}</span></div>`;
const SHEETS = {
  chair({ game: g, sheet, armed }) {
    const i = sheet.i; const x = g.s.chairs[i]; if (!x) return null;
    const why = g.whyNotDismiss(i);
    return { picture: big(x), main: aboutExec(x, g) + (g.jobs()[i] ? '' : `<p class="bad">${x.id === 'yes' ? t`Nobody to agree with. Move them to the right.` : t`Switched off by the Board this quarter.`}</p>`),
      foot: g.canRearrange || g.s.seat ? `${btn('move', '◂', { data: `data-i="${i}" data-by="-1" aria-label="${t`Move left`}"`, off: !i || !g.canRearrange })}${btn('move', '▸', { data: `data-i="${i}" data-by="1" aria-label="${t`Move right`}"`, off: i >= g.s.chairs.length - 1 || !g.canRearrange })}${btn('dismiss', why ? esc(t(why)) : armed ? t`SURE? TAP AGAIN` : t`FIRE: ${fmt(g.severance(x))} SEVERANCE`, { cls: 'danger grow', data: `data-i="${i}"`, off: !!why })}` : '' };
  },
  ware({ game: g, sheet }) { const x = g.s.shop?.executives[sheet.i]; if (!x || x.sold) return null; const why = g.whyNotHire(x); return { picture: big(x), main: aboutExec(x, g), foot: btn('hire', why ? esc(t(why)) : t`HIRE FOR ${fmt(g.execPrice(x))}`, { cls: 'primary grow', data: `data-i="${sheet.i}"`, off: !!why }) }; },
  exec({ sheet }) { const x = { id: sheet.id }; return { picture: big(x), main: aboutExec(x) + `<p class="muted">${t`Costs ${fmt(EXECUTIVES[x.id].cost)}.`}</p>` }; },
  newcomer({ game: g, sheet }) {
    const x = g.s.shop?.people[sheet.i]; if (!x || x.sold) return null; const p = g.personPrice(x.who);
    return { picture: personCard(x.who, { act: 'none' }), main: `<h1>${esc(x.who.name)}</h1><p class="rule">${t`${t(DEPTS[x.who.dept])}, level ${x.who.level}.`}</p><p class="muted">${t`Joins the company for the rest of the run. You have ${g.s.people.length} people.`}</p>`, foot: btn('recruit', g.s.cash < p ? t`Not enough cash` : t`HIRE FOR ${fmt(p)}`, { cls: 'primary grow', data: `data-i="${sheet.i}"`, off: g.s.cash < p }) };
  },
  item({ game: g, sheet }) {
    const x = g.s.shop?.items[sheet.i]; if (!x || x.sold) return null; const p = g.itemPrice(x); const set = SETS[x.training];
    return { picture: `<span class="pic">${pic(x.training ? 'training' : x.id)}</span>`, main: `<h1>${esc(itemName(x))}</h1>${set ? `<p class="rule">${t`${t(set.name)} gets better for the rest of the run: +${set.up[0]} Hype and +${fmt(set.up[1])} Revenue.`}</p><p class="muted">${esc(t(set.desc))} ${t`It's at ×${g.setHype(x.training)} now.`}</p>` : `<p class="rule">${esc(t(ITEMS[x.id].desc))}</p>${ITEMS[x.id].pick ? `<p class="muted">${t`Eight of your people come in. You choose who it's for.`}</p>` : ''}`}`,
      foot: btn('buy', g.s.cash < p ? t`Not enough cash` : t`BUY FOR ${fmt(p)}`, { cls: 'primary grow', data: `data-i="${sheet.i}"`, off: g.s.cash < p }) };
  },
  director({ sheet }) { const d = DIRECTORS[sheet.id]; return { picture: `<span class="pic">${pic(`director:${sheet.id}`)}</span>`, main: `<h1>${esc(t(d.name))}</h1><p class="rule">${esc(t(d.desc))}</p><p class="joke">${esc(t(d.joke))}</p><p class="muted">${t`From the Board. Only watching this quarter. Beat the Target and your product gets a new word.`}</p>` }; },
  sets({ game: g }) { return { main: `<h1>${t`WHAT YOU CAN LAUNCH`}</h1><p class="muted">${t`Revenue is everybody's levels added up. What they have in common decides the Hype.`}</p>${[...SET_IDS].reverse().map((id) => `<p class="line"><span><b>${esc(t(SETS[id].name))}</b> ${esc(t(SETS[id].desc))}</span><b class="hype-ink">×${g ? g.setHype(id) : SETS[id].hype}${g?.setRev(id) ? ` +${fmt(g.setRev(id))}` : ''}</b></p>`).join('')}` }; },
  company({ game: g }) {
    const { s } = g;
    return { main: `<h1>${t`THE COMPANY: ${s.people.length} PEOPLE`}</h1><p class="muted">${t`In color: still in the building this quarter.`}</p>${DEPT_IDS.map((d) => `<div class="floor is-${d}"><i class="dept">${icon[d]}</i>${s.people.filter((e) => e.dept === d).sort((a, b) => a.level - b.level).map((e) => `<span class="mini ${s.draw.includes(e.id) ? '' : 'away'}"><span class="pic">${face(e)}</span><b>${e.level}</b></span>`).join('')}</div>`).join('')}` };
  },
  help() {
    const p = (h, x) => `<p><b>${h}</b> ${x}</p>`;
    return { main: `<h1>${t`HOW TO PLAY`}</h1>${p(t`Launch.`, t`Choose up to five people. Their levels add up to Revenue. What they have in common, like the same level or the same department, makes Hype. Revenue × Hype has to beat the Target.`)}
      ${p(t`Fire.`, t`Nobody useful? Let them go and somebody else comes in. It's for good, and it saves ${fmt(MONEY.wages)} in wages each.`)}${p(t`Credit.`, t`The most senior person on a launch takes the credit and goes up a level. Everybody works once a quarter.`)}
      ${p(t`Executives.`, t`Five chairs. They go off from left to right, so put × after +. Hire them in the shop. Firing them costs severance.`)}${p(t`The Board.`, t`Every second quarter a director watches, with a rule of their own.`)}${p(t`Miss one Target and you're out.`, '')}` };
  },
  gallery() { return { main: `<h1>${t`ALL ${EXEC_IDS.length} EXECUTIVES`}</h1><div class="gallery">${EXEC_IDS.map((id) => execCard({ id }, { data: `data-kind="exec" data-id="${id}"` })).join('')}</div><h1>${t`AND WHAT CAN MAKE ONE SPECIAL`}</h1><div class="gallery">${EDITION_IDS.map((ed, i) => `<div class="offer">${execCard({ id: ['people', 'seniority', 'vision', 'replacement'][i], ed }, { act: 'none' })}<p>${esc(t(EDITIONS[ed].desc))}</p></div>`).join('')}</div>` }; },
  menu({ music, game: g, armed }) { const go = (kind, label) => btn('sheet', label, { data: `data-kind="${kind}"` }); return { main: `<h1>${t`MENU`}</h1><div class="menu">${go('help', t`HOW TO PLAY`)}${go('sets', t`WHAT YOU CAN LAUNCH`)}${go('company', t`THE COMPANY`)}${go('gallery', t`ALL EXECUTIVES`)}${btn('music', music ? t`SOUND IS ON` : t`SOUND IS OFF`)}${btn('quit', armed ? t`SURE? TAP AGAIN` : t`GIVE UP THIS RUN`, { cls: armed ? 'danger' : '' })}</div><p class="muted">${t`Seed: ${esc(g.s.seed)}`}</p>` }; },
};
const sheet = (ui) => { const x = ui.sheet && SHEETS[ui.sheet.kind]?.(ui); return x ? sheetBox(x) : ''; };

// ---------------------------------------------------------------- the start
function startScreen({ saved, music }) {
  const c = CEOS.interim;
  return `<div class="start"><aside class="start-side"><h1 class="logo">${t`CEO`}<span>${t`SIMULATOR`}</span></h1>${btn('sheet', t`HOW TO PLAY`, { data: 'data-kind="help"' })}${btn('sheet', t`THE EXECUTIVES`, { data: 'data-kind="gallery"' })}${btn('music', music ? t`SOUND IS ON` : t`SOUND IS OFF`)}</aside>
    <div class="start-main"><div class="ceos">${Object.entries(CEOS).map(([id, x]) => `<div class="ceo ${x.ready ? 'on' : ''}"><span class="pic">${ceo(id)}</span><b>${esc(t(x.name))}</b>${x.ready ? '' : `<i>${t`Not hired yet`}</i>`}</div>`).join('')}</div>
      <h1>${esc(t(c.name))}</h1><p>${esc(t(c.joke))} <span class="muted">${esc(t(c.rule))}</span></p><p class="muted">${t`Forty people, one product, eight quarters. Launch it, take the credit, fire whoever doesn't fit.`}</p>
      <div class="do">${saved ? btn('start', t`NEW RUN`, { data: 'data-id="interim"' }) + btn('continue', t`CONTINUE: Q${saved} ▸`, { cls: 'primary' }) : btn('start', t`START ▸`, { cls: 'primary', data: 'data-id="interim"' })}</div></div></div>${''}`;
}

export function page(ui) {
  const { game: g } = ui;
  if (!g) return startScreen(ui) + sheet(ui);
  const { s } = g;
  const main = s.phase === 'over' ? overScreen(ui) : s.seat ? seatScreen(ui) : s.phase === 'launch' ? launchScreen(ui) : s.phase === 'results' ? resultsScreen(ui) : s.phase === 'word' ? wordScreen(ui) : s.shop.open ? pickScreen(ui) : shopScreen(ui);
  return `<div class="table phase-${s.seat ? 'seat' : s.phase}">${side(ui)}<main class="main">${main}${sheet(ui)}</main></div>`;
}
