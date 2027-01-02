// The count: the quarter is over, and everything that made money goes off, one thing at a time, until Revenue x Hype is your
// profit. Then the results. What the steps are comes from engine.js (tally), when they go off from playout.js. Nothing here
// decides anything: it counts your taps and hands them to `commit`, which ends the quarter for real.
import { HYPE, fmt } from './engine.js';
import { PERKS } from './perks.js';
import { AGENDAS } from './agendas.js';
import { QUIRKS, PROMOTIONS } from './people.js';
import { productName } from './products.js';
import { playout, TOTAL_MS, VERDICT_MS } from './playout.js';
import { TAP_VALUE, TAP_MAX, tapMoney, workLine, review, dollars, savedIt } from './contribution.js';
import { icon, portrait } from '../art/index.js';
import { esc, picture, drift } from './ui.js';
import { sidebar, perkRow, productCard } from './screens.js';
import { fmtK, signedK, r1, signed } from './util.js';
import { t } from './i18n.js';

// ---------------------------------------------------------------- what a step is called
const OTHER = { set: () => t`Matching set`, pay: () => t`Pay`, morale: () => t`Morale`, rep: () => t`Rep`, run: () => t`What you did for Hype`, extra: () => t`Something else` };
const SIGN = { set: 'ui:set', pay: 'ui:bill', morale: 'ui:love', rep: 'ui:feed', run: 'ui:growth', extra: 'ui:bill' };
/** Who or what a step of the count is: { name, pic }. */
function about(game, x) {
  const [type, id] = x.id.split(':');
  if (x.label) return { name: esc(t(x.label)), pic: icon(type === 'play' ? 'ui:challenge' : x.id) };
  if (OTHER[type]) return { name: OTHER[type](), pic: icon(SIGN[type]) };
  if (type === 'product') { const p = game.product(x.uid); return { name: esc(t(p ? productName(p) : '')), pic: icon('type:product') }; }
  if (type === 'person') { const e = game.person(id); return { name: esc(t(e ? e.name : '')), pic: icon('ui:someone') }; }
  if (type === 'perk') return { name: esc(t(PERKS[id].name)), pic: icon(x.id) };
  if (type === 'agenda') return { name: esc(t(AGENDAS[id].name)), pic: icon('type:agenda') };
  if (type === 'quirk') return { name: esc(t((QUIRKS[id] || PROMOTIONS[id]).name)), pic: icon('type:person') };
  return { name: esc(t(game.cls.meter.label)), pic: icon(x.id) }; // the CEO
}
const what = (x) => (x.rev !== undefined ? signedK(x.rev) : x.hype !== undefined ? t`${x.hype < 0 ? '−' : '+'}${Math.abs(r1(x.hype))} Hype` : t`×${x.x.toFixed(2)} Hype`);
const kindOf = (x) => (x.rev !== undefined ? 'rev' : x.x !== undefined ? 'times' : 'hype');
/** The whole count as a list. */
export const stepRows = (game, steps) => `<div class="steps">${steps.map((x) => { const { name, pic } = about(game, x); return `<div class="step is-${kindOf(x)}"><span class="grow">${pic} ${name}</span><b class="${(x.rev ?? x.hype ?? x.x) < 0 ? 'bad' : ''}">${what(x)}</b><small>${fmtK(x.at.rev)} × ${r1(x.at.hype)}</small></div>`; }).join('')}</div>`;

