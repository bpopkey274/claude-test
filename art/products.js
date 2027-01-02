// One picture for each product, and the little characters that turn up in other pictures too.
import { cut, F, cut3, C, R, expression, at, word, scene, line, flame, drip, plant, cut1, desk, door, disc, glint, star } from './paper.js';
import { megaphone } from './props.js';

/** The toaster turns up in more than one picture. `mood`: its face today. */
export const toaster = (mood = 'tired') => cut(F('M108 62L112 22L142 14L146 62Z', '#e0a055') + F('M156 62L160 16L192 22L190 62Z', '#e0a055')) + F('M116 60L119 29L138 22L140 60ZM163 60L166 24L185 28L184 60Z', '#fff0d4')
  + cut3(F('M60 72L78 52H222L240 72L248 168H52Z', '#8ea6bc')) + F('M60 72L78 52H222L240 72Z', '#c4cfe4') + F('M60 72L52 168H90L94 72Z', '#6a7f98') + F('M100 58H146V64H100ZM154 58H200V64H154Z', C.ink)
  + cut(R(96, 80, 108, 70, '#fff0d4')) + (mood === 'tired' ? expression(150, 114, 1.7, 'sleepy') : expression(150, 114, 1.7, mood)) + cut(F('M236 92H256V108H238Z', C.red)) + R(66, 166, 26, 10, C.ink) + R(208, 166, 26, 10, C.ink);
export const candle = (mood = 'calm') => cut3(F('M84 74L216 70L210 184H90Z', '#fff4e0')) + F('M84 74L90 184H118L112 73Z', '#e0c8a0') + F('M84 74L216 70L215 82L196 80L190 100L178 80L130 84L122 108L112 84L85 87Z', '#fffaf0') + line('M150 72V52', 5, C.ink) + flame(150, 18, 0.95)
  + expression(154, 130, 1.8, mood) + F('M88 184H214L232 196H70Z', '#7a3a1e');
export const stone = (x, y, k, a, b, a2 = 20) => at(x, y, k, cut3(F('M-64 74V-24L-46-60L0-76L46-60L64-24V74Z', '#8a8aa4')) + F('M-64 74V-24L-46-60L-26-67L-38-20V74Z', '#6a6a86') + word(6, -14, 40, C.ink, a) + word(6, 18, a2, C.ink, b));
export const box = (x, y, k, inner = '') => at(x, y, k, cut3(F('M-70-30L0-52L70-30L70 46L0 70L-70 46Z', C.box)) + F('M-70-30L0-8V70L-70 46Z', '#b8743a') + F('M-70-30L0-52L70-30L0-8Z', '#f2b56a') + F('M-14-47.6L0-52L56-34L42-30Z', '#fff0d4') + inner);
const wifi = (x, y) => [10, 20, 30].map((r) => line(`M${x - r} ${y - r * 0.7}L${x} ${y - r * 1.25}L${x + r} ${y - r * 0.7}`, 5, C.gold)).join('');
const cup3 = (x, y, k) => at(x, y, k, line('M-24-40H-38V-22L-20-12M24-40H38V-22L20-12', 5, C.amber) + cut1(F('M-26-46H26L20-10L6 0V14H18V24H-18V14H-6V0L-20-10Z', C.gold)) + F('M-26-46H-10L-8-4L-20-10Z', C.amber));
function tallWall() { return cut(R(226, 0, 74, 200, '#b0502e')) + Array.from({ length: 10 }, (_, i) => R(226, i * 20, 74, 2.4, '#7a3018') + R(244 + (i % 2) * 24, i * 20, 2.4, 20, '#7a3018')).join(''); }

