// Agendas: what the next quarter is about.
import { C, F, R, line, at, both, word, disc, cut, cut1, cut3, scene, mug, drip, sheet, star, coin, desk, floor, tower, crown, skull, person, figure, headOnly, expression, ring } from './paper.js';
import { raised } from './props.js';

export const agendas = {
  'agenda:usual': scene('teal', () => desk(162) + at(126, 100, 1, cut3(F('M-62-82H62L68 78H-66Z', C.box)) + cut1(R(-52, -66, 106, 134, C.white)) + cut1(F('M-24-92H24L30-70H-30Z', '#8ea6bc')) + disc(0, -84, 5, C.ink, 8) + R(-38, -36, 60, 9, C.ink) + F('M34-40L40-32L52-50', 'none', `stroke="${C.leaf}" stroke-width="7"`), -5) + at(214, 112, 1.8, mug(0, 0, C.red, true))),
  'agenda:stretch': scene('green', () => floor(158, '#1c6a34') + F('M0 176H300V181H0Z', '#ffffff55') + at(196, 100, 1, line('M-58 62V-46H58V62', 9, C.white) + line('M-58-20L58-20M-58 8H58M-58 36H58M-30-46V60M0-46V60M30-46V60', 2, '#ffffff88'), 5)
    + at(132, 196, 1.12, figure({ skin: 'brown', hair: 'black', shirt: 'navy', tie: C.red, l: [-16, -48], r: [12, -88], mood: 'focused' })) + at(272, 196, 1.12, figure({ skin: 'light', hair: 'red', shirt: 'steel', tie: C.gold, l: [-20, -88], r: [14, -48], mood: 'keen' }))
    + cut(disc(42, 162, 25, C.white, 12)) + F('M42 150L52 158L48 170H36L32 158Z', C.ink) + [[42, 139], [64, 155], [56, 182], [28, 182], [20, 155]].map(([x, y]) => disc(x, y, 5, C.ink, 5)).join('')),
  'agenda:marathon': scene('blue', () => cut3(F('M10 142L290 134L300 200H0Z', C.wood)) + F('M10 142L290 134L291 144L9 152Z', '#ffa552')
    + cut(F('M112 140L124 92L166 68L230 70L262 98L272 138Z', C.red)) + F('M230 70L262 98L272 138H240L236 96Z', C.wine) + cut1(R(158, 82, 66, 46, C.white)) + word(191, 119, 38, C.ink, '262')
    + at(34, 164, 1.02, headOnly({ skin: 'tan', hair: 'black', style: 'spiky', mood: 'sleepy' }), -82) + cut(line('M132 128L104 148L58 154', 16, '#f0bc88')) + word(74, 48, 34, C.gold, 'Z') + word(102, 26, 24, C.gold, 'Z') + sheet(238, 146, 38, 30, 8)),
  'agenda:storm': scene('violet', () => floor(178, '#25104a') + tower(118, 112, 64, 72, '#4a5a9a', 0.7, 5)
    + [[84, 58, 'grumpy', 1], [214, 54, 'grumpy', -1]].map(([x, y, mood, s]) => at(x, y, 1, cut3(F('M-70 26L-78 2L-58-20L-34-24L-18-46L14-48L32-28L58-26L74-4L66 24L30 34H-40Z', s > 0 ? '#8a84b8' : '#6a6498')) + F('M-70 26L-78 2L-58-20L-50 4L-20 14L40 12L66 24L30 34H-40Z', '#00000033') + expression(0, -2, 1.5, mood))).join('')
    + [[84, 92, 1], [206, 90, -1]].map(([x, y, s]) => cut1(F(`M${x} ${y}h16l${s * 14} 28h-13l${s * 16} 34l${s * -40}-42h13Z`, C.gold))).join('') + [[30, 116], [52, 150], [252, 124], [274, 156], [150, 86]].map(([x, y]) => drip(x, y, 1)).join('')),
  'agenda:bet': scene('red', () => cut3(F('M0 128L300 116V200H0Z', '#12663a')) + F('M0 128L300 116V126L0 138Z', C.gold) + F('M34 158L180 150L186 188L30 194Z', 'none', 'stroke="#fff0d4" stroke-width="3"') + tower(66, 22, 84, 148, '#2b5fd9', 0.65, 2) + cut1(R(82, 6, 52, 18, C.white)) + word(108, 21, 14, C.red, 'HQ')
    + [[208, 5, C.red], [252, 3, C.gold]].map(([x, n, c]) => Array.from({ length: n }, (_, i) => cut1(F(ring(x, 172 - i * 14, 26, 12, 11), c)) + F(ring(x, 169 - i * 14, 15, 10, 5), '#fff')).join('')).join('') + star(208, 62, 17)),
  'agenda:books': scene('violet', () => desk(172) + cut3(F('M150 70L128 54L20 62L10 178L130 170L150 184L170 170L290 178L280 62L172 54Z', C.wood)) + cut(F('M150 76L126 62L30 70L22 164L130 158L150 172L170 158L278 164L270 70L174 62Z', '#fff0d4')) + F('M150 76L126 62L118 158L150 172L182 158L174 62Z', '#c9b48a')
    + both([0, 1, 2, 3, 4].map((i) => R(40, 88 + i * 14, i % 2 ? 40 : 54, 5, i === 1 ? C.red : '#a49cc4')).join('')) + skull(150, 104, 1.05)),
  'agenda:allhands': scene('amber', () => [[34, 'light', C.teal, -12], [84, 'dark', C.red, -5], [216, 'tan', C.blue, 5], [266, 'brown', C.leaf, 12]].map(([x, skin, sleeve, turn]) => raised(x, 176, 1.5, skin, sleeve, turn)).join('') + raised(128, 118, 1.05, 'pale', C.violet, -4) + raised(176, 118, 1.05, 'brown', C.gold, 6)
    + at(84, 74, 1.32, person({ skin: 'light', hair: 'brown', style: 'short', shirt: 'white', tie: C.red, mood: 'tired' }))),
  'agenda:customer': scene('amber', () => floor(180, '#45200a') + cut3(F('M88 24H176L188 190H76Z', C.wine)) + F('M88 24H176L174 44H90Z', C.gold) + at(132, 196, 1.42, figure({ skin: 'pale', hair: 'blond', shirt: 'teal', l: [-24, -40], r: [30, -66], mood: 'smug' })) + crown(131, 34, 0.42)
    + cut(F('M172 78L236 70L240 150L252 168L286 172L288 192L236 190L218 168L216 118L176 122Z', C.white)) + [0, 1, 2].map((i) => R(184, 86 + i * 12, i % 2 ? 26 : 38, 4, i === 1 ? C.red : '#a49cc4')).join('') + [0, 1, 2].map((i) => R(222, 126 + i * 12, 14, 4, '#a49cc4')).join('') + coin(36, 170, 13)),
};