// ---------------------------------------------------------------- after the quarter
const rewardOf = (game, id) => { const { reward } = AGENDAS[id]; return typeof reward === 'function' ? reward(game) : reward; };
const BUDGET_LINES = { hit: () => t`Target beaten`, miss: () => t`Target missed`, unused: (n) => t`${n} Actions you didn't play`, interest: () => t`Interest on your cash`, raised: () => t`You raised it, and beat it` };
export function resultsHtml(game) {
  const { s } = game;
  const r = s.report;
  const news = s.log.filter((e) => e.q === s.quarter && ['good', 'bad'].includes(e.kind) && !['ui:hit', 'ui:miss'].includes(e.id)).slice(-5);
  const demand = (x) => { const p = game.product(x.uid); return p?.step === undefined ? '' : `<small>${t`Demand ${p.demand + p.step}`} ${drift(p.step)}</small>`; };
  return `<div class="results"><div class="result ${r.hit ? 'won' : 'lost'}"><span>${r.hit ? t`TARGET BEAT` : t`TARGET MISSED`}</span><b>${fmt(r.profit)} <small>${t`of ${fmt(r.target)}`}</small></b></div>
    <div class="result-cols"><div class="scroll">
      ${r.hit ? '' : `<p class="bad">${t`That is Strike ${s.strikes} of ${s.maxStrikes}.`}</p>`}
      <h2>${t`YOUR BUDGET`}</h2>${r.budget.map((x) => `<div class="stat"><span>${BUDGET_LINES[x.id](x.n)}</span><b class="gold">${signed(x.amount)}</b></div>`).join('')}<div class="stat now"><span>${t`Cash for the shop`}</span><b>${fmt(s.cash)}</b></div>
      ${r.agenda ? `<p class="${r.agenda.paid ? 'good' : 'bad'}">${icon('type:agenda')} ${r.agenda.paid ? t`${esc(t(AGENDAS[r.agenda.id].name))} paid off: ${esc(t(rewardOf(game, r.agenda.id)))}` : t`${esc(t(AGENDAS[r.agenda.id].name))} did not pay off.`}</p>` : ''}
      <div class="you-card"><div class="portrait">${portrait(s.classId)}</div><div class="grow"><div class="you-title">${r.earned ? t`TOP PERFORMER: YOU` : t`ON THE ORG CHART: YOU`}</div><b>${dollars(r.earned)}</b><p>${esc(t(review(r, s.quarter)))}</p></div></div>
    </div><div class="scroll">
      <h2>${t`YOUR PRODUCTS`}</h2>${[...r.products].sort((a, b) => b.amount - a.amount).map((x) => `<div class="book"><span class="to-pic">${picture(`product:${x.id}`)}</span><span class="grow"><b>${esc(t(x.name))}</b>${demand(x)}</span><strong>${fmtK(x.amount)}</strong></div>`).join('')}
      ${news.length ? `<h2>${t`NEWS`}</h2>${news.map((e) => `<div class="tick ${e.kind}">${icon(e.id)} ${esc(t(e.msg))}</div>`).join('')}` : ''}
    </div></div>
    <div class="foot"><button class="btn quiet grow" data-act="sheet" data-kind="count">${t`HOW IT ADDED UP`}</button><button class="btn primary grow" data-act="read">${t`CONTINUE ▸`}</button></div></div>`;
}

// ---------------------------------------------------------------- the count
/** The table, with your button where the hand was. */
export function countHtml(ui, taps) {
  const { game } = ui;
  const { s } = game;
  const line = workLine(s.quarter, taps);
  return `<div class="table counting">${sidebar(ui, { rev: 0, hype: game.rule === 'cold' ? HYPE / 2 : HYPE, profit: 0 })}<main class="main is-run">${perkRow(ui, { notes: false })}
    <div class="prods">${s.products.map((p) => productCard(game, p)).join('')}</div>
    <div class="meter"><i></i><em></em><b>${t`TARGET`} ${fmt(game.target())}</b></div>
    <div class="lead"><div class="portrait">${portrait(s.classId)}</div><div class="bubble"><small class="did">${esc(t(line.did))}</small><span class="says">"${esc(t(line.says))}"</span></div>
      <button class="btn primary tap-btn"><b>${t`TAP TO LEAD`}</b><span class="tap-sub">${taps ? t`You: ${dollars(tapMoney(taps))}` : t`${dollars(TAP_VALUE)} a tap`}</span></button><button class="btn quiet skip" data-act="skip">${t`SKIP ▸▸`}</button></div>
    <div class="stage-verdict" role="status"></div></main></div>`;
}

/**
 * Plays the count inside `root`. `commit(taps)` ends the quarter for real and returns the report. `done(skipped)` when it's
 * over. Returns a function that skips ahead.
 */
