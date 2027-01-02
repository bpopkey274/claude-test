// Every screen as HTML. It reads the game and the screen state (`ui`, kept by main.js) and never changes either.
//   ui: { game, view: 'plan' | 'collection', shelf, sheet, read, pick, armed, banishing, unread, music, forced, seed }
// All rules live in engine.js; everything visual comes from art/. Layout rules: docs/ui.md.
import { Game, MAX_QUARTERS, WEEKS, fmt } from './engine.js';
import { CEOS } from './ceos.js';
import { ACTIONS, KINDS, AFTER, setsUp } from './actions.js';
import { AGENDAS, SAFE } from './agendas.js';
import { PERKS, TIER_NAMES, STYLES as PLAYSTYLES } from './perks.js';
import { PRODUCTS, STAGES, SKILL_IDS, LINES, def, stageOf, productName } from './products.js';
import { SKILLS, QUIRKS, PROMOTIONS, TOPICS, CHARACTERS, MAX_PEOPLE, MAX_LEVEL, MAX_SKILL, TEAM, bestSkill, jokeOf, makeCharacter } from './people.js';
import { DIRECTORS, PITCHES, BOARD_QUARTERS, ROUNDS, NEEDED, argument, patienceOf } from './board.js';
import { icon, portrait } from '../art/index.js';
import { esc, card, picture, choiceButton, quirkBadge, shortName, skillTags, skillName, lineTag, pips, face, demandBar, drift } from './ui.js';
import { raceHtml, resultsHtml } from './results.js';
import { LANGUAGES, language, t } from './i18n.js';
import { signed } from './util.js';

const ability = (id) => QUIRKS[id] || PROMOTIONS[id];
const tone = (ok) => (ok ? 'good' : 'bad');

// ================================================================ the frame
export function page(ui) {
  const { game } = ui;
  if (!game) return `${ui.view === 'collection' ? collectionScreen(ui) : selectScreen(ui)}${ui.sheet ? sheet(ui) : ''}`;
  const { s } = game;
  const body = s.phase === 'draft' ? draftScreen(ui)
    : s.phase === 'plan' ? planScreen(ui)
      : s.phase === 'run' ? stoppedScreen(ui)
        : s.phase === 'after' ? afterScreen(ui) : overScreen(ui);
  return `${topbar(ui)}<main class="screen">${body}</main>${ui.sheet ? sheet(ui) : ''}`;
}

export function topbar(ui) {
  const s = ui.game?.s;
  return `<header class="topbar">
    <div class="brand">CEO<span>SIM</span></div>
    ${s ? `<span class="chip">${t`Q${s.quarter}/${MAX_QUARTERS}`}</span><b class="strikes" role="img" aria-label="${t`${s.strikes} of ${s.maxStrikes} Strikes`}">${'■'.repeat(Math.min(s.strikes, s.maxStrikes))}<span>${'□'.repeat(Math.max(0, s.maxStrikes - s.strikes))}</span></b>` : ''}
    <div class="spacer"></div>
    ${s ? `<button class="icon-btn" data-act="sheet" data-kind="stats" aria-label="${t`Stats`}">${icon('ui:stats')}</button>
    <button class="icon-btn" data-act="sheet" data-kind="feed" aria-label="${t`Feed`}">${icon('ui:feed')}${ui.unread ? `<i class="badge">${Math.min(99, ui.unread)}</i>` : ''}</button>` : ''}
    <button class="icon-btn ${ui.music ? 'on' : ''}" data-act="music" aria-label="${t`Toggle music`}">${icon(ui.music ? 'ui:music-on' : 'ui:music-off')}</button>
    ${s ? `<button class="icon-btn" data-act="quit" aria-label="${t`New run`}">${icon('ui:close')}</button>` : ''}
  </header>`;
}
export const phaseBar = (n) => `<div class="phase">${[t`PLAN`, t`RUN`, t`AFTER`].map((x, i) => `<span class="${i === n ? 'now' : i < n ? 'done' : ''}">${x}</span>`).join('')}</div>`;

function hud({ game }) {
  const { s } = game;
  const forecast = game.forecast();
  const target = game.target();
  return `<section class="hud">
    <div class="portrait">${portrait(s.classId)}</div>
    <div><small>${t`CASH`}</small><b class="${s.cash < 2 ? 'bad' : ''}">${fmt(s.cash)}</b></div>
    <button class="hud-target" data-act="sheet" data-kind="targets"><small>${t`TARGET`} ▸</small><b>${fmt(target)}</b></button>
    <div class="hud-forecast"><small>${t`FORECAST`}</small><b class="${tone(forecast >= target)}" data-forecast="${forecast}">${fmt(forecast)}</b></div>
  </section>`;
}
const meterName = (cls) => t(cls.meter.label.split(' ').pop());
/** The four numbers that everything else depends on. Tap for what each one does. */
function vitals({ game }) {
  const { s, cls } = game;
  const cell = (label, value, bad) => `<span class="${bad ? 'bad' : ''}"><small>${label}</small><b>${value}</b></span>`;
  return `<button class="vitals" data-act="sheet" data-kind="stats" aria-label="${t`Stats`}">
    ${cell(t`Morale`, Math.round(s.morale), s.morale < 30)}${cell(t`Rep`, Math.round(s.rep), s.rep < 25)}${cell(t`Skeletons`, `${Math.round(s.skeletons)}%`, s.skeletons > 25)}${cell(meterName(cls), Math.round(s.c.meter))}
  </button>`;
}
const perkStrip = ({ game }) => (game.s.perks.length ? `<div class="perks" aria-label="${t`Your Perks`}">${game.s.perks.map((id) => `<button class="perk-chip ${game.whyNotPerk(id) ? '' : 'ready'}" data-act="sheet" data-kind="perk" data-id="${id}" aria-label="${esc(t(PERKS[id].name))}">${picture(`perk:${id}`, { small: true })}</button>`).join('')}</div>` : '');

// ================================================================ picking a Perk, before Q1 and after every quarter
const perkTag = (id) => (PERKS[id].duo ? t`Duo: ${PERKS[id].duo.map((x) => t(PLAYSTYLES[x].name)).join(' + ')}` : PERKS[id].style ? t(PLAYSTYLES[PERKS[id].style].name) : '');
/** One you have already comes back a tier higher. */
function perkCard(game, id, banishing) {
  const p = PERKS[id];
  const up = game.has(id) ? game.tier(id) + 1 : 1;
  return card({ id: `perk:${id}`, name: p.name, joke: p.joke, text: textOf(game, p.desc, up), tag: [up > 1 ? t(TIER_NAMES[up]) : '', perkTag(id)].filter(Boolean).join(' · '), tagTone: p.duo || up > 1 ? 'risky' : '', data: { act: banishing ? 'banish' : 'perk', id } });
}
const perkPicker = ({ game, banishing }) => `${banishing ? `<p class="bad tight">${t`Tap the Perk you never want to see again this run.`}</p>` : ''}
    <div class="cards ${banishing ? 'banishing' : ''}">${game.s.perkChoices.map((id) => perkCard(game, id, banishing)).join('')}</div>
    <div class="vetoes"><button class="btn quiet" data-act="vetoperks" ${game.s.vetoes ? '' : 'disabled'}>${t`SHOW OTHERS`}<span>${t`1 Veto`}</span></button><button class="btn quiet" data-act="banishing" ${game.s.vetoes ? '' : 'disabled'}>${banishing ? t`KEEP THEM ALL` : t`BANISH ONE`}<span>${t`1 Veto`}</span></button></div>${vetoLine(game)}`;
