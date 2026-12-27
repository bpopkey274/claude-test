// The quarter, played out: your floors run from one stop to the next while your profit races Wall Street to the Target,
// and you tap. What happens comes from engine.js (s.seg), when it happens from playout.js. Nothing here decides
// anything: it counts the taps and hands them to `commit`, which ends the quarter for real.
import { WEEKS, fmt } from './engine.js';
import { PERKS } from './perks.js';
import { AGENDAS } from './agendas.js';
import { QUIRKS, PROMOTIONS } from './people.js';
import { productName } from './products.js';
import { playout, INTRO_MS, VERDICT_MS } from './playout.js';
import { TAP_VALUE, TAP_MAX, tapMoney, workLine, review, dollars, savedIt } from './contribution.js';
import { icon, portrait, desk } from '../art/index.js';
import { esc, face, picture, drift } from './ui.js';
import { signed } from './util.js';
import { t } from './i18n.js';

const ROOM = 1.33; // the Target sits at three quarters of the track, in every quarter
const at = (v, target) => `${Math.max(0, Math.min(100, (v / (target * ROOM)) * 100)).toFixed(1)}%`;
const gapText = (v, wall) => (Math.abs(v - wall) < 0.05 ? t`neck and neck` : v >= wall ? t`${fmt(v - wall)} ahead` : t`${fmt(wall - v)} behind`);

/** The race, standing still where the quarter is now. `head` goes on the right of the week. */
export function raceHtml(game, head = '') {
  const { s } = game;
  const target = game.target();
  const wall = (target * s.week) / WEEKS;
  const now = s.banked;
  return `<div class="race"><div class="race-head"><b class="race-week">${t`WEEK ${Math.max(1, s.week)} OF ${WEEKS}`}</b><span class="race-gap ${now >= wall ? 'good' : 'bad'}">${gapText(now, wall)}</span><b class="stage-total ${now < 0 ? 'bad' : ''}">${fmt(now)}</b>${head}</div>
    <div class="lanes"><div class="lane"><div class="run us ${now >= wall ? 'ahead' : ''}" style="width:${at(now, target)}"><span class="runner">${portrait(s.classId)}</span></div></div>
      <div class="lane"><div class="run them" style="width:${at(wall, target)}"><span class="runner">${icon('ui:wallstreet')}</span></div></div><div class="goal" style="left:${at(target, target)}"></div></div>
    <div class="stops">${Array.from({ length: WEEKS }, (_, i) => `<i class="${i < s.week ? 'on' : ''}"></i>`).join('')}</div>
    <div class="race-key"><span>${t`You vs. Wall Street's expectations`}</span><b>${t`TARGET`} ${fmt(target)}</b></div></div>`;
}

// ---------------------------------------------------------------- after the quarter: who made what
const rewardOf = (game, id) => { const { reward } = AGENDAS[id]; return typeof reward === 'function' ? reward(game) : reward; };
const demandNews = (p) => (p?.step === undefined ? '' : `<small class="demand-news">${t`Demand ${p.demand + p.step}`} ${drift(p.step)}</small>`);
export function resultsHtml(game) {
  const { s } = game;
  const r = s.report;
  const rows = [...r.products].sort((a, b) => b.amount - a.amount);
  const top = Math.max(0.1, ...rows.map((x) => x.amount), r.pay);
  const bar = (v, cls) => `<span class="track-plain"><i class="${cls}" style="width:${Math.max(0, (Math.abs(v) / top) * 100)}%"></i></span>`;
  const news = s.log.filter((e) => e.q === s.quarter && ['good', 'bad'].includes(e.kind) && !['ui:hit', 'ui:miss'].includes(e.id)).slice(-4);
  return `<div class="result ${r.hit ? 'won' : 'lost'}"><span>${r.hit ? t`TARGET BEAT!` : t`TARGET MISSED`}</span><b>${fmt(r.profit)} <small>${t`of ${fmt(r.target)}`}</small></b></div>
    ${r.hit ? '' : `<p class="center bad">${t`That is Strike ${s.strikes} of ${s.maxStrikes}.`}</p>`}
    ${r.agenda ? `<p class="center ${r.agenda.paid ? 'good' : 'bad'}">${icon('type:agenda')} ${r.agenda.paid ? t`${esc(t(AGENDAS[r.agenda.id].name))} paid off: ${esc(t(rewardOf(game, r.agenda.id)))}` : t`${esc(t(AGENDAS[r.agenda.id].name))} did not pay off.`}</p>` : ''}
    <div class="books">
      ${rows.map((x) => `<div class="book"><span class="to-pic">${picture(`product:${x.id}`)}</span><span class="grow"><b>${esc(t(x.name))}</b>${demandNews(game.product(x.uid))}${bar(x.amount, 'them')}</span><strong class="good">${signed(x.amount)}</strong></div>`).join('')}
      ${[...r.flats, ...r.extras].map((x) => `<div class="book small"><span class="grow">${esc(t(x.label))}</span><strong class="${x.amount < 0 ? 'bad' : 'good'}">${signed(x.amount)}</strong></div>`).join('')}
      <div class="book small"><span class="grow">${t`Headcount and people`}${bar(r.pay, 'out')}</span><strong class="bad">${signed(-r.pay)}</strong></div>
      <div class="book small cash"><span class="grow">${r.profit > 0 ? t`Shareholders take half. Your cash:` : t`Losses are all yours. Your cash:`}</span><strong class="${r.kept < 0 ? 'bad' : 'gold'}">${signed(r.kept)}</strong></div>
    </div>
    <div class="you-card"><div class="portrait">${portrait(s.classId)}</div><div class="grow"><div class="you-title">${r.earned ? t`TOP PERFORMER: YOU` : t`ON THE ORG CHART: YOU`}</div><b>${dollars(r.earned)}</b> ${bar(r.earned, 'me')}</div><p>${esc(t(review(r, s.quarter)))}</p></div>
    ${news.length ? `<div class="news">${news.map((e) => `<div class="tick ${e.kind}">${icon(e.id)} ${esc(t(e.msg))}</div>`).join('')}</div>` : ''}`;
}