export function playCount(root, game, { taps = 0, onTap, sfx, rush, commit, verdict, done }) {
  const $ = (sel) => root.querySelector(sel);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // same length and same taps, nothing flying around
  const { quarter } = game.s;
  const target = game.target();
  const ROOM = 1.33; // the Target sits at three quarters of the meter
  const { steps, rev, hype, profit } = game.tally({ people: true });
  const plan = playout(steps.length);
  const table = $('.table'); const revEl = $('[data-rev]'); const hypeEl = $('[data-hype]'); const totalEl = $('[data-total]'); const bar = $('.meter i'); const btn = $('.tap-btn');
  $('.meter em').style.left = `${100 / ROOM}%`;
  let state = 'running'; let raf = 0; let timer = 0; let clock = -350; let last = 0; let at = 0; let lit = 0; let beat = false;

  const pop = (host, text, cls, ms = 1000) => {
    const el = document.createElement('i');
    el.className = `pop ${cls}`;
    el.textContent = text;
    host.append(el);
    setTimeout(() => el.remove(), ms);
  };
  const kick = (el, cls) => { if (calm) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  /** Where a step happens on the table. */
  const placeOf = (x) => {
    const [type, id] = x.id.split(':');
    const e = x.e && $(`.mate[data-e="${x.e}"]`);
    if (type === 'perk') return $(`[data-perk="${id}"]`);
    if (e) return e;
    if (x.uid) return $(`.prod[data-uid="${x.uid}"]`);
    return $('.side .portrait').parentElement;
  };
  const fire = (x) => {
    const host = placeOf(x) || $('.side-top');
    const kind = kindOf(x);
    const bad = (x.rev ?? x.hype ?? 1) < 0;
    const { name } = about(game, x);
    host.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    kick(host, 'fires');
    pop(host, `${what(x)}`, `${kind} ${bad ? 'no' : ''}`);
    if (!['product', 'person', 'perk'].includes(x.id.split(':')[0])) $('[data-total-label]').innerHTML = name;
    revEl.textContent = fmtK(x.at.rev); hypeEl.textContent = r1(x.at.hype);
    kick(kind === 'rev' ? revEl.parentElement : hypeEl.parentElement, kind === 'times' ? 'slam' : 'bump');
    sfx(bad ? 'step' : kind === 'times' ? 'perk' : 'lit', bad ? 0 : lit++);
  };
  const paint = (v) => {
    totalEl.textContent = fmt(v);
    bar.style.width = `${Math.max(0, Math.min(100, (v / (target * ROOM)) * 100))}%`;
    if (v >= target && !beat) { beat = true; bar.classList.add('beat'); totalEl.classList.add('good'); kick($('.meter'), 'slam'); }
  };

  // ---------- you
  const tap = () => {
    if (state !== 'running') return;
    taps++;
    onTap(taps);
    const line = workLine(quarter, taps);
    if ($('.did').textContent !== t(line.did)) { $('.did').textContent = t(line.did); $('.says').textContent = `"${t(line.says)}"`; kick($('.bubble'), 'says-new'); }
    $('.tap-sub').textContent = taps >= TAP_MAX ? t`${dollars(tapMoney(taps))}. You have peaked.` : t`You: ${dollars(tapMoney(taps))}`;
    if (!calm) { pop(btn, `+${dollars(TAP_VALUE)}`, `tap-pop p${taps % 5}`, 600); kick(btn, 'tapped'); }
    sfx('tap', taps);
  };
  // pointerdown rather than click: it's faster, and every thumb counts. A click without a pointer is a keyboard.
  btn.addEventListener('pointerdown', tap);
  btn.addEventListener('click', (e) => { if (e.detail === 0) tap(); });

  const finish = (skipped = false) => {
    if (state === 'over') return;
    state = 'over';
    cancelAnimationFrame(raf); clearTimeout(timer); rush(1);
    done(skipped);
  };
  const arrive = () => {
    const final = commit(taps);
    state = 'verdict'; rush(1); verdict(final);
    beat = final.hit; paint(final.profit);
    table.classList.add(final.hit ? 'won' : 'lost');
    $('.stage-verdict').className = `stage-verdict on ${final.hit ? 'good' : 'bad'}`;
    $('.stage-verdict').textContent = final.hit ? (savedIt(final) ? t`TARGET BEAT. BY YOU.` : t`TARGET BEAT`) : t`TARGET MISSED`;
    btn.disabled = true; btn.firstChild.textContent = t`YOUR WORK HERE IS DONE`; $('.tap-sub').textContent = t`You: ${dollars(final.earned)}. Company: ${fmt(final.profit)}.`;
    if (final.hit && !calm) table.insertAdjacentHTML('beforeend', `<div class="confetti">${Array.from({ length: 40 }, (_, i) => `<i class="c${i % 4}" style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * 0.7).toFixed(2)}s"></i>`).join('')}</div>`);
    timer = setTimeout(() => finish(), VERDICT_MS);
  };
  const tick = (now) => {
    clock += Math.min(100, now - (last || now)); // a hidden tab pauses the count instead of skipping it
    last = now;
    while (at < steps.length && plan.times[at] <= clock) fire(steps[at++]);
    if (at > steps.length * 0.6) rush(1.5);
    const k = Math.max(0, Math.min(1, (clock - plan.end) / TOTAL_MS));
    if (k > 0) {
      if (!table.classList.contains('adding')) { table.classList.add('adding'); $('[data-total-label]').textContent = `${fmtK(rev)} × ${r1(hype)}`; sfx('good'); }
      paint((profit + tapMoney(taps)) * (1 - (1 - k) ** 2.2));
    }
    if (k >= 1) return arrive();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { if (state === 'running') { cancelAnimationFrame(raf); commit(taps); state = 'skipped'; } finish(true); };
}
