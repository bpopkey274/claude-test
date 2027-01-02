// Starts the game, remembers it, and turns taps into rules calls. Screens: screens.js. Rules: engine.js.
import { Game, SAVE_VERSION, fmt, randomSeed } from './engine.js';
import { CEOS } from './ceos.js';
import { STYLES, setStyle } from '../art/index.js';
import { esc } from './ui.js';
import { page, topbar, phaseBar } from './screens.js';
import { stageHtml, playStretch } from './results.js';
import { openTestLink } from './testlinks.js';
import { LANGUAGES, language, setLanguage, bestLanguage, t } from './i18n.js';
import { startMusic, stopMusic, isPlaying, setRush, sfx } from './audio.js';

const SAVE_KEY = 'ceo-sim-save-v1';
const SCORES_KEY = 'ceo-sim-scores-v1';
const VPS_KEY = 'ceo-sim-vps-v1';
const MUSIC_KEY = 'ceo-sim-music';
const LANGUAGE_KEY = 'ceo-sim-language';
const params = new URLSearchParams(location.search);
const app = document.getElementById('app');

let game = null;
let view = 'plan';     // without a run: 'collection', anything else is the start screen
let shelf = 'person';  // what the Collection shows
let sheet = null;      // what's open at the bottom: { kind, id, ... }
let read = false;      // the results have been read, so show the news
let pick = 0;          // the director you're talking to
let banishing = false; // the next Perk you tap is gone for good
let armed = null;      // needs a second tap: a product to kill, a person to let go
let anim = null;       // the quarter while it plays: { stop }
let taps = 0;          // this quarter's leadership
let deafUntil = 0;     // ignore taps until then: whoever was tapping to lead shouldn't answer by accident
let seenLog = 0;       // log entries the player has seen in the Feed
let shownForecast = null; // what was last on screen, so a change can be seen happening
let testing = false;   // opened from a test link: never touch the saved run or the scores
let music = localStorage.getItem(MUSIC_KEY) !== 'off';

// ---------------------------------------------------------------- persistence
const stored = (key, or) => { try { return JSON.parse(localStorage.getItem(key)) || or; } catch { return or; } };
function save() {
  if (testing) return;
  if (!game) return localStorage.removeItem(SAVE_KEY);
  localStorage.setItem(SAVE_KEY, JSON.stringify(game.s));
}
function load() {
  const s = stored(SAVE_KEY, null);
  return s && s.v === SAVE_VERSION && CEOS[s.classId] ? new Game(s) : null; // older saves can't load into the new rules
}
const scores = () => stored(SCORES_KEY, []);
/** The run is over: remember the score, and the people who made Vice President. */
function record(g) {
  if (testing || g.s.scored) return;
  g.s.scored = true;
  const list = [...scores(), { cls: g.s.classId, score: g.score(), q: g.s.quarter, win: g.s.over.win, seed: g.s.seed, company: g.s.company, date: new Date().toISOString().slice(0, 10) }];
  localStorage.setItem(SCORES_KEY, JSON.stringify(list.sort((a, b) => b.score - a.score).slice(0, 10)));
  const vps = [...g.s.vpMade, ...stored(VPS_KEY, [])];
  localStorage.setItem(VPS_KEY, JSON.stringify(vps.filter((e, i) => vps.findIndex((x) => x.name === e.name) === i).slice(0, 12)));
}

// ---------------------------------------------------------------- sharing
function shareUrl(seed, cls) {
  const u = new URL(location.href);
  u.search = '';
  u.hash = '';
  u.searchParams.set('seed', seed);
  if (cls) u.searchParams.set('ceo', cls);
  return u.toString();
}
function toast(msg) {
  const el = Object.assign(document.createElement('div'), { className: 'toast', textContent: msg });
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2000);
}
async function share(seed, cls) {
  const url = shareUrl(seed, cls);
  if (navigator.share) {
    try { await navigator.share({ title: t`CEO Simulator`, text: t`Beat my CEO Simulator run (seed ${seed})`, url }); return; } catch { /* cancelled */ }
  }
  try { await navigator.clipboard.writeText(url); toast(t`LINK COPIED!`); } catch { prompt(t`Copy this link:`, url); }
}

