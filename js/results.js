// The quarter, played out: your office runs for 13 weeks while your profit races Wall Street to the Target, and you tap.
// What happens comes from engine.js (s.results), when it happens from playout.js. Nothing here decides anything:
// it counts the taps and hands them to `commit`, which ends the quarter for real.
import { fmt } from './engine.js';
import { UNITS, UNIT_IDS } from './staff.js';
import { PERKS } from './perks.js';
import { playout, mergePerks, isBig, WEEKS, INTRO_MS, VERDICT_MS } from './playout.js';
import { TAP_VALUE, TAP_MAX, tapMoney, workLine, review, dollars, savedIt, ABSENT } from './contribution.js';
import { icon, portrait, employee, desk } from '../art/index.js';
import { esc } from './ui.js';
import { t } from './i18n.js';

const LABELS = {
  bills: ['ui:pay', 'The bills', 'Payroll and overhead'],
  business: ['ui:believer', 'Customers', 'After cost of goods'],
  deals: ['ui:growth', 'One-offs', 'This quarter only'],
};
const signed = (v) => `${v >= 0 ? '+' : ''}${fmt(v)}`;
const deptText = (d) => t(d.id === 'legal' ? d.text.replace('skeletons', 'Skeleton\u00a0risk') : d.text);

// ---------------------------------------------------------------- after the quarter: the same story, standing still
function row(step) {
  const dept = step.kind === 'dept';
  const [glyph, name, sub] = dept ? [`dept:${step.id}`, UNITS[step.id].name, deptText(step)]
    : step.kind === 'perk' ? [`perk:${step.id}`, PERKS[step.id].name, 'Perk'] : LABELS[step.kind];
  return `<div class="step-row">${icon(glyph)}
    <span class="grow"><b>${esc(t(name))}</b>${esc(t(sub))}${dept ? mergePerks(step.perks).map((p) => ` <i class="perk-add">+${p.add} ${esc(t(PERKS[p.id].name))}</i>`).join('') : ''}</span>
    ${dept ? `<span class="step-score">${step.score}</span>` : ''}
    <b class="step-amount ${step.amount < 0 ? 'bad' : 'good'}">${dept && !step.amount ? '' : signed(step.amount)}</b></div>`;
}
export const stepsHtml = (r) => `<details class="ledger"><summary>${t`▸ WHO MADE WHAT`}</summary>${r.steps.filter((x) => x.kind !== 'you').map(row).join('')}</details>`;

/** Your contribution, next to everybody else's, at the same scale. */
export function contributionHtml(r, s) {
  if (r.earned === undefined || s.lockedOut) return ''; // a save from before this existed, or you weren't there
  const { revenue } = s.history[s.history.length - 1];
  const bar = (who, v, text, cls) => `<div class="you-row"><span>${who}</span><div class="track-plain"><i class="${cls}" style="width:${(v / revenue) * 100}%"></i></div><b>${text}</b></div>`;
  return `<div class="you-card">
    <div class="portrait">${portrait(s.classId)}</div>
    <div class="grow">
      <div class="you-title">${r.earned ? t`TOP PERFORMER: YOU` : t`ON THE ORG CHART: YOU`}</div>
      ${bar(t`STAFF`, revenue, fmt(revenue), 'them')}
      ${bar(t`YOU`, r.earned, dollars(r.earned), 'me')}
    </div>
    <p>${esc(t(review(r, s.quarter)))}</p>
  </div>`;
}

// ---------------------------------------------------------------- the office
function floor(g, step) {
  const s = g.s;
  const people = s.staff.filter((e) => e.unit === step.id);
  const seats = Array.from({ length: Math.max(s.slots[step.id], people.length) }, (_, i) => people[i]);
  return `<div class="floor" data-floor="${step.id}">
    <div class="floor-info"><b>${icon(`dept:${step.id}`)} ${t(UNITS[step.id].name)}</b><span class="floor-money">${step.id === 'legal' ? esc(deptText(step)) : '+$0.0M'}</span></div>
    <div class="desks">${seats.map((e, i) => `<div class="desk ${!e ? 'vacant' : g.isOut(e) ? 'out' : ''}" ${e ? `data-emp="${e.id}"` : ''}>${e ? `<span class="worker" style="animation-delay:-${(i * 0.13).toFixed(2)}s">${employee(e)}</span>` : ''}${desk(!!e && !g.isOut(e))}</div>`).join('')}</div>
  </div>`;
}

