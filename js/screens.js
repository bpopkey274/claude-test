// Every screen as HTML. It reads the game and the screen state (`ui`, kept by main.js) and never changes either.
//   ui: { game, view: 'plan' | 'select' | 'collection' | 'help', cls, shelf, sheet, read, pick, armed, swapping, unread, music, forced, seed }
// Everything is one table, lying on its side: the sidebar with the numbers on the left, the rest on the right. Nothing scrolls
// except inside a panel. All rules live in engine.js; everything visual comes from art/. Layout rules: docs/ui.md.
import { Game, MAX_QUARTERS, HYPE, SLOTS, BUDGET, RAISE, fmt } from './engine.js';
import { CEOS } from './ceos.js';
import { ACTIONS, KINDS, AFTER, setsUp } from './actions.js';
import { AGENDAS, SAFE } from './agendas.js';
import { PERKS, TIER_NAMES, STYLES as PLAYSTYLES } from './perks.js';
import { PLAYS, CAMPAIGNS, playHype } from './plays.js';
import { EXPENSES } from './expenses.js';
import { PRODUCTS, STAGES, SKILL_IDS, LINES, def, stageOf, productName } from './products.js';
import { SKILLS, QUIRKS, PROMOTIONS, TOPICS, CHARACTERS, MAX_PEOPLE, MAX_LEVEL, MAX_SKILL, TEAM, bestSkill, jokeOf, makeCharacter } from './people.js';
import { DIRECTORS, PITCHES, BOARD_QUARTERS, ROUNDS, NEEDED, argument, patienceOf } from './board.js';
import { icon, portrait } from '../art/index.js';
import { esc, card, picture, choiceButton, quirkBadge, shortName, skillTags, skillName, lineTag, topicTag, pips, face, demandBar, drift } from './ui.js';
import { resultsHtml, stepRows } from './results.js';
import { LANGUAGES, language, t } from './i18n.js';
import { signed, fmtK, signedK, r1 } from './util.js';

const ability = (id) => QUIRKS[id] || PROMOTIONS[id];
const tone = (ok) => (ok ? 'good' : 'bad');

// ================================================================ the frame
export function page(ui) {
  const { game } = ui;
  if (!game) return `<div class="table">${startRail(ui)}<main class="main">${ui.view === 'collection' ? collectionScreen(ui) : ui.view === 'help' ? helpScreen(ui) : selectScreen(ui)}</main></div>${ui.sheet ? sheet(ui) : ''}`;
  const { s } = game;
  const body = s.phase === 'draft' ? draftScreen(ui)
    : s.phase === 'plan' ? planScreen(ui)
      : s.phase === 'run' ? stoppedScreen(ui)
        : s.phase === 'after' ? afterScreen(ui) : overScreen(ui);
  return `<div class="table">${sidebar(ui)}<main class="main is-${s.phase}">${body}</main></div>${ui.sheet ? sheet(ui) : ''}`;
}

/** The numbers: who you are, the Target, Revenue x Hype, your cash, and the four things everything depends on. `nums`: what the two numbers read. */
export function sidebar(ui, nums = null) {
  const { game } = ui;
  const { s, cls } = game;
  const target = game.target();
  const done = s.phase === 'after' && s.report;
  const now = nums || (done ? s.report : s.phase === 'over' ? s.report || { rev: 0, hype: HYPE, profit: 0 } : game.paper());
  const cell = (label, value, bad) => `<span class="${bad ? 'bad' : ''}"><small>${label}</small><b>${value}</b></span>`;
  const label = nums ? t`PROFIT` : done ? t`LAST QUARTER` : t`BEFORE PERKS`;
  const powers = s.phase === 'plan' ? game.powers('plan') : [];
  return `<aside class="side">
    <div class="side-top"><button class="portrait" data-act="sheet" data-kind="stats" aria-label="${t`Stats`}">${portrait(s.classId)}</button>
      <div class="grow"><span class="chip">${t`Q${s.quarter}/${MAX_QUARTERS}`}</span><b class="strikes" role="img" aria-label="${t`${s.strikes} of ${s.maxStrikes} Strikes`}">${'■'.repeat(Math.min(s.strikes, s.maxStrikes))}<span>${'□'.repeat(Math.max(0, s.maxStrikes - s.strikes))}</span></b></div>
      <button class="icon-btn" data-act="sheet" data-kind="menu" aria-label="${t`Menu`}">${icon('ui:menu')}${ui.unread ? `<i class="badge">${Math.min(99, ui.unread)}</i>` : ''}</button></div>
    <button class="side-target" data-act="sheet" data-kind="targets"><small>${t`TARGET`}${game.whyNotRaise() ? '' : ` <i>${t`RAISE IT`} ▸</i>`}</small><b>${fmt(target)}</b></button>
    <button class="score" data-act="sheet" data-kind="count" aria-label="${t`How it adds up`}"><span class="rev"><small>${t`REVENUE`}</small><b data-rev>${fmtK(now.rev)}</b></span><i>×</i><span class="hype"><small>${t`HYPE`}</small><b data-hype>${r1(now.hype)}</b></span></button>
    <div class="side-total"><small data-total-label>${label}</small><b class="${now.profit >= target ? 'good' : ''}" data-total ${s.phase === 'plan' ? `data-forecast="${now.profit}"` : ''}>${fmt(now.profit)}</b></div>
    <div class="side-cash"><small>${t`CASH`}</small><b class="${s.cash < 2 ? 'bad' : ''}">${fmt(s.cash)}</b></div>
    <button class="vitals" data-act="sheet" data-kind="stats" aria-label="${t`Stats`}">${cell(t`Morale`, Math.round(s.morale), s.morale < 30)}${cell(t`Rep`, Math.round(s.rep), s.rep < 25)}${cell(t`Skeletons`, `${Math.round(s.skeletons)}%`, s.skeletons > 25)}${cell(t(cls.meter.label.split(' ').pop()), Math.round(s.c.meter))}</button>
    ${powers.length ? `<div class="powers">${powers.map((a) => `<button class="power ${game.whyNotPower(a) ? 'no' : ''}" data-act="sheet" data-kind="power" data-id="${a.id}" aria-label="${esc(t(a.name))}">${picture(`power:${a.id}`)}</button>`).join('')}</div>` : ''}
  </aside>`;
}
/** Your five Perk slots, in the order they go off, and whatever is special about this quarter. */
export function perkRow({ game }, { notes = true } = {}) {
  const { s } = game;
  const off = game.rule === 'first';
  return `<div class="top-row"><div class="slots" aria-label="${t`Your Perks`}">${s.perks.map((id, i) => `<button class="slot ${game.whyNotPerk(id) ? '' : 'ready'} ${off && i === 0 ? 'off' : ''} tier-${game.tier(id)}" data-perk="${id}" data-act="sheet" data-kind="perk" data-id="${id}" aria-label="${esc(t(PERKS[id].name))}">${picture(`perk:${id}`)}<b>${esc(t(PERKS[id].name))}</b></button>`).join('')}${Array.from({ length: game.freeSlots }, () => `<span class="slot empty"></span>`).join('')}</div>${notes ? notesRow(game) : ''}</div>`;
}
/** What's coming this quarter: the Curveballs, the Board and its Rule, and the Agenda. */
function notesRow(game) {
  const { s } = game;
  const note = (kind, pic, small, text, cls = '', i = 0) => `<button class="note ${cls}" data-act="sheet" data-kind="${kind}" data-i="${i}">${pic}<span class="grow"><small>${small}</small><b>${text}</b></span></button>`;
  const rule = game.rule && DIRECTORS[s.nextBoard.ids[0]];
  return `<div class="notes">${s.curveballs.map((b, i) => { const now = game.look(b); return note('ball', picture(`curveball:${b.id}`), b.handled ? t`HANDLED` : t`CURVEBALL`, esc(t(now.title)), b.handled ? 'handled' : 'is-ball', i); }).join('')}
    ${rule ? note('directors', icon('ui:board'), t`BOARD RULE`, esc(t(rule.desc)), 'is-rule') : ''}
    ${s.agenda && s.agenda !== SAFE ? note('agenda', icon('type:agenda'), t`AGENDA`, esc(t(AGENDAS[s.agenda].name))) : ''}</div>`;
}

// ================================================================ the Perk you start with
const perkTag = (id) => (PERKS[id].duo ? t`Duo: ${PERKS[id].duo.map((x) => t(PLAYSTYLES[x].name)).join(' + ')}` : PERKS[id].style ? t(PLAYSTYLES[PERKS[id].style].name) : '');
function draftScreen({ game }) {
  return `<div class="stand"><h1>${t`PICK A PERK`}</h1><p class="muted">${t`The first one is free. You buy the others, after every quarter.`}</p>
    <div class="trio">${game.s.perkChoices.map((id) => card({ id: `perk:${id}`, layout: 'tall', name: PERKS[id].name, joke: PERKS[id].joke, text: textOf(game, PERKS[id].desc), tag: perkTag(id), data: { act: 'perk', id } })).join('')}</div></div>`;
}

