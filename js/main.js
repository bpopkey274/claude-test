// UI layer (phone only). All rules live in engine.js / ceos.js / content.js; everything visual comes from art/.
import { Game, MAX_QUARTERS, SAVE_VERSION, fmt, randomSeed } from './engine.js';
import { CEOS } from './ceos.js';
import { ACTIONS } from './content.js';
import { PERKS, STYLES as PLAYSTYLES } from './perks.js';
import { STYLES, icon, portrait, employee, pictureSvg, setStyle } from '../art/index.js';
import { esc, card, picture, choiceButton, quirkBadge } from './ui.js';
import { openTestLink } from './testlinks.js';
import { stageHtml, playResults, stepsHtml, contributionHtml } from './results.js';
import { UNITS, STATS, STAT_SHORT, TRAITS, ROSTER_SOFT_CAP, STAFF_NEWS, unitScore, unitMembers, unitEffectText, contribution, signingCost, salaryOf, intelDef, payroll, slotCap, slotPrice, isOut, isBurnt, tenX } from './staff.js';
import { startMusic, stopMusic, isPlaying, setRush, sfx } from './audio.js';

const SAVE_KEY = 'ceo-sim-save-v1';
const SCORES_KEY = 'ceo-sim-scores-v1';
const MUSIC_KEY = 'ceo-sim-music';
const app = document.getElementById('app');
let game = null;
let tab = 'play';
let anim = null; // the quarter while it plays out: { results, canTap, stop }
let deafUntil = 0; // ignore taps until then: whoever was tapping to lead shouldn't pick a Perk by accident
let seenLog = 0; // log entries the player has seen in the Feed tab
let testing = false; // opened from a test link: never touch the saved run or the scores
let musicWanted = localStorage.getItem(MUSIC_KEY) !== 'off';