const vetoLine = (game) => `<p class="muted tight center">${game.s.vetoes === 1 ? t`You have 1 Veto left.` : t`You have ${game.s.vetoes} Vetoes left.`} ${t`Every Target you beat gives one.`}</p>`;
function draftScreen(ui) {
  return `<div class="pad"><h1>${t`PICK A PERK`}</h1>
    <p class="muted tight">${t`You keep it for the whole run. Perks from a playstyle you already have show up more often.`}</p>${perkPicker(ui)}</div>`;
}

// ================================================================ Plan
function planScreen(ui) {
  const { game } = ui;
  const { s } = game;
  const waiting = s.people.filter((e) => !e.on);
  const strip = (kind, key, text) => `<button class="strip" data-act="sheet" data-kind="${kind}">${icon(key)} <b class="grow">${text}</b>▸</button>`;
  return `${phaseBar(0)}${hud(ui)}${vitals(ui)}
    ${s.curveballs.map((b, i) => ballStrip(game, b, i)).join('')}
    ${BOARD_QUARTERS.includes(s.quarter) ? strip('directors', 'ui:board', t`The Board meets after this quarter`) : ''}
    ${s.agenda && s.agenda !== SAFE ? strip('agenda', 'type:agenda', esc(t(AGENDAS[s.agenda].name))) : ''}
    ${perkStrip(ui)}
    ${waiting.length ? `<div class="waiting"><small>${t`Waiting for a product`}</small><div class="team">${waiting.map((e) => mate(game, e)).join('')}</div></div>` : ''}
    <div class="prods">${s.products.map((p) => productCard(game, p)).join('')}
    ${game.freeFloors > 0 ? `<button class="prod-new ${s.releases ? '' : 'no'}" data-act="sheet" data-kind="launch"><b>${t`+ LAUNCH SOMETHING`}</b><span>${s.releases ? game.freeFloors > 1 ? t`${game.freeFloors} floors are free` : t`One floor is free` : t`No release left`}</span></button>` : ''}</div>
    <div class="offers powers">${game.powers('plan').map((a) => powerRow(game, a)).join('')}</div>
    <div class="bar hand-bar"><div class="hand-head"><span><b>${t`YOUR HAND`}</b>${s.ap ? t`Play ${s.ap}` : t`All played`} ${pips(s.ap, Math.max(s.ap, s.apMax))}</span><button class="btn primary" data-act="run">${t`RUN ▸`}</button></div>
      <div class="hand">${s.offers.map((o, i) => handCard(game, o, i)).join('')}</div></div>`;
}
/** What's coming this quarter, and what to do about it. */
function ballStrip(game, ball, i) {
  const now = game.look(ball);
  return `<button class="ball ${ball.handled ? 'handled' : ''}" data-act="sheet" data-kind="ball" data-i="${i}">${picture(`curveball:${ball.id}`)}
    <span class="grow"><small>${ball.handled ? t`HANDLED` : t`CURVEBALL ON ITS WAY`}</small><b>${esc(t(now.title))}</b>${ball.handled ? '' : `<span>${t`Weak against ${t(TOPICS[now.def.weak])}`}</span>`}</span>▸</button>`;
}
/** An Action in your hand: its picture, its name, its price, and what's special about it now. */
function handCard(game, o, i) {
  const a = ACTIONS[o.id];
  const why = game.whyNotOffer(i);
  const mark = o.done ? '' : game.counters(a) ? t`HANDLES IT` : game.isCombo(a) ? t`COMBO` : o.held ? t`HELD` : '';
  return `<button class="hand-one is-${a.kind} ${o.done ? 'done' : why ? 'no' : ''}" data-act="sheet" data-kind="action" data-i="${i}" ${o.done ? 'disabled' : ''}>
    ${picture(`action:${o.id}`)}<b>${esc(t(a.name))}</b><strong>${o.done ? '✓' : costOf(game, a)}</strong>${mark ? `<i class="tag gold">${mark}</i>` : ''}</button>`;
}

