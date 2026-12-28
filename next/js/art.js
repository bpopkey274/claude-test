// Which drawing belongs to which id. The drawings themselves are the cut-paper ones in art/paper/, shown in daylight.
import { beams, LIGHT } from '../../art/paper/paper.js';
import { portrait, employee } from '../../art/paper/people.js';
import { curveballs } from '../../art/paper/curveballs.js';
import { products } from '../../art/paper/products.js';
import { actions } from '../../art/paper/actions.js';
import { perks } from '../../art/paper/perks.js';
import { dramas } from '../../art/paper/dramas.js';
import { CHARACTERS } from '../../js/people.js';

const drawn = { ...curveballs, ...products, ...actions, ...perks, ...dramas };
export const PICS = {
  copycat: 'curveball:clone', ducks: 'curveball:ducks', bear: 'curveball:downturn', wolf: 'perk:lonewolf', whale: 'curveball:whale', cow: 'curveball:cow', shark: 'curveball:activist', elephant: 'curveball:elephant', chair: 'product:chair',
  hire: 'action:headhunter', rest: 'action:sabbatical', goat: 'perk:scapegoat', post: 'drama:linkedin', mba: 'drama:mba', box: 'product:box', fall: 'action:offsite',
  interrupt: 'product:megaphone', circle: 'perk:hamster', spot: 'action:pk_stage', numbers: 'action:guidance', voice: 'perk:hypeman', slides: 'perk:mulligan', email: 'action:layoffs', push: 'action:partnership', synergy: 'perk:synergy', fruit: 'product:plant', drop: 'curveball:celebrity', feedback: 'action:mentorship', moonshot: 'action:moonshot',
  offline: 'action:pa_bunker', legal: 'perk:defense', nod: 'action:personality', standup: 'action:meetingfree', breath: 'action:wellness', espresso: 'product:mug', brainstorm: 'action:hackathon', silence: 'curveball:glassdoor', ted: 'action:pk_ted', brand: 'action:marketing', door: 'perk:openfloor', todo: 'action:techdebt',
  ping: 'action:consultants', tomorrow: 'perk:nappods', vision: 'action:pk_party', bio: 'curveball:pk_mag', humble: 'product:trophy', keynote: 'action:em_keynote', credit: 'perk:ribbon', nda: 'perk:offbooks', committee: 'perk:think_tank', review: 'action:review', eye: 'perk:awake', audit: 'action:accounting', followup: 'action:subscription',
  joke: 'action:mascot', bingo: 'perk:newbox', replyall: 'curveball:viral', team: 'action:hiringspree', bus: 'perk:fallguys', learnings: 'action:training', cascade: 'action:promote', crunch: 'action:crunch', sorry: 'perk:prfirm', reorg: 'action:movehq', allin: 'perk:burning',
};
const DAY = { red: ['#f0705a', '#f58a70'], violet: ['#9a7be0', '#ad92ea'], teal: ['#35b3a8', '#55c4b8'], amber: ['#f5ae45', '#fbc168'], blue: ['#5c96ee', '#7aabf3'], green: ['#5dbd72', '#7acd8a'] };
const ground = ([a, b], w = 300, h = 200) => `<path d="M0 0H${w}V${h}H0Z" fill="${a}"/><path d="M${w * 0.52} 0H${w}V${h}H${w * 0.2}Z" fill="${b}"/>`;
const NIGHT = Object.keys(LIGHT).map((l) => [beams(l), ground(DAY[l])]);
const fill = (svg) => svg.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
const cache = {};
/** The picture for a card, a room or whoever you're meeting. Fills its box. */
export function pic(id) {
  if (!cache[id]) { let svg = drawn[PICS[id]] ? drawn[PICS[id]]() : `<svg viewBox="0 0 300 200">${ground(DAY.violet)}</svg>`; NIGHT.forEach(([dark, day]) => { svg = svg.replace(dark, day); }); cache[id] = fill(svg); }
  return cache[id];
}
/** The colour behind a picture, to carry on where it stops. */
export const behind = (id) => pic(id).match(/fill="(#\w+)"/)[1];
export const missing = () => Object.keys(PICS).filter((id) => !drawn[PICS[id]]);
export const ceo = () => fill(portrait('pivot').replace(beams('violet', 300, 300), ground(DAY.violet, 300, 300)));
const WALL = ['#5c96ee', '#35b3a8', '#f5ae45', '#f0705a', '#9a7be0', '#5dbd72'];
/** One of your people. */
export function face(id) {
  if (id === 'goat') return pic('goat');
  const i = CHARACTERS.findIndex((c) => c.key === id); const c = CHARACTERS[i];
  return fill(employee({ look: c.look, face: c.mood, mood: 0, out: false })).replace('#2f2752', WALL[i % 6]).replace(/#3f356c/, '#ffffff33');
}
const G = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export const icon = {
  hit: G('<path d="M12 0l2.600 6.500L21 3.500l-3 6.300L24 12l-6 2.200 3 6.300-6.400-3L12 24l-2.600-6.500-6.400 3 3-6.300L0 12l6-2.200-3-6.300 6.400 3z"/>'),
  block: G('<path d="M12 1l10 3.500v7C22 17 17.500 21 12 23 6.500 21 2 17 2 11.500v-7z"/>'),
  coffee: G('<path fill-rule="evenodd" d="M2 8h16v2h2a3 3 0 013 3v1a4 4 0 01-4 4h-1.300A6 6 0 0112 22H8a6 6 0 01-6-6zm16 4v4h1a2 2 0 002-2v-1a1 1 0 00-1-1zM6 1h2v5H6zm5 0h2v5h-2z"/>'),
  ego: G('<path d="M2 6l5 5 5-8 5 8 5-5-2 13H4zM4 20h16v3H4z"/>'), rattled: G('<path d="M1 14l4-9 4 12 4-12 4 12 3-7h3v3l-3 7h-6L12 11 9 22H6l-2.500-8z"/>'),
  deck: G('<path d="M7 1h13a1 1 0 011 1v16h-3V4H7z"/><path d="M4 6h11a1 1 0 011 1v15a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1z"/>'), menu: G('<path d="M3 5h18v3H3zM3 10.500h18v3H3zM3 16h18v3H3z"/>'),
  meeting: G('<path d="M2 3h20v13H11l-6 6v-6H2z"/>'), big: G('<path fill-rule="evenodd" d="M2 2h20v14H11l-6 6v-6H2zm8.500 2.500l.4 6h2.200l.4-6zM10.700 11.500V14h2.600v-2.500z"/>'),
  hire: G('<path d="M9 12a5 5 0 100-10 5 5 0 000 10zM1 22c0-5 3-8 8-8s8 3 8 8zM18 5h2.500v3H23.500v2.500h-3v3H18v-3h-3V8h3z"/>'), rest: G('<path fill-rule="evenodd" d="M2 8h16v2h2a3 3 0 013 3v1a4 4 0 01-4 4h-1.300A6 6 0 0112 22H8a6 6 0 01-6-6zm16 4v4h1a2 2 0 002-2v-1a1 1 0 00-1-1zM6 1h2v5H6zm5 0h2v5h-2z"/>'),
  event: G('<path d="M7 8c0-4 3-6 5.500-6C16 2 18 4.500 18 7.500c0 4.500-4.500 4.500-4.500 8h-3.300c0-5 4-5.500 4-8 0-1.200-.7-2.200-2-2.200S10.300 6.500 10.300 8zM10 18h3.800v4H10z"/>'),
};