const pct = (v) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)}%`;

// ---------------------------------------------------------------- persistence
function save() {
  if (testing) return;
  if (!game) return localStorage.removeItem(SAVE_KEY);
  localStorage.setItem(SAVE_KEY, JSON.stringify(game.s));
}
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!s || s.version !== SAVE_VERSION || !CEOS[s.classId]) return null; // older saves can't load into the new rules
    return new Game(s);
  } catch {
    return null;
  }
}
function scores() {
  try { return JSON.parse(localStorage.getItem(SCORES_KEY)) || []; } catch { return []; }
}
function recordScore(g) {
  if (testing || g.s.scored) return;
  g.s.scored = true;
  const list = scores();
  list.push({ cls: g.s.classId, score: g.score(), q: g.s.quarter, win: g.s.over.win, seed: g.s.seed, company: g.s.company, date: new Date().toISOString().slice(0, 10) });
  list.sort((a, b) => b.score - a.score);
  localStorage.setItem(SCORES_KEY, JSON.stringify(list.slice(0, 10)));
}

function shareUrl(seed, cls) {
  const u = new URL(location.href);
  u.search = '';
  u.hash = '';
  u.searchParams.set('seed', seed);
  if (cls) u.searchParams.set('ceo', cls);
  return u.toString();
}
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}
async function share(seed, cls) {
  const url = shareUrl(seed, cls);
  const text = `Beat my CEO Simulator run (seed ${seed})`;
  if (navigator.share) {
    try { await navigator.share({ title: 'CEO Simulator', text, url }); return; } catch { /* cancelled */ }
  }
  try { await navigator.clipboard.writeText(url); toast('LINK COPIED!'); }
  catch { prompt('Copy this link:', url); }
}

// ---------------------------------------------------------------- music
function musicButton() {
  return `<button class="icon-btn ${musicWanted ? 'on' : ''}" data-act="music" aria-label="Toggle music">${icon(musicWanted ? 'ui:music-on' : 'ui:music-off')}</button>`;
}
function toggleMusic() {
  musicWanted = !musicWanted;
  localStorage.setItem(MUSIC_KEY, musicWanted ? 'on' : 'off');
  if (musicWanted) startMusic(); else stopMusic();
}
function ensureMusic() {
  if (musicWanted && !isPlaying()) startMusic();
}

// ---------------------------------------------------------------- rendering
function render() {
  if (!game) return renderSelect();
  const s = game.s;
  if (s.phase === 'over') recordScore(game);
  const unread = Math.max(0, s.log.length - seenLog);
  money = anim ? null : game.forecast();
  app.innerHTML = `
    ${topbar()}
    ${anim ? '' : hud()}
    ${money && tab === 'play' ? moneyPanel() : ''}
    <main class="screen">${tab === 'play' ? playTab() : tab === 'stats' ? statsTab() : feedTab()}</main>
    <nav class="tabs">
      ${tabBtn('play', 'ui:play', 'PLAY')}
      ${tabBtn('stats', 'ui:stats', 'STATS')}
      ${tabBtn('feed', 'ui:feed', 'FEED', tab !== 'feed' && unread ? unread : 0)}
    </nav>
    ${sheet && tab === 'play' && !anim ? sheetHtml() : ''}`;
  if (tab === 'feed') seenLog = s.log.length;
  reactToMoney();
  save();
}

function tabBtn(id, glyph, label, badge = 0) {
  return `<button class="tab ${tab === id ? 'active' : ''}" data-act="tab" data-id="${id}"><span>${icon(glyph)}</span>${label}${badge ? `<i class="badge">${badge > 99 ? '99' : badge}</i>` : ''}</button>`;
}

function topbar() {
  const s = game ? game.s : null;
  return `<header class="topbar">
    <div class="brand">CEO<span>SIM</span></div>
    ${s ? `<span class="chip">Q${s.quarter}/${MAX_QUARTERS}</span>` : ''}
    <div class="spacer"></div>
    ${musicButton()}
    ${s ? `<button class="icon-btn" data-act="share" aria-label="Challenge a friend">${icon('ui:share')}</button><button class="icon-btn" data-act="quit" aria-label="New run">${icon('ui:close')}</button>` : ''}
  </header>`;
}

function meterBar(label, value, color) {
  return `<div class="mbar"><span>${label}</span><div class="track"><div style="width:${Math.max(0, Math.min(100, value))}%;background:${color}"></div></div><b>${Math.round(value)}</b></div>`;
}

function hud() {
  const s = game.s;
  const cls = game.cls;
  return `<section class="hud">
    <div class="hud-top">
      <div class="portrait">${portrait(s.classId)}</div>
      <div class="hud-main">
        <div class="hud-name">${esc(s.company)}</div>
        <div class="hud-row">
          <div><small>CASH</small><b class="${s.cash < 3 ? 'bad' : ''}">${fmt(s.cash)}</b></div>
          <div><small>TARGET</small><b>${fmt(game.target())}</b></div>
          <div><small>STRIKES</small><b class="strikes">${'■'.repeat(s.strikes)}<span>${'□'.repeat(Math.max(0, s.maxStrikes - s.strikes))}</span></b></div>
        </div>
      </div>
    </div>
    ${meterBar('MOR', s.morale, s.morale < 30 ? 'var(--bad)' : 'var(--good)')}
    ${meterBar('REP', s.rep, 'var(--accent)')}
    ${meterBar(cls.meter.label.slice(0, 3).toUpperCase(), s.c.meter, `var(--meter-${s.classId})`)}
  </section>`;
}

// ---------------------------------------------------------------- PLAY tab
function playTab() {
  const s = game.s;
  if (anim) return perkStrip() + stageHtml({ s, isOut: (e) => isOut(game, e) }, anim.results, anim);
  let body = '';
  if (s.phase === 'draft') body = draftPanel();
  else if (s.phase === 'plan') body = planPanel();
  else if (s.phase === 'event') body = eventPanel() + abilitiesPanel('event');
  else if (s.phase === 'actions') body = actionsPanel() + abilitiesPanel('actions');
  else if (s.phase === 'report') body = reportPanel();
  else if (s.phase === 'over') body = overPanel();
  // the news comes first while you staff up; a Curveball or the results come before the news
  return perkStrip() + (['event', 'report'].includes(s.phase) ? body + newsTicker() : newsTicker() + body);
}

// ---------------------------------------------------------------- Perks
const perkCard = (id, data) => card({ id: `perk:${id}`, name: PERKS[id].name, joke: PERKS[id].joke, text: PERKS[id].desc, tag: PERKS[id].style ? PLAYSTYLES[PERKS[id].style].name : '', data });

/** The Perks you own, always on the Play screen. Tap one for details, or for its button. */
function perkStrip() {
  const { perks } = game.s;
  if (!perks.length) return '';
  return `<div class="perks" aria-label="Your Perks">${perks.map((id) => `<button class="perk-chip ${game.perkState(id).ok ? 'ready' : ''}" data-act="perkinfo" data-id="${id}" aria-label="${esc(PERKS[id].name)}">${picture(`perk:${id}`, { small: true })}</button>`).join('')}</div>`;
}

function perkSheet(id) {
  const p = PERKS[id];
  const st = game.perkState(id);
  return `${card({ id: `perk:${id}`, layout: 'hero', name: p.name, joke: p.joke, text: p.desc, tag: p.style ? PLAYSTYLES[p.style].name : '' })}
    ${p.status ? `<p class="perk-status">${esc(p.status(game))}</p>` : ''}
    ${p.use ? `<button class="btn primary wide" data-act="useperk" data-id="${id}" ${st.ok ? '' : 'disabled'}>${esc((st.ok ? p.use.label : st.why).toUpperCase())}</button>` : ''}`;
}

function draftPanel() {
  return `<div class="box">
    <div class="step">BEFORE Q1 · PICK A PERK</div>
    <p class="muted tight">You keep it for the whole run. Each one belongs to a playstyle, and Perks from a playstyle you already have show up more often.</p>
    <div class="cards">${game.s.perkChoices.map((id) => perkCard(id, { act: 'perk', id })).join('')}</div>
  </div>`;
}

function newsTicker() {
  const s = game.s;
  const recent = s.log.filter((e) => e.q === s.quarter && e.kind !== 'system').slice(-3).reverse();
  if (!recent.length) return '';
  return `<div class="ticker">${recent.map((e) => `<div class="tick ${e.kind}">${icon(e.id)} ${esc(e.msg)}</div>`).join('')}</div>`;
}

// ---------------------------------------------------------------- planning (staffing)
let fireArmed = null; // employee id awaiting a second tap to confirm firing
let sheet = null; // bottom sheet: { kind: 'seat', unit } | { kind: 'emp', id }

const UNIT_ORDER = Object.keys(UNITS);
const badgeHtml = (e) => [
  isBurnt(game, e) ? '<i class="tag out">BURNED OUT</i>' : isOut(game, e) ? '<i class="tag out">OUT</i>' : '',
  tenX(game) === e ? '<i class="tag gold">10X</i>' : '',
  e.tags && e.tags.includes('believer') ? `<i class="tag">${icon('ui:believer')} BELIEVER</i>` : '',
  e.tags && e.tags.includes('devoted') ? `<i class="tag">${icon('ui:devoted')} DEVOTED</i>` : '',
  e.founder ? '<i class="tag gold">FOUNDER</i>' : '',
].join('');
const firstName = (e) => (e.founder ? 'YOU' : e.name.split(' ')[0]);
const bestUnit = (e) => UNIT_ORDER.reduce((a, b) => (contribution(game, e, b) > contribution(game, e, a) ? b : a));

function statLine(e, unitId) {
  const hi = unitId ? [UNITS[unitId].primary, UNITS[unitId].secondary] : [];
  return `<div class="stats4">${STATS.map((k) => `<span class="${k === hi[0] ? 'pri' : k === hi[1] ? 'sec' : ''}">${STAT_SHORT[k]}<b>${e.stats[k]}</b></span>`).join('')}</div>`;
}

function empHeader(e) {
  const quirk = e.trait ? TRAITS[e.trait] : null;
  return `<div class="emp-head">
    <div class="emp-av">${employee(e)}</div>
    <div class="emp-id">
      <div class="emp-name ${e.rarity}">${esc(e.name)}${e.rarity === 'legend' ? ' ★' : e.rarity === 'rare' ? ' ◆' : ''}</div>
      ${e.title ? `<div class="emp-title">"${esc(e.title)}"</div>` : ''}
      <div class="tags">${quirk ? quirkBadge(e.trait, quirk.name) : ''}${badgeHtml(e)}</div>
      ${quirk ? `<div class="emp-quirk">${esc(quirk.desc)}</div>` : ''}
    </div>
  </div>`;
}

/** Pinned strip while staffing: intel targets and payroll, always visible. */
// ---------------------------------------------------------------- money in and out
let money = null;      // this render's forecast (engine.forecast)
let shownMoney = null; // what was last on screen, so a change can be seen happening
let moneyChange = null; // { from, to } while the current render differs from the last one

/** The pinned bars: money in, money out, and what's left against the Target. While staffing it carries the Intel too. */
function moneyPanel() {
  const s = game.s;
  const key = `${s.seed}|${s.classId}|${s.quarter}`;
  const prev = shownMoney?.key === key ? shownMoney : null;
  // the bar scale holds still for the quarter, so that a longer bar means more money
  const top = Math.max(money.in, money.out);
  const scale = prev && top <= prev.scale ? prev.scale : top * 1.25 || 1;
  shownMoney = { key, scale, in: money.in, out: money.out, profit: money.profit };
  moneyChange = prev && (prev.in !== money.in || prev.out !== money.out) ? { from: prev, to: shownMoney } : null;
  const from = moneyChange ? prev : shownMoney;
  const bar = (label, cls, was, now) => `<div class="money-row"><span>${label}</span><div class="money-track"><div class="money-fill ${cls}" style="width:${Math.max(0, was / scale) * 100}%" data-width="${Math.max(0, now / scale) * 100}"></div></div><b>${fmt(now)}</b></div>`;
  const gap = money.profit - game.target();
  return `<section class="money ${s.phase === 'event' ? '' : 'pinned'}" aria-label="This quarter's forecast">
    ${bar('IN', 'in', from.in, money.in)}
    ${bar('OUT', 'out', from.out, money.out)}
    <div class="money-result">
      <span>PROFIT <b class="money-profit ${gap >= 0 ? 'good' : 'bad'}">${fmt(money.profit)}</b></span>
      <span class="${gap >= 0 ? 'good' : 'bad'}">${fmt(Math.abs(gap))} ${gap >= 0 ? 'over' : 'short of'} Target</span>
    </div>
    <div class="money-note">Forecast, before surprises</div>
    ${s.phase === 'plan' ? planPin() : ''}
  </section>`;
}

/** After a render that changed the forecast: slide the bars, count the profit and float the difference. */
function reactToMoney() {
  const change = moneyChange;
  moneyChange = null;
  const panel = app.querySelector('.money');
  if (!panel) return;
  const fills = panel.querySelectorAll('.money-fill');
  const settle = () => fills.forEach((f) => { f.style.width = `${f.dataset.width}%`; });
  if (!change) return settle();
  const diff = change.to.profit - change.from.profit;
  if (Math.abs(diff) >= 0.05) {
    panel.querySelector('.money-result').insertAdjacentHTML('beforeend', `<i class="money-delta ${diff > 0 ? 'good' : 'bad'}">${diff > 0 ? '▲ +' : '▼ −'}${fmt(Math.abs(diff))}</i>`);
    sfx('step', diff > 0 ? 8 : 0);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return settle();
  void panel.offsetWidth; // the old widths have to be on screen before the new ones can slide
  settle();
  const out = panel.querySelector('.money-profit');
  const t0 = performance.now();
  const tick = (t) => {
    const k = Math.min(1, Math.max(0, (t - t0) / 500));
    out.textContent = fmt(change.from.profit + diff * k);
    if (k < 1 && out.isConnected) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/** A department's headline: what its people are worth this quarter. */
function deptWorth(u, score) {
  const $ = fmt(money.depts[u] || 0);
  if (u === 'legal') return score ? `${unitEffectText(game, u, score).replace('skeletons', 'Skeleton risk')} each quarter` : 'Removes no Skeleton risk';
  if (!money.depts[u]) return 'Adds no money yet';
  if (u === 'sales') return `Brings in +${$}`;
  if (u === 'ops') return `Saves ${$} in costs`;
  return `Adds +${$} now, ${unitEffectText(game, u, score)} that compounds`;
}

function planPin() {
  const s = game.s;
  return `<div class="pins">${s.forecasts.map((f) => {
    const d = intelDef(f.id);
    const sc = unitScore(game, f.unit);
    const ok = sc >= f.need;
    return `<span class="pin ${ok ? 'ok' : 'no'}">${icon(d.kind === 'opp' ? 'ui:opportunity' : 'ui:threat')} ${UNITS[f.unit].short} ${sc}/${f.need}</span>`;
  }).join('')}<span class="pin pay">PAY ${fmt(payroll(game))}/q</span></div>`;
}

function intelPanel() {
  const s = game.s;
  return `<div class="intel">${s.forecasts.map((f) => {
    const d = intelDef(f.id);
    const sc = unitScore(game, f.unit);
    const ok = sc >= f.need;
    return `<div class="intel-card ${d.kind}">
      <div class="row between"><b>${d.kind === 'opp' ? `${icon('ui:opportunity')} OPPORTUNITY` : `${icon('ui:threat')} THREAT`}</b><span class="${ok ? 'good' : 'bad'}">${UNITS[f.unit].short} ${sc}/${f.need} ${ok ? '✓' : '✗'}</span></div>
      <div class="intel-title">${esc(d.title)}</div>
      <div class="intel-out">${d.kind === 'opp' ? `If ${esc(UNITS[f.unit].name)} hits ${f.need}: ${esc(d.win)}` : `If ${esc(UNITS[f.unit].name)} is under ${f.need}: ${esc(d.lose)}`}</div>
    </div>`;
  }).join('')}</div>`;
}

function dramaPanel() {
  const s = game.s;
  if (!s.staffNews || !s.staffNews.length) return '';
  const open = game.unresolvedNews();
  return `<div class="box news">
    <div class="step">STAFF DRAMA${open ? ` · ${open} TO HANDLE` : ' · DONE'}</div>
    ${s.staffNews.map((n, i) => {
      const def = STAFF_NEWS[n.id];
      const e = s.staff.find((x) => x.id === n.emp);
      if (n.done !== undefined) return `<div class="news-done">${icon(`drama:${n.id}`)} ${e ? esc(firstName(e)) : 'Gone'} → ${esc(def.choices[n.done].label)} ✓</div>`;
      if (!e) return `<div class="news-item"><p>They already left.</p><button class="btn" data-act="news" data-i="${i}" data-c="0">OK</button></div>`;
      return `<div class="news-item">
        <div class="row gap">${pictureSvg(`drama:${n.id}`)
    ? `<span class="news-pic">${picture(`drama:${n.id}`)}<span class="mini-av">${employee(e)}</span></span><p class="grow">`
    : `<span class="mini-av">${employee(e)}</span><p class="grow">${icon(`drama:${n.id}`)} `}${esc(def.text(e))}</p></div>
        ${def.choices.map((c, ci) => choiceButton({ label: c.label, desc: c.desc, data: { act: 'news', i, c: ci }, disabled: c.cost && !game.canAfford(c.cost) })).join('')}
      </div>`;
    }).join('')}
  </div>`;
}

function orgPanel() {
  const s = game.s;
  return UNIT_ORDER.map((u) => {
    const unit = UNITS[u];
    const mem = unitMembers(game, u);
    const need = s.forecasts.find((f) => f.unit === u);
    const sc = unitScore(game, u);
    const cap = slotCap(game, u);
    const seats = [];
    for (let i = 0; i < s.slots[u]; i++) {
      const e = mem[i];
      seats.push(e
        ? `<button class="seat ${isOut(game, e) ? 'out' : ''}" data-act="emp" data-emp="${e.id}"><span class="mini-av">${employee(e)}</span><b>${esc(firstName(e))}</b><i>${isOut(game, e) ? 'OUT' : Math.round(contribution(game, e, u))}</i></button>`
        : `<button class="seat empty" data-act="seat" data-unit="${u}"><span class="plus">+</span><i>EMPTY</i></button>`);
    }
    if (s.slots[u] < cap) {
      const price = game.costOf(slotPrice(game, u));
      seats.push(`<button class="seat buy" data-act="buyslot" data-unit="${u}" ${game.canAfford(slotPrice(game, u)) ? '' : 'disabled'}><span class="plus">${icon('ui:seat')}</span><i>+SEAT ${fmt(price)}</i></button>`);
    }
    return `<div class="org ${need ? (sc >= need.need ? 'flag ok' : 'flag') : ''}">
      <div class="row between org-head">
        <b>${icon(`dept:${u}`)} ${esc(unit.name.toUpperCase())}</b>
        <span><span class="unit-score">${sc}</span>${need ? `<span class="${sc >= need.need ? 'good' : 'bad'}">/${need.need}</span>` : ''}</span>
      </div>
      <div class="org-worth ${money.depts[u] || (u === 'legal' && sc) ? '' : 'none'}">${esc(deptWorth(u, sc))}</div>
      <div class="org-sub">needs ${STAT_SHORT[unit.primary]}×2 + ${STAT_SHORT[unit.secondary]} · ${s.slots[u]}/${cap} seats</div>
      <div class="seats">${seats.join('')}</div>
    </div>`;
  }).join('');
}

function benchPanel() {
  const bench = game.s.staff.filter((e) => !e.unit);
  if (!bench.length) return '<p class="muted tight">Nobody on the bench.</p>';
  return bench.map((e) => {
    const b = bestUnit(e);
    return `<button class="bench-row" data-act="emp" data-emp="${e.id}">
      <span class="mini-av">${employee(e)}</span>
      <span class="grow"><b class="${e.rarity}">${esc(e.name)}</b><small>best: ${UNITS[b].short} ${Math.round(contribution(game, e, b))} · ${fmt(salaryOf(game, e))}/q</small></span>
      ${badgeHtml(e)}<span class="chev">▸</span>
    </button>`;
  }).join('');
}

function recruitPanel() {
  const s = game.s;
  const full = s.staff.length >= ROSTER_SOFT_CAP;
  if (!s.candidates.length) return '<p class="muted">No more candidates this quarter.</p>';
  return s.candidates.map((c, i) => {
    const b = bestUnit(c);
    return `<div class="emp cand">
      ${empHeader(c)}
      ${statLine(c, b)}
      <div class="emp-meta">Best in ${UNITS[b].short} (${Math.round(contribution(game, c, b))}) · ${fmt(salaryOf(game, c))}/q · signing ${fmt(game.costOf(signingCost(c)))}</div>
      <button class="btn wide" data-act="hire" data-i="${i}" ${full || !game.canAfford(signingCost(c)) ? 'disabled' : ''}>${full ? 'ROSTER FULL' : 'HIRE'}</button>
    </div>`;
  }).join('');
}

function planPanel() {
  const s = game.s;
  const open = game.unresolvedNews();
  const empty = UNIT_ORDER.reduce((a, u) => a + s.slots[u] - unitMembers(game, u).length, 0);
  const bench = s.staff.filter((e) => !e.unit && !e.founder).length;
  return `
    ${dramaPanel()}
    <div class="box">
      <div class="step">STEP 1/4 · STAFF UP</div>
      <p class="muted tight">Tap a seat to fill it, tap a person to move or fire them. Intel says which departments must be strong this quarter.</p>
      ${intelPanel()}
    </div>
    <div class="box">
      <div class="row between"><div class="step">DEPARTMENTS</div><span class="muted small-n">${s.staff.length} staff · ${fmt(payroll(game))}/q</span></div>
      ${orgPanel()}
      <div class="row gap mt">
        <button class="btn grow" data-act="fill" ${empty && bench ? '' : 'disabled'}>FILL EMPTY (${Math.min(empty, bench)})</button>
        <button class="btn grow" data-act="auto">RE-SHUFFLE ALL</button>
      </div>
    </div>
    <div class="box">
      <div class="step">BENCH</div>
      ${benchPanel()}
    </div>
    <div class="box">
      <div class="step">RECRUITING</div>
      ${recruitPanel()}
    </div>
    <div class="plan-bar">
      <button class="btn primary wide" data-act="ready" ${open ? 'disabled' : ''}>${open ? `HANDLE ${open} STAFF DRAMA ↑` : `READY · START Q${s.quarter} ▸`}</button>
    </div>
