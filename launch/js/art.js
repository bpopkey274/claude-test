// Which drawing belongs to which id, and the few that are new. The drawings are the cut-paper ones in art/paper/ (see docs/art.md).
import { C, F, R, line, at, cut, disc, beams, scene, person, suit, headOnly, word, LIGHT } from '../../art/paper/paper.js';
import { portrait, employee } from '../../art/paper/people.js';
import paper from '../../art/paper/index.js';
import { pictures } from './pictures.js';

const drawn = paper.pictures;
const NEW = {
  'exec:exit': scene('amber', () => cut(F('M62 92L74 52L108 24L150 14L192 24L226 52L238 92L208 82L180 92L150 82L120 92L92 82Z', C.gold), 3) + F('M62 92L74 52L108 24L92 82ZM150 14L120 92L150 82L180 92Z', C.amber) + F('M108 24L150 14L120 92L92 82Z', '#ffe07a')
    + line('M62 92L140 150M92 82L143 148M120 92L147 146M180 92L153 146M208 82L157 148M238 92L160 150', 2, C.cream) + at(104, 112, 0.92, person({ skin: 'light', hair: 'grey', style: 'short', shirt: 'navy', tie: C.red, mood: 'smug' })) + at(232, 168, 0.5, cut(R(-26, -16, 52, 34, C.wood), 1) + R(-8, -22, 16, 6, C.bark) + R(-4, -4, 8, 8, C.gold), 14)),
  'exec:humility': scene('blue', () => suit(150, '#6a7088', '#4a5068') + cut(F('M96 30L112 20L124 30L138 18L152 29L168 18L184 30L204 24L210 152L196 166L104 164L90 150Z', '#d9a05a'), 3) + F('M96 30L112 20L124 30L118 164H104L90 150Z', '#b87c3a') + F('M176 30L204 24L210 152L196 166H182Z', '#e8b878')
    + disc(130, 84, 13, C.ink, 8) + disc(174, 84, 13, C.ink, 8) + F('M124 80h6v6h-6ZM168 80h6v6h-6Z', '#fff') + line('M134 124L150 119L168 124', 5, C.ink)),
  'exec:intern': scene('green', () => cut(F('M20 210L48 128L112 104H188L252 128L280 210Z', '#24387a'), 3) + F('M20 210L48 128L112 104L96 210Z', '#1a2a5e') + F('M112 104L150 168L188 104L172 210H128Z', '#fff') + cut(F('M140 120H160L156 134L170 210H130L144 134Z', C.red), 1) + cut(F('M112 104L102 130L134 182L150 150ZM188 104L198 130L166 182L150 150Z', '#1a2a5e'), 1)
    + at(92, 2, 1.16, headOnly({ skin: 'light', hair: 'red', style: 'spiky', mood: 'keen' })) + at(214, 150, 1, cut(R(-18, -24, 36, 46, '#fff'), 1) + R(-18, -24, 36, 12, C.teal) + word(0, 8, 15, C.ink, 'DAY 1'), 6)),
  'ceo:interim': () => `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${(beams('teal', 300, 300) + cut(F('M34 310L20 62L72 20L150 6L228 20L280 62L266 310Z', '#123a46'), 3) + F('M34 310L20 62L72 20L150 6L120 310Z', '#1a5260') + F('M20 62L72 20L150 6L228 20L280 62L270 70L222 32L150 18L78 32L30 70Z', C.gold)
    + at(70, 118, 1.62, person({ skin: 'light', hair: 'brown', style: 'short', shirt: 'grey', tie: '#8fdcd0', mood: 'nervous' })) + at(206, 250, 1, line('M-14-60L0-20L12-56', 4, C.red) + cut(R(-34, -20, 68, 44, '#fff'), 1) + R(-34, -20, 68, 14, C.red) + word(0, 18, 20, C.ink, 'VISITOR'), 5)).replace(/<!--s-->/g, '')}</svg>`,
};
const PICS = {
  // executives
  people: 'perk:scapegoat', loyalty: 'perk:loyal_cfo', efficiency: 'perk:skeletoncrew', shredding: 'perk:shredder', replacement: 'product:robot', memory: 'perk:uncancelled', delegation: 'perk:extra_ap', exit: 'exec:exit', applause: 'perk:encore', humility: 'exec:humility',
  stage: 'perk:hypeman', succession: 'perk:compost', synergy: 'perk:synergy', technology: 'perk:tenx', sales: 'curveball:whale', operations: 'perk:hamster', legal: 'perk:fixer', alignment: 'perk:hats', vision: 'perk:think_tank', intern: 'exec:intern',
  seniority: 'product:pen', copy: 'perk:consultant', minimalism: 'perk:cleandesk', sequel: 'perk:sequel', novelty: 'perk:newbox', financial: 'perk:warchest', impressions: 'perk:ribbon', deadline: 'perk:burning', vacancy: 'product:chair', yes: 'product:scale',
  // items
  training: 'expense:playbook', inflation: 'action:promote', feedback: 'action:review', totech: 'action:aitraining', tosales: 'action:influencer', toops: 'action:tk_factory', tolegal: 'action:pa_fellowship', twin: 'action:personality', rehire: 'action:poach', graduates: 'action:hiringspree', tour: 'action:pk_ted', accounting: 'action:accounting',
};
const art = { ...drawn, ...pictures, ...NEW };
export const missing = (ids) => ids.filter((id) => !art[PICS[id] || id]);
const fill = (svg) => svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
const cache = {};
/** A picture that fills its box: an executive, an item, or any id of the paper style ("product:rock", "director:finch"). */
export const pic = (id) => (cache[id] ??= fill((art[PICS[id] || id] || scene('violet', () => ''))()));
export const ceo = (id) => (cache[`ceo:${id}`] ??= fill(art[`ceo:${id}`]?.() || portrait(id)));
/** One of your people. The wall behind them has the color of their department. */
export const face = (e) => fill(employee({ look: e.look, face: e.face, skill: e.dept, name: e.name })).replace('#2f2752', '#4a1f4e').replace('#3f356c', '#75337a');

