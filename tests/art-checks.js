// Checks that keep content and art apart, plus the test links. Run as part of tests/evals.js.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CATALOG, TYPES, UI_ICONS, byType } from '../js/catalog.js';
import { STYLES, DEFAULT_STYLE } from '../art/index.js';
import { CEOS } from '../js/ceos.js';
import { SCREENS, openTestLink } from '../js/testlinks.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => readFileSync(ROOT + f, 'utf8');
const list = (dir, ext) => readdirSync(ROOT + dir).filter((f) => f.endsWith(ext)).map((f) => `${dir}/${f}`);
const PICTURED = ['perk', 'curveball', 'move', 'drama']; // types that should end up with a picture

export function artChecks({ fail: report, ok, listPictures }) {
  console.log('\nART');
  let bad = 0;
  const fail = (m) => { bad++; report(m); };

  // 1. every item says what its picture shows, in one plain sentence
  for (const { key, scene, name } of Object.values(CATALOG)) {
    if (!name) fail(`${key} has no name`);
    if (!scene) fail(`${key} has no scene`);
    else if (/\b(pixel|8-bit|drawn in|watercolou?r|cartoon)\b/i.test(scene)) fail(`${key}: the scene says how it's drawn ("${scene}")`);
  }

  // 2. styles only draw things that exist, and define the same theme names
  const known = new Set([...Object.keys(CATALOG), ...UI_ICONS, ...[...Object.keys(TYPES), 'ui'].map((t) => `type:${t}`)]);
  const vars = (id) => new Set(read(`art/${id}/theme.css`).match(/--[\w-]+(?=:)/g));
  const wanted = vars('pixel');
  for (const [id, style] of Object.entries(STYLES)) {
    for (const k of [...Object.keys(style.icons), ...Object.keys(style.pictures)]) if (!known.has(k)) fail(`style "${id}" has art for "${k}", which doesn't exist`);
    const have = vars(id);
    for (const v of wanted) if (!have.has(v)) fail(`art/${id}/theme.css doesn't set ${v}`);
    for (const [k, draw] of Object.entries(style.pictures)) {
      try { if (!/^<svg[\s\S]*<\/svg>$/.test(draw())) throw new Error('is not an SVG'); } catch (e) { fail(`style "${id}" picture ${k} ${e.message}`); }
    }
    for (const { def } of byType('hire')) if (!/<svg/.test(style.employee({ look: def.look, rarity: 'legend' }))) fail(`style "${id}" can't draw ${def.name}`);
  }
  const defined = new Set([...wanted, ...(read('css/style.css').match(/--[\w-]+(?=:)/g) || [])]);
  for (const f of [...list('css', '.css'), 'js/main.js']) {
    for (const m of read(f).matchAll(/var\((--[\w-]+)[),]/g)) if (!defined.has(m[1])) fail(`${f} uses ${m[1]}, which no theme sets`);
  }

  // 3. nothing visual outside art/
  for (const f of [...list('js', '.js'), ...list('css', '.css'), 'index.html', 'gallery.html']) {
    read(f).split('\n').forEach((line, i) => {
      const at = `${f}:${i + 1}`;
      const color = line.match(/(?<![&\w])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b(?!-)|\b(?:rgba?|hsla?)\(/i);
      if (color) fail(`${at} has a color outside art/: ${color[0]}`);
      const emoji = line.match(/\p{Extended_Pictographic}/u);
      if (emoji) fail(`${at} has an emoji outside art/: ${emoji[0]}`);
      if (/\d+px (?:solid|dashed|dotted)/.test(line)) fail(`${at} has a border size outside art/: ${line.trim()}`);
      if (/@font-face|font-family: ?['"]|font(?:-size)?:[^;]*\d+px/.test(line)) fail(`${at} sets a font outside art/: ${line.trim()}`);
      if (/^js\/(?!main|ui|gallery|results)/.test(f) && /from '\.\.\/art/.test(line)) fail(`${at} imports art; only the UI may`);
    });
  }

  // 4. every file the pages load is there, and gets deployed
  const deployed = (read('.github/workflows/deploy.yml').match(/cp -r (.+) _site/) || ['', ''])[1].split(' ');
  for (const page of ['index.html', 'gallery.html']) {
    if (!deployed.includes(page)) fail(`deploy.yml doesn't copy ${page}`);
    for (const m of read(page).matchAll(/(?:href|src)="([^"#]+)"/g)) {
      if (!existsSync(ROOT + m[1])) fail(`${page} loads ${m[1]}, which doesn't exist`);
      if (!deployed.includes(m[1].split('/')[0])) fail(`deploy.yml doesn't copy ${m[1].split('/')[0]}, which ${page} loads`);
    }
  }

  // 5. every test link opens on the right screen
  const PHASE = { draft: 'draft', owned: 'actions', results_play: 'actions', staff: 'plan', seat: 'plan', employee: 'plan', curveball: 'event', moves: 'actions', results: 'report', missed: 'report', board: 'report', lastchance: 'report', perk: 'report', won: 'over', lost: 'over' };
  let links = 0;
  const open = (query) => { links++; try { return openTestLink(new URLSearchParams(query)); } catch (e) { fail(`test link ?${query} broke: ${e.message}`); return null; } };
  for (const ceo of Object.keys(CEOS)) {
    for (const test of Object.keys(SCREENS)) for (const q of [1, 5, 12]) {
      const v = open(`test=${test}&ceo=${ceo}&q=${q}`);
      if (!v || test === 'start') continue;
      if (PHASE[test] && v.game.s.phase !== PHASE[test]) fail(`test link ?test=${test}&ceo=${ceo}&q=${q} lands on "${v.game.s.phase}"`);
      const want = ['results', 'missed', 'perk'].includes(test) ? Math.min(q, 11) : q;
      if (!['won', 'draft'].includes(test) && v.game.s.quarter !== want) fail(`test link ?test=${test}&ceo=${ceo}&q=${q} lands on Q${v.game.s.quarter}`);
      if (test === 'perk' && !v.game.s.perkChoices) fail(`test link ?test=perk&ceo=${ceo}&q=${q} offers no Perks`);
      if (['board', 'lastchance'].includes(test) && !v.game.s.board) fail(`test link ?test=${test}&ceo=${ceo}&q=${q} has no Board Meeting`);
    }
  }
  for (const wrong of ['test=nope', 'test=perk&ceo=nope', 'test=perk&q=99', 'test=perk&id=nope']) {
    let threw = false;
    try { openTestLink(new URLSearchParams(wrong)); } catch { threw = true; }
    if (!threw) fail(`bad test link ?${wrong} should explain itself, but opened`);
  }
  if (!bad) ok(`${Object.keys(CATALOG).length} items have a scene, ${Object.keys(STYLES).length} styles line up, no stray colors or emoji, ${links} test links open`);

  // 6. what still needs a picture
  for (const [id, style] of Object.entries(STYLES)) {
    const todo = PICTURED.map((t) => [t, byType(t).filter((i) => !style.pictures[i.key]), byType(t).length]);
    console.log(`  · ${id}: pictures drawn: ${todo.map(([t, m, n]) => `${TYPES[t]} ${n - m.length}/${n}`).join(', ')}`);
    if (listPictures && id === DEFAULT_STYLE) todo.forEach(([, m]) => m.forEach((i) => console.log(`      ${i.key}: ${i.scene}`)));
  }
  if (!listPictures) console.log('    (--pictures lists what is missing)');
}