// ---------------------------------------------------------------- the office
function floor(game, p, paid) {
  const team = game.team(p);
  const seat = (e, i) => `<div class="desk ${e && game.isOut(e) ? 'is-out' : ''}">${e ? `<span class="worker" style="animation-delay:-${(i * 0.13).toFixed(2)}s">${face(e, game.isOut(e))}</span>` : `<span class="worker anon">${icon('ui:someone')}</span>`}${desk(true)}</div>`;
  return `<div class="floor" data-floor="${p.uid}"><div class="floor-pic">${picture(`product:${p.id}`)}</div>
    <div class="floor-info"><b>${esc(t(productName(p)))}</b><span class="floor-money">${signed(paid)}</span></div>
    <div class="desks">${(team.length ? team : [null, null, null]).map(seat).join('')}</div></div>`;
}

/** The whole stage for one stretch of the quarter (s.seg). */
export function stageHtml(game, taps) {
  const { s } = game;
  const { seg } = s;
  const from = Object.create(game, { s: { value: { ...s, week: seg.from, banked: seg.start } } });
  const line = workLine(s.quarter, taps);
  return `<div class="stage">${raceHtml(from, `<button class="skip" data-act="skip">${s.stop ? t`NEXT STOP ▸▸` : t`SKIP ▸▸`}</button>`)}
    <div class="office">${s.products.map((p) => floor(game, p, seg.products[p.uid]?.[0] || 0)).join('')}<div class="loom">${portrait(s.classId)}</div><div class="stage-verdict" role="status"></div></div>
    <div class="lead"><div class="lead-top"><div class="portrait">${portrait(s.classId)}</div><div class="bubble"><small class="did">${esc(t(line.did))}</small><span class="says">"${esc(t(line.says))}"</span></div></div>
      <button class="btn primary wide tap-btn">${t`TAP TO LEAD`}<span class="tap-sub">${taps ? t`You: ${dollars(tapMoney(taps))}` : t`${dollars(TAP_VALUE)} a tap`}</span></button></div>
  </div>`;
}

/** Perks and people that make a floor earn more: they flash by while it works. The ×s go first, on the biggest floor. */
function bonusPops(game) {
  const main = [...game.s.products].sort((a, b) => game.earns(b) - game.earns(a))[0];
  const times = main ? game.multipliers().map(({ id, x }) => { const [type, key] = id.split(':'); return { uid: main.uid, id, big: true, text: `×${x.toFixed(2)} ${t((type === 'perk' ? PERKS : AGENDAS)[key].name)}` }; }) : [];
  const rest = game.s.products.flatMap((p) => game.bonuses(p).filter((b) => !b.id.startsWith('run:')).map((b) => {
    const [type, id] = b.id.split(':');
    return { uid: p.uid, id: b.id, text: `+${Math.round(b.by * 100)}% ${t((type === 'perk' ? PERKS[id] : QUIRKS[id] || PROMOTIONS[id]).name)}` };
  }));
  return [...times, ...rest];
}