// ================================================================ Plan
function planScreen(ui) {
  const { game, swapping } = ui;
  const { s } = game;
  const { play } = game;
  const waiting = s.people.filter((e) => !e.on);
  const marked = swapping || [];
  return `${perkRow(ui)}
    <div class="prods">${s.products.map((p) => productCard(game, p)).join('')}
      ${waiting.length ? `<div class="prod waiting"><small>${t`Waiting for a product`}</small><div class="team">${waiting.map((e) => mate(game, e)).join('')}</div></div>` : ''}
      ${game.freeFloors > 0 ? `<button class="prod-new ${s.releases ? '' : 'no'}" data-act="sheet" data-kind="launch"><b>${t`+ LAUNCH`}</b><span>${s.releases ? game.freeFloors > 1 ? t`${game.freeFloors} floors are free` : t`One floor is free` : t`No release left`}</span></button>` : ''}</div>
    <div class="hand-line"><span>${swapping ? t`Tap what you want to turn in` : `${s.ap ? t`Play ${s.ap}` : t`All played`} ${pips(s.ap, Math.max(s.ap, game.apMax))}`}</span>
      <button class="play-now ${play ? 'on' : ''}" data-act="sheet" data-kind="plays">${play ? `<b>${esc(t(play.name))}</b> <strong>${t`+${play.hype} Hype`}</strong>` : t`No Play yet`} ▸</button></div>
    <div class="hand-row"><div class="hand ${swapping ? 'swapping' : ''} ${s.offers.length > 6 ? 'many' : ''}">${s.offers.map((o, i) => handCard(game, o, i, swapping)).join('')}</div>
      <div class="hand-do">${swapping
        ? `<button class="btn quiet" data-act="swapping">${t`CANCEL`}</button><button class="btn primary" data-act="swap" ${marked.length ? '' : 'disabled'}>${t`SWAP ${marked.length}`}</button>`
        : `<button class="btn quiet" data-act="swapping" ${s.swaps && s.offers.some((o) => !o.done) ? '' : 'disabled'}>${t`SWAP`} <small>${t`${s.swaps} left`}</small></button><button class="btn primary" data-act="run">${t`RUN ▸`}</button>`}</div></div>`;
}
/** An Action in your hand: what it's about, what it costs, and what's special about it now. */
function handCard(game, o, i, swapping) {
  const a = ACTIONS[o.id];
  const why = game.whyNotOffer(i);
  const gain = o.done || !game.s.ap ? 0 : r1((game.playWith([o.id])?.hype || 0) - (game.play?.hype || 0));
  const mark = o.done ? '' : game.counters(a) ? t`HANDLES IT` : game.isCombo(a) ? t`COMBO` : o.held ? t`HELD` : '';
  const on = swapping?.includes(i);
  return `<button class="hand-one is-${a.kind} ${o.done ? 'done' : why ? 'no' : ''} ${on ? 'marked' : ''}" ${swapping ? `data-act="mark" aria-pressed="${on}"` : 'data-act="sheet" data-kind="action"'} data-i="${i}" ${o.done ? 'disabled' : ''}>
    ${picture(`action:${o.id}`)}<strong>${o.done ? '✓' : costOf(game, a)}</strong>${mark ? `<i class="tag gold">${mark}</i>` : ''}<b>${esc(t(a.name))}</b><span class="topics">${(a.tags || []).map((x) => icon(`topic:${x}`)).join('')}${gain > 0 ? `<em>${t`+${gain} Hype`}</em>` : ''}</span></button>`;
}

/** One of your people on a product: face, best skill and what it's worth there. A green line says the product is their specialty. */
function mate(game, e) {
  const p = game.product(e.on);
  const out = game.isOut(e);
  const best = bestSkill(e);
  return `<button class="mate ${out ? 'is-out' : p && game.isSpecialist(e, p) ? 'fit' : ''}" data-e="${e.id}" data-act="sheet" data-kind="person" data-id="${e.id}" aria-label="${esc(t(e.name))}">${face(e, out)}<b class="skill-${best}">${out ? t`OUT` : `${icon(`skill:${best}`)}${p ? game.skillsOn(e, p)[best] : e.skills[best]}`}</b></button>`;
}
const stageTag = (p) => { const st = stageOf(p); return `<span class="stage-name is-${st}">${t(STAGES[st].name)}</span>`; };
/** Skill by skill: what a product gets and what it needs. */
function needsRow(game, p) {
  const { need, have, total } = game.cover(p);
  if (PRODUCTS[p.id].anySkill) { const got = SKILL_IDS.reduce((a, id) => a + have[id], 0); return `<span class="need ${got >= total ? 'met' : ''}">${SKILL_IDS.map((id) => icon(`skill:${id}`)).join('')} <b>${got}</b>/${total}</span>`; }
  return SKILL_IDS.filter((id) => need[id]).map((id) => `<span class="need ${have[id] >= need[id] ? 'met' : ''}" aria-label="${t(SKILLS[id].name)}"><i class="skill-${id}">${icon(`skill:${id}`)}</i><b> ${have[id]}</b>/${need[id]}</span>`).join('');
}
export function productCard(game, p) {
  const team = game.team(p);
  const attr = `data-act="sheet" data-kind="product" data-id="${p.uid}"`;
  return `<div class="prod" data-uid="${p.uid}">
    <button class="prod-top" ${attr}><b>${esc(t(productName(p)))}</b><strong>${fmtK(game.earns(p))}</strong></button>
    <button class="prod-mid" ${attr} aria-label="${esc(t(productName(p)))}">${picture(`product:${p.id}`)}<span class="grow is-${stageOf(p)}">${stageTag(p)} ${drift(game.step(p))}${demandBar(p)}</span></button>
    <button class="needs" ${attr}>${needsRow(game, p)}</button>
    <div class="team">${team.map((e) => mate(game, e)).join('')}${team.length < TEAM ? `<button class="mate none" data-act="sheet" data-kind="place" data-id="${p.uid}" aria-label="${t`Add someone`}">+</button>` : ''}${team.length ? '' : `<span class="nobody">${t`Nobody you know`}</span>`}</div></div>`;
}

// ================================================================ Actions
const textOf = (game, x, ...more) => (typeof x === 'function' ? x(game, ...more) : x);
/** "Pay $2.0M. They go up a level." */
const priced = (game, cost, desc) => `${cost ? `${t`Pay ${fmt(game.cost(cost))}.`} ` : ''}${t(desc)}`;
const costOf = (game, a, target) => { const base = typeof a.cost === 'function' ? a.cost(game, target) : a.cost; return base ? fmt(game.cost(base)) : t`Free`; };
/** What it does as a Combo, and whether it would be one now. */
const comboLine = (a, ready) => (a.combo ? `<em class="combo ${ready ? 'on' : ''}">${ready ? `<i class="tag gold">${t`COMBO`}</i> ${esc(t(a.combo.desc))}` : t`Combo after ${t(AFTER[a.combo.after])}: ${esc(t(a.combo.desc))}`}</em>` : '');
/** The Actions in your hand that this one would turn into a Combo. */
const sets = (game, o) => game.s.offers.filter((x) => x !== o && !x.done && setsUp(ACTIONS[o.id], ACTIONS[x.id]) && !game.isCombo(ACTIONS[x.id])).map((x) => t(ACTIONS[x.id].name));
const setsLine = (list) => (list.length ? `<em class="combo sets">${t`Sets up ${esc(list.join(', '))}`}</em>` : '');
// ================================================================ panels: over the table, next to the numbers
const SHEETS = { product: productSheet, person: personSheet, place: placeSheet, launch: launchSheet, action: actionSheet, power: powerSheet, perk: perkSheet, ball: ballSheet, recruit: recruitSheet, expense: expenseSheet, sale: saleSheet, plays: playsSheet, count: countSheet, menu: menuSheet, stats: statsSheet, feed: feedSheet, directors: directorsSheet, targets: targetsSheet, agenda: agendaSheet, item: itemSheet };
/** A panel is { side, main, foot }: a picture on the left, what you read in the middle (that part scrolls), what you press at the bottom. */
function sheet(ui) {
  const x = SHEETS[ui.sheet.kind](ui);
  if (!x) return '';
  return `<div class="sheet-back" data-act="close"></div><div class="sheet sheet-${ui.sheet.kind} ${x.side ? 'has-side' : ''}" role="dialog"><button class="sheet-x" data-act="close" aria-label="${t`Close`}">${icon('ui:close')}</button>
    ${x.side ? `<div class="sheet-side">${x.side}</div>` : ''}<div class="sheet-body"><div class="sheet-main">${x.main}</div>${x.foot ? `<div class="sheet-foot">${x.foot}</div>` : ''}</div></div>`;
}
const big = (key) => `<div class="sheet-pic">${picture(key)}</div>`;
const joke = (text) => (text ? `<p class="joke">${esc(t(text))}</p>` : '');
const stat = (k, v, note = '', kls = '') => `<div class="stat"><span>${k}${note ? `<small>${note}</small>` : ''}</span><b class="${kls}">${v}</b></div>`;
/** Revenue and Hype before the Perks, now and after something, if there's no luck in it. */
function preview(game, fn) {
  const a = game.paper(); const b = game.whatIf(fn).paper();
  const both = (x, y, show) => `<i>${show(x)}</i>${show(x) === show(y) ? '' : ` ▸ <i class="${tone(y > x)}">${show(y)}</i>`}`;
  return `<div class="preview"><span><small>${t`REVENUE`}</small>${both(a.rev, b.rev, fmtK)}</span><span><small>${t`HYPE`}</small>${both(a.hype, b.hype, (x) => r1(x))}</span><span><small>${t`BEFORE PERKS`}</small>${both(a.profit, b.profit, fmt)}</span></div>`;
}
const delta = (v) => `<strong class="${Math.abs(v) < 0.05 ? 'muted' : tone(v > 0)}">${Math.abs(v) < 0.05 ? t`same` : signed(v)}</strong>`;
const reasons = () => ({ demand: t`Its Demand`, people: t`Needs covered`, spare: t`Spare points`, crew: t`Headcount`, rule: t`Its odd rule`, run: t`For the run`, quarter: t`This quarter only`, board: t`Board Rule` });

