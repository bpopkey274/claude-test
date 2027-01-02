// Checks that every language covers everything a player can read. Run as part of tests/evals.js.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LANGUAGES, DEFAULT_LANGUAGE, setLanguage, translate, t } from '../js/i18n.js';
import { CATALOG, byType } from '../js/catalog.js';
import { CEOS } from '../js/ceos.js';
import { Game } from '../js/engine.js';
import { ACTIONS, KINDS, AFTER } from '../js/actions.js';
import { PERKS, STYLES, TIER_NAMES } from '../js/perks.js';
import { STAGES, LINES } from '../js/products.js';
import { SKILLS, ORIGINS, PROMOTIONS, CHARACTERS, firstName } from '../js/people.js';
import { PLAYS, CAMPAIGNS } from '../js/plays.js';
import { EXPENSES } from '../js/expenses.js';
import { WORK, IDLE, REVIEWS, review } from '../js/contribution.js';
import { DIRECTORS } from '../js/board.js';
import { POLICIES, playRun } from './policies.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(ROOT + f, 'utf8');
const SCREENS = ['js/main.js', 'js/screens.js', 'js/results.js', 'js/ui.js'];

/** Reads a template literal that starts at `i` (just after the opening backtick). Returns its key and where it ends. */
function template(src, i) {
  let key = ''; let n = 0;
  for (; src[i] !== '`'; i++) {
    if (src[i] === '\\') key += src[++i];
    else if (src[i] === '$' && src[i + 1] === '{') { i = code(src, i + 2); key += `{${n++}}`; } else key += src[i];
  }
  return { key, end: i };
}
/** Skips the code inside ${...}, which can hold strings and templates of its own. Returns the closing brace. */
function code(src, i) {
  for (let depth = 0; ; i++) {
    if (src[i] === '`') i = template(src, i + 1).end;
    else if (src[i] === "'" || src[i] === '"') { const q = src[i++]; while (src[i] !== q) i += src[i] === '\\' ? 2 : 1; } else if (src[i] === '{') depth++;
    else if (src[i] === '}' && depth-- === 0) return i;
  }
}
/** Every t`...` and tIn(...) in the screens, as the key a language file uses. */
function screenKeys() {
  const keys = new Set();
  for (const f of SCREENS) {
    const src = read(f);
    for (const m of src.matchAll(/(?<![\w$.])t`/g)) keys.add(template(src, m.index + 2).key);
    for (const m of src.matchAll(/\btIn\('(.+?)', '(.+?)'\)/g)) keys.add(`${m[1]}|${m[2]}`);
  }
  return keys;
}

/** English in plain quotes in a screen: it would stay English in every language. Returns what it finds. */
function untranslated() {
  return SCREENS.flatMap((f) => read(f).split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*|import )/.test(l))
    .flatMap((l) => [...l.replace(/\btIn\(.+?\)/g, '').matchAll(/'([A-Z][A-Za-z]*(?: [^']+)+|[A-Z][a-z]+)'/g)].map((m) => `${f}: ${m[1]}`)));
}

/** Everything the rules can say, as far as one moment of a run can show it. Texts that depend on the run are asked for every CEO. */
function fixedText() {
  const out = new Set();
  const add = (...list) => list.forEach((x) => typeof x === 'string' && x && out.add(x));
  for (const cls of Object.keys(CEOS)) {
    const g = Game.newRun(cls, `text-${cls}`);
    const at = { p: g.s.products[0], e: g.s.people.find((e) => !e.founder) };
    const say = (...list) => list.forEach((x) => add(typeof x === 'function' ? x(g, at) : x));
    const mine = (item) => (item.def.cls ? item.def.cls === cls : !byType('ceo').some((c) => c.id !== cls && [...c.def.abilities, ...c.def.events].includes(item.def)));
    for (const item of Object.values(CATALOG)) {
      if (!mine(item)) continue;
      const { def } = item;
      say(item.name, item.scene, def.tag, def.joke, def.desc, def.text, def.title, def.says, item.type === 'person' ? '' : def.hates, def.does, def.catch, def.reward, def.combo?.desc); // what a person hates is a topic's id
      (def.choices || []).forEach((c) => say(c.label, c.desc));
    }
    for (const p of Object.values(PERKS)) if (!p.cls || p.cls === cls) { say(p.use?.label, p.status); if (p.tiers) add(p.desc(g, 2), p.desc(g, 3)); }
    const c = CEOS[cls];
    add(c.quote, c.summary, c.difficulty, ...c.pros, ...c.cons, c.meter.label, c.meter.label.split(' ').pop(), c.flatLabel);
  }
  for (const p of Object.values(PLAYS)) add(p.name, p.desc);
  add(...Object.values(CAMPAIGNS));
  for (const x of [STYLES, STAGES, AFTER, SKILLS, LINES]) for (const v of Object.values(x)) add(v.name, typeof v === 'string' ? v : '');
  add(...CHARACTERS.map((e) => firstName(e)), ...Object.values(KINDS), ...ORIGINS.map((x) => x.joke), ...Object.values(PROMOTIONS).map((x) => x.name));
  for (const w of [...WORK, IDLE]) add(w.did, w.says);
  add(...Object.values(REVIEWS).flat(), ...Object.values(TIER_NAMES));
  return out;
}

/** Everything on offer or just said, at one moment of a run. */
function liveText(g, add) {
  const { s } = g;
  s.log.slice(-25).forEach((e) => add(e.msg));
  s.people.forEach((e) => { add(e.name); add(firstName(e)); add(e.title); add(e.joke); });
  s.perks.forEach((id) => { add(PERKS[id].status?.(g)); add(g.whyNotPerk(id)); });
  if (s.phase === 'plan') s.offers.forEach((o, i) => { const { desc } = ACTIONS[o.id]; add(typeof desc === 'function' ? desc(g) : desc); add(g.whyNotOffer(i)); });
  if (s.phase === 'plan') { add(g.whyNotRaise()); add(g.play?.name); add(DIRECTORS[s.nextBoard?.ids[0]]?.desc); }
  g.powers('plan').concat(g.powers('stop')).forEach((a) => { add(typeof a.desc === 'function' ? a.desc(g) : a.desc); add(g.whyNotPower(a)); });
  s.products.forEach((p) => { add(g.whyNotRelaunch(p)); });
  s.launchable.forEach((id) => add(g.whyNotLaunch(id)));
  if (s.stop) { add(g.stopNow().text); g.choices().forEach((c) => { add(c.label); add(c.desc); }); }
  if (g.shop) {
    s.shop.people.forEach(({ who: e }) => { add(e.name); add(e.title); add(e.joke); add(g.whyNotRecruit(e)); });
    s.shop.expenses.forEach((x, i) => { const { desc } = EXPENSES[x.id]; add(typeof desc === 'function' ? desc(g, x) : desc); add(g.whyNotExpense(i)); });
    s.shop.perks.forEach((x) => add(g.whyNotBuy(x.id)));
  }
  s.curveballs.forEach((b) => { const x = g.look(b); add(x.text); g.choices(x).forEach((c) => { add(c.label); add(c.desc); }); });
  if (s.board?.last) add(s.board.last.name);
  add(s.board?.lost);
  if (s.report) { [...s.report.products, ...s.report.steps].forEach((x) => { add(x.label); add(x.name); }); add(review(s.report, s.quarter)); add(review({ ...s.report, hit: true, profit: s.report.target + 0.01, earned: 0.1 }, s.quarter)); }
  add(s.over?.reason);
}

/** Everything one CEO gets to say in a few runs. Runs in a worker (tests/evals.js). */
export function heard(ceo, runs = 8) {
  const said = new Set(); const companies = new Set();
  for (let i = 0; i < runs; i++) playRun(ceo, `language-${i}`, [POLICIES.greedy, POLICIES.random, POLICIES.casual, POLICIES.random][i % 4], { onStep: (g) => { companies.add(g.s.company); liveText(g, (x) => { if (typeof x === 'string' && x) said.add(x); }); } });
  return { said: [...said], companies: [...companies] };
}

/** `live`: what heard() found, for every CEO. */
export function languageChecks({ fail: report, ok }, live) {
  console.log('\nLANGUAGES');
  let bad = 0;
  const fail = (m) => { bad++; report(m); };
  const keys = screenKeys();
  const said = fixedText();
  live.forEach((x) => x.said.forEach((m) => said.add(m)));
  const companies = new Set(live.flatMap((x) => x.companies));
  for (const x of untranslated()) fail(`${x} is written in plain quotes. Write t\`...\``);
  const rules = readdirSync(`${ROOT}js`).filter((f) => f.endsWith('.js')).map((f) => read(`js/${f}`)).join('\n').replace(/\\(['"])/g, '$1').toLowerCase();

  for (const [id, lang] of Object.entries(LANGUAGES)) {
    if (id === DEFAULT_LANGUAGE) continue;
    // the screens
    for (const k of keys) if (!Object.hasOwn(lang.ui, k)) fail(`${id}: no translation for the screen text "${k}"`);
    for (const k of Object.keys(lang.ui)) if (!keys.has(k)) fail(`${id}: "${k}" isn't on any screen anymore`);
    // the rules
    const missing = new Set();
    for (const text of said) {
      const gaps = [];
      if (translate(text, id, gaps) === null) missing.add(text);
      else gaps.filter((x) => !companies.has(x)).forEach((x) => missing.add(x)); // company names stay as they are
    }
    for (const m of missing) fail(`${id}: no translation for "${m}"`);
    for (const k of Object.keys(lang.text)) if (!k.split(/\{\d\}/).every((x) => rules.includes(x.toLowerCase()))) fail(`${id}: "${k}" isn't in the rules anymore`);
    // the file itself
    for (const [en, to] of [...Object.entries(lang.ui), ...Object.entries(lang.text)]) {
      const has = en.match(/\{\d\}/g) || [];
      if (!to.trim()) fail(`${id}: "${en}" is empty`);
      for (const gap of to.match(/\{\d\}/g) || []) if (!has.includes(gap)) fail(`${id}: "${en}" has no ${gap} to fill in`);
    }
  }

  // Korean particles follow the sound before them
  setLanguage('ko');
  const particles = [['{0}이/가', '모건', '모건이'], ['{0}이/가', '케이시', '케이시가'], ['{0}으로/로', '서울', '서울로'], ['{0}은/는', '"글"', '"글"은']];
  for (const [form, word, want] of particles) { const got = LANGUAGES.ko.finish(form.replace('{0}', word)); if (got !== want) fail(`ko: "${form}" with ${word} gives ${got}, not ${want}`); }
  for (const [en, want] of [['Alex Smith has joined.', '알렉스 스미스 님이 합류했습니다.'], ['+5 rep. −4 morale.', '평판 +5. 사기 −4.'], ['Smart Toaster 2', '스마트 토스터 2']]) if (t(en) !== want) fail(`ko: "${en}" comes out as "${t(en)}"`);
  setLanguage(DEFAULT_LANGUAGE);
  if (t('Alex Smith has joined.') !== 'Alex Smith has joined.') fail('English text changes on its way to the screen');
  if (!bad) ok(`${Object.values(LANGUAGES).map((l) => l.name).join(', ')}: ${keys.size} screen texts and ${said.size} lines from the rules, all translated`);
}