`;
}

function sheetHtml() {
  const s = game.s;
  let body = '';
  if (sheet.kind === 'perk') body = perkSheet(sheet.id);
  else if (sheet.kind === 'seat') {
    const u = sheet.unit;
    const pool = s.staff.filter((e) => !e.founder && e.unit !== u).sort((a, b) => contribution(game, b, u) - contribution(game, a, u));
    body = `<div class="step">FILL A ${esc(UNITS[u].name.toUpperCase())} SEAT</div>
      ${pool.length ? pool.map((e) => `<button class="bench-row" data-act="place" data-emp="${e.id}" data-unit="${u}">
        <span class="mini-av">${employee(e)}</span>
        <span class="grow"><b class="${e.rarity}">${esc(e.name)}</b><small>${e.unit ? `from ${UNITS[e.unit].short}` : 'bench'} · ${fmt(salaryOf(game, e))}/q</small></span>
        ${badgeHtml(e)}<span class="add">+${Math.round(contribution(game, e, u))}</span>
      </button>`).join('') : '<p class="muted">Nobody available. Hire someone below.</p>'}`;
  } else {
    const e = s.staff.find((x) => x.id === sheet.id);
    if (!e) { sheet = null; return ''; }
    const fast = game.cls.fastGrowth ? game.cls.fastGrowth(game, e) : false;
    body = `${empHeader(e)}
      ${statLine(e, e.unit)}
      <div class="emp-meta">${fmt(salaryOf(game, e))}/q · ${e.tenure || 0}q at the company${e.unit ? ` · ${e.unitTenure || 0}q in ${UNITS[e.unit].short} (+1 ${STAT_SHORT[UNITS[e.unit].primary]} every ${fast ? '' : '2 '}quarter${fast ? '' : 's'})` : ''}</div>
      ${e.founder ? '<p class="muted">You run Product. You cannot be moved, and nobody can fire you. Except the board.</p>' : `
      <div class="step mt">MOVE TO</div>
      <div class="seg">
        ${UNIT_ORDER.map((u) => {
          const full = e.unit !== u && unitMembers(game, u).length >= s.slots[u];
          return `<button class="${e.unit === u ? 'on' : ''}" data-act="assign" data-emp="${e.id}" data-unit="${u}" ${full ? 'disabled' : ''}>${UNITS[u].short}<i>${full ? 'full' : Math.round(contribution(game, e, u))}</i></button>`;
        }).join('')}
        <button class="${!e.unit ? 'on' : ''}" data-act="assign" data-emp="${e.id}" data-unit="">—<i>bench</i></button>
      </div>
      <button class="btn wide danger mt" data-act="fire" data-emp="${e.id}">${fireArmed === e.id ? `CONFIRM: FIRE ${esc(firstName(e).toUpperCase())} (${fmt(e.salary)} SEVERANCE)` : 'FIRE'}</button>`}`;
  }
  return `<div class="sheet-back" data-act="close"></div>
    <div class="sheet"><button class="sheet-x" data-act="close" aria-label="Close">${icon('ui:close')}</button>${body}</div>`;
}

function eventPanel() {
  const ev = game.currentEvent();
  const choices = game.visibleChoices();
  return `<div class="box curveball">
    <div class="step">STEP 2/4 · CURVEBALL</div>
    ${card({
      id: `curveball:${ev.id}`,
      layout: 'hero',
      name: ev.title,
      text: typeof ev.text === 'function' ? ev.text(game) : ev.text,
      body: `<div class="choices">${choices.map((c, i) => choiceButton({ label: c.label, desc: c.desc, data: { act: 'choose', i }, disabled: c.cost && !game.canAfford(c.cost) })).join('')}</div>`,
    })}
  </div>`;
}

function actionsPanel() {
  const s = game.s;
  return `<div class="box">
    <div class="row between">
      <div class="step">STEP 3/4 · PLAY MOVES</div>
      <div class="ap" role="img" aria-label="${s.ap} of ${s.apMax} Moves left">${Array.from({ length: s.apMax }, (_, i) => `<i class="${i < s.ap ? '' : 'used'}"></i>`).join('')}</div>
    </div>
    <div class="sofar">This quarter: spend <b class="bad">${fmt(s.tempCost)}</b> · bonus rev <b class="good">${fmt(s.tempRev)}</b></div>
    ${s.c.overrideArmed ? `<div class="armed">${icon('ui:armed')} OVERRIDE ARMED: next risky Move succeeds</div>` : ''}
    <div class="hand">
      ${s.hand.map((id, i) => {
        const a = ACTIONS[id];
        return card({ id: `move:${id}`, layout: 'tile', name: a.name, joke: a.joke, text: a.desc(game), tag: a.tag, data: { act: 'play', i }, disabled: !game.canPlay(id) });
      }).join('') || '<p class="muted">Hand empty.</p>'}
    </div>
    <div class="row gap mt">
      ${s.perks.filter((id) => PERKS[id].use).map((id) => `<button class="btn" data-act="useperk" data-id="${id}" ${game.perkState(id).ok ? '' : 'disabled'}>${esc(PERKS[id].use.label.toUpperCase())}</button>`).join('')}
      <button class="btn primary grow" data-act="end">RUN THE QUARTER ▸</button>
    </div>
  </div>`;
}

const powerText = (ab) => (typeof ab.desc === 'function' ? ab.desc(game) : ab.desc);
function abilitiesPanel(phase) {
  const list = (game.cls.abilities || []).filter((a) => a.phases.includes(phase));
  if (!list.length) return '';
  return `<div class="box">
    <div class="step">CEO POWERS</div>
    <div class="cards">${list.map((ab) => {
      const st = game.abilityState(ab);
      return card({ id: `power:${ab.id}`, name: ab.name, text: powerText(ab), note: st.why, data: { act: 'ability', id: ab.id }, disabled: !st.ok });
    }).join('')}</div>
  </div>`;
}

function reportPanel() {
  const s = game.s;
  const h = s.history[s.history.length - 1];
  return `<div class="box">
    <div class="step">STEP 4/4 · RESULTS</div>
    <div class="verdict ${h.hit ? 'good' : 'bad'}">${h.hit ? 'TARGET BEAT!' : 'TARGET MISSED'}</div>
    <div class="kpis">
      <div class="kpi"><small>PROFIT</small><b class="${h.profit >= 0 ? 'good' : 'bad'}">${fmt(h.profit)}</b></div>
      <div class="kpi"><small>TARGET</small><b>${fmt(h.target)}</b></div>
      <div class="kpi"><small>REVENUE</small><b>${fmt(h.revenue)}</b></div>
      <div class="kpi"><small>NEXT TARGET</small><b>${fmt(game.target(s.quarter + 1))}</b></div>
    </div>
    ${contributionHtml(s.results, s)}
    ${stepsHtml(s.results)}
    <details class="ledger"><summary>▸ SHOW THE BOOKS</summary>
      <table>
        <tr><td>Recurring revenue</td><td>${fmt(h.revenue - s.tempRev)}</td></tr>
        ${s.breakdown.map((b) => `<tr><td>${esc(b.label)}</td><td class="${b.amount >= 0 ? 'good' : 'bad'}">${b.amount >= 0 ? '+' : ''}${fmt(b.amount)}</td></tr>`).join('')}
        <tr><td>Cost of goods (35%)</td><td class="bad">-${fmt(h.cogs)}</td></tr>
        <tr><td>Recurring costs</td><td class="bad">-${fmt(h.fixed)}</td></tr>
        <tr><td><b>PROFIT</b></td><td><b>${fmt(h.profit)}</b></td></tr>
      </table>
    </details>
    ${boardPanel()}
    ${s.board && !s.board.done ? '' : s.perkChoices ? `<div class="step mt good">PICK A PERK</div>
      <div class="cards">${s.perkChoices.map((id) => perkCard(id, { act: 'perk', id })).join('')}</div>`
      : `<button class="btn primary wide mt" data-act="next">START Q${s.quarter + 1} ▸</button>`}
  </div>
  <div class="box">${chart()}</div>`;
}

function boardPanel() {
  const s = game.s;
  const b = s.board;
  if (!b) return '';
  if (b.done) {
    const msg = b.result === 'won' ? `${esc(b.approach)}: the board wipes a strike.` : b.result === 'lost' ? `${esc(b.approach)}: the board isn't buying it.` : 'You skipped the board meeting.';
    return `<div class="board-result ${b.result === 'won' ? 'good' : 'bad'}">${icon('ui:board')} ${msg}</div>`;
  }
  return `<div class="boardroom">
    <div class="step">${icon('ui:board')} BOARD MEETING</div>
    <p>${b.lastChance ? `That's strike ${s.strikes}/${s.maxStrikes}. <b class="bad">Convince the board or you're fired.</b>` : `You beat the target. Ask the board to wipe one of your ${s.strikes} strike${s.strikes > 1 ? 's' : ''}.`}</p>
    <div class="cards">${game.boardOptions().map((o) => card({ id: `board:${o.id}`, name: o.name, side: `${Math.round(o.odds * 100)}%`, text: o.desc, data: { act: 'board', id: o.id } })).join('')}</div>
    <button class="btn wide center" data-act="board" data-id="skip">${b.lastChance ? 'ACCEPT YOUR FATE' : 'SKIP (keep the strike)'}</button>
  </div>`;
}

