// UI layer: renders game state and wires up clicks. All rules live in engine.js / ceos.js / content.js.
import { Game, MAX_QUARTERS, fmt, randomSeed } from './engine.js';
import { CEOS } from './ceos.js';
import { ACTIONS, PERKS } from './content.js';

const SAVE_KEY = 'ceo-sim-save-v1';
const SCORES_KEY = 'ceo-sim-scores-v1';
const app = document.getElementById('app');
let game = null;
let lastLogLen = 0;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pct = (v) => `${v >= 0 ? '+' : ''}${(v * 100).toFixed(1)}%`;

// ---------------------------------------------------------------- persistence
function save() {
  if (!game) return localStorage.removeItem(SAVE_KEY);
  localStorage.setItem(SAVE_KEY, JSON.stringify(game.s));
}
function load() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || s.version !== 1 || !CEOS[s.classId]) return null;
    return new Game(s);
  } catch {
    return null;
  }
}
function scores() {
  try { return JSON.parse(localStorage.getItem(SCORES_KEY)) || []; } catch { return []; }
}
function recordScore(g) {
  if (g.s.scored) return;
  g.s.scored = true;
  const list = scores();
  list.push({ cls: g.s.classId, score: g.score(), q: g.s.quarter, win: g.s.over.win, seed: g.s.seed, company: g.s.company, date: new Date().toISOString().slice(0, 10) });
  list.sort((a, b) => b.score - a.score);
  localStorage.setItem(SCORES_KEY, JSON.stringify(list.slice(0, 15)));
}

function shareUrl(seed, cls) {
  const u = new URL(location.href);
  u.search = '';
  u.searchParams.set('seed', seed);
  if (cls) u.searchParams.set('ceo', cls);
  return u.toString();
}
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 1800);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('Link copied! Send it to a friend.'); }
  catch { prompt('Copy this link:', text); }
}

// ---------------------------------------------------------------- rendering
function render() {
  if (!game) return renderSelect();
  const s = game.s;
  if (s.phase === 'over') recordScore(game);
  app.innerHTML = `
    ${topbar()}
    <div class="layout">
      <aside>${sidebar()}</aside>
      <main>${mainPanel()}<div class="panel chart">${chart()}</div></main>
      <section class="logcol">${logPanel()}</section>
    </div>`;
  save();
  const log = app.querySelector('.log');
  if (log) log.scrollTop = 0;
  lastLogLen = s.log.length;
}

function topbar() {
  const s = game ? game.s : null;
  return `<header class="topbar">
    <div class="brand">CEO <span>Simulator</span></div>
    ${s ? `<span class="pill">Q${s.quarter} / ${MAX_QUARTERS}</span><span class="pill" title="Same seed = same starting draws. Share it with a friend to compare.">Seed: ${esc(s.seed)}</span>` : ''}
    <div class="spacer"></div>
    ${s ? `<button class="btn" data-act="share">🔗 Challenge a friend</button><button class="btn" data-act="quit">New run</button>` : ''}
  </header>`;
}