function productSheet({ game, sheet: at, armed }) {
  const p = game.product(at.id);
  if (!p) return '';
  const st = stageOf(p);
  const step = game.step(p);
  const { need, have, fit } = game.cover(p);
  const main = SKILL_IDS[PRODUCTS[p.id].needs.indexOf(Math.max(...PRODUCTS[p.id].needs))];
  const grows = game.needsGrowth(p);
  const why = {};
  const earns = game.earns(p, why);
  const relaunch = game.relaunchCost(p);
  const act = (id, label, desc, locked, extra = '') => `<button class="btn choice ${extra}" data-act="${id}" data-id="${p.uid}" ${locked ? 'disabled' : ''}><b>▸ ${label}</b><span>${desc}${locked ? ` <em>${esc(t(locked))}</em>` : ''}</span></button>`;
  const planning = game.s.phase === 'plan';
  return { side: `${big(`product:${p.id}`)}<div class="why">${Object.entries(why).filter(([, v]) => Math.abs(v - 1) > 0.005).map(([k, v]) => `<span>${esc(reasons()[k])} <b class="${tone(v > 1)}">×${v.toFixed(2)}</b></span>`).join('')}</div>`, main: `<div class="row between"><h1>${esc(t(productName(p)))}</h1>${lineTag(PRODUCTS[p.id].line)}<strong class="big">${fmtK(earns)}</strong></div>
    ${joke(PRODUCTS[p.id].joke)}<p class="rule">${esc(t(PRODUCTS[p.id].desc))}</p>
    <div class="curve is-${st}"><div class="curve-now"><b>${t`Demand ${p.demand}`}</b>${drift(step)}</div>${demandBar(p)}<div><span class="${st === 'fading' ? 'here' : ''}">${t`Fading`}</span><span class="${st === 'steady' ? 'here' : ''}">${t`Steady`}</span><span class="${st === 'boom' ? 'here' : ''}">${t`Boom`}</span></div></div>
    <div class="cover">${PRODUCTS[p.id].anySkill ? `<div class="needs-line">${needsRow(game, p)}</div>` : SKILL_IDS.filter((id) => need[id]).map((id) => `<div>${skillName(id)}${pips(Math.min(have[id], need[id]), need[id], `skill-${id}`)}<b class="${tone(have[id] >= need[id])}">${have[id]}/${need[id]}</b></div>`).join('')}</div>
    <p class="muted tight">${st === 'launch' ? `${t`In Launch: this is its first quarter.`} ` : ''}${t`Its people cover ${Math.round(fit * 100)}%. It takes 80% to hold its Demand.`} ${grows ? t`${t(SKILLS[main].name)} goes up by ${grows} a quarter.` : t`Its needs don't grow.`}</p>`,
    foot: planning ? `${act('relaunch', t`Relaunch it as ${esc(t(productName({ ...p, version: p.version + 1 })))}`, `${relaunch ? t`Pay ${fmt(game.cost(relaunch))}.` : t`Free.`} ${t`Demand and needs start over, ${Math.round((PRODUCTS[p.id].relaunch || 0.2) * 100)}% bigger. Uses your release.`}`, game.whyNotRelaunch(p))}
    ${act('kill', armed === p.uid ? t`Sure? Tap again to kill it` : t`Kill it`, t`You get ${fmt(game.scrap(p))} for the parts. Frees the floor and its people. It goes to the graveyard.`, game.s.products.length <= 1 ? t`Your only product` : null, armed === p.uid ? 'armed' : '')}` : '' };
}

function personCard(game, e) {
  const out = game.isOut(e);
  const next = e.out === game.s.quarter + 1;
  const quirks = [e.quirk, ...e.promos];
  return { side: `<div class="person-face">${face(e, out)}</div><div class="center">${pips(e.level, MAX_LEVEL)} ${t`Level ${e.level}`}</div>
      <div class="skill-rows">${SKILL_IDS.map((id) => `<div>${skillName(id)}${pips(e.skills[id], MAX_SKILL, `skill-${id}`)}</div>`).join('')}</div>`,
    main: `<h1>${esc(t(e.name))}</h1>${e.title ? `<div class="title">${esc(t(e.title))}</div>` : ''}
      <div class="tags">${e.mood > 0 ? `<i class="tag good">${t`HAPPY +1`}</i>` : e.mood < 0 ? `<i class="tag bad">${t`UNHAPPY −1`}</i>` : ''}${out ? `<i class="tag bad">${t`OUT THIS QUARTER`}</i>` : next ? `<i class="tag bad">${t`OUT NEXT QUARTER`}</i>` : ''}${e.back ? `<i class="tag gold">${t`VICE PRESIDENT, BACK AGAIN`}</i>` : ''}</div>
    ${joke(jokeOf(e))}
    ${quirks.map((q) => `<div class="quirk-row">${quirkBadge(q, ability(q).name)}<span>${esc(t(ability(q).desc))}</span></div>`).join('')}
    <div class="quirk-row">${lineTag(e.specialty)}<span>${t`Specialty: +1 in every skill on these products.`}</span></div>
    <div class="likes"><span class="good">${icon('ui:love')} ${t`Loves ${t(TOPICS[e.loves])}`}</span><span class="bad">${icon('ui:hate')} ${t`Hates ${t(TOPICS[e.hates])}`}</span></div>` };
}
function personSheet({ game, sheet: at, armed }) {
  const e = game.person(at.id);
  if (!e) return '';
  const planning = game.s.phase === 'plan';
  const now = game.paper().profit;
  const about = personCard(game, e);
  return { side: about.side, main: `${about.main}
    <p class="muted">${e.founder ? t`You are paid $1. You have mentioned it.` : t`Paid ${fmtK(game.payOf(e))} a quarter.`} ${e.level < MAX_LEVEL ? t`${Math.round(e.xp * 100)}% of the way to level ${e.level + 1}.` : t`Vice President. Can turn up in your next runs.`}</p>
    ${planning ? `<h2>${t`MOVE TO`}</h2><div class="tos">${game.s.products.map((p) => {
      const here = e.on === p.uid;
      const full = !here && game.team(p).length >= TEAM;
      return `<button class="to ${here ? 'here' : ''}" data-act="move" data-id="${e.id}" data-to="${p.uid}" ${here || full ? 'disabled' : ''}><span class="to-pic">${picture(`product:${p.id}`)}</span><span class="grow"><b>${esc(t(productName(p)))}</b>${game.isSpecialist(e, p) ? lineTag(PRODUCTS[p.id].line, true) : stageTag(p)}</span>${here ? `<em>${t`here`}</em>` : full ? `<em>${t`full`}</em>` : (({ paper, step }) => `<span class="to-end">${delta(paper - now)}${drift(step)}</span>`)(game.ifMoved(e.id, p.uid))}</button>`;
    }).join('')}</div>
    ${e.founder || game.s.people.length <= 1 ? '' : `<button class="btn wide quiet ${armed === e.id ? 'danger' : ''}" data-act="letgo" data-id="${e.id}">${armed === e.id ? t`SURE? TAP AGAIN` : t`LET THEM GO (−4 morale)`}</button>`}` : ''}` };
}
function placeSheet({ game, sheet: at }) {
  const p = game.product(at.id);
  if (!p) return '';
  const now = game.paper().profit;
  const list = game.s.people.filter((e) => e.on !== p.uid).map((e) => ({ e, ...game.ifMoved(e.id, p.uid) })).map((x) => ({ ...x, v: x.paper - now })).sort((a, b) => b.v - a.v || b.step - a.step);
  return { side: `${big(`product:${p.id}`)}<div class="needs-line">${needsRow(game, p)}</div><p class="muted">${t`The number is before Perks. The arrow is where its Demand goes after this quarter.`}</p>`, main: `<h1>${t`WHO JOINS ${esc(t(productName(p)))}?`}</h1>
    <div class="tos">${list.map(({ e, v, step }) => `<button class="to" data-act="move" data-id="${e.id}" data-to="${p.uid}"><span class="to-face">${face(e, game.isOut(e))}</span><span class="grow"><b>${esc(t(e.name))}</b>${skillTags(e)}${game.isSpecialist(e, p) ? ` <span class="good">${t`+1`}</span>` : ''}${e.on ? `<span class="muted from">${t`from ${esc(t(productName(game.product(e.on))))}`}</span>` : ''}</span><span class="to-end">${delta(v)}${drift(step)}</span></button>`).join('')}</div>` };
}
function launchSheet({ game }) {
  return { main: `<h1>${t`LAUNCH SOMETHING`}</h1><p class="muted">${t`Pick one. It uses your release, and the other two go to a competitor.`}</p>
    <div class="trio">${game.s.launchable.map((id) => {
      const why = game.whyNotLaunch(id);
      const set = game.s.products.filter((p) => def(p).line === PRODUCTS[id].line).length;
      return card({ id: `product:${id}`, layout: 'tall', name: PRODUCTS[id].name, joke: PRODUCTS[id].joke, text: PRODUCTS[id].desc, tag: LINES[PRODUCTS[id].line], extra: `<span class="needs-line">${t`Needs`} ${SKILL_IDS.map((x, i) => (PRODUCTS[id].needs[i] ? `<span class="skill skill-${x}" aria-label="${t(SKILLS[x].name)}">${icon(`skill:${x}`)}${PRODUCTS[id].needs[i]}</span>` : '')).join('')}</span>${set ? `<span class="combo on">${t`Matching set: +${set} Hype`}</span>` : ''}`, side: PRODUCTS[id].cost ? fmt(game.cost(PRODUCTS[id].cost)) : t`Free`, note: why, data: { act: 'launch', id }, disabled: !!why });
    }).join('')}</div>` };
}