function overPanel() {
  const s = game.s;
  return `<div class="box over">
    <div class="portrait big ${s.over.win ? '' : 'dead'}">${portrait(s.classId)}</div>
    <div class="verdict ${s.over.win ? 'good' : 'bad'}">${s.over.win ? 'IPO!!' : 'GAME OVER'}</div>
    <p>${esc(s.over.reason)}</p>
    <div class="kpis">
      <div class="kpi"><small>SCORE</small><b>${fmt(game.score())}</b></div>
      <div class="kpi"><small>QUARTERS</small><b>${s.history.length}</b></div>
      <div class="kpi"><small>PROFIT</small><b>${fmt(s.totalProfit)}</b></div>
      <div class="kpi"><small>YOUR PAY</small><b class="good">${fmt(s.comp)}</b></div>
    </div>
    <p class="muted">Golden Parachute Immunity: no matter how this went, you got paid.</p>
    <button class="btn primary wide" data-act="quit">PLAY AGAIN</button>
    <button class="btn wide mt" data-act="share">CHALLENGE A FRIEND</button>
  </div>
  <div class="box">${chart()}</div>`;
}

// ---------------------------------------------------------------- STATS tab
function statsTab() {
  const s = game.s;
  const cls = game.cls;
  const c = s.c;
  const projGrowth = s.growth + (s.morale - 50) / 1000 + (s.rep - 50) / 1000 + (cls.growthBonus ? cls.growthBonus(game) : 0);
  const row = (k, v, kls = '') => `<div class="stat"><span>${k}</span><b class="${kls}">${v}</b></div>`;
  let extra = '';
  if (s.classId === 'pivot') {
    extra = row('Investor pool', `${Math.round(c.investorPool * 100)}%`) + row('Due Diligence Clock', c.ddClock ? `${c.ddClock}q left` : 'idle', c.ddClock === 1 ? 'bad' : '') + row('Pivots', c.pivots) + row('Whistleblower odds', '??', 'muted');
  } else if (s.classId === 'emperor') {
    extra = row('Board', `<span class="board">${'■'.repeat(Math.min(9, c.hostile))}<span>${'□'.repeat(Math.max(0, 9 - c.hostile))}</span></span>`) + row('Institutional Trust', 'hidden', 'muted') + row('Overrides used', c.overrides) + (c.zombies.length ? row('Zombie projects', c.zombies.length, 'bad') : '') + (c.ousted ? row('Status', `OUSTED ${c.ousted}q`, 'bad') : '') + row('Return Arc', c.returned ? 'used' : 'ready');
  } else if (s.classId === 'technoking') {
    extra = row('Next mass layoff', `${c.layoffTimer}q`, c.layoffTimer <= 1 ? 'bad' : '') + row('Moonshots', c.moonshots) + row('Announced this Q', s.announced ? 'yes' : 'not yet', s.announced ? 'good' : 'bad');
  } else if (s.classId === 'patriarch') {
    extra = row('Market share', `${c.share.toFixed(1)}%`) + row('Next "Tell"', `${c.tellTimer}q`, c.tellTimer <= 1 ? 'bad' : '');
  }
  return `<div class="box">
      <div class="ceo-line"><div class="portrait">${portrait(s.classId)}</div><div><b>${esc(cls.name)}</b><small>CEO of ${esc(s.company)}</small></div></div>
      ${row('Cash', fmt(s.cash), s.cash < 3 ? 'bad' : '')}
      ${row('Revenue / quarter', fmt(s.revenue))}
      ${row('Recurring costs / q', fmt(s.costs))}
      ${row('Growth next quarter', pct(projGrowth), projGrowth >= 0 ? 'good' : 'bad')}
      ${row('Skeleton risk', `${Math.round(s.skeletons)}%`, s.skeletons > 15 ? 'bad' : '')}
      ${row('Total profit', fmt(s.totalProfit))}
      ${row('Your compensation', fmt(s.comp), 'good')}
      ${row('Seed', esc(s.seed))}
      ${extra}
    </div>
    <div class="box">
      <div class="step">STAFF</div>
      ${s.staff.map((e) => `<div class="mini-emp"><span class="mini-av">${employee(e)}</span><span class="grow">${esc(e.name)}${e.rarity === 'legend' ? ' ★' : e.rarity === 'rare' ? ' ◆' : ''}<small>${e.unit ? UNITS[e.unit].name : 'Bench'} · ${e.tenure || 0}q${e.trait ? ` · ${TRAITS[e.trait].name}` : ''}</small></span>${statLine(e, e.unit)}</div>`).join('')}
    </div>
    <div class="box">
      <div class="step">ALL CEO POWERS</div>
      <div class="cards">${(cls.abilities || []).map((ab) => card({ id: `power:${ab.id}`, name: ab.name, text: powerText(ab) })).join('')}</div>
    </div>
    ${s.perks.length ? `<div class="box"><div class="step">PERKS</div><div class="cards">${s.perks.map((p) => perkCard(p)).join('')}</div></div>` : ''}
    <div class="box">${chart()}</div>`;
}