// ---------------------------------------------------------------- music and language
function toggleMusic() {
  music = !music;
  localStorage.setItem(MUSIC_KEY, music ? 'on' : 'off');
  if (music) startMusic(); else stopMusic();
}
const ensureMusic = () => { if (music && !isPlaying()) startMusic(); };
/** The person's choice, or else the browser's language if we have it. `?lang=ko` beats both, for one visit. */
function startLanguage() {
  setLanguage(bestLanguage(params.get('lang'), localStorage.getItem(LANGUAGE_KEY), ...(testing ? [] : navigator.languages || [])));
  markLanguage();
}
function markLanguage() {
  document.documentElement.lang = language();
  document.title = t`CEO Simulator`;
}
function chooseLanguage(id) {
  setLanguage(LANGUAGES[id] ? id : language());
  if (!testing) localStorage.setItem(LANGUAGE_KEY, language());
  markLanguage();
}

// ---------------------------------------------------------------- drawing
const ui = () => ({ game, view, shelf, sheet, read, pick, armed, banishing, music, unread: game ? Math.max(0, game.s.log.length - seenLog) : 0, seed: params.get('seed') || '', forced: params.get('ceo'), scores: game ? [] : scores() });
function render() {
  if (game?.s.phase === 'over') record(game);
  if (sheet?.kind === 'feed' && game) seenLog = game.s.log.length;
  const { scrollTop = 0 } = app.querySelector('.sheet') || {};
  app.innerHTML = page(ui());
  const box = app.querySelector('.sheet');
  if (box) box.scrollTop = scrollTop;
  document.body.classList.toggle('has-sheet', !!box);
  reactToForecast();
  save();
}
/** The forecast moved: float the difference next to it, so that every choice can be seen paying off. */
function reactToForecast() {
  const el = app.querySelector('[data-forecast]');
  if (!el) { shownForecast = null; return; }
  const now = Number(el.dataset.forecast);
  const key = `${game.s.seed}|${game.s.quarter}`;
  const diff = shownForecast?.key === key ? now - shownForecast.now : 0;
  shownForecast = { key, now };
  if (Math.abs(diff) < 0.05) return;
  el.parentElement.insertAdjacentHTML('beforeend', `<i class="delta ${diff > 0 ? 'good' : 'bad'}">${diff > 0 ? '▲ +' : '▼ −'}${fmt(Math.abs(diff))}</i>`);
  sfx('step', diff > 0 ? 8 : 0);
}
const top = () => window.scrollTo(0, 0);

/** Plays the stretch in s.seg, then shows whatever stopped it. The last stretch ends the quarter, with your taps in it. */
function playOn() {
  sheet = null;
  view = 'plan';
  save(); // reloading half way through starts this stretch again
  const last = !game.s.stop;
  app.classList.add('playing');
  app.innerHTML = `${topbar(ui())}${phaseBar(1)}<main class="screen">${stageHtml(game, taps)}</main>`;
  top();
  anim = {};
  anim.stop = playStretch(app, game, {
    taps, sfx, rush: setRush, onTap: (n) => { taps = n; },
    commit: last ? (n) => { game.endQuarter(n); taps = 0; read = false; save(); return game.s.report; } : null,
    verdict: (r) => { const { over } = game.s; sfx(over ? (over.win ? 'perk' : 'bad') : r.hit ? 'good' : 'bad'); },
    done: (skipped) => {
      anim = null;
      if (!skipped) deafUntil = performance.now() + 450;
      app.classList.remove('playing');
      render();
      top();
    },
  });
}