/** Which product or person an Action, a Power or a Perk is for. */
function targets(game, a, chosen) {
  const list = game.targetsOf(a);
  if (a.target === 'product') return `<div class="targets">${list.map((p) => `<button class="target ${p.uid === chosen ? 'on' : ''}" data-act="target" data-id="${p.uid}" aria-pressed="${p.uid === chosen}">${picture(`product:${p.id}`)}<b>${esc(t(productName(p)))}</b></button>`).join('')}</div>`;
  if (a.target === 'person') return `<div class="targets people">${list.map((e) => `<button class="target ${e.id === chosen ? 'on' : ''}" data-act="target" data-id="${e.id}" aria-pressed="${e.id === chosen}">${face(e, game.isOut(e))}<b class="skill-${bestSkill(e)}">${shortName(e)} ${e.level}</b></button>`).join('')}</div>`;
  return '';
}
export const firstTarget = (game, a) => { const x = a.target && game.targetsOf(a)[0]; return x ? x.uid || x.id : null; };
const THEN = { happy: () => t`Happy`, learn: () => t`Learns`, fine: () => t`Fine again`, unhappy: () => t`Unhappy`, left: () => t`LEAVES` };
const reactions = (game, tags) => {
  const list = game.feelings(tags);
  return list.length ? `<div class="reacts">${list.map(({ e, by, then }) => { const x = game.person(e); return `<div class="react ${by > 0 ? 'good' : 'bad'}">${face(x)}<span><b>${shortName(x)} ${icon(by > 0 ? 'ui:love' : 'ui:hate')}</b>${THEN[then]()}</span></div>`; }).join('')}</div>` : '';
};
/** What an Action is about: what people love or hate, and what makes a Play. */
const countsAs = (a) => `<div class="tags"><i class="tag">${t(KINDS[a.kind])}</i>${(a.tags || []).map(topicTag).join('')}</div>`;
function actionSheet({ game, sheet: at }) {
  const o = game.s.offers[at.i];
  if (!o || o.done) return '';
  const a = ACTIONS[o.id];
  const why = game.whyNotOffer(at.i);
  const to = at.target || firstTarget(game, a);
  const { ball } = game;
  const right = game.counters(a);
  const counter = ball && game.s.ap > 0; // costs no cash there
  const sure = !a.gamble && !a.later && !why;
  const next = game.s.ap > 0 && game.playWith([o.id]);
  return { side: `${big(`action:${o.id}`)}${countsAs(a)}${next ? `<p class="next-play">${t`With this, your Play is`} <b>${esc(t(next.name))}</b> ${t`+${next.hype} Hype`}</p>` : ''}<button class="btn quiet" data-act="hold" data-i="${at.i}">${o.held ? t`LET IT GO` : t`HOLD IT FOR NEXT QUARTER`}</button>`,
    main: `<div class="row between"><h1>${esc(t(a.name))}</h1><strong class="big gold">${costOf(game, a)}</strong></div>${joke(a.joke)}<p class="rule">${esc(t(textOf(game, a.desc)))}</p>${comboLine(a, game.isCombo(a))}${setsLine(sets(game, o))}
    ${targets(game, a, to)}${reactions(game, a.tags)}
    ${sure ? preview(game, (h) => h.take(at.i, to)) : a.gamble && !why ? `<p class="muted">${t`There is luck in this one. Nobody can tell you how it ends.`}</p>` : ''}
    ${counter ? `<p class="muted">${right ? t`<b>${esc(t(game.ballDef(ball.id).title))}</b> is weak against this. Play it there and it won't come, and you get ${signedK(game.handledPay)} Revenue.` : t`Or play it on <b>${esc(t(game.ballDef(ball.id).title))}</b>. It won't come, but the Action does nothing else.`}</p>` : ''}`,
    foot: `<div class="do">${counter ? `<button class="btn on-ball ${right ? 'right' : ''}" data-act="counter" data-i="${at.i}">${t`ON THE CURVEBALL`}</button>` : ''}<button class="btn primary" data-act="take" data-i="${at.i}" data-to="${to || ''}" ${why ? 'disabled' : ''}>${why ? esc(t(why)) : t`DO IT`}</button></div>` };
}
/** A Curveball before it arrives: what it would ask, and how to keep it away. */
function ballSheet({ game, sheet: at }) {
  const ball = game.s.curveballs[at.i];
  if (!ball) return '';
  const now = game.look(ball);
  const { ahead } = game.s;
  return { side: `${big(`curveball:${ball.id}`)}${ahead ? `<small>${t`NEXT QUARTER`}</small><b class="ahead">${esc(t(game.ballDef(ahead).title))}</b> ${topicTag(game.ballDef(ahead).weak)}<p class="muted">${t`Unless a scandal gets there first. That chance is your Skeleton risk.`}</p>` : ''}`,
    main: `<h1>${esc(t(now.title))}</h1>${now.p ? `<div class="about">${t`About`} <b>${esc(t(productName(now.p)))}</b></div>` : ''}${joke(now.text)}
    ${ball.handled ? `<p class="rule">${t`You have handled this one.`}</p>` : `<p class="rule">${t`Play any Action on it and it won't come. If the Action is about ${t(TOPICS[now.def.weak])}, you also get ${signedK(game.handledPay)} Revenue.`}</p>
    <h2>${t`IF IT COMES, YOU PICK ONE`}</h2>${game.choices(now).map((o) => stat(esc(t(o.label)), '', esc(priced(game, o.c.cost, o.desc)))).join('')}`}` };
}
function powerSheet({ game, sheet: at }) {
  const a = game.cls.abilities.find((x) => x.id === at.id);
  const why = game.whyNotPower(a);
  const to = at.target || firstTarget(game, a);
  return { side: big(`power:${a.id}`), main: `<div class="row between"><h1>${esc(t(a.name))}</h1>${a.cost ? `<strong class="big gold">${fmt(game.cost(a.cost))}</strong>` : ''}</div><p class="rule">${esc(t(textOf(game, a.desc)))}</p>${targets(game, a, to)}`,
    foot: `<button class="btn primary wide" data-act="power" data-id="${a.id}" data-to="${to || ''}" ${why ? 'disabled' : ''}>${why ? esc(t(why)) : t`USE IT`}</button>` };
}
/** A Perk you have: its button, its place in the row, and what it's worth to somebody else. */
function perkSheet({ game, sheet: at, armed }) {
  const p = PERKS[at.id];
  const why = game.whyNotPerk(at.id);
  const to = p.use?.target ? at.target || firstTarget(game, p.use) : null;
  const i = game.s.perks.indexOf(at.id);
  const move = (by, label, aria) => `<button class="btn quiet" data-act="moveperk" data-id="${at.id}" data-by="${by}" aria-label="${aria}" ${i + by < 0 || i + by >= game.s.perks.length ? 'disabled' : ''}>${label}</button>`;
  return { side: `${big(`perk:${at.id}`)}<p class="muted">${t`Perks go off from left to right. This one is number ${i + 1} of ${game.s.perks.length}.`}</p>`,
    main: `${perkAbout(game, at.id, game.tier(at.id))}${p.status ? `<p class="perk-status">${esc(t(p.status(game)))}</p>` : ''}${p.use ? targets(game, p.use, to) : ''}`,
    foot: game.canRearrange ? `<div class="do">${move(-1, '◂', t`Move left`)}${move(1, '▸', t`Move right`)}<button class="btn quiet ${armed === at.id ? 'danger' : ''}" data-act="sellperk" data-id="${at.id}">${armed === at.id ? t`SURE? TAP AGAIN` : t`SELL FOR ${fmt(game.sellPrice(at.id))}`}</button>${p.use && game.s.phase === 'plan' ? `<button class="btn primary" data-act="useperk" data-id="${at.id}" data-to="${to || ''}" ${why ? 'disabled' : ''}>${esc(t(why || p.use.label))}</button>` : ''}</div>` : '' };
}
const perkAbout = (game, id, tier) => `<h1>${esc(t(PERKS[id].name))}</h1><div class="tags">${PERKS[id].tiers ? `<i class="tag gold">${t(TIER_NAMES[tier])}</i>` : ''}${perkTag(id) ? `<i class="tag">${esc(perkTag(id))}</i>` : ''}</div>${joke(PERKS[id].joke)}<p class="rule">${esc(t(textOf(game, PERKS[id].desc, tier)))}</p>`;