function chart() {
  const s = game.s;
  const W = 320, H = 150, P = 18;
  const pts = s.history;
  const targets = Array.from({ length: MAX_QUARTERS }, (_, i) => game.target(i + 1));
  const vals = [...targets, ...pts.map((p) => p.profit), 0];
  const max = Math.max(...vals) * 1.1;
  const min = Math.min(...vals);
  const x = (q) => Math.round(P + ((q - 1) / (MAX_QUARTERS - 1)) * (W - P * 2));
  const y = (v) => Math.round(H - P - ((v - min) / (max - min || 1)) * (H - P * 2));
  const tDots = targets.map((t, i) => `<rect x="${x(i + 1) - 2}" y="${y(t) - 2}" width="4" height="4" class="c-target"/>`).join('');
  const pLine = pts.map((p) => `${x(p.q)},${y(p.profit)}`).join(' ');
  return `<div class="step"><span class="c-profit-key">■</span> PROFIT vs <span class="c-target">■</span> TARGET</div>
    <svg class="chart" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">
      <line x1="${P}" x2="${W - P}" y1="${y(0)}" y2="${y(0)}" class="c-axis" stroke-width="2"/>
      ${tDots}
      ${pts.length > 1 ? `<polyline points="${pLine}" class="c-profit" stroke-width="3" shape-rendering="auto"/>` : ''}
      ${pts.map((p) => `<rect x="${x(p.q) - 4}" y="${y(p.profit) - 4}" width="8" height="8" class="${p.hit ? 'c-hit' : 'c-miss'}"/>`).join('')}
      ${targets.map((_, i) => (i % 2 === 0 ? `<text x="${x(i + 1)}" y="${H - 3}" class="c-label" font-size="12" text-anchor="middle">Q${i + 1}</text>` : '')).join('')}
    </svg>`;
}

