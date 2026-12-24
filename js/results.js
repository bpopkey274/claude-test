// The end of the quarter, played back: the bills come first, then everything that pays them, one step at a time.
// The numbers come from engine.js (s.results, whose steps add up to the profit). Nothing here changes the run.
import { fmt } from './engine.js';
import { UNITS } from './staff.js';
import { PERKS } from './perks.js';
import { icon } from '../art/index.js';
import { esc } from './ui.js';

const LABELS = {
  bills: ['ui:pay', 'The bills', 'Payroll and overhead'],
  business: ['ui:believer', 'Customers', 'After cost of goods'],
  deals: ['ui:growth', 'One-offs', 'This quarter only'],
};
/** Several people can trigger the same Perk in one department: show it once. */
const merge = (parts = []) => Object.values(parts.reduce((a, p) => ({ ...a, [p.id]: { id: p.id, add: (a[p.id]?.add || 0) + p.add } }), {})).filter((p) => p.add > 0);
const signed = (v) => `${v >= 0 ? '+' : ''}${fmt(v)}`;

function row(step, i) {
  const dept = step.kind === 'dept';
  const perks = merge(step.perks);
  const [glyph, name, sub] = dept ? [`dept:${step.id}`, UNITS[step.id].name, step.text]
    : step.kind === 'perk' ? [`perk:${step.id}`, PERKS[step.id].name, 'Perk'] : LABELS[step.kind];
  return `<div class="stage-row" data-step="${i}">${icon(glyph)}
    <span class="grow"><b>${esc(name)}</b>${esc(sub)}${perks.length ? `<br>${perks.map((p) => `<i class="stage-perk" data-perk="${p.id}">+${p.add} ${esc(PERKS[p.id].name)}</i>`).join('')}` : ''}</span>
    ${dept ? `<span class="stage-score">${step.score - perks.reduce((a, p) => a + p.add, 0)}</span>` : ''}
    <b class="stage-amount ${step.amount < 0 ? 'bad' : 'good'}">${dept && !step.amount ? '' : signed(step.amount)}</b></div>`;
}

/** The bar runs from the lowest total to a bit past the Target or the profit, whichever is higher. */
function scale(r) {
  let sum = 0; let min = 0; let max = Math.max(r.target, r.profit);
  r.steps.forEach((s) => { sum += s.amount; min = Math.min(min, sum); max = Math.max(max, sum); });
  return (v) => Math.max(0, Math.min(100, ((v - min) / ((max - min) * 1.06 || 1)) * 100));
}

export function stageHtml(r) {
  return `<div class="box stage" data-act="skip">
    <div class="stage-head"><div class="step">STEP 4/4 · RESULTS</div>
    <div class="stage-total">$0.0M</div>
    <div class="stage-track"><div class="stage-fill"></div><div class="stage-goal" style="left:${scale(r)(r.target)}%"><span>TARGET ${fmt(r.target)}</span></div></div></div>
    ${r.steps.map(row).join('')}
    <div class="stage-verdict ${r.hit ? 'good' : 'bad'}">${r.hit ? 'TARGET BEAT' : 'TARGET MISSED'}</div>
    <p class="stage-skip">Tap to skip</p>
  </div>`;
}

/** Plays the stage inside `root`. Returns a function that skips to the end. */
export function playResults(root, r, { sfx, verdict, done }) {
  const $ = (sel) => root.querySelector(sel);
  const totalEl = $('.stage-total'); const fill = $('.stage-fill');
  const at = scale(r);
  let shown = 0; let raf = 0; let timer = 0; let over = false;
  const paint = (v) => {
    totalEl.textContent = fmt(v);
    totalEl.className = `stage-total ${v >= r.target ? 'good' : v < 0 ? 'bad' : ''}`;
    fill.style.width = `${at(v)}%`;
    fill.classList.toggle('hit', v >= r.target);
  };
  const climb = (to) => {
    cancelAnimationFrame(raf);
    const from = shown; const t0 = performance.now();
    shown = to;
    const tick = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 280)); paint(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  };
  const light = (id) => {
    const chip = $(`.perk-chip[data-id="${id}"]`);
    if (!chip) return;
    chip.classList.remove('lit');
    void chip.offsetWidth; // restart the animation if it was just lit
    chip.classList.add('lit');
  };

  // every beat: [wait before the next one, what happens]
  const beats = [];
  let sum = 0; let n = 0; let lit = 0;
  r.steps.forEach((step, i) => {
    const el = $(`[data-step="${i}"]`);
    beats.push([step.kind === 'dept' ? 260 : 200, () => { el.classList.add('on'); el.scrollIntoView({ block: 'nearest' }); sfx('step', n++); if (step.kind === 'perk') { light(step.id); sfx('lit', lit++); } }]);
    let score = step.score - merge(step.perks).reduce((a, p) => a + p.add, 0);
    merge(step.perks).forEach((p) => beats.push([300, () => {
      score += p.add;
      el.querySelector('.stage-score').textContent = score;
      el.querySelector(`[data-perk="${p.id}"]`).classList.add('on');
      light(p.id);
      sfx('lit', lit++);
    }]));
    sum += step.amount;
    const total = i === r.steps.length - 1 ? r.profit : sum;
    if (step.amount) beats.push([340, () => { el.querySelector('.stage-amount').classList.add('on'); climb(total); }]);
  });
  beats.push([1100, () => { $('.stage-verdict').classList.add('on'); $('.stage-skip').scrollIntoView({ block: 'nearest' }); verdict(); }]);

  const finish = (skipped) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    if (skipped && beats.length) verdict();
    done();
  };
  const next = () => {
    const beat = beats.shift();
    if (!beat) return finish(false);
    beat[1]();
    timer = setTimeout(next, beat[0]);
  };
  timer = setTimeout(next, 250);
  return () => finish(true);
}