// ---------------------------------------------------------------- how it adds up
/** Every Play there is, the one you have now, and what each is worth to you. */
function playsSheet({ game }) {
  const now = game.play;
  return { main: `<h1>${t`YOUR PLAY`}</h1><p class="muted">${t`What your Actions this quarter have in common. Only the best Play counts. A Playbook from the shop raises its level for the run.`}</p>
    ${Object.entries(PLAYS).reverse().map(([id, p]) => { const at = game.s.plays[id] || 1; return `<div class="stat ${now?.id === id ? 'now' : ''}"><span>${esc(t(p.name))}${at > 1 ? ` <i class="tag gold">${t`Level ${at}`}</i>` : ''}<small>${esc(t(p.desc))}</small></span><b>${t`+${playHype(id, at)} Hype`}</b></div>`; }).join('')}
    <h2>${t`WHAT A CAMPAIGN IS CALLED`}</h2><div class="tags">${Object.entries(CAMPAIGNS).map(([x, name]) => `<span class="camp">${topicTag(x)} ${esc(t(name))}</span>`).join('')}</div>` };
}
const agendaLines = (game, a) => `${a.reward ? `<span class="agenda-line"><i class="tag bad">${t`CATCH`}</i> ${esc(t(textOf(game, a.catch)))}</span><span class="agenda-line"><i class="tag good">${t`BEAT THE TARGET`}</i> ${esc(t(textOf(game, a.reward)))}</span>` : ''}`;
function agendaSheet({ game }) {
  const a = AGENDAS[game.s.agenda];
  if (!a) return '';
  // the Target in the text is next quarter's when you choose, and it already counts by now
  return { side: big(`agenda:${game.s.agenda}`), main: `<h1>${esc(t(a.name))}</h1>${joke(a.joke)}${agendaLines(game, game.s.agenda === 'stretch' ? { ...a, catch: t`The Target is 20% higher.` } : a)}` };
}
const directorFace = (id) => `<span class="dir-face">${picture(`director:${id}`, { small: true })}</span>`;

/** Revenue x Hype, line by line. In the Plan it stops before the Perks. */
function countSheet({ game }) {
  const { s } = game;
  const done = s.phase === 'after' && s.report;
  const now = done ? s.report : game.paper();
  return { main: `<h1>${t`HOW IT ADDS UP`}</h1><p class="muted">${t`Profit is Revenue × Hype. Hype starts at 10.`} ${done ? '' : t`Your Perks go off after all of this, from left to right.`}</p>${stepRows(game, now.steps)}
    <div class="stat now"><span>${fmtK(now.rev)} × ${r1(now.hype)}</span><b>${fmt(now.profit)}</b></div>` };
}