// ---------------------------------------------------------------- FEED tab
function feedTab() {
  const s = game.s;
  return `<div class="box"><div class="step">COMPANY FEED</div><div class="log">
    ${s.log.slice().reverse().map((e) => `<div class="entry ${e.kind}"><span class="q">Q${e.q}</span>${icon(e.id)} ${esc(e.msg)}</div>`).join('')}
  </div></div>`;
}

// ---------------------------------------------------------------- class select
function renderSelect() {
  const params = new URLSearchParams(location.search);
  const seed = params.get('seed') || '';
  const forced = params.get('ceo');
  const list = scores();
  app.innerHTML = `
    ${topbar()}
    <main class="screen select">
      <div class="title-card">
        <div class="logo">CEO<br><span>SIMULATOR</span></div>
        <p>A business roguelike. Survive ${MAX_QUARTERS} quarters. Beat Wall Street's profit target every quarter. It goes up every quarter. 3 misses and you're fired.</p>
        ${seed ? `<div class="challenge">${icon('ui:challenge')} CHALLENGE: seed <b>${esc(seed)}</b>${forced && CEOS[forced] ? ` as <b>${esc(CEOS[forced].name)}</b>` : ''}</div>` : ''}
      </div>
      <div class="step center">SELECT YOUR CEO</div>
      ${Object.values(CEOS).map((c) => `
        <div class="box ceo-card ${forced && CEOS[forced] && forced !== c.id ? 'dim' : ''}">
          <div class="ceo-top">
            <div class="portrait big">${portrait(c.id)}</div>
            <div>
              <h2>${esc(c.name)}</h2>
              <div class="diff">${esc(c.difficulty)}</div>
            </div>
          </div>
          <p class="quote">${esc(c.quote)}</p>
          <p>${esc(c.summary)}</p>
          <details><summary>▸ STRENGTHS & WEAKNESSES</summary>
            <div class="good small-h">+ STRENGTHS</div>
            <ul>${c.pros.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
            <div class="bad small-h">- WEAKNESSES</div>
            <ul>${c.cons.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          </details>
          <button class="btn primary wide" data-act="start" data-cls="${c.id}">PLAY AS ${esc(c.name.replace('The ', '').toUpperCase())}</button>
        </div>`).join('')}
      <div class="box">
        <label class="step" for="seed">SEED (OPTIONAL)</label>
        <input id="seed" placeholder="random" value="${esc(seed)}" autocomplete="off" />
        <p class="muted">Same seed, same run. Share it to race a friend.</p>
      </div>
      <div class="box">
        <div class="step">HIGH SCORES</div>
        ${list.length ? list.map((r, i) => `<div class="score-row"><span>${i + 1}.</span><span class="mini-portrait">${portrait(r.cls)}</span><span class="grow">${esc(r.company || '')}<small>${r.win ? 'IPO' : `fired Q${r.q}`} · seed ${esc(r.seed)}</small></span><b>${fmt(r.score)}</b></div>`).join('')
          : '<p class="muted">No runs yet. Score = total profit (x1.5 if you IPO).</p>'}
      </div>
      <details class="box"><summary class="step">▸ HOW TO PLAY</summary>
        <p>Pick a Perk, then play up to ${MAX_QUARTERS} quarters. Each quarter: <b>1)</b> <b>Staff Up</b>: settle any Staff Drama, then fill your four departments (buy seats, hire, fire) using Intel about what's coming. <b>2)</b> a <b>Curveball</b> hits: pick a response, or use a CEO Power. <b>3)</b> play up to 2 <b>Moves</b>. <b>4)</b> <b>Results</b>: watch the quarter play out, and tap to lead. Each tap earns $1,000. Every quarter you finish, pick another Perk to keep for the run. Miss the target and you also get a strike. After a good quarter you can pitch the board to wipe a strike. On your last strike you get one final pitch to keep your job.</p>
        <p>Profit = revenue − cost of goods (35%) − recurring costs − one-off spending. Growth fades over time, so keep investing. Blow past a target and Wall Street raises the next one part of the way toward what you made.</p>
      </details>
    </main>`;
}

// ---------------------------------------------------------------- input
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (performance.now() < deafUntil) return;
  if (anim) { // the quarter is playing out: tapping is leading (results.js), so only Skip and the music work here
    ensureMusic();
    if (el?.dataset.act === 'skip') anim.stop();
    if (el?.dataset.act === 'music') { toggleMusic(); el.outerHTML = musicButton(); }
    return;
  }
  if (!el || el.disabled) return;
  ensureMusic();
  const act = el.dataset.act;
  sfx('click');

  if (act === 'music') {
    toggleMusic();
    return render();
  }
  if (act === 'start') {
    const input = document.getElementById('seed');
    const seed = (input && input.value.trim()) || randomSeed();
    game = Game.newRun(el.dataset.cls, seed);
    tab = 'play';
    seenLog = game.s.log.length;
    if (!testing) history.replaceState(null, '', location.pathname);
    render();
    return window.scrollTo(0, 0);
  }
  if (act === 'quit') {
    if (game && game.s.phase !== 'over' && !confirm('Abandon this run?')) return;
    game = null;
    save();
    render();
    return window.scrollTo(0, 0);
  }
  if (act === 'share') return share(game ? game.s.seed : randomSeed(), game ? game.s.classId : null);
  if (!game) return;
  if (act === 'tab') {
    tab = el.dataset.id;
    render();
    return window.scrollTo(0, 0);
  }

  if (act === 'end') { if (game.s.phase === 'actions') playQuarter(game.rehearse(), true); return; }
  if (act !== 'fire') fireArmed = null;
  const phaseBefore = game.s.phase;
  const quartersBefore = game.s.history.length;
  if (act === 'close') sheet = null;
  else if (act === 'seat') sheet = { kind: 'seat', unit: el.dataset.unit };
  else if (act === 'emp') sheet = { kind: 'emp', id: el.dataset.emp };
  else if (act === 'place') { game.assignStaff(el.dataset.emp, el.dataset.unit); sheet = null; }
  else if (act === 'assign') { game.assignStaff(el.dataset.emp, el.dataset.unit || null); sheet = null; }
  else if (act === 'fire') {
    if (fireArmed === el.dataset.emp) { game.fireStaff(el.dataset.emp); fireArmed = null; sheet = null; sfx('bad'); } else fireArmed = el.dataset.emp;
  } else if (act === 'buyslot') { if (game.buySlot(el.dataset.unit)) sfx('perk'); }
  else if (act === 'fill') game.fillEmpty();
  else if (act === 'auto') game.autoStaff();
  else if (act === 'news') game.resolveNews(Number(el.dataset.i), Number(el.dataset.c));
  else if (act === 'board') game.boardChoose(el.dataset.id);
  else if (act === 'hire') { if (game.hireCandidate(Number(el.dataset.i))) sfx('perk'); }
  else if (act === 'ready') game.confirmPlan();
  else if (act === 'choose') game.chooseEvent(Number(el.dataset.i));
  else if (act === 'play') game.playCard(Number(el.dataset.i));
  else if (act === 'ability') game.useAbility(el.dataset.id);
  else if (act === 'perk') { game.choosePerk(el.dataset.id); sfx('perk'); }
  else if (act === 'next') game.nextQuarter();
  else if (act === 'perkinfo') sheet = { kind: 'perk', id: el.dataset.id };
  else if (act === 'useperk') { if (game.usePerk(el.dataset.id)) { sfx('perk'); sheet = null; } }

  const s = game.s;
  if (phaseBefore !== s.phase) sheet = null;
  if (s.history.length !== quartersBefore) return playQuarter(s.results, false); // it ended without you: nothing to tap
  render();
  if (phaseBefore !== s.phase) scrollToStep();
});