const G = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const icon = {
  tech: G('<path d="M14 1L4 14h6l-2 9 12-14h-7z"/>'),
  sales: G('<path d="M12 1l3.200 7.200 7.800.800-5.900 5.200 1.700 7.800L12 18l-6.800 4 1.700-7.800L1 9l7.800-.8z"/>'),
  ops: G('<path fill-rule="evenodd" d="M10 1h4l.6 3 2.300 1 2.600-1.700 2.800 2.800-1.700 2.600 1 2.300 3 .6v4l-3 .6-1 2.300 1.700 2.600-2.800 2.800-2.600-1.700-2.300 1-.6 3h-4l-.6-3-2.300-1-2.600 1.700-2.800-2.800 1.700-2.600-1-2.300-3-.6v-4l3-.6 1-2.300-1.700-2.600 2.800-2.800 2.600 1.700 2.300-1zM12 8a4 4 0 100 8 4 4 0 000-8z"/>'),
  legal: G('<path d="M11 1h2v3l7 2 3.500 8a4.500 4.500 0 01-9 0L17.500 7.500 13 6.300V20h4v3H7v-3h4V6.300L6.500 7.500 9.500 14a4.500 4.500 0 01-9 0L4 6l7-2zM5 9l-2 5h4zm14 0l-2 5h4z"/>'),
  star: G('<path d="M2 5l5 5 5-8 5 8 5-5-2 14H4z"/>'), menu: G('<path d="M3 5h18v3H3zM3 10.500h18v3H3zM3 16h18v3H3z"/>'), close: G('<path d="M5 2l7 7 7-7 3 3-7 7 7 7-3 3-7-7-7 7-3-3 7-7-7-7z"/>'),
};
export { LIGHT };