// ---------------------------------------------------------------- what's coming
/** Every Target of the run, and the offer to raise this one yourself. */
function targetsSheet({ game }) {
  const { s } = game;
  const why = game.whyNotRaise();
  const pays = RAISE.pays[s.raised];
  return { side: `<h2>${t`RAISE IT YOURSELF`}</h2><p>${pays ? t`${Math.round((RAISE.by - 1) * 100)}% higher, this quarter only. Beat it and your budget is ${fmt(pays)} bigger. There is no way back.` : t`You have raised it three times. People are looking at you.`}</p>${s.raised ? `<p class="gold">${t`Raised ${s.raised}×. Worth ${fmt(game.raisePays)} if you beat it.`}</p>` : ''}
      <button class="btn primary wide" data-act="raise" ${why ? 'disabled' : ''}>${why ? esc(t(why)) : t`RAISE IT TO ${fmt(game.target() * RAISE.by)}`}</button>`,
    main: `<h1>${t`THE TARGETS`}</h1><p class="muted">${t`Known from day one. Beating one by a lot doesn't raise the next.`}</p>
    ${Array.from({ length: MAX_QUARTERS }, (_, i) => i + 1).map((q) => { const was = s.history[q - 1]; return `<div class="stat ${q === s.quarter ? 'now' : ''}"><span>${t`Q${q}`}${BOARD_QUARTERS.includes(q) ? `<small>${t`Then the Board meets`}</small>` : ''}</span>${was ? `<b class="${tone(was.hit)}">${fmt(was.profit)} / ${fmt(was.target)}</b>` : `<b>${fmt(game.target(q))}</b>`}</div>`; }).join('')}` };
}
const nextBoard = (game) => { const nb = game.s.nextBoard; return nb && nb.quarter >= game.s.quarter && !game.s.board ? nb : null; };
function directorsList(game) {
  const nb = nextBoard(game);
  if (!nb) return '';
  return `<div class="dirs">${nb.ids.map((id) => { const d = DIRECTORS[id]; const n = Math.max(1, patienceOf(game, id, nb.quarter)); return `<div class="dir">${directorFace(id)}<b>${esc(t(d.name))}</b><small>${t`Hates`}</small><span class="hates">${esc(t(d.hates))}</span><small>${t`Listens to`}</small>${skillName(d.likes)}${pips(n, n, 'left')}</div>`; }).join('')}</div>`;
}
const boardStakes = (q) => (q >= MAX_QUARTERS ? t`Win and you ring the bell. Lose and the company goes public without you.` : t`Win and they wipe a Strike and allow one more release. Lose and they sell your best product.`);
/** What changes in the quarter before the meeting, and whose idea it was. */
const boardRule = (nb) => `<p class="rule">${t`Their Rule for Q${nb.quarter}: ${esc(t(DIRECTORS[nb.ids[0]].desc))}`} <small>${t`It was ${esc(t(DIRECTORS[nb.ids[0]].name))}'s idea.`}</small></p>`;
function directorsSheet({ game }) {
  const nb = nextBoard(game);
  return nb ? { main: `<h1>${t`THE BOARD MEETS AFTER Q${nb.quarter}`}</h1>${boardRule(nb)}${directorsList(game)}<p class="muted">${t`Talk ${NEEDED} of 3 out of all their patience, in ${ROUNDS} rounds. What they hate gives them more of it.`} ${boardStakes(nb.quarter)}</p>` } : '';
}

// ---------------------------------------------------------------- menu, stats and feed
function menuSheet(ui) {
  const { game } = ui;
  const go = (kind, label, key, n = '') => `<button class="btn menu-item" data-act="sheet" data-kind="${kind}"><b>${icon(key)} ${label}${n}</b></button>`;
  return { side: `<div class="sheet-ceo">${portrait(game.s.classId)}</div><b class="center company">${esc(game.s.company)}</b><small class="center">${t`seed ${esc(game.s.seed)}`}</small>`,
    main: `<h1>${t`MENU`}</h1><div class="menu">${go('stats', t`Stats`, 'ui:stats')}${go('feed', t`Company Feed`, 'ui:feed', ui.unread ? ` (${Math.min(99, ui.unread)})` : '')}${nextBoard(game) ? go('directors', t`The Board`, 'ui:board') : ''}${go('plays', t`Your Plays`, 'ui:challenge')}
      <button class="btn menu-item" data-act="music"><b>${icon(ui.music ? 'ui:music-on' : 'ui:music-off')} ${ui.music ? t`Music is on` : t`Music is off`}</b></button><button class="btn menu-item" data-act="share"><b>${icon('ui:share')} ${t`Challenge a friend`}</b></button><button class="btn menu-item" data-act="quit"><b>${icon('ui:quit')} ${t`New run`}</b></button></div>${languagePicker()}` };
}
function statsSheet(ui) {
  const { game } = ui;
  const { s, cls } = game;
  const nb = nextBoard(game);
  return { side: `<div class="sheet-ceo">${portrait(s.classId)}</div><b class="center">${esc(t(cls.name))}</b><small class="center company">${t`CEO of ${esc(s.company)}`}</small><ul class="good">${cls.pros.map((p) => `<li>${esc(t(p))}</li>`).join('')}</ul><ul class="bad">${cls.cons.map((p) => `<li>${esc(t(p))}</li>`).join('')}</ul>`,
    main: `<h1>${t`STATS`}</h1>
    ${stat(t`Headcount`, s.headcount, t`Everyone whose name you don't know. More people, more Revenue. Costs ${fmtK(game.headPayroll())} a quarter.`)}
    ${stat(t`Morale`, Math.round(s.morale), t`+1 Hype for every 20 over 50, and −1 for every 20 under. Under 25, people get unhappy.`, s.morale < 30 ? 'bad' : '')}
    ${stat(t`Rep`, Math.round(s.rep), t`What the public thinks. +1 Hype for every 25 over 50, and −1 for every 25 under.`, s.rep < 25 ? 'bad' : '')}
    ${stat(t`Skeleton risk`, `${Math.round(s.skeletons)}%`, t`The chance that the next Curveball is a scandal.`, s.skeletons > 25 ? 'bad' : '')}
    ${stat(esc(t(cls.meter.label)), Math.round(s.c.meter))}
    ${stat(t`Pay`, fmtK(-game.payroll()), t`${fmtK(game.headPayroll())} for headcount, ${fmtK(game.peoplePay())} for your people. It comes off Revenue.`)}
    ${stat(t`Total profit`, fmt(s.totalProfit))}${stat(t`Your pay`, fmt(s.comp), '', 'good')}
    ${s.graveyard.length ? stat(t`Graveyard`, s.graveyard.length, s.graveyard.map((x) => esc(t(productName(x)))).join(', ')) : ''}
    ${payroll(game)}${s.people.map((e) => `<div class="mini"><span class="to-face">${face(e, game.isOut(e))}</span><span class="grow"><b>${esc(t(e.name))}</b>${skillTags(e)}</span><span class="tags">${[e.quirk, ...e.promos].map((q) => quirkBadge(q, ability(q).name)).join('')}</span></div>`).join('')}
    ${nb ? `<h2>${t`THE BOARD MEETS AFTER Q${nb.quarter}`}</h2>${boardRule(nb)}${directorsList(game)}` : ''}
    ${chart(game)}` };
}
function feedSheet({ game }) {
  return { main: `<h1>${t`COMPANY FEED`}</h1><div class="log">${[...game.s.log].reverse().map((e) => `<div class="entry ${e.kind}"><span class="q">${t`Q${e.q}`}</span>${icon(e.id)} ${esc(t(e.msg))}</div>`).join('')}</div>` };
}
/** Every language under its own name, so you can find yours when the screen is in one you can't read. */
const languagePicker = () => `<div class="seg languages" role="group" aria-label="${t`Language`}">${Object.entries(LANGUAGES).map(([id, l]) => `<button class="${id === language() ? 'on' : ''}" data-act="language" data-id="${id}" lang="${id}" aria-pressed="${id === language()}">${esc(l.name)}</button>`).join('')}</div>`;

// ================================================================ Run: stopped for something
function stoppedScreen(ui) {
  const { game } = ui;
  const now = game.stopNow();
  if (!now) return ''; // only for a blink: the count is about to start
  const drama = now.kind === 'drama';
  const powers = game.powers('stop').filter((a) => !game.whyNotPower(a));
  return `<section class="stop is-${now.kind}"><div class="stop-side"><div class="stop-pic">${picture(`${now.kind}:${now.id}`)}</div>${drama ? `<div class="stop-who">${face(now.e)}<span><b>${esc(t(now.e.name))}</b>${skillTags(now.e)}</span></div>` : ''}</div>
      <div class="stop-main"><div class="stop-head">${icon(`type:${now.kind}`)} ${drama ? t`STAFF DRAMA` : t`CURVEBALL`} <span>${t`Week ${game.s.week}`}</span></div>
      <h1>${esc(t(now.title))}</h1>${now.p ? `<div class="about">${t`About`} <b>${esc(t(productName(now.p)))}</b></div>` : ''}
      <p class="joke">${esc(t(now.text))}</p>
      ${game.choices().map((o, i) => choiceButton({ label: o.label, desc: priced(game, o.c.cost, o.desc), data: { act: 'answer', i }, disabled: o.locked })).join('')}
      ${powers.map((a) => `<button class="btn choice power" data-act="power" data-id="${a.id}"><b>▸ ${t`CEO Power: ${esc(t(a.name))}`}</b><span>${esc(t(textOf(game, a.desc)))}</span></button>`).join('')}</div>
    </section>`;
}

// ================================================================ After
function afterScreen(ui) {
  const { game } = ui;
  if (!ui.read) return resultsHtml(game);
  const { now } = game;
  return now.kind === 'promote' ? promoteScreen(game, now) : now.kind === 'board' ? boardScreen(ui) : now.kind === 'agenda' ? agendaScreen(ui) : shopScreen(ui);
}
function promoteScreen(game, now) {
  const e = game.person(now.emp);
  return `<section class="stop is-good"><div class="stop-side"><div class="moment-pic">${face(e)}<span class="stamp">${t`LEVEL ${e.level}`}</span></div>${skillTags(e)}</div>
    <div class="stop-main"><h1>${esc(t(e.name))}</h1>${joke(jokeOf(e))}<h2>${t`PROMOTE THEM TO...`}</h2>
    ${now.picks.map((id, i) => choiceButton({ label: PROMOTIONS[id].name, desc: t(PROMOTIONS[id].desc), data: { act: 'promote', i } })).join('')}
    <p class="muted">${t`They keep it for the run. The next one comes at level 5, together with the title of Vice President.`}</p></div></section>`;
}
/** How many levels are on the payroll, against the limit. */
const payroll = (game) => `<div class="head"><h2>${t`YOUR PEOPLE`}</h2><span class="left">${game.s.people.length}/${MAX_PEOPLE}</span></div><div class="payroll"><span class="track-plain"><i class="me ${game.levels > game.payrollMax ? 'too-many' : ''}" style="width:${Math.min(100, Math.round((game.levels / game.payrollMax) * 100))}%"></i></span><small>${t`Payroll: ${game.levels} of ${game.payrollMax} levels. The limit goes up by 2 every quarter.`}</small></div>`;
// ---------------------------------------------------------------- the shop
const price = (n) => (n ? fmt(n) : t`Free`);
/** Three shelves: Perks, people, and things that happen once. Your own Perks stay on top, to sell or to move. */
function shopScreen(ui) {
  const { game } = ui;
  const { s } = game;
  const { shop } = s;
  const ware = (kind, i, key, name, cost, sold, why, note = '', pic = picture(key)) => `<button class="ware is-${kind} ${sold ? 'sold' : why ? 'no' : ''}" data-act="sheet" data-kind="${kind}" data-i="${i}" ${sold ? 'disabled' : ''}>${pic}<span class="ware-text"><b>${esc(name)}</b>${note ? `<span>${note}</span>` : ''}</span><strong>${sold ? t`SOLD` : price(cost)}</strong></button>`;
  const roomy = shop.perks.length <= 3;
  return `${perkRow(ui, { notes: false })}
    <div class="shop"><div class="shelf perks ${roomy ? 'roomy' : ''}">${shop.perks.map((x, i) => { const up = game.has(x.id) && !x.sold; return ware('sale', i, `perk:${x.id}`, t(PERKS[x.id].name), game.perkPrice(x.id), x.sold, game.whyNotBuy(x.id), `${up ? `<i class="tag gold">${t(TIER_NAMES[game.tier(x.id) + 1])}</i> ` : ''}${roomy ? esc(t(textOf(game, PERKS[x.id].desc, up ? game.tier(x.id) + 1 : 1))) : ''}`); }).join('')}</div>
      <div class="shelf rest">${shop.people.map(({ who, sold }, i) => ware('recruit', i, '', t(who.name), game.hireCost(who), sold, game.hireCost(who) > s.cash, `${skillTags(who)}`, `<span class="ware-face">${face(who)}</span>`)).join('')}${shop.expenses.map((x, i) => ware('expense', i, `expense:${x.id}`, x.play ? t(PLAYS[x.play].name) : t(EXPENSES[x.id].name), game.price(EXPENSES[x.id].cost), x.sold, game.whyNotExpense(i), x.play ? t`Playbook` : '')).join('')}</div></div>
    <div class="foot"><span class="grow muted">${t`Next: Q${s.quarter + 1}, Target ${fmt(game.target(s.quarter + 1))}. Every ${fmt(BUDGET.per)} you keep earns ${fmt(1)}, up to ${fmt(BUDGET.most)}.`}</span><button class="btn quiet" data-act="reroll" ${s.cash < game.rerollCost ? 'disabled' : ''}>${t`NEW STOCK`} <small>${fmt(game.rerollCost)}</small></button><button class="btn primary" data-act="leaveshop">${t`NEXT ▸`}</button></div>`;
}
/** A Perk in the shop. */
function saleSheet({ game, sheet: at }) {
  const x = game.shop?.perks[at.i];
  if (!x || x.sold) return '';
  const why = game.whyNotBuy(x.id);
  const up = game.has(x.id) ? game.tier(x.id) + 1 : 1;
  return { side: `${big(`perk:${x.id}`)}<button class="btn quiet" data-act="banish" data-id="${x.id}" ${game.s.cash < game.banishCost ? 'disabled' : ''}>${t`NEVER AGAIN`} <small>${fmt(game.banishCost)}</small></button>`,
    main: `${perkAbout(game, x.id, up)}${up > 1 ? `<p class="gold">${t`You have this one. Buying it again makes it ${t(TIER_NAMES[up])}.`}</p>` : PERKS[x.id].tiers ? `<p class="muted">${[2, 3].map((n) => `${t(TIER_NAMES[n])}: ${esc(t(textOf(game, PERKS[x.id].desc, n)))}`).join('<br>')}</p>` : ''}${why && !game.freeSlots && up === 1 ? `<p class="bad">${t`All ${SLOTS} slots are taken. Close this, tap one of your Perks, and sell it.`}</p>` : ''}`,
    foot: `<button class="btn primary wide" data-act="buyperk" data-id="${x.id}" ${why ? 'disabled' : ''}>${why ? esc(t(why)) : t`BUY FOR ${price(game.perkPrice(x.id))}`}</button>` };
}
function recruitSheet({ game, sheet: at }) {
  const x = game.shop?.people[at.i];
  if (!x || x.sold) return '';
  const { who } = x;
  const alone = game.whyNotRecruit(who);
  const swaps = alone ? game.s.people.filter((e) => !game.whyNotRecruit(who, e.id)).sort((a, b) => a.level - b.level) : [];
  const out = swaps.find((e) => e.id === at.target) || swaps[0];
  const about = personCard(game, who);
  return { side: about.side, main: `${about.main}<p class="muted">${t`Then ${fmtK(game.payOf(who))} a quarter, off Revenue.`} ${t`Payroll: ${game.levels} of ${game.payrollMax} levels.`}</p>${out ? `<p class="muted">${esc(t(alone))}. ${t`Letting somebody go costs 4 morale.`}</p>` : ''}`,
    foot: `${out ? `<h2>${t`WHO LEAVES TO MAKE ROOM?`}</h2><div class="targets people leaving">${swaps.map((e) => `<button class="target ${e === out ? 'on' : ''}" data-act="target" data-id="${e.id}" aria-pressed="${e === out}">${face(e, game.isOut(e))}<b class="skill-${bestSkill(e)}">${shortName(e)} ${e.level}</b></button>`).join('')}</div>` : ''}<button class="btn primary wide" data-act="recruit" data-i="${at.i}" data-to="${out?.id || ''}" ${alone && !out ? 'disabled' : ''}>${out ? t`SWAP THEM FOR ${price(game.hireCost(who))}` : alone ? esc(t(alone)) : t`HIRE FOR ${price(game.hireCost(who))}`}</button>` };
}
function expenseSheet({ game, sheet: at }) {
  const x = game.shop?.expenses[at.i];
  if (!x || x.sold) return '';
  const d = EXPENSES[x.id];
  const why = game.whyNotExpense(at.i);
  const to = at.target || firstTarget(game, d);
  return { side: big(`expense:${x.id}`), main: `<h1>${esc(t(d.name))}</h1>${joke(d.joke)}<p class="rule">${esc(t(textOf(game, d.desc, x)))}</p>${x.play ? `<p class="muted">${esc(t(PLAYS[x.play].name))}: ${esc(t(PLAYS[x.play].desc))}</p>` : ''}${targets(game, d, to)}`,
    foot: `<button class="btn primary wide" data-act="buyexpense" data-i="${at.i}" data-to="${to || ''}" ${why ? 'disabled' : ''}>${why ? esc(t(why)) : t`BUY FOR ${price(game.price(d.cost))}`}</button>` };
}

/** What the next quarter is about: the safe one, or a risk with a reward. */
function agendaScreen({ game }) {
  const { s } = game;
  return `<div class="stand"><h1>${t`SET THE AGENDA FOR Q${s.quarter + 1}`}</h1><p class="muted">${t`You made ${fmt(s.report.profit)} last quarter. The next Target is ${fmt(game.target(s.quarter + 1))}. The reward only counts if you beat it.`}</p>
    <div class="trio">${s.agendaChoices.map((id) => { const a = AGENDAS[id]; return card({ id: `agenda:${id}`, layout: 'tall', name: a.name, joke: a.joke, text: a.reward ? '' : textOf(game, a.catch), tag: a.reward ? t`Risky` : t`Safe`, tagTone: a.reward ? 'risky' : '', extra: agendaLines(game, a), data: { act: 'agenda', id } }); }).join('')}</div></div>`;
}

function boardScreen({ game, pick = 0 }) {
  const { s } = game;
  const { board } = s;
  const open = board.directors.findIndex((d) => d.left > 0);
  const at = board.directors[pick]?.left > 0 ? pick : Math.max(0, open);
  const d = board.directors[at];
  const row = `<div class="dirs">${board.directors.map((x, i) => `<button class="dir ${x.left <= 0 ? 'won' : i === at && !board.result ? 'on' : ''}" data-act="director" data-i="${i}" ${x.left <= 0 || board.result ? 'disabled' : ''}>${directorFace(x.id)}<b>${esc(t(DIRECTORS[x.id].name))}</b>${x.left > 0 ? `<span class="hates">${t`Hates`}: ${esc(t(DIRECTORS[x.id].hates))}</span>${pips(x.left, x.of, 'left')}` : `<em class="good">${t`Convinced`}</em>`}</button>`).join('')}</div>`;
  const heading = (right) => `<div class="head"><h2>${icon('ui:board')} ${t`BOARD MEETING`}</h2><span class="left">${right}</span></div>`;
  if (board.result) {
    const won = board.result === 'won';
    const last = s.quarter >= MAX_QUARTERS;
    return `<div class="meeting">${heading('')}<div class="room">${row}<div class="table-edge"></div></div><div class="answers center"><div class="verdict ${tone(won)}">${won ? t`THEY SAID YES` : t`THEY SAID NO`}</div>
      <p>${won ? (last ? t`The company is going public. So are you.` : t`A Strike is gone. If you had none, your rep went up. Next quarter you get one more release.`) : last ? t`The company is going public. You are going home.` : board.lost ? t`They sold ${esc(t(board.lost))} to a competitor.` : t`There was nothing to sell, so it is a Strike.`}</p></div>
      <div class="foot"><span class="grow"></span><button class="btn primary" data-act="leaveboard">${t`CONTINUE ▸`}</button></div></div>`;
  }
  const speakers = s.people.map((e) => ({ e, n: argument(game, e, d), gone: board.spoke.includes(e.id) || game.isOut(e) }));
  const over = board.round > ROUNDS || speakers.every((x) => x.gone);
  const last = board.last;
  const quote = last ? (last.who ? t`${esc(t(last.name))} spoke. −${last.n} patience.` : last.n >= 0 ? t`${esc(t(last.name))} worked. −${last.n} patience.` : t`${esc(t(last.name))} did not work. +${-last.n} patience.`) : '';
  return `<div class="meeting">${heading(`${t`Convince ${NEEDED} of 3.`} ${t`Round ${Math.min(board.round, ROUNDS)} of ${ROUNDS}`}`)}
    <div class="room">${row}<div class="table-edge"></div><div class="say"><b>${esc(t(DIRECTORS[d.id].name))}</b> "${esc(t(DIRECTORS[d.id].says))}"${quote ? `<small>${quote}</small>` : ''}</div></div>
    <div class="answers"><h2>${over ? t`EVERYONE HAS SPOKEN` : t`WHO ANSWERS?`}</h2>
    ${over ? `<button class="btn primary wide" data-act="concede">${t`ACCEPT THEIR ANSWER`}</button>` : `<div class="speakers">${speakers.map(({ e, n, gone }) => `<button class="speaker" data-act="argue" data-id="${e.id}" data-i="${at}" ${gone ? 'disabled' : ''}>${face(e, game.isOut(e))}${gone ? '' : `<strong>−${n}</strong>`}<b class="skill-${bestSkill(e)}">${shortName(e)}</b></button>`).join('')}</div>`}
    <h2>${board.pitched ? t`YOU HAVE PITCHED` : t`OR PITCH IT YOURSELF, ONCE`}</h2>
    ${board.pitched ? '' : board.pitches.map((id) => { const p = PITCHES[id]; const why = p.can ? p.can(game) : true; return choiceButton({ label: p.name, desc: `${t(p.desc)}${why === true ? '' : ` ${t(why)}.`}`, data: { act: 'pitch', id, i: at }, disabled: why !== true }); }).join('')}
    <p class="muted">${boardStakes(s.quarter)}</p></div></div>`;
}

// ================================================================ the end
function overScreen({ game }) {
  const { s } = game;
  const kpi = (label, value, cls = '') => `<div class="kpi"><small>${label}</small><b class="${cls}">${value}</b></div>`;
  return `<div class="over"><div class="over-side"><div class="portrait big ${s.over.win ? '' : 'dead'}">${portrait(s.classId)}</div></div>
    <div class="over-main"><div class="verdict ${tone(s.over.win)}">${s.over.win ? t`IPO!!` : t`GAME OVER`}</div><p>${esc(t(s.over.reason))}</p>
    <div class="kpis">${kpi(t`SCORE`, fmt(game.score()))}${kpi(t`QUARTERS`, s.history.length)}${kpi(t`PROFIT`, fmt(s.totalProfit))}${kpi(t`YOUR PAY`, fmt(s.comp), 'good')}</div>
    ${s.vpMade.length ? `<h2>${t`MADE VICE PRESIDENT`}</h2><div class="reacts">${s.vpMade.map((e) => `<div class="react good">${face({ ...e, level: MAX_LEVEL })}<span><b>${esc(t(e.name))}</b>${skillName(e.skill)}</span></div>`).join('')}</div><p class="muted">${t`They can turn up in your next runs.`}</p>` : ''}
    <p class="muted">${t`Golden Parachute Immunity: no matter how this went, you got paid.`}</p>${chart(game)}</div>
    <div class="foot"><button class="btn quiet grow" data-act="share">${t`CHALLENGE A FRIEND`}</button><button class="btn primary grow" data-act="quit">${t`PLAY AGAIN`}</button></div></div>`;
}
export function chart(game) {
  const { s } = game;
  const W = 420; const H = 130; const P = 18;
  const pts = s.history;
  const targets = Array.from({ length: MAX_QUARTERS }, (_, i) => pts[i]?.target ?? game.target(i + 1));
  const vals = [...targets, ...pts.map((p) => p.profit), 0];
  const max = Math.max(...vals) * 1.1;
  const min = Math.min(...vals);
  const x = (q) => Math.round(P + ((q - 1) / (MAX_QUARTERS - 1)) * (W - P * 2));
  const y = (v) => Math.round(H - P - ((v - min) / (max - min || 1)) * (H - P * 2));
  return `<h2><span class="c-profit-key">■</span> ${t`PROFIT vs ${'<span class="c-target">■</span>'} TARGET`}</h2>
    <svg class="chart" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">
      <line x1="${P}" x2="${W - P}" y1="${y(0)}" y2="${y(0)}" class="c-axis" stroke-width="2"/>
      ${targets.map((v, i) => `<rect x="${x(i + 1) - 3}" y="${y(v) - 3}" width="6" height="6" class="c-target"/>`).join('')}
      ${pts.length > 1 ? `<polyline points="${pts.map((p) => `${x(p.q)},${y(p.profit)}`).join(' ')}" class="c-profit" stroke-width="3" shape-rendering="auto"/>` : ''}
      ${pts.map((p) => `<rect x="${x(p.q) - 4}" y="${y(p.profit) - 4}" width="8" height="8" class="${p.hit ? 'c-hit' : 'c-miss'}"/>`).join('')}
      ${targets.map((_, i) => `<text x="${x(i + 1)}" y="${H - 3}" class="c-label" font-size="12" text-anchor="middle">${t`Q${i + 1}`}</text>`).join('')}
    </svg>`;
}

// ================================================================ before a run
/** Start a run, look at what's in the game, or read how it works. */
function startRail(ui) {
  return `<aside class="side start-side"><div class="logo">CEO<br><span>${t`SIMULATOR`}</span></div>
    <div class="seg tabs" role="group" aria-label="${t`Start`}">${[['select', t`NEW RUN`], ['collection', t`COLLECTION`], ['help', t`HOW TO PLAY`]].map(([id, name]) => `<button class="${id === (ui.view === 'plan' ? 'select' : ui.view) ? 'on' : ''}" data-act="view" data-id="${id}" aria-pressed="${id === ui.view}">${name}</button>`).join('')}</div>
    <div class="start-foot">${languagePicker()}<button class="icon-btn" data-act="music" aria-label="${ui.music ? t`Music is on` : t`Music is off`}">${icon(ui.music ? 'ui:music-on' : 'ui:music-off')}</button></div></aside>`;
}
function selectScreen(ui) {
  const { seed, forced } = ui;
  const c = CEOS[ui.cls];
  return `<div class="select"><div class="ceo-tabs" role="group" aria-label="${t`SELECT YOUR CEO`}">${Object.values(CEOS).map((x) => `<button class="ceo-tab ${x.id === c.id ? 'on' : ''}" data-act="ceo" data-id="${x.id}" aria-pressed="${x.id === c.id}">${portrait(x.id)}<b>${esc(t(x.name))}</b></button>`).join('')}</div>
    <div class="ceo-about"><div class="row between"><h1>${esc(t(c.name))}</h1><span class="diff">${esc(t(c.difficulty))}</span></div>
      ${seed ? `<div class="challenge">${icon('ui:challenge')} ${forced && CEOS[forced] ? t`CHALLENGE: seed ${`<b>${esc(seed)}</b>`} as ${`<b>${esc(t(CEOS[forced].name))}</b>`}` : t`CHALLENGE: seed ${`<b>${esc(seed)}</b>`}`}</div>` : ''}
      <p class="quote">${esc(t(c.quote))}</p><p>${esc(t(c.summary))}</p>
      <div class="two"><ul class="good">${c.pros.map((p) => `<li>${esc(t(p))}</li>`).join('')}</ul><ul class="bad">${c.cons.map((p) => `<li>${esc(t(p))}</li>`).join('')}</ul></div></div>
    <div class="foot"><label class="seed"><small>${t`SEED (OPTIONAL)`}</small><input id="seed" placeholder="${t`random`}" value="${esc(seed)}" autocomplete="off" /></label><button class="btn primary grow" data-act="start" data-cls="${c.id}">${t`PLAY AS ${esc(t(c.name).replace('The ', '').toUpperCase())}`}</button></div></div>`;
}
function helpScreen({ scores }) {
  return `<div class="scroll"><h1>${t`HOW TO PLAY`}</h1>
    <p>${t`Launch questionable products, learn a few names, and beat Wall Street's Target for ${MAX_QUARTERS} quarters. Miss it 3 times and you're fired.`}</p>
    <p>${t`<b>The count.</b> Profit is Revenue × Hype. Products and their people make Revenue. Plays, Quirks and Perks make Hype. At the end of a quarter it all goes off, one thing at a time.`}</p>
    <p>${t`<b>Your hand.</b> You draw 5 Actions and play up to 3. Actions that have something in common make a Play, and a Play adds Hype. Twice a quarter you can swap any of them for others.`}</p>
    <p>${t`<b>Products.</b> Each needs its own mix of Tech, Sales and Ops. Cover it and its Demand goes up. Fall short and it drops. Its needs keep growing, so relaunch it or kill it.`}</p>
    <p>${t`<b>Perks.</b> You have ${SLOTS} slots, and they go off from left to right. Put what adds Hype before what multiplies it. Buy a Perk again and it becomes Rare, then Epic.`}</p>
    <p>${t`<b>The shop.</b> After every quarter you spend your budget on Perks, people and one-off expenses. Cash you keep earns interest.`}</p>
    <p>${t`<b>Trouble.</b> You can see the Curveball coming: play an Action on it to keep it away. The Board meets after Q4 and Q8, and bends a rule in the quarter before.`}</p>
    <h2>${t`HIGH SCORES`}</h2>${scores.length ? scores.map((r, i) => `<div class="score-row"><span>${i + 1}.</span><span class="mini-portrait">${portrait(r.cls)}</span><span class="grow">${esc(r.company || '')}<small>${r.win ? t`IPO` : t`fired Q${r.q}`} · ${t`seed ${esc(r.seed)}`}</small></span><b>${fmt(r.score)}</b></div>`).join('') : `<p class="muted">${t`No runs yet. Score = total profit (x1.5 if you IPO).`}</p>`}</div>`;
}

// ---------------------------------------------------------------- the Collection
// What unlocking things will look like once there is something to unlock: for now, all of it counts as unlocked.
const samples = {};
/** A run nobody plays, for texts with a number that depends on the run. */
const sample = (cls = 'pivot') => (samples[cls] ||= Game.newRun(cls, 'collection'));
const shelf = (type, defs, groups, groupOf) => Object.entries(groups).map(([id, name]) => ({ name, items: Object.entries(defs).filter(([, x]) => groupOf(x) === id).map(([key, x]) => ({ key: `${type}:${key}`, name: x.name })) })).filter((x) => x.items.length);
const byCeo = Object.fromEntries(Object.values(CEOS).map((c) => [c.id, c.name]));
/** The shelves, each in groups that belong together. */
const SHELVES = {
  person: { name: () => t`People`, groups: () => shelf('person', Object.fromEntries(CHARACTERS.map((c) => [c.key, c])), LINES, (c) => c.specialty) },
  product: { name: () => t`Products`, groups: () => shelf('product', PRODUCTS, LINES, (p) => p.line) },
  perk: { name: () => t`Perks`, groups: () => shelf('perk', PERKS, { ...Object.fromEntries(Object.entries(PLAYSTYLES).map(([id, x]) => [id, x.name])), any: t`Any playstyle`, ...byCeo }, (p) => p.cls || p.style || 'any') },
  expense: { name: () => t`Expenses`, groups: () => shelf('expense', EXPENSES, { all: t`Expenses` }, () => 'all') },
  action: { name: () => t`Actions`, groups: () => shelf('action', ACTIONS, { ...KINDS, ...byCeo }, (a) => a.cls || a.kind) },
};
export const SHELF_IDS = Object.keys(SHELVES);
const size = (groups) => groups.reduce((n, x) => n + x.items.length, 0);
const tile = ({ key, name }) => { const [type, id] = key.split(':'); return `<button class="tile" data-act="sheet" data-kind="item" data-id="${key}">${type === 'person' ? `<span class="tile-face">${face(makeCharacter(sample(), id))}</span>` : picture(key)}<b>${esc(t(name))}</b></button>`; };
function collectionScreen(ui) {
  const all = Object.values(SHELVES).reduce((n, x) => n + size(x.groups()), 0);
  const groups = SHELVES[ui.shelf].groups();
  return `<div class="collection"><div class="seg shelves" role="group" aria-label="${t`Collection`}">${Object.entries(SHELVES).map(([id, x]) => `<button class="${id === ui.shelf ? 'on' : ''}" data-act="shelf" data-id="${id}" aria-pressed="${id === ui.shelf}">${x.name()}<small>${size(x.groups())}</small></button>`).join('')}</div>
      <div class="scroll"><div class="unlocked"><b>${t`${all} of ${all} unlocked`}</b><span class="track-plain"><i class="me" style="width:100%"></i></span></div><p class="muted">${t`Everything that can turn up in a run. Nothing is locked yet.`}</p>
      ${groups.map((x) => `<div class="head"><h2>${esc(t(x.name))}</h2><span class="left">${x.items.length}/${x.items.length} <i class="good">✓</i></span></div><div class="tiles">${x.items.map(tile).join('')}</div>`).join('')}</div></div>`;
}
/** One thing from the Collection, as you'd meet it in a run. */
function itemSheet({ sheet: at }) {
  const [type, id] = at.id.split(':');
  const stamp = `<i class="tag good">✓ ${t`UNLOCKED`}</i>`;
  if (type === 'person') { const about = personCard(sample(), makeCharacter(sample(), id)); return { side: about.side, main: `${about.main}<p class="tags">${stamp}</p>` }; }
  const x = { product: PRODUCTS, perk: PERKS, action: ACTIONS, expense: EXPENSES }[type][id];
  const game = sample(x.cls);
  const tags = [x.cls ? CEOS[x.cls].name : '', type === 'product' ? LINES[x.line] : type === 'perk' ? perkTag(id) : ''].filter(Boolean);
  const cost = type === 'perk' ? t`Costs ${fmt(game.basePrice(id))} in the shop.` : type === 'expense' ? t`Costs ${fmt(game.price(x.cost))} in the shop.` : typeof x.cost === 'number' && x.cost ? t`Costs ${fmt(game.cost(x.cost))}.` : t`Free.`;
  return { side: `${big(at.id)}${type === 'action' ? countsAs(x) : ''}`, main: `<h1>${esc(t(x.name))}</h1><p class="tags">${stamp}${tags.map((n) => `<i class="tag">${esc(t(n))}</i>`).join('')}</p>
    ${joke(x.joke)}<p class="rule">${esc(t(textOf(game, x.desc)))}</p>
    ${x.tiers ? [2, 3].map((n) => `<p><i class="tag gold">${t(TIER_NAMES[n])}</i> ${esc(t(textOf(game, x.desc, n)))}</p>`).join('') : ''}
    ${type === 'product' ? `<div class="needs-line">${t`Needs`} ${SKILL_IDS.map((k, i) => (x.needs[i] ? `<span class="skill skill-${k}" aria-label="${t(SKILLS[k].name)}">${icon(`skill:${k}`)}${x.needs[i]}</span>` : '')).join('')}</div>` : ''}
    ${type === 'action' ? comboLine(x, false) : ''}<p class="muted">${cost}</p>` };
}