/**
 * Shows the quarter playing out. With `canTap` the results are a rehearsal: the quarter only ends for real when it's
 * over, with your taps in it. Reloading half way puts you back on your Moves.
 */
function playQuarter(results, canTap) {
  sheet = null;
  anim = { results, canTap };
  app.classList.add('playing');
  render();
  window.scrollTo(0, 0);
  anim.stop = playResults(app, { s: game.s }, results, {
    canTap, sfx, rush: setRush,
    commit: (taps) => {
      if (canTap) { game.endQuarter(taps); save(); }
      return game.s.results;
    },
    verdict: (r) => { const { over } = game.s; sfx(over ? (over.win ? 'perk' : 'bad') : r.hit ? 'good' : 'bad'); },
    done: (skipped) => {
      anim = null;
      if (!skipped) deafUntil = performance.now() + 450;
      app.classList.remove('playing');
      render();
      window.scrollTo(0, 0);
    },
  });
}

/** Top of the page, except for a Curveball: its picture, story and choices should fit on one screen. */
function scrollToStep() {
  const box = document.querySelector('.curveball');
  window.scrollTo(0, box ? box.getBoundingClientRect().top + window.scrollY - document.querySelector('.topbar').offsetHeight - 6 : 0);
}

// ---------------------------------------------------------------- boot
const params = new URLSearchParams(location.search);
function boot() {
  if (params.has('test')) {
    testing = true; // before anything can throw or render
    const view = openTestLink(params);
    ({ game, tab, sheet } = view);
  } else game = params.get('seed') ? null : load();
  if (game) seenLog = game.s.log.length;
  render();
  scrollToStep();
}
async function start() {
  const style = params.get('style');
  if (STYLES[style] && style !== document.documentElement.dataset.style) {
    await new Promise((done) => {
      const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `art/${style}/theme.css`, onload: done, onerror: done });
      document.head.append(link);
    });
  }
  setStyle(style);
  try { boot(); } catch (e) {
    if (!testing) throw e;
    app.innerHTML = `<main class="screen"><div class="box"><div class="step">BAD TEST LINK</div><p>${esc(e.message)}</p></div></main>`;
  }
}
start();