function renderSelect() {
  const params = new URLSearchParams(location.search);
  const seed = params.get('seed') || '';
  const forced = params.get('ceo');
  const list = scores();
  app.innerHTML = `
    ${topbar()}
    <div class="select-wrap">
      <div class="hero">
        <h1>📈 CEO Simulator</h1>
        <p>A business roguelike. Pick a CEO, survive ${MAX_QUARTERS} quarters, and make Wall Street's profit target every quarter. It goes up every quarter. Every CEO has real strengths and weaknesses that will throw curveballs at you. Miss 3 targets and you're fired (with a golden parachute, obviously).</p>
        ${seed ? `<p class="good">🎯 You've been challenged! Seed <b>${esc(seed)}</b>${forced && CEOS[forced] ? ` with <b>${esc(CEOS[forced].name)}</b>` : ''}. Same seed = same starting luck.</p>` : ''}
      </div>
      <div class="class-grid">
        ${Object.values(CEOS).map((c) => `
          <button class="class-card" data-act="start" data-cls="${c.id}" ${forced && CEOS[forced] && forced !== c.id ? 'style="opacity:.55"' : ''}>
            <div class="emoji">${c.emoji}</div>
            <h2>${esc(c.name)}</h2>
            <div class="tag">${esc(c.difficulty)}</div>
            <div class="quote">${esc(c.quote)}</div>
            <div>${esc(c.summary)}</div>
            <h4 class="good">✅ Strengths</h4>
            <ul>${c.pros.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
            <h4 class="bad">❌ Weaknesses</h4>
            <ul>${c.cons.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
          </button>`).join('')}
      </div>
      <div class="seed-row">
        <label class="muted" for="seed">Seed (optional):</label>
        <input id="seed" placeholder="random" value="${esc(seed)}" />
        <span class="help">Pick a CEO above to start. Share the seed with a friend to play the same run.</span>
      </div>
      <div class="scores">
        <h3 style="margin-bottom:8px">🏆 Your best runs (this browser)</h3>
        ${list.length ? `<table><tr><th>Score</th><th>CEO</th><th>Company</th><th>Result</th><th>Seed</th><th>Date</th></tr>
          ${list.map((r) => `<tr><td><b>${fmt(r.score)}</b></td><td>${CEOS[r.cls]?.emoji || ''} ${esc(CEOS[r.cls]?.name || r.cls)}</td><td>${esc(r.company || '')}</td><td>${r.win ? '🔔 IPO' : `💀 Q${r.q}`}</td><td>${esc(r.seed)}</td><td>${esc(r.date)}</td></tr>`).join('')}</table>`
          : '<p class="muted">No runs yet. Score = total profit across all quarters (×1.5 if you survive to IPO).</p>'}
      </div>
      <details class="mt help"><summary>How to play</summary>
        <p>Each quarter: <b>1)</b> a curveball event hits and you choose how to respond, <b>2)</b> you draw a hand of action cards and play up to 2, <b>3)</b> you end the quarter and the numbers come in. Beat the profit target and you pick a perk. Miss it and you get a board strike. Two good quarters in a row remove a strike.</p>
        <p>Profit = revenue − cost of goods (35% of revenue) − recurring costs − one-off spending this quarter. Growth compounds but drifts back toward 2% over time, so you have to keep investing. Your CEO's special abilities are on the left.</p>
      </details>
    </div>`;
}

function bar(label, value, color, max = 100, suffix = '') {
  return `<div class="bar-label"><span>${label}</span><b>${Math.round(value)}${suffix}</b></div>
    <div class="bar"><div style="width:${Math.max(0, Math.min(100, (value / max) * 100))}%;background:${color}"></div></div>`;
}

function sidebar() {
  const s = game.s;
  const cls = game.cls;
  const c = s.c;
  const projGrowth = s.growth + (s.morale - 50) / 1000 + (s.rep - 50) / 1000 + (cls.growthBonus ? cls.growthBonus(game) : 0);
  let extra = '';
  if (s.classId === 'pivot') {
    extra = `<div class="stat"><span>Investor pool</span><b>${Math.round(c.investorPool * 100)}%</b></div>
      <div class="stat"><span>Due Diligence Clock</span><b class="${c.ddClock === 1 ? 'bad' : ''}">${c.ddClock ? `${c.ddClock}q left` : 'not running'}</b></div>
      <div class="stat"><span>Pivots</span><b>${c.pivots}</b></div>
      <div class="stat"><span>Whistleblower odds</span><b class="muted">??</b></div>`;
  } else if (s.classId === 'emperor') {
    extra = `<div class="stat"><span>Board seats</span><b>${'🟥'.repeat(Math.min(9, c.hostile))}${'⬜'.repeat(Math.max(0, 9 - c.hostile))}</b></div>
      <div class="stat"><span>Institutional Trust</span><b class="muted">hidden</b></div>
      <div class="stat"><span>Overrides used</span><b>${c.overrides}</b></div>
      ${c.zombies.length ? `<div class="stat"><span>Zombie projects</span><b class="bad">${c.zombies.length}</b></div>` : ''}
      ${c.ousted ? `<div class="stat"><span>Status</span><b class="bad">OUSTED (${c.ousted}q)</b></div>` : ''}
      <div class="stat"><span>Return Arc</span><b>${c.returned ? 'used' : 'available'}</b></div>`;
  } else if (s.classId === 'technoking') {
    extra = `<div class="stat"><span>Next mass layoff</span><b class="${c.layoffTimer <= 1 ? 'bad' : ''}">${c.layoffTimer}q</b></div>
      <div class="stat"><span>Moonshots (can't cancel)</span><b>${c.moonshots}</b></div>
      <div class="stat"><span>Announced this quarter</span><b class="${s.announced ? 'good' : 'bad'}">${s.announced ? 'yes' : 'not yet'}</b></div>`;
  } else if (s.classId === 'patriarch') {
    extra = `<div class="stat"><span>Market share</span><b>${c.share.toFixed(1)}%</b></div>
      <div class="stat"><span>Next "Tell"</span><b class="${c.tellTimer <= 1 ? 'bad' : ''}">${c.tellTimer}q</b></div>`;
  }
  const abilities = (cls.abilities || []).map((ab) => {
    const st = game.abilityState(ab);
    return `<button class="ability" data-act="ability" data-id="${ab.id}" ${st.ok ? '' : 'disabled'}>
      <div class="name">${ab.emoji} ${esc(ab.name)}</div>
      <div class="desc">${esc(typeof ab.desc === 'function' ? ab.desc(game) : ab.desc)}</div>
      ${st.why ? `<div class="why">${esc(st.why)}</div>` : ''}
    </button>`;
  }).join('');

  return `
    <div class="panel">
      <div class="ceo-head"><div class="emoji">${cls.emoji}</div><div><h2 style="font-size:17px">${esc(cls.name)}</h2><div class="company">CEO of <b>${esc(s.company)}</b></div></div></div>
      <div class="stat"><span>💵 Cash</span><b class="${s.cash < 3 ? 'bad' : ''}">${fmt(s.cash)}</b></div>
      <div class="stat"><span>📈 Revenue / quarter</span><b>${fmt(s.revenue)}</b></div>
      <div class="stat"><span>🏭 Recurring costs / q</span><b>${fmt(s.costs)}</b></div>
      <div class="stat"><span>🚀 Growth next quarter</span><b class="${projGrowth >= 0 ? 'good' : 'bad'}">${pct(projGrowth)}</b></div>
      <div class="stat"><span>🦴 Skeleton risk</span><b class="${s.skeletons > 15 ? 'bad' : ''}">${Math.round(s.skeletons)}%</b></div>
      <div class="stat"><span>Board strikes</span><span class="strikes">${'❌'.repeat(s.strikes)}${'▫️'.repeat(Math.max(0, s.maxStrikes - s.strikes))}</span></div>
      <div class="stat"><span>🪂 Your compensation</span><b class="good">${fmt(s.comp)}</b></div>
      <div style="margin-top:10px">
        ${bar('😊 Morale', s.morale, s.morale < 30 ? 'var(--bad)' : 'var(--good)')}
        ${bar('🗞️ Reputation', s.rep, 'var(--accent)')}
        ${bar(`${cls.emoji} ${cls.meter.label}`, c.meter, cls.meter.color)}
      </div>
      ${extra}
    </div>
    <div class="panel"><h3>CEO Abilities</h3>${abilities || '<p class="muted">None</p>'}</div>
    ${s.perks.length ? `<div class="panel"><h3>Perks</h3><div class="perk-chips">${s.perks.map((p) => `<span class="perk-chip" title="${esc(PERKS[p].desc)}">${PERKS[p].emoji} ${esc(PERKS[p].name)}</span>`).join('')}</div></div>` : ''}`;
}

function targetBanner() {
  const s = game.s;
  const last = s.history[s.history.length - 1];
  return `<div class="panel target-banner">
    <div><div class="muted">Q${s.quarter} profit target</div><div class="big">${fmt(game.target())}</div></div>
    <div><div class="muted">Last quarter</div><div class="big ${last ? (last.hit ? 'good' : 'bad') : ''}">${last ? fmt(last.profit) : '—'}</div></div>
    <div><div class="muted">Total profit</div><div class="big">${fmt(s.totalProfit)}</div></div>
    <div><div class="muted">This quarter so far</div><div style="font-size:13px">One-off spend <b class="bad">${fmt(s.tempCost)}</b> · Bonus revenue <b class="good">${fmt(s.tempRev)}</b></div></div>
  </div>`;
}

function mainPanel() {
  const s = game.s;
  if (s.phase === 'event') return targetBanner() + eventPanel();
  if (s.phase === 'actions') return targetBanner() + actionsPanel();
  if (s.phase === 'report') return reportPanel();
  if (s.phase === 'over') return overPanel();
  return '';
}

function eventPanel() {
  const ev = game.currentEvent();
  const choices = game.visibleChoices();
  const eventAbilities = (game.cls.abilities || []).filter((a) => a.phases.includes('event') && game.abilityState(a).ok);
  return `<div class="panel">
    <div class="muted">Step 1 of 3 · Curveball</div>
    <div class="event-card mt">
      <div class="emoji">${ev.emoji || '⚡'}</div>
      <h2>${esc(ev.title)}</h2>
      <p>${esc(ev.text)}</p>
      <div class="choices">
        ${choices.map((c, i) => `<button class="choice" data-act="choose" data-i="${i}" ${c.cost && !game.canAfford(c.cost) ? 'disabled' : ''}>
          <b>${esc(c.label)}</b><div class="d">${esc(c.desc)}</div></button>`).join('')}
      </div>
      ${eventAbilities.length ? `<p class="help mt">Or use a CEO ability on the left: ${eventAbilities.map((a) => `${a.emoji} ${esc(a.name)}`).join(', ')}</p>` : ''}
    </div>
  </div>`;
}

function actionsPanel() {
  const s = game.s;
  return `<div class="panel">
    <div class="row" style="justify-content:space-between">
      <div><div class="muted">Step 2 of 3 · Make moves</div><h2 class="phase-title">Play up to ${s.apMax} action card${s.apMax > 1 ? 's' : ''}</h2></div>
      <div class="row"><span class="muted">Actions left</span><span class="ap">${Array.from({ length: s.apMax }, (_, i) => `<i class="${i < s.ap ? '' : 'used'}"></i>`).join('')}</span></div>
    </div>
    ${s.c.overrideArmed ? '<p class="good">☝️ Founder Override armed: your next risky card will succeed.</p>' : ''}
    <div class="hand">
      ${s.hand.map((id, i) => {
        const a = ACTIONS[id];
        return `<button class="card" data-act="play" data-i="${i}" ${game.canPlay(id) ? '' : 'disabled'}>
          <div class="emoji">${a.emoji}</div><div class="tag">${esc(a.tag)}</div><div class="name">${esc(a.name)}</div>
          <div class="desc">${esc(a.desc(game))}</div></button>`;
      }).join('') || '<p class="muted">No cards left in hand.</p>'}
    </div>
    <div class="row end mt">
      ${game.has('mulligan') ? `<button class="btn" data-act="mulligan" ${s.mulliganUsed ? 'disabled' : ''}>🔁 Redraw hand</button>` : ''}
      <button class="btn primary big" data-act="end">End Quarter →</button>
    </div>
  </div>`;
}

function reportPanel() {
  const s = game.s;
  const h = s.history[s.history.length - 1];
  return `<div class="panel">
    <div class="muted">Step 3 of 3 · Quarterly results</div>
    <div class="verdict ${h.hit ? 'good' : 'bad'} mt">${h.hit ? '✅ TARGET BEAT' : '❌ TARGET MISSED'}</div>
    <div class="report-grid">
      <div class="kpi"><div class="l">Revenue</div><div class="v">${fmt(h.revenue)}</div></div>
      <div class="kpi"><div class="l">Total costs</div><div class="v">${fmt(h.costs)}</div></div>
      <div class="kpi"><div class="l">Profit</div><div class="v ${h.profit >= 0 ? 'good' : 'bad'}">${fmt(h.profit)}</div></div>
      <div class="kpi"><div class="l">Target</div><div class="v">${fmt(h.target)}</div></div>
      <div class="kpi"><div class="l">Next target</div><div class="v">${fmt(game.target(s.quarter + 1))}</div></div>
    </div>
    <table class="breakdown">
      <tr><td>Recurring revenue</td><td>${fmt(h.revenue - s.tempRev)}</td></tr>
      ${s.breakdown.map((b) => `<tr><td>${esc(b.label)}</td><td class="${b.amount >= 0 ? 'good' : 'bad'}">${b.amount >= 0 ? '+' : ''}${fmt(b.amount)}</td></tr>`).join('')}
      <tr><td>Cost of goods (35%)</td><td class="bad">-${fmt(h.cogs)}</td></tr>
      <tr><td>Recurring costs</td><td class="bad">-${fmt(h.fixed)}</td></tr>
      <tr><td><b>Profit</b></td><td><b>${fmt(h.profit)}</b></td></tr>
    </table>
    ${s.perkChoices ? `<h3 class="mt" style="color:var(--good)">Pick a perk</h3><div class="perks">
      ${s.perkChoices.map((id) => `<button class="perk" data-act="perk" data-id="${id}"><div class="name">${PERKS[id].emoji} ${esc(PERKS[id].name)}</div><div class="desc">${esc(PERKS[id].desc)}</div></button>`).join('')}
    </div>` : `<div class="row end mt"><button class="btn primary big" data-act="next">Start Q${s.quarter + 1} →</button></div>`}
  </div>`;
}

function overPanel() {
  const s = game.s;
  return `<div class="panel over">
    <div class="verdict ${s.over.win ? 'good' : 'bad'}">${s.over.win ? '🔔 IPO!' : '💀 GAME OVER'}</div>
    <p style="font-size:17px">${esc(s.over.reason)}</p>
    <div class="report-grid" style="max-width:640px;margin:16px auto">
      <div class="kpi"><div class="l">Score</div><div class="v">${fmt(game.score())}</div></div>
      <div class="kpi"><div class="l">Quarters</div><div class="v">${s.history.length}</div></div>
      <div class="kpi"><div class="l">Total profit</div><div class="v">${fmt(s.totalProfit)}</div></div>
      <div class="kpi"><div class="l">Your comp 🪂</div><div class="v good">${fmt(s.comp)}</div></div>
    </div>
    <p class="muted">Universal CEO Perk, Golden Parachute Immunity: no matter how this went, you got paid.</p>
    <div class="row" style="justify-content:center">
      <button class="btn primary big" data-act="quit">Play again</button>
      <button class="btn big" data-act="share">🔗 Challenge a friend to this seed</button>
    </div>
  </div>`;
}

function chart() {
  const s = game.s;
  const W = 600, H = 180, P = 28;
  const pts = s.history;
  const targets = Array.from({ length: MAX_QUARTERS }, (_, i) => game.target(i + 1));
  const vals = [...targets, ...pts.map((p) => p.profit), 0];
  const max = Math.max(...vals) * 1.1;
  const min = Math.min(...vals);
  const x = (q) => P + ((q - 1) / (MAX_QUARTERS - 1)) * (W - P * 2);
  const y = (v) => H - P - ((v - min) / (max - min || 1)) * (H - P * 2);
  const tLine = targets.map((t, i) => `${x(i + 1)},${y(t)}`).join(' ');
  const pLine = pts.map((p) => `${x(p.q)},${y(p.profit)}`).join(' ');
  return `<h3>Profit vs. Wall Street target</h3>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Profit vs target chart">
      <line x1="${P}" x2="${W - P}" y1="${y(0)}" y2="${y(0)}" stroke="#2c3142" />
      <polyline points="${tLine}" fill="none" stroke="#f5c542" stroke-dasharray="5 4" stroke-width="2" />
      ${pts.length > 1 ? `<polyline points="${pLine}" fill="none" stroke="#6aa8ff" stroke-width="2.5" />` : ''}
      ${pts.map((p) => `<circle cx="${x(p.q)}" cy="${y(p.profit)}" r="4.5" fill="${p.hit ? '#3ddc84' : '#ff5c6c'}"><title>Q${p.q}: ${fmt(p.profit)} vs ${fmt(p.target)}</title></circle>`).join('')}
      ${targets.map((_, i) => `<text x="${x(i + 1)}" y="${H - 8}" fill="#8d93a5" font-size="11" text-anchor="middle">Q${i + 1}</text>`).join('')}
      <text x="${W - P}" y="14" fill="#f5c542" font-size="11" text-anchor="end">- - target</text>
      <text x="${W - P - 70}" y="14" fill="#6aa8ff" font-size="11" text-anchor="end">— profit</text>
    </svg>`;
}

function logPanel() {
  const s = game.s;
  const entries = s.log.slice().reverse();
  return `<div class="panel"><h3>Company feed</h3><div class="log">
    ${entries.map((e, i) => `<div class="entry ${e.kind} ${i < s.log.length - lastLogLen ? 'flash' : ''}"><span class="q">Q${e.q}</span>${esc(e.msg)}</div>`).join('')}
  </div></div>`;
}

// ---------------------------------------------------------------- input
app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const act = el.dataset.act;
  if (act === 'start') {
    const input = document.getElementById('seed');
    const seed = (input && input.value.trim()) || randomSeed();
    game = Game.newRun(el.dataset.cls, seed);
    lastLogLen = 0;
    history.replaceState(null, '', location.pathname);
    return render();
  }
  if (act === 'quit') {
    if (game && game.s.phase !== 'over' && !confirm('Abandon this run?')) return;
    game = null;
    save();
    return render();
  }
  if (act === 'share') return copy(shareUrl(game.s.seed, game.s.classId));
  if (!game) return;
  if (act === 'choose') game.chooseEvent(Number(el.dataset.i));
  else if (act === 'play') game.playCard(Number(el.dataset.i));
  else if (act === 'ability') game.useAbility(el.dataset.id);
  else if (act === 'end') game.endQuarter();
  else if (act === 'perk') game.choosePerk(el.dataset.id);
  else if (act === 'next') game.nextQuarter();
  else if (act === 'mulligan') game.mulligan();
  render();
});

// ---------------------------------------------------------------- boot
const params = new URLSearchParams(location.search);
game = params.get('seed') ? null : load();
if (game) lastLogLen = game.s.log.length;
render();
