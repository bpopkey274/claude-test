// Drawings only the launch game has, in the same cut-paper style as art/paper/ (see docs/art.md). id -> function returning an SVG string.
import { C, F, R, line, at, cut, cut1, cut3, disc, scene, person, headOnly, expression, word, sheet, glint, floor } from '../../art/paper/paper.js';
import { toaster } from '../../art/paper/products.js';
import { curtains, stage, spot } from '../../art/paper/props.js';

const cross = (x, y, r, c) => line(`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`, 7, c);
const whistle = (x, y, k = 1) => at(x, y, k, cut1(F('M-26-12H22V2H8L4 16L-8 24L-22 18L-28 4Z', C.gold)) + disc(-10, 6, 7, C.amber, 8) + F('M6-12H22V-5H6Z', C.amber));

export const pictures = {
  'perk:encore': scene('violet', () => curtains() + spot(150, 168, 90) + stage(156) + at(150, 104, 0.9, at(-150, -100, 1, toaster("happy")), 14) + [[46, 178, -20], [88, 188, 30], [132, 182, -50], [206, 186, 12], [250, 176, -30], [64, 130, 60], [238, 92, -70]].map(([x, y, q]) => at(x, y, 1, line('M0 0L26 8', 4, C.leaf) + F('M10 2L16-8L20 4Z', C.green) + cut1(disc(-4, -2, 11, C.red, 8)) + disc(-5, -3, 5, C.wine, 6), q)).join('')),
  'perk:consultant': scene('red', () => at(-10, 50, 1.5, person({ skin: 'pale', hair: 'grey', style: 'short', shirt: 'navy', mood: 'smug', tie: C.gold })) + at(196, 74, 1.25, person({ skin: 'brown', hair: 'black', style: 'bald', shirt: 'pine', mood: 'surprised' }))
    + line('M110 178L150 132', 20, '#24387a') + cut(F('M146 142L138 152L150 176L162 166Z', C.amber)) + cut3(disc(154, 92, 48, C.gold, 14)) + disc(154, 92, 39, '#9fe6ff', 14) + at(122, 58, 0.66, headOnly({ skin: 'brown', hair: 'black', style: 'bald', mood: 'surprised' })) + F('M124 76L146 56L134 54L118 72Z', '#fff', 'opacity=".7"')
    + sheet(6, 136, 54, 62, -6) + word(36, 186, 30, C.red, '$$$')),
  'perk:cleandesk': scene('teal', () => R(0, 0, 300, 200, '#0a4050') + F('M70 40H230V122H70Z', '#8fdcd0') + F('M0 0L70 40V122L0 200Z', '#0f7272') + F('M300 0L230 40V122L300 200Z', '#0b5a60') + F('M0 0H300L230 40H70Z', '#cfeee8') + F('M108 8H192L184 26H116Z', '#fff') + F('M70 122H230L300 200H0Z', '#d4def0') + F('M116 122H184L204 200H96Z', '#eef4ff')
    + cut1(R(122, 60, 56, 40, '#0f7272')) + R(127, 65, 46, 30, '#9fe6ff') + line('M150 65V95', 3, '#0f7272') + F('M110 168L190 160L192 168L112 176Z', '#000', 'opacity=".25"') + at(150, 160, 1, cut(R(-34, -6, 62, 12, C.gold)) + R(-34, 1, 62, 5, C.amber) + F('M28-6L46 0L28 6Z', C.cream) + F('M39-2.4L46 0L39 2.4Z', C.ink) + R(-44, -6, 11, 12, C.pink), -7) + glint(206, 140, 9)),
  'perk:warchest': scene('amber', () => floor(172, '#3a1c0a') + [30, 76, 128, 206, 258, 282].map((x, i) => line(`M${x} ${14 + (i % 3) * 22}l-8 22M${x + 14} ${92 + (i % 2) * 20}l-8 22`, 4, '#9fe6ff')).join('') + cut1(R(104, 160, 20, 26, '#e0708a') + R(176, 160, 20, 26, '#e0708a')) + cut3(F('M76 120L92 86L128 70H178L214 86L232 118L218 156L190 172H112L86 156Z', C.pink))
    + cut(F('M82 138L94 90L128 74H178L212 92L222 140L196 176H106Z', C.gold)) + F('M82 138L94 90L128 74L118 176H106Z', C.amber) + [104, 126, 148].map((y) => disc(150, y + 8, 4, C.ink, 8)).join('') + line('M150 86V172', 3, C.amber) + cut(F('M88 84L104 50L150 36L196 50L212 84L150 98Z', C.gold)) + F('M88 84L104 50L150 36L128 92Z', C.amber)
    + cut(F('M108 72L118 60H182L192 72L190 112L174 124H126L110 112Z', C.pink)) + expression(150, 84, 1.15, 'nervous') + cut1(F('M128 92H172L176 104L168 116H132L124 104Z', '#ff6f86')) + R(138, 99, 7, 9, '#8a2a40') + R(155, 99, 7, 9, '#8a2a40')
    + line('M222 144V30', 5, C.ink) + cut1(F('M186 34L196 18L222 8L248 18L258 34L240 28L222 34L204 28Z', C.red)) + F('M186 34L196 18L222 8L204 28Z', C.wine)),
  'expense:playbook': scene('blue', () => floor(168, '#0a1a3a') + cut3(F('M70 22H222L232 34V186H70Z', '#fff0d4')) + [0, 1, 2, 3].map((i) => R(220, 42 + i * 36, 12, 3, '#c9b8a0')).join('') + cut(F('M58 18H212V180H58Z', C.red)) + F('M58 18H82V180H58Z', C.wine)
    + [42, 98, 154].map((y) => cut1(disc(70, y, 8, '#c4cfe4', 10))).join('') + cross(118, 62, 12, '#fff') + cross(184, 118, 12, '#fff') + line('M106 148Q104 94 152 96Q186 94 184 52', 7, C.gold) + F('M168 58L184 30L200 58Z', C.gold) + F('M120 136h24v24h-24Z', 'none', 'stroke="#fff" stroke-width="7"')
    + line('M70 98Q30 110 34 138', 5, C.ink) + whistle(40, 150, 1.1)),
};