export function stageHtml(g, r, { canTap }) {
  const s = g.s;
  const depts = UNIT_IDS.map((u) => r.steps.find((x) => x.kind === 'dept' && x.id === u));
  const bubble = canTap ? workLine(s.quarter, 0) : ABSENT;
  return `<div class="stage">
    <div class="race">
      <div class="race-head"><span class="step">${t`STEP 4/4 · WEEK ${'<span class="race-week">1</span>'} OF ${WEEKS}`}</span><button class="skip" data-act="skip">${t`SKIP ▸▸`}</button></div>
      <div class="race-score"><b class="stage-total">$0.0M</b><span class="race-gap"></span></div>
      <div class="lanes">
        <div class="lane"><div class="run us"><span class="runner">${portrait(s.classId)}</span></div></div>
        <div class="lane"><div class="run them"><span class="runner">${icon('ui:wallstreet')}</span></div></div>
        <div class="goal"></div>
      </div>
      <div class="race-key"><span>${t`You vs. Wall Street's expectations`}</span><b>${t`TARGET`} ${fmt(r.target)}</b></div>
    </div>
    <div class="office">${depts.map((d) => floor(g, d)).join('')}${canTap ? `<div class="loom">${portrait(s.classId)}</div>` : ''}<div class="stage-verdict" role="status"></div></div>
    <div class="lead">
      <div class="lead-top"><div class="portrait">${portrait(s.classId)}</div>
      <div class="bubble"><small class="did">${esc(t(bubble.did))}</small><span class="says">"${esc(t(bubble.says))}"</span></div></div>
      ${canTap ? `<button class="btn primary wide tap-btn">${t`TAP TO LEAD`}<span class="tap-sub">${t`${dollars(TAP_VALUE)} a tap`}</span></button>` : ''}
    </div>
  </div>`;
}

/**
 * Plays the stage inside `root`. `commit(taps)` ends the quarter for real and returns its results.
 * Returns a function that skips to the end and keeps the taps so far.
 */
export function playResults(root, g, r, { canTap, sfx, rush, commit, verdict, done }) {
  const $ = (sel) => root.querySelector(sel);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // same length and same taps, nothing flying around
  const plan = playout(r, { big: isBig(g.s, r) });
  const quarter = g.s.quarter;
  const stage = $('.stage'); const totalEl = $('.stage-total'); const gapEl = $('.race-gap'); const btn = $('.tap-btn');
  const us = $('.run.us'); const them = $('.run.them'); const week = $('.race-week');
  const money = Object.fromEntries(r.steps.filter((x) => x.kind === 'dept').map((d) => [d.id, { el: $(`[data-floor="${d.id}"]`), amount: d.amount }]));
  const room = Math.max(plan.max, r.target) * 1.08 - plan.min || 1;
  const at = (v) => `${Math.max(0, Math.min(100, ((v - plan.min) / room) * 100))}%`;
  const loom = $('.loom');
  let taps = 0; let shown = 0; let sink = 0; let rested = 0; let raf = 0; let timer = 0; let clock = -INTRO_MS; let last = 0; let coinAt = 0; let state = 'running';

  $('.goal').style.left = at(r.target);

  const paint = (k, v) => {
    const wall = r.target * k;
    totalEl.textContent = fmt(v);
    totalEl.classList.toggle('bad', v < 0);
    us.style.width = at(v);
    them.style.width = at(wall);
    us.classList.toggle('ahead', v >= wall);
    gapEl.textContent = Math.abs(v - wall) < 0.05 ? t`neck and neck` : v >= wall ? t`${fmt(v - wall)} ahead` : t`${fmt(wall - v)} behind`;
    gapEl.className = `race-gap ${v >= wall ? 'good' : 'bad'}`;
    week.textContent = Math.min(WEEKS, Math.floor(k * WEEKS) + 1);
    Object.entries(money).forEach(([id, d]) => { if (id !== 'legal') d.el.querySelector('.floor-money').textContent = signed(d.amount * k); });
  };

  // ---------- things that fly
  const fly = (html, cls, from, to, ms, end = 1) => {
    if (calm) return;
    const box = stage.getBoundingClientRect(); const a = from.getBoundingClientRect(); const b = to.getBoundingClientRect();
    const el = document.createElement('i');
    el.className = `flying ${cls}`;
    el.innerHTML = html;
    stage.append(el);
    const x = (q) => q.left - box.left + q.width / 2; const y = (q) => q.top - box.top + q.height / 2;
    el.animate([
      { transform: `translate(${x(a)}px, ${y(a)}px) scale(.6)`, opacity: 1 },
      { transform: `translate(${(x(a) + x(b)) / 2 + 24}px, ${Math.min(y(a), y(b)) + Math.abs(y(a) - y(b)) * 0.35}px) scale(1.1)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${x(b)}px, ${y(b)}px) scale(.8)`, opacity: end },
    ], { duration: ms, easing: 'ease-in' }).onfinish = () => el.remove();
  };
  const pop = (host, text, cls, ms = 900) => {
    const el = document.createElement('i');
    el.className = `pop ${cls}`;
    el.textContent = text;
    host.append(el);
    setTimeout(() => el.remove(), ms);
  };
  const kick = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const light = (id) => { const chip = $(`.perk-chip[data-id="${id}"]`); if (chip) kick(chip, 'lit'); };
  const coin = (unit, n = 1) => {
    const desks = [...money[unit].el.querySelectorAll('.desk:not(.vacant):not(.out)')];
    if (desks.length) for (let i = 0; i < n; i++) fly(icon('ui:coin'), 'coin', desks[Math.floor(Math.random() * desks.length)], totalEl, 550 + i * 70);
  };

  // ---------- what happens when
  let lit = 0;
  const events = [
    ...plan.bills.filter((b) => b.amount < 0).map((b) => ({ at: b.at, run: () => {
      fly(icon('ui:bill'), 'bill', btn || $('.lead'), totalEl, 420);
      pop($('.race-score'), t`${fmt(b.amount)} BILLS`, 'bad');
      kick($('.race'), 'hit-by'); sfx('step', 0);
    } })),
    ...plan.perkScores.map((p) => ({ at: p.at, run: () => {
      kick(money[p.unit].el, 'glow'); light(p.id); sfx('lit', lit++);
      pop(money[p.unit].el, `+${p.add} ${t(PERKS[p.id].name)}`, 'perk-pop');
      if (p.unit !== 'legal') coin(p.unit, 2);
    } })),
    ...plan.perkMoney.map((p) => ({ at: p.at, run: () => {
      light(p.id); sfx('lit', lit++);
      pop($('.race-score'), `${signed(p.amount)} ${t(PERKS[p.id].name)}`, p.amount < 0 ? 'bad' : 'good', 1200);
    } })),
    ...plan.moments.map((m) => ({ at: m.at, run: () => {
      const { el } = money[m.unit];
      const banner = document.createElement('div');
      banner.className = `moment ${m.ok ? 'ok' : 'no'}`;
      banner.innerHTML = `${icon(m.id)}<span class="grow"><b>${esc(t(m.title))}</b>${esc(t(m.line))}</span>${Math.abs(m.amount) >= 0.05 ? `<strong>${signed(m.amount)}</strong>` : ''}`;
      el.append(banner);
      setTimeout(() => banner.remove(), 1700);
      kick(el, m.ok ? 'party' : 'alarm');
      if (m.ok && m.amount > 0) coin(m.unit, 7);
      if (m.id === 'ui:quit') el.querySelector(`[data-emp="${m.emp}"]`)?.classList.add('gone');
      sfx(m.ok ? 'perk' : 'bad');
    } })),
  ].sort((a, b) => a.at - b.at);

  // ---------- you
  const rise = () => { // for a moment only, and not again right away: the Departments have to stay readable
    if (performance.now() < rested) return;
    rested = performance.now() + 4000;
    loom.classList.add('up');
    clearTimeout(sink);
    sink = setTimeout(() => loom.classList.remove('up'), 1200);
  };
  const tap = () => {
    if (!canTap || state !== 'running') return;
    taps++;
    const line = workLine(quarter, taps);
    if ($('.did').textContent !== t(line.did)) { $('.did').textContent = t(line.did); $('.says').textContent = `"${t(line.says)}"`; if (!calm) { kick($('.bubble'), 'says-new'); rise(); } }
    $('.tap-sub').textContent = taps >= TAP_MAX ? t`${dollars(tapMoney(taps))}. You have peaked.` : t`You: ${dollars(tapMoney(taps))}`;
    if (!calm) { pop(btn, `+${dollars(TAP_VALUE)}`, `tap-pop p${taps % 5}`, 600); kick(btn, 'tapped'); }
    sfx('tap', taps);
  };
  // pointerdown rather than click: it's faster, and every thumb counts. A click without a pointer is a keyboard.
  stage.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-act]')) tap(); });
  btn?.addEventListener('click', (e) => { if (e.detail === 0) tap(); });

  // ---------- the end
  const finish = (skipped = false) => {
    if (state === 'over') return;
    state = 'over';
    cancelAnimationFrame(raf); clearTimeout(timer);
    rush(1);
    done(skipped);
  };
  const settle = () => { const final = commit(taps); state = 'verdict'; rush(1); verdict(final); return final; };
  const showVerdict = () => {
    const final = settle();
    paint(1, final.profit);
    events.splice(0);
    loom?.classList.remove('up');
    stage.classList.add(final.hit ? 'won' : 'lost');
    $('.stage-verdict').className = `stage-verdict on ${final.hit ? 'good' : 'bad'}`;
    $('.stage-verdict').textContent = final.hit ? (savedIt(final) ? t`TARGET BEAT. BY YOU.` : t`TARGET BEAT`) : t`TARGET MISSED`;
    if (btn) { btn.disabled = true; btn.firstChild.textContent = t`YOUR WORK HERE IS DONE`; $('.tap-sub').textContent = t`You: ${dollars(final.earned)}. Company: ${fmt(final.profit)}.`; }
    if (final.hit && !calm) {
      stage.insertAdjacentHTML('beforeend', `<div class="confetti">${Array.from({ length: 36 }, (_, i) => `<i class="c${i % 4}" style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * 0.7).toFixed(2)}s"></i>`).join('')}</div>`);
    }
    timer = setTimeout(() => finish(), VERDICT_MS);
  };

  const tick = (now) => {
    clock += Math.min(100, now - (last || now)); // a hidden tab pauses the quarter instead of skipping it
    last = now;
    const k = Math.max(0, Math.min(1, clock / plan.run));
    while (events.length && events[0].at <= k) events.shift().run();
    const goal = plan.total(k) + tapMoney(taps);
    shown += (goal - shown) * 0.22;
    // calm: move once a week instead of all the time
    if (!calm || Math.floor(k * WEEKS) + 1 !== Number(week.textContent) || clock <= 0) paint(k, calm ? goal : shown);
    if (clock > 0 && clock >= coinAt) {
      const working = UNIT_IDS.filter((u) => u !== 'legal' && money[u].el.querySelector('.desk:not(.vacant):not(.out)'));
      if (working.length) coin(working[Math.floor(Math.random() * working.length)]);
      coinAt = clock + (k > 0.8 ? 110 : 190);
    }
    if (k > 0.77 && !stage.classList.contains('rush')) { stage.classList.add('rush'); rush(1.5); }
    if (k >= 1) return showVerdict();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { if (state === 'running') { cancelAnimationFrame(raf); settle(); } finish(true); };
}