/** One of your people on a product: face, best skill and what it's worth there. A green line says the product is their specialty. */
function mate(game, e) {
  const p = game.product(e.on);
  const out = game.isOut(e);
  const best = bestSkill(e);
  return `<button class="mate ${out ? 'is-out' : p && game.isSpecialist(e, p) ? 'fit' : ''}" data-act="sheet" data-kind="person" data-id="${e.id}" aria-label="${esc(t(e.name))}">${face(e, out)}<b class="skill-${best}">${out ? t`OUT` : `${icon(`skill:${best}`)}${p ? game.skillsOn(e, p)[best] : e.skills[best]}`}</b></button>`;
}
const stageTag = (p) => { const st = stageOf(p); return `<span class="stage-name is-${st}">${t(STAGES[st].name)}</span>`; };
/** Skill by skill: what a product gets and what it needs. */
function needsRow(game, p) {
  const { need, have, total } = game.cover(p);
  if (PRODUCTS[p.id].anySkill) { const got = SKILL_IDS.reduce((a, id) => a + have[id], 0); return `<span class="need ${got >= total ? 'met' : ''}">${SKILL_IDS.map((id) => icon(`skill:${id}`)).join('')} <b>${got}</b>/${total}</span>`; }
  return SKILL_IDS.filter((id) => need[id]).map((id) => `<span class="need ${have[id] >= need[id] ? 'met' : ''}" aria-label="${t(SKILLS[id].name)}"><i class="skill-${id}">${icon(`skill:${id}`)}</i> <b>${have[id]}</b>/${need[id]}</span>`).join('');
}
function productCard(game, p) {
  const team = game.team(p);
  const open = { act: 'sheet', kind: 'product', id: p.uid };
  const attr = Object.entries(open).map(([k, v]) => `data-${k}="${v}"`).join(' ');
  return `<div class="prod">
    <button class="prod-pic" ${attr} aria-label="${esc(t(productName(p)))}">${picture(`product:${p.id}`)}</button>
    <div class="prod-main">
      <button class="prod-top" ${attr}><b>${esc(t(productName(p)))}</b><strong>${signed(game.earns(p))}</strong></button>
      <div class="prod-low"><div class="team">${team.map((e) => mate(game, e)).join('')}${team.length ? '' : `<span class="nobody">${t`Nobody you know. Headcount runs it.`}</span>`}${team.length < TEAM ? `<button class="mate none" data-act="sheet" data-kind="place" data-id="${p.uid}" aria-label="${t`Add someone`}">+</button>` : ''}</div>
      <button class="prod-stage" ${attr}><span class="is-${stageOf(p)}">${stageTag(p)} ${drift(game.step(p))}${demandBar(p)}</span></button></div>
      <button class="needs" ${attr}>${needsRow(game, p)}</button>
    </div></div>`;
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
function powerRow(game, a) {
  const why = game.whyNotPower(a);
  return `<button class="offer power ${why ? 'no' : ''}" data-act="sheet" data-kind="power" data-id="${a.id}">
    <span class="offer-pic">${picture(`power:${a.id}`)}</span>
    <span class="grow"><b>${esc(t(a.name))}</b><span>${esc(t(textOf(game, a.desc)))}</span>${why ? `<em>${esc(t(why))}</em>` : ''}</span></button>`;
}

// ================================================================ sheets
const SHEETS = { product: productSheet, person: personSheet, place: placeSheet, launch: launchSheet, action: actionSheet, power: powerSheet, perk: perkSheet, ball: ballSheet, recruit: recruitSheet, stats: statsSheet, feed: feedSheet, directors: directorsSheet, targets: targetsSheet, agenda: agendaSheet, item: itemSheet };
function sheet(ui) {
  const body = SHEETS[ui.sheet.kind](ui);
  if (!body) return '';
  return `<div class="sheet-back" data-act="close"></div><div class="sheet sheet-${ui.sheet.kind}" role="dialog"><button class="sheet-x" data-act="close" aria-label="${t`Close`}">${icon('ui:close')}</button>${body}</div>`;
}
const big = (key) => `<div class="sheet-pic">${picture(key)}</div>`;
const joke = (text) => (text ? `<p class="joke">${esc(t(text))}</p>` : '');
/** The forecast before and after something, if there's no luck in it. */
function preview(game, fn) {
  const before = game.forecast();
  const after = game.whatIf(fn);
  const target = game.target();
  return `<div class="preview"><span>${t`Forecast`}</span><b><i class="${tone(before >= target)}">${fmt(before)}</i> ▸ <i class="${tone(after >= target)}">${fmt(after)}</i></b></div>`;
}
const delta = (v) => `<strong class="${Math.abs(v) < 0.05 ? 'muted' : tone(v > 0)}">${Math.abs(v) < 0.05 ? '±$0.0M' : signed(v)}</strong>`;
const reasons = () => ({ demand: t`Its Demand`, people: t`Needs covered`, spare: t`Spare points`, crew: t`Headcount`, mood: t`Morale and rep`, rule: t`Its odd rule`, set: t`Matching set`, ceo: t`You`, bonus: t`Bonuses`, times: t`Multipliers`, quarter: t`This quarter only` });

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
  return `${big(`product:${p.id}`)}<div class="row between"><h1>${esc(t(productName(p)))}</h1>${lineTag(PRODUCTS[p.id].line)}<strong class="big">${signed(earns)}</strong></div>
    ${joke(PRODUCTS[p.id].joke)}<p class="rule">${esc(t(PRODUCTS[p.id].desc))}</p>
    <div class="curve is-${st}"><div class="curve-now"><b>${t`Demand ${p.demand}`}</b>${drift(step)}</div>${demandBar(p)}<div><span class="${st === 'fading' ? 'here' : ''}">${t`Fading`}</span><span class="${st === 'steady' ? 'here' : ''}">${t`Steady`}</span><span class="${st === 'boom' ? 'here' : ''}">${t`Boom`}</span></div></div>
    <div class="cover">${PRODUCTS[p.id].anySkill ? `<div class="needs-line">${needsRow(game, p)}</div>` : SKILL_IDS.filter((id) => need[id]).map((id) => `<div>${skillName(id)}${pips(Math.min(have[id], need[id]), need[id], `skill-${id}`)}<b class="${tone(have[id] >= need[id])}">${have[id]}/${need[id]}</b></div>`).join('')}</div>
    <p class="muted tight">${st === 'launch' ? `${t`In Launch: this is its first quarter.`} ` : ''}${t`Its people cover ${Math.round(fit * 100)}%. It takes 80% to hold its Demand.`} ${grows ? t`${t(SKILLS[main].name)} goes up by ${grows} a quarter.` : t`Its needs don't grow.`}</p>
    <div class="why">${Object.entries(why).filter(([, v]) => Math.abs(v - 1) > 0.005).map(([k, v]) => `<span>${esc(reasons()[k])} <b class="${tone(v > 1)}">×${v.toFixed(2)}</b></span>`).join('')}</div>
    ${planning ? `${act('relaunch', t`Relaunch it as ${esc(t(productName({ ...p, version: p.version + 1 })))}`, `${relaunch ? t`Pay ${fmt(game.cost(relaunch))}.` : t`Free.`} ${t`Demand and needs start over, ${Math.round((PRODUCTS[p.id].relaunch || 0.2) * 100)}% bigger. Uses your release.`}`, game.whyNotRelaunch(p))}
    ${act('kill', armed === p.uid ? t`Sure? Tap again to kill it` : t`Kill it`, t`You get ${fmt(game.scrap(p))} for the parts. Frees the floor and its people. It goes to the graveyard.`, game.s.products.length <= 1 ? t`Your only product` : null, armed === p.uid ? 'armed' : '')}` : ''}`;
}

function personCard(game, e) {
  const out = game.isOut(e);
  const next = e.out === game.s.quarter + 1;
  const quirks = [e.quirk, ...e.promos];
  return `<div class="person"><div class="person-face">${face(e, out)}</div><div class="grow">
      <h1>${esc(t(e.name))}</h1>${e.title ? `<div class="title">${esc(t(e.title))}</div>` : ''}
      <div>${pips(e.level, MAX_LEVEL)} ${t`Level ${e.level}`}</div>
      <div class="skill-rows">${SKILL_IDS.map((id) => `<div>${skillName(id)}${pips(e.skills[id], MAX_SKILL, `skill-${id}`)}</div>`).join('')}</div>
      <div class="tags">${e.mood > 0 ? `<i class="tag good">${t`HAPPY +1`}</i>` : e.mood < 0 ? `<i class="tag bad">${t`UNHAPPY −1`}</i>` : ''}${out ? `<i class="tag bad">${t`OUT THIS QUARTER`}</i>` : next ? `<i class="tag bad">${t`OUT NEXT QUARTER`}</i>` : ''}${e.back ? `<i class="tag gold">${t`VICE PRESIDENT, BACK AGAIN`}</i>` : ''}</div>
    </div></div>${joke(jokeOf(e))}
    <div class="quirk-row">${lineTag(e.specialty)}<span>${t`Specialty: +1 in every skill on these products.`}</span></div>
    ${quirks.map((q) => `<div class="quirk-row">${quirkBadge(q, ability(q).name)}<span>${esc(t(ability(q).desc))}</span></div>`).join('')}
    <div class="likes"><span class="good">${icon('ui:love')} ${t`Loves ${t(TOPICS[e.loves])}`}</span><span class="bad">${icon('ui:hate')} ${t`Hates ${t(TOPICS[e.hates])}`}</span></div>`;
}
function personSheet({ game, sheet: at, armed }) {
  const e = game.person(at.id);
  if (!e) return '';
  const planning = game.s.phase === 'plan';
  const now = game.forecast();

  return `${personCard(game, e)}
    <p class="muted tight">${e.founder ? t`You are paid $1. You have mentioned it.` : t`Paid ${`$${game.payOf(e).toFixed(2)}M`} a quarter.`} ${e.level < MAX_LEVEL ? t`${Math.round(e.xp * 100)}% of the way to level ${e.level + 1}.` : t`Vice President. Can turn up in your next runs.`}</p>
    ${planning ? `<h2>${t`MOVE TO`}</h2>
    ${game.s.products.map((p) => {
      const here = e.on === p.uid;
      const full = !here && game.team(p).length >= TEAM;
      return `<button class="to ${here ? 'here' : ''}" data-act="move" data-id="${e.id}" data-to="${p.uid}" ${here || full ? 'disabled' : ''}><span class="to-pic">${picture(`product:${p.id}`)}</span><span class="grow"><b>${esc(t(productName(p)))}</b>${stageTag(p)} ${game.isSpecialist(e, p) ? lineTag(PRODUCTS[p.id].line, true) : ''}</span>${here ? `<em>${t`here`}</em>` : full ? `<em>${t`full`}</em>` : (({ forecast, step }) => `<span class="to-end">${delta(forecast - now)}${drift(step)}</span>`)(game.ifMoved(e.id, p.uid))}</button>`;
    }).join('')}
    ${e.founder || game.s.people.length <= 1 ? '' : `<button class="btn wide quiet ${armed === e.id ? 'danger' : ''}" data-act="letgo" data-id="${e.id}">${armed === e.id ? t`SURE? TAP AGAIN` : t`LET THEM GO (−4 morale)`}</button>`}` : ''}`;
}
function placeSheet({ game, sheet: at }) {
  const p = game.product(at.id);
  if (!p) return '';
  const now = game.forecast();
  const list = game.s.people.filter((e) => e.on !== p.uid).map((e) => ({ e, ...game.ifMoved(e.id, p.uid) })).map((x) => ({ ...x, v: x.forecast - now })).sort((a, b) => b.v - a.v || b.step - a.step);
  return `<h1>${t`WHO JOINS ${esc(t(productName(p)))}?`}</h1><p class="muted tight">${t`Points over what it needs earn a little extra. The arrow is where its Demand goes after this quarter.`}</p>
    <div class="needs-line">${needsRow(game, p)}</div>
    ${list.map(({ e, v, step }) => `<button class="to" data-act="move" data-id="${e.id}" data-to="${p.uid}"><span class="to-face">${face(e, game.isOut(e))}</span><span class="grow"><b>${esc(t(e.name))}</b>${skillTags(e)} ${game.isSpecialist(e, p) ? lineTag(PRODUCTS[p.id].line, true) : ''} ${e.on ? `<span class="muted from">${t`from ${esc(t(productName(game.product(e.on))))}`}</span>` : ''}</span><span class="to-end">${delta(v)}${drift(step)}</span></button>`).join('')}`;
}
function launchSheet({ game }) {
  return `<h1>${t`LAUNCH SOMETHING`}</h1><p class="muted tight">${t`Pick one. It uses your release, and the other two go to a competitor.`}</p>
    <div class="cards">${game.s.launchable.map((id) => {
      const why = game.whyNotLaunch(id);
      const set = game.s.products.filter((p) => def(p).line === PRODUCTS[id].line).map((p) => esc(t(productName(p))));
      return card({ id: `product:${id}`, name: PRODUCTS[id].name, joke: PRODUCTS[id].joke, text: PRODUCTS[id].desc, tag: LINES[PRODUCTS[id].line], extra: `<span class="needs-line">${t`Needs`} ${SKILL_IDS.map((x, i) => (PRODUCTS[id].needs[i] ? `<span class="skill skill-${x}" aria-label="${t(SKILLS[x].name)}">${icon(`skill:${x}`)}${PRODUCTS[id].needs[i]}</span>` : '')).join('')}</span>${set.length ? `<span class="combo on">${t`Matching set with ${set.join(', ')}: each earns 10% more.`}</span>` : ''}`, side: PRODUCTS[id].cost ? fmt(game.cost(PRODUCTS[id].cost)) : t`Free`, note: why, data: { act: 'launch', id }, disabled: !!why });
    }).join('')}</div>`;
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
/** What kind of thing an Action is: what people love or hate about it, and what a Combo can come after. */
const countsAs = (a) => (a.tags?.length ? `<p class="muted tight">${t`Counts as ${a.tags.map((x) => t(TOPICS[x])).join(', ')}.`}</p>` : '');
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
  return `${big(`action:${o.id}`)}<div class="row between"><h1>${esc(t(a.name))}</h1><strong class="big gold">${costOf(game, a)}</strong></div>${joke(a.joke)}<p class="rule">${esc(t(textOf(game, a.desc)))}</p>${comboLine(a, game.isCombo(a))}${countsAs(a)}${setsLine(sets(game, o))}
    ${targets(game, a, to)}${reactions(game, a.tags)}
    ${sure ? preview(game, (h) => h.take(at.i, to)) : a.gamble && !why ? `<p class="muted tight">${t`There is luck in this one, so there is no forecast.`}</p>` : ''}
    <div class="vetoes"><button class="btn quiet" data-act="hold" data-i="${at.i}">${o.held ? t`LET IT GO` : t`HOLD IT`}<span>${t`For next quarter`}</span></button><button class="btn quiet" data-act="vetoaction" data-i="${at.i}" ${game.s.vetoes ? '' : 'disabled'}>${t`SWAP IT`}<span>${t`1 Veto of ${game.s.vetoes}`}</span></button></div>
    <div class="do ${counter ? 'two' : ''}">${counter ? `<p>${right ? t`<b>${esc(t(game.ballDef(ball.id).title))}</b> is weak against this. Play it there and it won't come, and you earn ${signed(game.handledPay)}.` : t`Or play it on <b>${esc(t(game.ballDef(ball.id).title))}</b>. It won't come, but the Action does nothing else.`}</p>` : ''}
      <button class="btn primary" data-act="take" data-i="${at.i}" data-to="${to || ''}" ${why ? 'disabled' : ''}>${why ? esc(t(why)) : t`DO IT`}</button>${counter ? `<button class="btn on-ball ${right ? 'right' : ''}" data-act="counter" data-i="${at.i}">${t`ON THE CURVEBALL`}</button>` : ''}</div>`;
}
/** A Curveball before it arrives: what it would ask, and how to keep it away. */
function ballSheet({ game, sheet: at }) {
  const ball = game.s.curveballs[at.i];
  if (!ball) return '';
  const now = game.look(ball);
  const { ahead } = game.s;
  return `${big(`curveball:${ball.id}`)}<h1>${esc(t(now.title))}</h1>${now.p ? `<div class="about">${t`About`} <b>${esc(t(productName(now.p)))}</b></div>` : ''}${joke(now.text)}
    ${ball.handled ? `<p class="rule">${t`You have handled this one.`}</p>` : `<p class="rule">${t`Play any Action on it and it won't come. If the Action is about ${t(TOPICS[now.def.weak])}, you also earn ${signed(game.handledPay)}.`}</p>
    <h2>${t`IF IT COMES, YOU PICK ONE`}</h2>${game.choices(now).map((o) => `<div class="stat"><span>${esc(t(o.label))}<small class="what">${esc(priced(game, o.c.cost, o.desc))}</small></span></div>`).join('')}`}
    ${ahead ? `<h2>${t`NEXT QUARTER`}</h2><div class="ball is-next">${picture(`curveball:${ahead}`)}<span class="grow"><b>${esc(t(game.ballDef(ahead).title))}</b><span>${t`Weak against ${t(TOPICS[game.ballDef(ahead).weak])}`}</span></span></div><p class="muted tight">${t`Unless a scandal gets there first. That chance is your Skeleton risk.`}</p>` : ''}`;
}
function powerSheet({ game, sheet: at }) {
  const a = game.cls.abilities.find((x) => x.id === at.id);
  const why = game.whyNotPower(a);
  const to = at.target || firstTarget(game, a);
  return `${big(`power:${a.id}`)}<div class="row between"><h1>${esc(t(a.name))}</h1>${a.cost ? `<strong class="big gold">${fmt(game.cost(a.cost))}</strong>` : ''}</div><p class="rule">${esc(t(textOf(game, a.desc)))}</p>
    ${targets(game, a, to)}<button class="btn primary wide" data-act="power" data-id="${a.id}" data-to="${to || ''}" ${why ? 'disabled' : ''}>${why ? esc(t(why)) : t`USE IT`}</button>`;
}
function perkSheet({ game, sheet: at }) {
  const p = PERKS[at.id];
  const why = game.whyNotPerk(at.id);
  const to = p.use?.target ? at.target || firstTarget(game, p.use) : null;
  return `${card({ id: `perk:${at.id}`, layout: 'hero', name: p.name, joke: p.joke, text: textOf(game, p.desc), tag: [p.tiers ? t(TIER_NAMES[game.tier(at.id)]) : '', perkTag(at.id)].filter(Boolean).join(' · ') })}
    ${p.status ? `<p class="perk-status">${esc(t(p.status(game)))}</p>` : ''}
    ${p.use ? `${targets(game, p.use, to)}<button class="btn primary wide" data-act="useperk" data-id="${at.id}" data-to="${to || ''}" ${why ? 'disabled' : ''}>${esc(t(why || p.use.label))}</button>` : ''}`;
}

// ---------------------------------------------------------------- what's coming
/** Every Target of the run, so a good quarter never comes with a surprise. */
function targetsSheet({ game }) {
  const { s } = game;
  return `<h1>${t`THE TARGETS`}</h1><p class="muted tight">${t`Known from day one. Beating one by a lot doesn't raise the next. Only a few of your own choices change them.`}</p>
    ${Array.from({ length: MAX_QUARTERS }, (_, i) => i + 1).map((q) => { const was = s.history[q - 1]; return `<div class="stat ${q === s.quarter ? 'now' : ''}"><span>${t`Q${q}`}${BOARD_QUARTERS.includes(q) ? `<small>${t`Then the Board meets`}</small>` : ''}</span>${was ? `<b class="${tone(was.hit)}">${fmt(was.profit)} / ${fmt(was.target)}</b>` : `<b>${fmt(game.target(q))}</b>`}</div>`; }).join('')}`;
}
const agendaLines = (game, a) => `${a.reward ? `<span class="agenda-line"><i class="tag bad">${t`CATCH`}</i> ${esc(t(textOf(game, a.catch)))}</span><span class="agenda-line"><i class="tag good">${t`BEAT THE TARGET`}</i> ${esc(t(textOf(game, a.reward)))}</span>` : ''}`;
function agendaSheet({ game }) {
  const a = AGENDAS[game.s.agenda];
  if (!a) return '';
  // the Target in the text is next quarter's when you choose, and it already counts by now
  return `${big(`agenda:${game.s.agenda}`)}<h1>${esc(t(a.name))}</h1>${joke(a.joke)}<div class="agenda-now">${agendaLines(game, game.s.agenda === 'stretch' ? { ...a, catch: t`The Target is 20% higher.` } : a)}</div>`;
}

// ---------------------------------------------------------------- the Board, before it meets
const directorFace = (id) => `<span class="dir-face">${picture(`director:${id}`, { small: true })}</span>`;
const nextBoard = (game) => { const nb = game.s.nextBoard; return nb && nb.quarter >= game.s.quarter && !game.s.board ? nb : null; };
function directorsList(game) {
  const nb = nextBoard(game);
  if (!nb) return '';
  return `<div class="dirs">${nb.ids.map((id) => { const d = DIRECTORS[id]; const n = Math.max(1, patienceOf(game, id, nb.quarter)); return `<div class="dir">${directorFace(id)}<b>${esc(t(d.name))}</b><small>${t`Hates`}</small><span class="hates">${esc(t(d.hates))}</span><small>${t`Listens to`}</small>${skillName(d.likes)}${pips(n, n, 'left')}</div>`; }).join('')}</div>`;
}
const boardStakes = (q) => (q >= MAX_QUARTERS ? t`Win and you ring the bell. Lose and the company goes public without you.` : t`Win and they wipe a Strike and allow one more release. Lose and they sell your best product.`);
function directorsSheet({ game }) {
  return nextBoard(game) ? `<h1>${t`THE BOARD MEETS AFTER Q${nextBoard(game).quarter}`}</h1><p class="muted tight">${t`Talk ${NEEDED} of 3 out of all their patience, in ${ROUNDS} rounds. What they hate gives them more of it.`} ${boardStakes(nextBoard(game).quarter)}</p>${directorsList(game)}` : '';
}

// ---------------------------------------------------------------- stats and feed
function statsSheet(ui) {
  const { game } = ui;
  const { s, cls } = game;
  const rate = game.rate();
  const row = (k, v, note = '', kls = '') => `<div class="stat"><span>${k}${note ? `<small>${note}</small>` : ''}</span><b class="${kls}">${v}</b></div>`;
  const nb = nextBoard(game);
  return `<div class="ceo-line"><div class="portrait">${portrait(s.classId)}</div><div><b>${esc(t(cls.name))}</b><small>${t`CEO of ${esc(s.company)}`} · ${t`seed ${esc(s.seed)}`}</small></div></div>
    ${row(t`Headcount`, s.headcount, t`Everyone whose name you don't know. More people, more output. Costs ${fmt(game.headPayroll())} a quarter.`)}
    ${row(t`Morale`, Math.round(s.morale), t`High morale makes products earn more. Under 25, people get unhappy.`, s.morale < 30 ? 'bad' : '')}
    ${row(t`Rep`, Math.round(s.rep), t`What the public thinks. A good rep makes products earn more.`, s.rep < 25 ? 'bad' : '')}
    ${row(t`Skeleton risk`, `${Math.round(s.skeletons)}%`, t`The chance that the next Curveball is a scandal.`, s.skeletons > 25 ? 'bad' : '')}
    ${row(esc(t(cls.meter.label)), Math.round(s.c.meter))}
    ${row(t`Products earn`, fmt(rate.products.reduce((a, x) => a + x.amount, 0)))}
    ${row(t`Pay`, fmt(-rate.pay), t`${fmt(game.headPayroll())} for headcount, ${fmt(game.peoplePay())} for your people.`)}
    ${rate.flats.map((f) => row(esc(t(f.label)), signed(f.amount))).join('')}
    ${row(t`Total profit`, fmt(s.totalProfit))}${row(t`Your pay`, fmt(s.comp), '', 'good')}
    ${s.graveyard.length ? row(t`Graveyard`, s.graveyard.length, s.graveyard.map((x) => esc(t(productName(x)))).join(', ')) : ''}
    ${nb ? `<h2>${t`THE BOARD MEETS AFTER Q${nb.quarter}`}</h2>${directorsList(game)}` : ''}
    <h2>${t`YOU`}</h2><ul class="good">${cls.pros.map((p) => `<li>${esc(t(p))}</li>`).join('')}</ul><ul class="bad">${cls.cons.map((p) => `<li>${esc(t(p))}</li>`).join('')}</ul>
    ${payroll(game)}${s.people.map((e) => `<div class="mini"><span class="to-face">${face(e, game.isOut(e))}</span><span class="grow"><b>${esc(t(e.name))}</b>${skillTags(e)}</span><span class="tags">${[e.quirk, ...e.promos].map((q) => quirkBadge(q, ability(q).name)).join('')}</span></div>`).join('')}
    ${chart(game)}
    <button class="btn wide center" data-act="share">${t`CHALLENGE A FRIEND`}</button>
    ${languagePicker()}`;
}
function feedSheet({ game }) {
  return `<h1>${t`COMPANY FEED`}</h1><div class="log">${[...game.s.log].reverse().map((e) => `<div class="entry ${e.kind}"><span class="q">${t`Q${e.q}`}</span>${icon(e.id)} ${esc(t(e.msg))}</div>`).join('')}</div>`;
}
/** Every language under its own name, so you can find yours when the screen is in one you can't read. */
const languagePicker = () => `<div class="seg languages" role="group" aria-label="${t`Language`}">${Object.entries(LANGUAGES).map(([id, l]) => `<button class="${id === language() ? 'on' : ''}" data-act="language" data-id="${id}" lang="${id}" aria-pressed="${id === language()}">${esc(l.name)}</button>`).join('')}</div>`;

// ================================================================ Run: stopped for something
function stoppedScreen(ui) {
  const { game } = ui;
  const now = game.stopNow();
  if (!now) return `${phaseBar(1)}`; // only for a blink: the stretch is about to play
  const drama = now.kind === 'drama';
  const options = game.choices();
  const powers = game.powers('stop').filter((a) => !game.whyNotPower(a));
  const key = `${now.kind}:${now.id}`;
  return `${phaseBar(1)}<div class="is-stopped">${raceHtml(game)}</div>
    <section class="stop is-${now.kind}"><div class="stop-head">${icon(`type:${now.kind}`)} ${drama ? t`STAFF DRAMA` : t`CURVEBALL`} <span>${t`Week ${game.s.week}`}</span></div>
      ${drama ? `<div class="stop-who">${face(now.e)}<div class="stop-pic">${picture(key)}</div></div>` : `<div class="stop-pic">${picture(key)}</div>`}
      <h1>${esc(t(now.title))}</h1>
      ${now.p && !drama ? `<div class="about">${t`About`} <b>${esc(t(productName(now.p)))}</b></div>` : drama ? `<div class="about"><b>${esc(t(now.e.name))}</b> ${skillTags(now.e)}${now.p ? ` · ${esc(t(productName(now.p)))}` : ''}</div>` : ''}
      <p class="joke">${esc(t(now.text))}</p>
      ${options.map((o, i) => choiceButton({ label: o.label, desc: priced(game, o.c.cost, o.desc), data: { act: 'answer', i }, disabled: o.locked })).join('')}
      ${powers.map((a) => `<button class="btn choice power" data-act="power" data-id="${a.id}"><b>▸ ${t`CEO Power: ${esc(t(a.name))}`}</b><span>${esc(t(textOf(game, a.desc)))}</span></button>`).join('')}
    </section>`;
}

// ================================================================ After
function afterScreen(ui) {
  const { game } = ui;
  if (!ui.read) return `${phaseBar(2)}${resultsHtml(game)}<div class="bar one"><button class="btn primary" data-act="read">${t`CONTINUE ▸`}</button></div>`;
  const { now } = game;
  return `${phaseBar(2)}${now.kind === 'promote' ? promoteScreen(game, now) : now.kind === 'recruit' ? recruitScreen(ui) : now.kind === 'board' ? boardScreen(ui) : now.kind === 'agenda' ? agendaScreen(ui) : perkScreen(ui)}`;
}
function promoteScreen(game, now) {
  const e = game.person(now.emp);
  return `<div class="moment-pic">${face(e)}<span class="stamp">${t`LEVEL ${e.level}`}</span></div>
    <div class="pad"><div class="row between"><h1>${esc(t(e.name))}</h1>${skillTags(e)} ${lineTag(e.specialty)}</div>${joke(jokeOf(e))}
    <h2>${t`PROMOTE THEM TO...`}</h2>
    ${now.picks.map((id, i) => choiceButton({ label: PROMOTIONS[id].name, desc: t(PROMOTIONS[id].desc), data: { act: 'promote', i } })).join('')}
    <p class="muted">${t`They keep it for the run. The next one comes at level 5, together with the title of Vice President.`}</p></div>`;
}
/** How many levels are on the payroll, against the limit. */
const payroll = (game) => `<div class="head"><h2>${t`YOUR PEOPLE`}</h2><span class="left">${game.s.people.length}/${MAX_PEOPLE}</span></div><div class="payroll"><span class="track-plain"><i class="me ${game.levels > game.payrollMax ? 'too-many' : ''}" style="width:${Math.min(100, Math.round((game.levels / game.payrollMax) * 100))}%"></i></span><small>${t`Payroll: ${game.levels} of ${game.payrollMax} levels. The limit goes up by 2 every quarter.`}</small></div>`;
/** Somebody to hire, once a quarter: two from outside, one from the headcount. */
function recruitScreen({ game }) {
  const { s } = game;
  return `<div class="pad"><h1>${t`HIRE SOMEONE`}</h1><p class="muted tight">${t`One a quarter. If there is no room, somebody else has to leave.`}</p>${payroll(game)}
    <div class="recruits">${s.recruits.map((e, i) => `<button class="recruit" data-act="sheet" data-kind="recruit" data-i="${i}"><span class="to-face">${face(e)}</span><span class="grow"><b>${esc(t(e.name))}</b><span>${skillTags(e)} ${lineTag(e.specialty)}</span><span class="what">${quirkBadge(e.quirk, QUIRKS[e.quirk].name)} ${esc(t(QUIRKS[e.quirk].desc))}</span></span><span class="offer-end"><strong>${game.hireCost(e) ? fmt(game.cost(game.hireCost(e))) : t`Free`}</strong><small>${t`Level ${e.level}`}</small></span></button>`).join('')}</div>
    <div class="vetoes"><button class="btn quiet" data-act="vetorecruits" ${s.vetoes ? '' : 'disabled'}>${t`SHOW OTHERS`}<span>${t`1 Veto`}</span></button><button class="btn quiet" data-act="pass">${t`HIRE NOBODY`}<span>${t`Next up: a Perk`}</span></button></div>${vetoLine(game)}</div>`;
}
function recruitSheet({ game, sheet: at }) {
  const who = game.now?.kind === 'recruit' && game.s.recruits?.[at.i];
  if (!who) return '';
  const alone = game.whyNotRecruit(who);
  const swaps = alone ? game.s.people.filter((e) => !game.whyNotRecruit(who, e.id)).sort((a, b) => a.level - b.level) : [];
  const out = swaps.find((e) => e.id === at.target) || swaps[0];
  const cost = game.hireCost(who);
  return `${personCard(game, who)}<p class="muted tight">${cost ? t`Costs ${fmt(game.cost(cost))} to hire, then ${`$${game.payOf(who).toFixed(2)}M`} a quarter.` : t`Free, then ${`$${game.payOf(who).toFixed(2)}M`} a quarter. Comes out of the headcount.`}</p>
    <div class="do">${out ? `<h2>${t`WHO LEAVES TO MAKE ROOM?`}</h2><p>${esc(t(alone))}. ${t`Letting somebody go costs 4 morale.`}</p><div class="targets people one-row">${swaps.map((e) => `<button class="target ${e === out ? 'on' : ''}" data-act="target" data-id="${e.id}" aria-pressed="${e === out}">${face(e, game.isOut(e))}<b class="skill-${bestSkill(e)}">${shortName(e)} ${e.level}</b></button>`).join('')}</div>` : ''}
    <button class="btn primary wide" data-act="recruit" data-i="${at.i}" data-to="${out?.id || ''}" ${alone && !out ? 'disabled' : ''}>${out ? t`SWAP THEM` : alone ? esc(t(alone)) : t`HIRE THEM`}</button></div>`;
}
function perkScreen(ui) {
  const { game } = ui;
  return `<div class="pad"><h1>${t`PICK A PERK`}</h1><p class="muted tight">${t`Next up: Q${game.s.quarter + 1}, with a Target of ${fmt(game.target(game.s.quarter + 1))}.`}</p>${perkPicker(ui)}</div>`;
}

/** What the next quarter is about: the safe one, or a risk with a reward. */
function agendaScreen({ game }) {
  const { s } = game;
  return `<div class="pad"><h1>${t`SET THE AGENDA FOR Q${s.quarter + 1}`}</h1><p class="muted tight">${t`You made ${fmt(s.report.profit)} last quarter. The next Target is ${fmt(game.target(s.quarter + 1))}. The reward only counts if you beat it.`}</p>
    <div class="cards">${s.agendaChoices.map((id) => { const a = AGENDAS[id]; return card({ id: `agenda:${id}`, name: a.name, joke: a.joke, text: a.reward ? '' : textOf(game, a.catch), tag: a.reward ? t`Risky` : t`Safe`, tagTone: a.reward ? 'risky' : '', extra: agendaLines(game, a), data: { act: 'agenda', id } }); }).join('')}</div></div>`;
}

function boardScreen({ game, pick = 0 }) {
  const { s } = game;
  const { board } = s;
  const open = board.directors.findIndex((d) => d.left > 0);
  const at = board.directors[pick]?.left > 0 ? pick : Math.max(0, open);
  const d = board.directors[at];
  const heading = `<div class="head"><h2>${icon('ui:board')} ${t`BOARD MEETING`}</h2><span class="left">${board.result ? '' : t`Round ${Math.min(board.round, ROUNDS)} of ${ROUNDS}`}</span></div>`;
  const row = `<div class="dirs">${board.directors.map((x, i) => `<button class="dir ${x.left <= 0 ? 'won' : i === at && !board.result ? 'on' : ''}" data-act="director" data-i="${i}" ${x.left <= 0 || board.result ? 'disabled' : ''}>${directorFace(x.id)}<b>${esc(t(DIRECTORS[x.id].name))}</b>${x.left > 0 ? `<span class="hates">${t`Hates`}: ${esc(t(DIRECTORS[x.id].hates))}</span>${pips(x.left, x.of, 'left')}` : `<em class="good">${t`Convinced`}</em>`}</button>`).join('')}</div>`;
  if (board.result) {
    const won = board.result === 'won';
    const last = s.quarter >= MAX_QUARTERS;
    return `<div class="room">${heading}${row}</div><div class="pad center"><div class="verdict ${tone(won)}">${won ? t`THEY SAID YES` : t`THEY SAID NO`}</div>
      <p>${won ? (last ? t`The company is going public. So are you.` : t`A Strike is gone. If you had none, your rep went up. Next quarter you get one more release.`) : last ? t`The company is going public. You are going home.` : board.lost ? t`They sold ${esc(t(board.lost))} to a competitor.` : t`There was nothing to sell, so it is a Strike.`}</p></div>
      <div class="bar one"><button class="btn primary" data-act="leaveboard">${t`CONTINUE ▸`}</button></div>`;
  }
  const speakers = s.people.map((e) => ({ e, n: argument(game, e, d), gone: board.spoke.includes(e.id) || game.isOut(e) }));
  const over = board.round > ROUNDS || speakers.every((x) => x.gone);
  const last = board.last;
  const quote = last ? (last.who ? t`${esc(t(last.name))} spoke. −${last.n} patience.` : last.n >= 0 ? t`${esc(t(last.name))} worked. −${last.n} patience.` : t`${esc(t(last.name))} did not work. +${-last.n} patience.`) : '';
  return `<div class="room">${heading}${row}<div class="table"></div>
      <div class="say"><b>${esc(t(DIRECTORS[d.id].name))}</b> "${esc(t(DIRECTORS[d.id].says))}"${quote ? `<small>${quote}</small>` : ''}</div></div>
    <div class="pad"><h2>${over ? t`EVERYONE HAS SPOKEN` : t`WHO ANSWERS?`}</h2>
    ${over ? '' : `<div class="speakers">${speakers.map(({ e, n, gone }) => `<button class="speaker" data-act="argue" data-id="${e.id}" data-i="${at}" ${gone ? 'disabled' : ''}>${face(e, game.isOut(e))}${gone ? '' : `<strong>−${n}</strong>`}<b class="skill-${bestSkill(e)}">${shortName(e)}</b></button>`).join('')}</div>`}
    <h2>${board.pitched ? t`YOU HAVE PITCHED` : t`OR PITCH IT YOURSELF, ONCE`}</h2>
    ${board.pitched ? '' : board.pitches.map((id) => { const p = PITCHES[id]; const why = p.can ? p.can(game) : true; return choiceButton({ label: p.name, desc: `${t(p.desc)}${why === true ? '' : ` ${t(why)}.`}`, data: { act: 'pitch', id, i: at }, disabled: why !== true }); }).join('')}
    ${over ? `<button class="btn wide center" data-act="concede">${t`ACCEPT THEIR ANSWER`}</button>` : ''}
    <p class="muted">${t`Convince ${NEEDED} of 3.`} ${boardStakes(s.quarter)}</p></div>`;
}

// ================================================================ the end
function overScreen({ game }) {
  const { s } = game;
  const kpi = (label, value, cls = '') => `<div class="kpi"><small>${label}</small><b class="${cls}">${value}</b></div>`;
  return `<div class="pad over"><div class="portrait big ${s.over.win ? '' : 'dead'}">${portrait(s.classId)}</div>
    <div class="verdict ${tone(s.over.win)}">${s.over.win ? t`IPO!!` : t`GAME OVER`}</div><p>${esc(t(s.over.reason))}</p>
    <div class="kpis">${kpi(t`SCORE`, fmt(game.score()))}${kpi(t`QUARTERS`, s.history.length)}${kpi(t`PROFIT`, fmt(s.totalProfit))}${kpi(t`YOUR PAY`, fmt(s.comp), 'good')}</div>
    ${s.vpMade.length ? `<h2>${t`MADE VICE PRESIDENT`}</h2><div class="vps">${s.vpMade.map((e) => `<div class="react good">${face({ ...e, level: MAX_LEVEL })}<span><b>${esc(t(e.name))}</b>${skillName(e.skill)}</span></div>`).join('')}</div><p class="muted">${t`They can turn up in your next runs.`}</p>` : ''}
    <p class="muted">${t`Golden Parachute Immunity: no matter how this went, you got paid.`}</p>
    <button class="btn primary wide" data-act="quit">${t`PLAY AGAIN`}</button><button class="btn wide center" data-act="share">${t`CHALLENGE A FRIEND`}</button>
    ${chart(game)}</div>`;
}
export function chart(game) {
  const { s } = game;
  const W = 320; const H = 150; const P = 18;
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

// ================================================================ pick a CEO
/** Start a run, or look at what's in the game. */
const startTabs = (at) => `<div class="seg tabs" role="group" aria-label="${t`Start`}">${[['select', t`NEW RUN`], ['collection', t`COLLECTION`]].map(([id, name]) => `<button class="${id === at ? 'on' : ''}" data-act="view" data-id="${id}" aria-pressed="${id === at}">${name}</button>`).join('')}</div>`;

// ---------------------------------------------------------------- the Collection
// What unlocking things will look like once there is something to unlock: for now, all of it counts as unlocked.
const samples = {};
/** A run nobody plays, for texts with a number that depends on the run. */
const sample = (cls = 'pivot') => (samples[cls] ||= Game.newRun(cls, 'collection'));
const shelf = (type, defs, groups, groupOf) => Object.entries(groups).map(([id, name]) => ({ name, items: Object.entries(defs).filter(([, x]) => groupOf(x) === id).map(([key, x]) => ({ key: `${type}:${key}`, name: x.name })) })).filter((x) => x.items.length);
const byCeo = Object.fromEntries(Object.values(CEOS).map((c) => [c.id, c.name]));
const { hire, ...TAKEN } = ACTIONS; // hiring is how you meet the people, who have a shelf of their own
/** The four shelves, each in groups that belong together. */
const SHELVES = {
  person: { name: () => t`People`, groups: () => shelf('person', Object.fromEntries(CHARACTERS.map((c) => [c.key, c])), LINES, (c) => c.specialty) },
  product: { name: () => t`Products`, groups: () => shelf('product', PRODUCTS, LINES, (p) => p.line) },
  perk: { name: () => t`Perks`, groups: () => shelf('perk', PERKS, { ...Object.fromEntries(Object.entries(PLAYSTYLES).map(([id, x]) => [id, x.name])), any: t`Any playstyle`, ...byCeo }, (p) => p.cls || p.style || 'any') },
  action: { name: () => t`Actions`, groups: () => shelf('action', TAKEN, { ...KINDS, ...byCeo }, (a) => a.cls || a.kind) },
};
export const SHELF_IDS = Object.keys(SHELVES);
const size = (groups) => groups.reduce((n, x) => n + x.items.length, 0);
const tile = ({ key, name }) => { const [type, id] = key.split(':'); return `<button class="tile" data-act="sheet" data-kind="item" data-id="${key}">${type === 'person' ? `<span class="tile-face">${face(makeCharacter(sample(), id))}</span>` : picture(key)}<b>${esc(t(name))}</b></button>`; };
function collectionScreen(ui) {
  const all = Object.values(SHELVES).reduce((n, x) => n + size(x.groups()), 0);
  const groups = SHELVES[ui.shelf].groups();
  return `${topbar(ui)}<main class="screen select">${startTabs('collection')}
    <div class="pad"><h1>${t`COLLECTION`}</h1>
      <div class="unlocked"><b>${t`${all} of ${all} unlocked`}</b><span class="track-plain"><i class="me" style="width:100%"></i></span></div>
      <p class="muted tight">${t`Everything that can turn up in a run. Nothing is locked yet.`}</p>
      <div class="seg shelves" role="group" aria-label="${t`Collection`}">${Object.entries(SHELVES).map(([id, x]) => `<button class="${id === ui.shelf ? 'on' : ''}" data-act="shelf" data-id="${id}" aria-pressed="${id === ui.shelf}">${x.name()}<small>${size(x.groups())}</small></button>`).join('')}</div>
      ${groups.map((x) => `<div class="head"><h2>${esc(t(x.name))}</h2><span class="left">${x.items.length}/${x.items.length} <i class="good">✓</i></span></div><div class="tiles">${x.items.map(tile).join('')}</div>`).join('')}
    </div></main>`;
}
/** One thing from the Collection, as you'd meet it in a run. */
function itemSheet({ sheet: at }) {
  const [type, id] = at.id.split(':');
  const stamp = `<i class="tag good">✓ ${t`UNLOCKED`}</i>`;
  if (type === 'person') return `${personCard(sample(), makeCharacter(sample(), id))}<p class="tags item-tags">${stamp}</p>`;
  const x = { product: PRODUCTS, perk: PERKS, action: ACTIONS }[type][id];
  const game = sample(x.cls);
  const tags = [x.cls ? CEOS[x.cls].name : '', type === 'product' ? LINES[x.line] : type === 'perk' ? perkTag(id) : KINDS[x.kind]].filter(Boolean);
  const cost = typeof x.cost === 'number' && x.cost ? t`Costs ${fmt(x.cost)} in Q1.` : type === 'perk' ? '' : t`Free.`;
  return `${big(at.id)}<h1>${esc(t(x.name))}</h1><p class="tags item-tags">${stamp}${tags.map((n) => `<i class="tag">${esc(t(n))}</i>`).join('')}</p>
    ${joke(x.joke)}<p class="rule">${esc(t(textOf(game, x.desc)))}</p>
    ${x.tiers ? [2, 3].map((n) => `<p class="tight"><i class="tag gold">${t(TIER_NAMES[n])}</i> ${esc(t(textOf(game, x.desc, n)))}</p>`).join('') : ''}
    ${type === 'product' ? `<div class="needs-line">${t`Needs`} ${SKILL_IDS.map((s, i) => (x.needs[i] ? `<span class="skill skill-${s}" aria-label="${t(SKILLS[s].name)}">${icon(`skill:${s}`)}${x.needs[i]}</span>` : '')).join('')}</div>` : ''}
    ${type === 'action' ? comboLine(x, false) + countsAs(x) : ''}${cost ? `<p class="muted tight">${cost}</p>` : ''}`;
}

function selectScreen(ui) {
  const { seed, forced, scores } = ui;
  return `${topbar(ui)}<main class="screen select">${startTabs('select')}
      <div class="title-card">
        <div class="logo">CEO<br><span>${t`SIMULATOR`}</span></div>
        ${languagePicker()}
        <p>${t`A business roguelike. Launch questionable products, learn a few names, and beat Wall Street's Target for ${MAX_QUARTERS} quarters. Miss it 3 times and you're fired.`}</p>
        ${seed ? `<div class="challenge">${icon('ui:challenge')} ${forced && CEOS[forced] ? t`CHALLENGE: seed ${`<b>${esc(seed)}</b>`} as ${`<b>${esc(t(CEOS[forced].name))}</b>`}` : t`CHALLENGE: seed ${`<b>${esc(seed)}</b>`}`}</div>` : ''}
      </div>
      <h2 class="center">${t`SELECT YOUR CEO`}</h2>
      ${Object.values(CEOS).map((c) => `
        <div class="box ceo-card ${forced && CEOS[forced] && forced !== c.id ? 'dim' : ''}">
          <div class="ceo-top"><div class="portrait big">${portrait(c.id)}</div><div><h2>${esc(t(c.name))}</h2><div class="diff">${esc(t(c.difficulty))}</div></div></div>
          <p class="quote">${esc(t(c.quote))}</p><p>${esc(t(c.summary))}</p>
          <details><summary>${t`▸ STRENGTHS & WEAKNESSES`}</summary>
            <ul class="good">${c.pros.map((p) => `<li>${esc(t(p))}</li>`).join('')}</ul><ul class="bad">${c.cons.map((p) => `<li>${esc(t(p))}</li>`).join('')}</ul></details>
          <button class="btn primary wide" data-act="start" data-cls="${c.id}">${t`PLAY AS ${esc(t(c.name).replace('The ', '').toUpperCase())}`}</button>
        </div>`).join('')}
      <div class="box"><label for="seed"><h2>${t`SEED (OPTIONAL)`}</h2></label>
        <input id="seed" placeholder="${t`random`}" value="${esc(seed)}" autocomplete="off" />
        <p class="muted">${t`Same seed, same run. Share it to race a friend.`}</p></div>
      <div class="box"><h2>${t`HIGH SCORES`}</h2>
        ${scores.length ? scores.map((r, i) => `<div class="score-row"><span>${i + 1}.</span><span class="mini-portrait">${portrait(r.cls)}</span><span class="grow">${esc(r.company || '')}<small>${r.win ? t`IPO` : t`fired Q${r.q}`} · ${t`seed ${esc(r.seed)}`}</small></span><b>${fmt(r.score)}</b></div>`).join('')
          : `<p class="muted">${t`No runs yet. Score = total profit (x1.5 if you IPO).`}</p>`}</div>
      <details class="box"><summary><h2>${t`▸ HOW TO PLAY`}</h2></summary>
        <p>${t`<b>Plan.</b> You can see this quarter's Curveball coming. Put your people on products: each needs its own mix of Tech, Sales and Ops. Launch or relaunch one. Then play your hand of 3 Actions. Play an Action for what it says, or on the Curveball to keep it away.`}</p>
        <p>${t`<b>Run.</b> Watch ${WEEKS} weeks go by. The quarter stops when something happens, and what you answer counts right away. Tap to lead. It is worth $1,000 a tap.`}</p>
        <p>${t`<b>After.</b> Beat the Target or get a Strike. Then hire someone, if your payroll has room, pick a Perk, and set the Agenda: play the next quarter safe, or take a risk for a reward. The Board meets after Q4 and Q8.`}</p>
        <p>${t`<b>Builds.</b> Pick a Perk again and it becomes Rare, then Epic. Two playstyles together unlock a Duo Perk. Bonuses with an × multiply everything. A Veto shows you other Perks, people or Actions, or banishes a Perk for good.`}</p>
        <p>${t`Cover what a product needs and its Demand goes up. Fall short and it drops. Its needs keep growing, so relaunch it or kill it. Actions cost cash. Shareholders take half of every profit, and the other half is your cash.`}</p></details>
    </main>`;
}