// ---------------------------------------------------------------- taps
/** One entry per data-act. Returning 'quiet' skips the redraw. Anything that moves the quarter along plays the next stretch. */
const DO = {
  music: () => toggleMusic(),
  language: (d) => chooseLanguage(d.id),
  start(d) {
    const seed = document.getElementById('seed')?.value.trim();
    // Vice Presidents only turn up in your own runs: a shared seed has to be the same game for everyone
    game = Game.newRun(d.cls, seed || randomSeed(), { vps: seed || testing ? [] : stored(VPS_KEY, []) });
    seenLog = game.s.log.length;
    [view, sheet, read, taps, armed] = ['plan', null, false, 0, null];
    if (!testing) history.replaceState(null, '', location.pathname);
  },
  quit() {
    if (game && game.s.phase !== 'over' && !confirm(t`Abandon this run?`)) return 'quiet';
    game = null;
    sheet = null;
    view = 'plan';
  },
  share() { share(game ? game.s.seed : randomSeed(), game ? game.s.classId : null); return 'quiet'; },
  view(d) { view = d.id; sheet = null; },
  shelf(d) { shelf = d.id; },
  sheet(d) { sheet = { kind: d.kind, id: d.id, i: d.i === undefined ? undefined : Number(d.i) }; },
  close() { sheet = null; },
  target(d) { sheet = { ...sheet, target: d.id }; },
  perk(d) { if (game.choosePerk(d.id)) sfx('perk'); },
  vetoperks() { banishing = false; game.vetoPerks(); },
  banishing() { banishing = !banishing; },
  banish(d) { banishing = false; if (game.banish(d.id)) sfx('bad'); },
  agenda(d) { if (game.chooseAgenda(d.id)) sfx('perk'); },
  // Plan
  move(d) { if (game.move(d.id, d.to)) sheet = null; },
  launch(d) { if (game.launch(d.id)) { sheet = null; sfx('perk'); } },
  relaunch(d) { if (game.doRelaunch(d.id)) sfx('perk'); },
  kill(d) { if (armed !== d.id) armed = d.id; else { armed = null; if (game.bury(d.id)) { sheet = null; sfx('bad'); } } return 'armed'; },
  letgo(d) { if (armed !== d.id) armed = d.id; else { armed = null; if (game.letGo(d.id)) { sheet = null; sfx('bad'); } } return 'armed'; },
  take(d) {
    const { combos = 0 } = game.s.did;
    if (!game.take(Number(d.i), d.to || null)) return;
    sheet = null;
    sfx('perk');
    if (game.s.did.combos > combos) { sfx('good'); toast(t`COMBO`); }
  },
  counter(d) { if (game.counter(Number(d.i))) { sheet = null; sfx('good'); toast(t`HANDLED`); } },
  hold(d) { if (game.hold(Number(d.i))) sheet = null; },
  vetoaction(d) { game.vetoAction(Number(d.i)); },
  power(d) { if (game.usePower(d.id, d.to || null)) { sheet = null; sfx('perk'); } },
  useperk(d) { if (game.usePerk(d.id, d.to || null)) { sheet = null; sfx('perk'); } },
  run() { taps = 0; game.run(); },
  // Run
  answer(d) { game.answer(Number(d.i)); },
  // After
  read() { read = true; },
  promote(d) { game.promote(Number(d.i)); sfx('perk'); },
  recruit(d) { if (game.recruit(Number(d.i), d.to || null)) { sheet = null; sfx('perk'); } },
  vetorecruits() { game.vetoRecruits(); },
  pass() { game.passRecruits(); },
  director(d) { pick = Number(d.i); },
  argue(d) { game.argue(d.id, Number(d.i)); },
  pitch(d) { game.pitch(d.id, Number(d.i)); },
  concede() { game.concede(); },
  leaveboard() { game.leaveBoard(); },
};
/** Changes when the player should be looking at something new, so the page goes back to the top. */
const place = () => (game ? [game.s.phase, game.s.quarter, game.s.queue.length, view, read, game.s.stop?.id].join() : view);

app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (performance.now() < deafUntil) return;
  if (anim) { // the quarter is playing: tapping is leading (results.js), so only Skip and the music work here
    ensureMusic();
    if (el?.dataset.act === 'skip') anim.stop();
    if (el?.dataset.act === 'music') { toggleMusic(); app.querySelector('.topbar').outerHTML = topbar(ui()); }
    return;
  }
  if (!el || el.disabled) return;
  ensureMusic();
  sfx('click');
  const before = place();
  const seg = game?.s.seg;
  const result = DO[el.dataset.act](el.dataset);
  if (result !== 'armed') armed = null;
  if (result === 'quiet') return;
  if (game && game.s.phase === 'run' && game.s.seg !== seg) return playOn();
  if (game?.s.phase === 'plan' && !before.startsWith('plan')) { view = 'plan'; read = false; }
  render();
  if (before !== place()) top();
});

// ---------------------------------------------------------------- start
function boot() {
  testing = params.has('test'); // before anything can throw or render
  startLanguage();
  let press = null;
  if (testing) {
    const link = openTestLink(params);
    ({ game, view, sheet, press } = link);
    shelf = link.shelf || shelf;
    read = !!link.read;
  } else game = params.get('seed') ? null : load();
  if (game) seenLog = game.s.log.length;
  if (press === 'run') game.run();
  if (game?.s.phase === 'run' && (press || !game.s.stop)) return playOn();
  render();
}
async function start() {
  const style = params.get('style');
  if (STYLES[style] && style !== document.documentElement.dataset.style) {
    await new Promise((done) => {
      document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `art/${style}/theme.css`, onload: done, onerror: done }));
    });
  }
  setStyle(style);
  try { boot(); } catch (e) {
    if (!testing) throw e;
    app.innerHTML = `<main class="screen"><div class="box"><h2>BAD TEST LINK</h2><p>${esc(e.message)}</p></div></main>`;
  }
}
start();