export const products = {
  'product:rock': scene('green', () => cut3(F('M54 168L70 104L112 60L176 52L228 88L248 142L240 170Z', '#a4a4bc')) + F('M54 168L70 104L112 60L128 100L104 168Z', '#7c7c98') + F('M112 60L176 52L228 88L168 96L128 100Z', '#c8c8dc')
    + expression(166, 126, 1.7, 'content') + cut(at(206, 54, 1, F('M-26-12H30V14H-26Z', C.gold) + word(2, 9, 21, C.ink, 'PRO'), 8)) + F('M30 170H270V180H30Z', '#1a5a34')),
  'product:toaster': scene('blue', () => toaster() + wifi(262, 50)),
  'product:candle': scene('amber', () => candle()),
  'product:umbrella': scene('blue', () => [[40, 40], [90, 20], [230, 30], [270, 70], [30, 110], [262, 140], [60, 160], [236, 176]].map(([x, y]) => drip(x, y, 1.1)).join('') + line('M150 40V166L138 180L124 172', 8, '#a8602c')
    + cut3(F('M34 108L70 52L150 24L230 52L266 108L226 96L188 108L150 96L112 108L74 96Z', C.red)) + F('M34 108L70 52L150 24L112 108L74 96Z', C.wine) + cut(R(98, 52, 104, 38, '#fff')) + word(150, 83, 34, C.ink, 'AD HERE')),
  'product:lamp': scene('violet', () => F('M96 114L20 200H280L204 114Z', '#ffe9a0', 'opacity=".28"') + cut3(F('M108 14H192L226 116H74Z', C.gold)) + F('M108 14H130L108 116H74Z', C.amber) + expression(152, 70, 1.8, 'grumpy') + line('M150 118V176', 9, '#8ea6bc') + cut(F('M108 176H192L202 192H98Z', '#6a7f98'))),
  'product:tomb': scene('green', () => F('M20 176H280L296 200H4Z', '#1a5a34') + stone(140, 104, 1.05, 'RIP', 'BETA', 24) + plant(244, 158, 0.75)),
  'product:fridge': scene('blue', () => F('M206 20L300 0V200H206Z', '#fff6c0', 'opacity=".3"') + cut3(R(84, 6, 128, 188, '#dfe8f4')) + R(84, 6, 26, 188, '#b4c4dc') + R(84, 62, 128, 5, '#8ea6bc') + cut1(R(192, 24, 8, 28, '#6a7f98')) + cut1(R(192, 80, 8, 46, '#6a7f98')) + expression(150, 118, 1.8, 'skeptical', '#b4c4dc')
    + cut1(R(112, 18, 34, 26, C.gold)) + R(118, 26, 22, 3, C.ink) + R(118, 33, 14, 3, C.ink)),
  'product:hammock': scene('teal', () => desk(168) + [40, 260].map((x) => cut(R(x - 34, 34, 68, 56, C.ink)) + R(x - 28, 40, 56, 44, '#1f64a0') + R(x - 5, 90, 10, 72, '#8ea6bc') + R(x - 20, 160, 40, 8, '#8ea6bc')).join('') + line('M70 70L98 104M230 70L202 104', 4, C.cream)
    + cut(F('M202 108L236 96L244 72L256 76L254 104L214 126Z', '#ffd9b8')) + F('M240 78L245 62L258 66L256 80Z', '#fff') + cut3(F('M80 88L112 128L150 140L190 128L222 88L206 142L150 166L94 142Z', C.red)) + F('M80 88L112 128L150 140L150 166L94 142Z', C.wine) + word(92, 60, 26, C.cream, 'Z', 'start') + word(122, 40, 34, C.cream, 'Z', 'start')),
  'product:drone': scene('violet', () => door(196, 26, 84, 160) + F('M0 186H300V200H0Z', '#25104a') + line('M40 54H176', 7, '#8ea6bc') + [44, 172].map((x) => cut1(F(`M${x - 38} 40L${x} 35L${x + 38} 40L${x} 46Z`, '#e8f0ff')) + R(x - 3, 40, 6, 16, C.ink)).join('') + cut3(F('M68 52H148L160 74L146 106H70L56 74Z', '#c4cfe4')) + F('M68 52H84L74 106H70L56 74Z', '#8ea6bc') + expression(110, 80, 1.15, 'sad')
    + line('M108 108V132', 4, C.cream) + cut(F('M82 128H134L116 180H100Z', '#8fdcd0')) + [[88, 122, C.red], [108, 114, C.gold], [128, 122, C.pink]].map(([x, y, c]) => disc(x, y, 12, c, 8) + disc(x, y, 4, '#fff', 6)).join('')),
  'product:mug': scene('amber', () => desk(160) + F('M60 176L100 162H206L250 176L200 190H96Z', '#7a4426') + F('M96 174L120 166H190L214 175L180 182H116Z', '#a8683a') + cut3(F('M84 26H208L198 150H94Z', '#4a8af0')) + F('M84 26H112L116 150H94Z', C.blue) + cut(F('M206 46H246V108H200L202 92H230V62H204Z', '#4a8af0')) + R(80, 20, 132, 12, '#8fc0ff') + expression(152, 88, 1.9, 'laugh')
    + [112, 140, 168, 188].map((x, i) => drip(x, 152 + (i % 2) * 5, 1)).join('')),
  'product:plant': scene('green', () => line('M150 128Q146 80 108 76Q80 74 74 106M150 128Q154 66 196 62Q226 62 232 96M150 128Q150 90 168 84', 7, '#2a8a4a') + cut(F('M74 98L52 122L64 150L82 128Z', '#5fc27a')) + cut(F('M232 88L212 118L228 146L244 120Z', '#5fc27a')) + cut(F('M112 70L88 48L118 40L132 62Z', '#8fbf4a')) + cut(F('M168 80L186 104L172 122L160 100Z', '#8fbf4a')) + cut3(F('M104 122H196L184 190H116Z', '#d9743a')) + R(98, 116, 104, 14, '#ff9a5a') + expression(150, 158, 1.05, 'sad')
    + cut1(at(226, 168, 1, R(-26, -12, 52, 24, C.white) + word(0, 8, 17, C.red, 'FAKE'), -8))),
  'product:megaphone': scene('red', () => megaphone(110, 104, 1.85, -8) + cut(F('M206 66L240 60V118L206 114Z', '#d9a05a')) + F('M206 66L214 64V115L206 114Z', '#a8702e') + line('M254 80L260 90L254 100', 4, C.gold)),
  'product:water': scene('blue', () => cut3(F('M92 46H208L226 74V184H74V74Z', '#8fc8ee', 'opacity=".75"')) + F('M92 46H112L96 76V184H74V74Z', '#e8faff', 'opacity=".7"') + cut(R(96, 18, 108, 28, C.red)) + R(96, 18, 108, 7, '#ff8a70') + cut(R(86, 92, 128, 64, C.white)) + word(150, 118, 21, C.ink, 'JUST ADD') + word(150, 148, 32, C.blue, 'WATER') + glint(222, 56, 14)),
  'product:trophy': scene('violet', () => [98, 192].map((y) => cut1(R(14, y, 272, 10, '#a8602c'))).join('') + [44, 97, 150, 203, 256].map((x) => cup3(x, 74, 1)).join('') + [44, 97, 150, 203, 256].map((x) => cup3(x, 168, 1)).join('') + expression(150, 48, 0.8, 'happy') + glint(44, 34, 9) + glint(256, 128, 9)),
  'product:ladder': scene('blue', () => tallWall() + line('M52 196V74M88 196V104', 9, '#e8a85a') + [180, 158, 136, 116].map((y) => line(`M52 ${y}H88`, 7, '#e8a85a')).join('') + line('M52 72H226M88 104H226', 9, '#e8a85a') + [110, 136, 162, 188, 212].map((x) => line(`M${x} 72V104`, 7, '#e8a85a')).join('') + star(236, 88, 24, C.gold) + star(258, 52, 10, '#fff') + star(262, 122, 10, '#fff')),
  'product:box': scene('violet', () => F('M60 178H240L262 196H38Z', '#170a30') + box(150, 104, 1.25) + word(196, 148, 74, C.red, '?') + line('M44 70L30 58M40 100H22M256 70L270 58M260 100H278', 5, C.gold)),
};