/**
 * Plays s.seg inside `root`, from one stop to the next. `commit(taps)` is only there on the last stretch: it ends the
 * quarter for real and returns the report. `done(skipped)` when it's over. Returns a function that skips ahead.
 */
export function playStretch(root, game, { taps = 0, onTap, sfx, rush, commit, verdict, done }) {
  const $ = (sel) => root.querySelector(sel);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; // same length and same taps, nothing flying around
  const { seg } = game.s;
  const { quarter } = game.s;
  const target = game.target();
  const plan = playout(seg, seg.pay);
  const stage = $('.stage'); const totalEl = $('.stage-total'); const gapEl = $('.race-gap'); const btn = $('.tap-btn');
  const us = $('.run.us'); const them = $('.run.them'); const week = $('.race-week'); const loom = $('.loom');
  const weeks = [...root.querySelectorAll('.stops i')];
  const floors = Object.fromEntries(game.s.products.map((p) => [p.uid, { el: $(`[data-floor="${p.uid}"]`), pay: seg.products[p.uid] || [0, 0] }]));
  let shown = seg.start + tapMoney(taps); let sink = 0; let rested = 0; let raf = 0; let timer = 0; let clock = seg.from ? -150 : -INTRO_MS; let last = 0; let coinAt = 0; let state = 'running'; let weekNow = -1;

  const paint = (k, v) => {
    const w = seg.from + (seg.to - seg.from) * k;
    const wall = (target * w) / WEEKS;
    totalEl.textContent = fmt(v);
    totalEl.classList.toggle('bad', v < 0);
    us.style.width = at(v, target);
    them.style.width = at(wall, target);
    us.classList.toggle('ahead', v >= wall);
    gapEl.textContent = gapText(v, wall);
    gapEl.className = `race-gap ${v >= wall ? 'good' : 'bad'}`;
    if (Math.floor(w) !== weekNow) { weekNow = Math.floor(w); week.textContent = t`WEEK ${Math.min(WEEKS, weekNow + 1)} OF ${WEEKS}`; weeks.forEach((el, i) => el.classList.toggle('on', i <= weekNow)); }
    Object.values(floors).forEach(({ el, pay }) => { el.querySelector('.floor-money').textContent = signed(pay[0] + (pay[1] - pay[0]) * k); });
  };

  // ---------- things that fly
  const fly = (html, cls, a0, b0, ms) => {
    if (calm) return;
    const box = stage.getBoundingClientRect(); const a = a0.getBoundingClientRect(); const b = b0.getBoundingClientRect();
    const el = document.createElement('i');
    el.className = `flying ${cls}`;
    el.innerHTML = html;
    stage.append(el);
    const x = (q) => q.left - box.left + q.width / 2; const y = (q) => q.top - box.top + q.height / 2;
    el.animate([
      { transform: `translate(${x(a)}px, ${y(a)}px) scale(.6)` },
      { transform: `translate(${(x(a) + x(b)) / 2 + 24}px, ${Math.min(y(a), y(b)) + Math.abs(y(a) - y(b)) * 0.35}px) scale(1.1)`, offset: 0.5 },
      { transform: `translate(${x(b)}px, ${y(b)}px) scale(.8)` },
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
  const coin = (uid, n = 1) => {
    const desks = [...floors[uid].el.querySelectorAll('.desk:not(.is-out)')];
    if (desks.length) for (let i = 0; i < n; i++) fly(icon('ui:coin'), 'coin', desks[Math.floor(Math.random() * desks.length)], totalEl, 550 + i * 70);
  };

  // ---------- what happens when
  const pops = bonusPops(game);
  const some = pops.filter((_, i) => i % Math.max(1, Math.ceil(pops.length / 4)) === seg.from % Math.max(1, Math.ceil(pops.length / 4))).slice(0, 4);
  let lit = 0;
  const events = [
    ...plan.moments.map((m) => ({ at: m.at, run: () => {
      const banner = document.createElement('div');
      banner.className = `moment ${m.amount >= 0 ? 'ok' : 'no'}`;
      banner.innerHTML = `${icon(m.id || 'ui:coin')}<b class="grow">${esc(t(m.label))}</b><strong>${signed(m.amount)}</strong>`;
      $('.office').append(banner);
      setTimeout(() => banner.remove(), 1500);
      if (m.amount < 0) kick($('.race'), 'hit-by');
      sfx(m.amount >= 0 ? 'perk' : 'bad');
    } })),
    ...plan.bills.map((b) => ({ at: b.at, run: () => {
      fly(icon('ui:bill'), 'bill', btn, totalEl, 420);
      pop($('.race'), t`${fmt(b.amount)} BILLS`, 'bill-pop bad');
      kick($('.race'), 'hit-by'); sfx('step', 0);
    } })),
    ...some.map((p, i) => ({ at: 0.25 + 0.6 * ((i + 0.5) / some.length), run: () => {
      kick(floors[p.uid].el, 'glow'); sfx('lit', lit++);
      pop(floors[p.uid].el, p.text, p.big ? 'perk-pop times' : 'perk-pop');
      coin(p.uid, 2);
    } })),
  ].sort((a, b) => a.at - b.at);

  // ---------- you
  const rise = () => { // for a moment only, and not again right away: the floors have to stay readable
    if (performance.now() < rested) return;
    rested = performance.now() + 4000;
    loom.classList.add('up');
    clearTimeout(sink);
    sink = setTimeout(() => loom.classList.remove('up'), 1200);
  };
  const tap = () => {
    if (state !== 'running') return;
    taps++;
    onTap(taps);
    const line = workLine(quarter, taps);
    if ($('.did').textContent !== t(line.did)) { $('.did').textContent = t(line.did); $('.says').textContent = `"${t(line.says)}"`; if (!calm) { kick($('.bubble'), 'says-new'); rise(); } }
    $('.tap-sub').textContent = taps >= TAP_MAX ? t`${dollars(tapMoney(taps))}. You have peaked.` : t`You: ${dollars(tapMoney(taps))}`;
    if (!calm) { pop(btn, `+${dollars(TAP_VALUE)}`, `tap-pop p${taps % 5}`, 600); kick(btn, 'tapped'); }
    sfx('tap', taps);
  };
  // pointerdown rather than click: it's faster, and every thumb counts. A click without a pointer is a keyboard.
  stage.addEventListener('pointerdown', (e) => { if (!e.target.closest('[data-act]')) tap(); });
  btn.addEventListener('click', (e) => { if (e.detail === 0) tap(); });

  // ---------- the end of the stretch
  const finish = (skipped = false) => {
    if (state === 'over') return;
    state = 'over';
    cancelAnimationFrame(raf); clearTimeout(timer); rush(1);
    done(skipped);
  };
  const arrive = () => {
    if (!commit) { // something has come up
      state = 'stopped';
      paint(1, plan.total(1) + tapMoney(taps));
      if (!calm) kick(stage, 'alarm');
      sfx('bad');
      timer = setTimeout(() => finish(), calm ? 0 : 450);
      return;
    }
    const final = commit(taps);
    state = 'verdict'; rush(1); verdict(final);
    paint(1, final.profit);
    loom.classList.remove('up');
    stage.classList.add(final.hit ? 'won' : 'lost');
    $('.stage-verdict').className = `stage-verdict on ${final.hit ? 'good' : 'bad'}`;
    $('.stage-verdict').textContent = final.hit ? (savedIt(final) ? t`TARGET BEAT. BY YOU.` : t`TARGET BEAT`) : t`TARGET MISSED`;
    btn.disabled = true; btn.firstChild.textContent = t`YOUR WORK HERE IS DONE`; $('.tap-sub').textContent = t`You: ${dollars(final.earned)}. Company: ${fmt(final.profit)}.`;
    if (final.hit && !calm) stage.insertAdjacentHTML('beforeend', `<div class="confetti">${Array.from({ length: 36 }, (_, i) => `<i class="c${i % 4}" style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * 0.7).toFixed(2)}s"></i>`).join('')}</div>`);
    timer = setTimeout(() => finish(), VERDICT_MS);
  };

  const tick = (now) => {
    clock += Math.min(100, now - (last || now)); // a hidden tab pauses the quarter instead of skipping it
    last = now;
    const k = Math.max(0, Math.min(1, clock / plan.run));
    while (events.length && events[0].at <= k) events.shift().run();
    const goal = plan.total(k) + tapMoney(taps);
    shown += (goal - shown) * 0.22;
    paint(k, calm ? goal : shown);
    if (clock > 0 && clock >= coinAt) {
      const busy = Object.keys(floors).filter((u) => floors[u].pay[1] > floors[u].pay[0]);
      if (busy.length) coin(busy[Math.floor(Math.random() * busy.length)]);
      coinAt = clock + (commit && k > 0.6 ? 110 : 190);
    }
    if (commit && k > 0.6 && !stage.classList.contains('rush')) { stage.classList.add('rush'); rush(1.5); }
    if (k >= 1) return arrive();
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { if (state === 'running') { cancelAnimationFrame(raf); if (commit) commit(taps); state = 'skipped'; } finish(true); };
}
