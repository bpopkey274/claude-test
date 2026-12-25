// The cut-paper toolkit: flat facets, hard shadows, light from below. Every picture is 300x200, drawn back to front.
// No blur filters: phones draw those slowly and fuzzily. A layer's shadow is the same shape, darker and slightly lower.

export const C = {
  ink: '#1c1830', night: '#0c0818', plum: '#2f2752', red: '#ff4a35', wine: '#b01e34', cream: '#fff0d4', white: '#fffaf0',
  teal: '#0f9d9a', mint: '#8fdcd0', gold: '#ffc42b', amber: '#d9921e', pink: '#ff8fa0', blue: '#2b5fd9', sky: '#9fe6ff',
  green: '#5fe08a', leaf: '#2a8a4a', wood: '#7a3a1e', bark: '#4a2616', orange: '#d9743a', box: '#d9924a', steel: '#8ea6bc', violet: '#c07aff',
};
/** Background light. The Perks use one per playstyle, so two that belong together look it. */
export const LIGHT = {
  red: ['#2a0810', '#6a1420', '#450c18', '#a83a1a'],
  violet: ['#170a30', '#3a1a6a', '#25104a', '#5a2a9a'],
  teal: ['#04161f', '#0a4050', '#062a38', '#0f7272'],
  amber: ['#2a1206', '#6a3410', '#45200a', '#b8641a'],
  blue: ['#06122e', '#12306a', '#0b1f48', '#1f56a0'],
  green: ['#06200f', '#125a30', '#0a3a1e', '#2a8a3a'],
};

// ---------- shapes
const n1 = (v) => Math.round(v * 10) / 10;
const wave = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); }; // fixed "random" for beams and windows
export const F = (d, fill, more = '') => `<path d="${d}" fill="${fill}"${more && ` ${more}`}/>`;
export const R = (x, y, w, h, fill) => F(`M${n1(x)} ${n1(y)}h${n1(w)}v${n1(h)}h${n1(-w)}Z`, fill);
export const line = (d, w, c) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
export const G = (transform, inner) => `<g transform="${transform}">${inner}</g>`;
export const at = (x, y, k, inner, turn = 0) => G(`translate(${n1(x)} ${n1(y)})${turn ? ` rotate(${turn})` : ''}${k === 1 ? '' : ` scale(${k})`}`, inner);
export const flip = (inner, w = 300) => G(`translate(${w} 0) scale(-1 1)`, inner);
export const both = (inner, w = 300) => inner + flip(inner, w);
export const word = (x, y, size, fill, text, anchor = 'middle') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" font-family="Anton, Impact, sans-serif">${text}</text>`;
/** A round thing, in facets. */
export const ring = (x, y, r, sides = 12, ry = r) => `${Array.from({ length: sides }, (_, i) => `${i ? 'L' : 'M'}${n1(x + r * Math.cos((i / sides) * 6.2832))} ${n1(y + ry * Math.sin((i / sides) * 6.2832))}`).join('')}Z`;
export const disc = (x, y, r, fill, sides = 12, ry = r) => F(ring(x, y, r, sides, ry), fill);
/** One sheet of paper on top of the rest: `lift` 1 to 3 is how far its shadow falls. */
export const cut = (inner, lift = 2) => `<g opacity=".42" transform="translate(${[0, 1.4, 2.6, 4.4][lift]} ${[0, 2.2, 4.2, 7][lift]})">${inner
  .replace(/<g opacity[^>]*>[\s\S]*?<\/g><!--s-->/g, '').replace(/(fill|stroke)="(?!none)[^"]*"/g, '$1="#07030f"')}</g><!--s-->${inner}`;

export const cut1 = (inner) => cut(inner, 1);
export const cut3 = (inner) => cut(inner, 3);

export const beams = (light, w = 300, h = 200) => {
  const [base, ...rays] = LIGHT[light];
  const cx = w / 2; const cy = h + 70;
  return R(0, 0, w, h, base) + Array.from({ length: 15 }, (_, i) => {
    const t = -3.05 + i * 0.208; const q = 0.045 + wave(i + 3) * 0.04; const p = (a) => `${n1(cx + 420 * Math.cos(a))} ${n1(cy + 420 * Math.sin(a))}`;
    return F(`M${cx} ${cy}L${p(t - q)}L${p(t + q)}Z`, rays[i % rays.length]);
  }).join('') + F(`M0 0H${w}V${h * 0.2}L${w / 2} ${h * 0.08}L0 ${h * 0.2}Z`, '#0a0614', 'opacity=".4"');
};
/** A finished picture. The comments mark shadows while drawing; they're not needed after. */
export const scene = (light, draw) => () => `<svg viewBox="0 0 300 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${(beams(light) + draw()).replace(/<!--s-->/g, '')}</svg>`;

// ---------- faces
/** Someone who is enjoying this. `side` -1 is the left eye. */
export const evil = (x, y, side, iris, k = 1) => at(x, y, 1, `<g transform="scale(${side * k} ${k})">${F('M-14 6L18-8L15 5L-4 10Z', '#fff3e0')}${F('M-1 1L10-4L10 6L0 9Z', iris)}${F('M3 0L7-2L7 6L4 7Z', C.ink)}${F('M-18 7L-14 0L20-14L27-13L18-5L-12 8Z', C.ink)}</g>`);
export const evilEyes = (x, y, gap, iris, k = 1) => evil(x - gap, y, -1, iris, k) + evil(x + gap, y, 1, iris, k);
/** Someone who is stuck doing the work. */
/** One eye that isn't up to anything, for animals and things. `side` -1 is the left one; the pupils look at you.
 *  open, keen (brows up), worried (brows up in the middle), cross (brows down), sly (half shut), happy and shut (closed). */
const EYES = { open: [-19, -19], keen: [-24, -25], worried: [-26, -17], cross: [-13, -21], sly: [-19, -23] };
export const eyeOf = (kind, x, y, side, k = 1, lid = '#00000066', brow = C.ink) => at(x, y, 1, `<g transform="scale(${n1(side * k * 100) / 100} ${k})">${kind === 'happy' ? line('M-13 7L0-7L13 7', 5.5, C.ink) : kind === 'shut' ? line('M-13-3L0 7L13-3', 5.5, C.ink)
  : F('M-14 0L-8-11H8L14 0L8 11H-8Z', '#fff') + F('M-8-7H3V7H-8Z', C.ink) + F('M-5-5H-1V-1H-5Z', '#fff') + (kind === 'sly' ? F('M-15-1L-9-13H9L15-1Z', lid) + line('M-15-1H15', 3.5, C.ink) : '') + line(`M-13 ${EYES[kind][0]}L14 ${EYES[kind][1]}`, 5, brow)}</g>`);
export const eyes = (kind, x, y, gap, k = 1, lid, brow) => eyeOf(kind, x - gap, y, -1, k, lid, brow) + eyeOf(kind, x + gap, y, 1, k, lid, brow);
export const tired = (x, y, k = 1, lid = '#6a3c34') => at(x, y, k, F('M-14-2H14L10 9L-8 10Z', '#fff') + F('M-5-2H6L4 7H-3Z', C.ink) + F('M-15-5L14-6L15-1L-15 0Z', lid) + F('M-13 13L10 13L14 8L11 18L-10 20Z', '#5a2c4a', 'opacity=".45"'));
export const tiredEyes = (x, y, gap, k = 1, lid) => tired(x - gap, y, k, lid) + tired(x + gap, y, k, lid);
export const smirk = (x, y, k = 1, c = '#5a0f24') => at(x, y, k, F('M-26 0L0 4L36-14L28 3L4 12L-18 6Z', c) + F('M-12 3L1 5L31-9L26-2L4 8Z', '#fff'));

export const SKIN = { pale: ['#fff0e4', '#e0b8b0'], light: ['#ffd9b8', '#d98c86'], tan: ['#f0bc88', '#b87050'], brown: ['#b87a4c', '#7a4430'], dark: ['#8a5634', '#54301f'] };
export const HAIR = { black: ['#2a2440', '#171226'], brown: ['#7a4426', '#4a2616'], blond: ['#ffd050', '#d9921e'], red: ['#d9502a', '#96301a'], grey: ['#c8c8d8', '#8a8aa4'], pink: ['#ff8fc0', '#c04a8a'] };
const SHIRT = { blue: '#2b5fd9', purple: '#7a3ac0', grey: '#6a7088', pine: '#1a6a4a', pink: '#e0609a', black: '#2a2638', amber: '#d9921e', navy: '#24387a', white: '#e8e4f0', brown: '#7a4a2a', coral: '#ff6a55', slate: '#4a5a72', steel: '#5a7a9a', green: '#2a8a4a', maroon: '#a02440', violet: '#7a4ac2', olive: '#7a8230', teal: '#0f8a88', dusk: '#6a4a7a', red: '#c22a34' };
const HAIRCUT = {
  short: ['M26 40L24 24L34 10L52 5L70 11L77 25L74 40L68 28L52 22L34 27Z', 'M26 40L24 24L34 10L40 9L36 26L30 30Z'],
  spiky: ['M27 38L18 22L29 23L27 8L41 14L46 1L56 11L70 3L69 16L82 16L74 38L66 26L56 32L48 24L38 32L32 26Z', 'M27 38L18 22L29 23L27 8L41 14L36 30L32 26Z'],
  bald: ['M27 40L26 32L31 30L32 40ZM73 40L74 32L69 30L68 40Z', 'M27 40L26 32L31 30L32 40Z'],
};
const LONG = 'M50 4L26 12L17 36L20 60L14 80L34 84H66L86 80L80 60L83 36L74 12Z';
const FRINGE = 'M50 5L30 12L22 36L27 52L34 34L48 22L60 34L73 52L78 36L70 12Z';
// ---------- everyday expressions, in the 100x100 square of person(). They have to read at 34 px: the brows and mouth do the work.
const INK = C.ink; const LIP = '#48101f';
const open = (x, y = 44, w = 7, h = 6, px = 0) => F(`M${x - w} ${y}L${x - w * 0.5} ${y - h}H${x + w * 0.5}L${x + w} ${y}L${x + w * 0.5} ${y + h}H${x - w * 0.5}Z`, '#fff') + F(`M${x - 3 + px} ${y - 4}H${x + 3 + px}V${y + 4}H${x - 3 + px}Z`, INK);
const both2 = (f) => f(39.5, -1) + f(60.5, 1);
const browAt = (x, s, inner, outer) => line(`M${x - s * 7} ${inner}L${x + s * 7} ${outer}`, 3, INK);
const brows = (inner, outer) => both2((x, s) => browAt(x, s, inner, outer));
const lids = (c) => both2((x) => F(`M${x - 8} 37H${x + 8}V43H${x - 8}Z`, c) + line(`M${x - 8} 43H${x + 8}`, 2, INK));
const grin = (y, w, h) => F(`M${50 - w} ${y}H${50 + w}L${50 + w * 0.6} ${y + h}H${50 - w * 0.6}Z`, LIP) + F(`M${50 - w + 2} ${y + 1}H${48 + w}L${50 + w * 0.8} ${y + h * 0.45}H${50 - w * 0.8}Z`, '#fff');
const EXPRESSIONS = {
  happy: () => both2((x) => open(x)) + brows(34, 33) + grin(60, 11, 9),
  content: () => both2((x) => line(`M${x - 7} 47L${x} 40L${x + 7} 47`, 3, INK)) + brows(34, 34) + line('M40 61L46 66H54L60 61', 3, LIP),
  keen: () => both2((x) => open(x, 43, 8, 8) + R(x, 39, 3, 3, '#fff')) + brows(30, 31) + grin(59, 13, 11),
  calm: () => both2((x) => open(x, 45, 7, 5)) + brows(36, 36) + line('M42 63H55L58 61', 2.6, LIP),
  skeptical: (lid) => open(39.5, 45, 7, 4) + F('M31 38H48V44H31Z', lid) + line('M32 43H47', 3, INK) + open(60.5, 43, 7, 7) + line('M53 33L60 28L68 31', 3, INK) + line('M42 66L52 63L60 63', 2.8, LIP),
  focused: () => both2((x) => open(x, 45, 7, 5)) + brows(36.5, 35.5) + line('M44 64H56', 3, LIP),
  surprised: () => both2((x) => open(x, 44, 8, 9)) + brows(28, 30) + F('M46 60H54L57 65L54 72H46L43 65Z', LIP),
  nervous: () => both2((x) => open(x, 45, 7.5, 7, 3)) + brows(31, 36) + F('M39 61H61V68H39Z', LIP) + F('M41 62.5H45V66.5H41ZM46 62.5H50V66.5H46ZM51 62.5H55V66.5H51ZM56 62.5H59V66.5H56Z', '#fff') + F('M75 36L80 46L75 50L70 46Z', '#7fe0ff'),
  smug: (lid) => both2((x) => open(x, 45, 7, 5, 2)) + lids(lid) + brows(33, 31) + line('M42 65L52 65L62 58', 3, LIP),
  wink: () => open(39.5) + browAt(39.5, -1, 32, 32) + line('M54 41L66 46L54 49', 3, INK) + browAt(60.5, 1, 37, 36) + F('M42 60L62 58L57 68L48 69Z', LIP) + F('M44 61L60 59.5L58 63L46 64Z', '#fff'),
  grumpy: () => both2((x) => open(x, 46, 7, 4.5)) + brows(43, 34) + line('M42 67L46 64.5H54L58 67', 3, LIP),
};
/** What people look like when nobody has done anything to them yet. */
export const MOODS = Object.keys(EXPRESSIONS);
Object.assign(EXPRESSIONS, { // these mean something has happened
  sad: () => both2((x) => open(x, 46, 7, 5.5) + F(`M${x - 8} 39H${x + 8}V42H${x - 8}Z`, INK)) + brows(29, 36) + line('M41 68L46 63H54L59 68', 3, LIP),
  laugh: () => both2((x) => line(`M${x - 7} 47L${x} 39L${x + 7} 47`, 3.4, INK)) + brows(31, 31) + grin(57, 14, 14),
  sleepy: () => both2((x) => line(`M${x - 7} 43L${x} 48L${x + 7} 43`, 3, INK)) + brows(36, 36) + F('M47 61H54L56 65L54 69H47L45 65Z', LIP),
});
/** Any of those expressions on a thing or an animal, centred on (x, y). At k = 1 the eyes are 21 apart. */
export const expression = (x, y, k, mood, lid = '#00000055') => at(x - 50 * k, y - 52 * k, k, EXPRESSIONS[mood](lid));
/** A person from the chest up, 100x100. `mood`: one of the expressions, 'tired' (the default: stuck in the joke) or 'evil' (see docs/art.md: rarely). */
export function person({ skin = 'light', hair = 'brown', style = 'short', shirt = 'blue', mood = 'tired', tie = '', shades = false, iris = C.gold } = {}) {
  const [s, sd] = SKIN[skin] || SKIN.light; const [h, hd] = HAIR[hair] || HAIR.brown; const top = SHIRT[shirt] || shirt;
  const cutOf = HAIRCUT[style] || HAIRCUT.short;
  const long = style === 'long';
  const face = 'M28 32L30 54L39 66L50 74L61 66L70 54L72 32L50 18Z';
  const dark = mood === 'evil'; const own = EXPRESSIONS[mood];
  return (long ? cut(F(LONG, hd), 1) : '')
    + cut(F('M2 102L12 82L36 72H64L88 82L98 102Z', top), 1) + F('M2 102L12 82L36 72L30 102Z', '#00000033')
    + F('M41 62H59V76L50 84L41 76Z', sd)
    + (tie ? F('M38 72L50 88L62 72L64 78L52 94H48L36 78Z', '#fff') + F('M46 84H54L52 90L56 102H44L48 90Z', tie) : F('M38 72L50 84L62 72L66 77L50 92L34 77Z', '#ffffff40'))
    + cut(F(face, dark ? sd : s), 1)
    + (dark ? F('M31.6 56L42 57L46 67H56L60 57L68.4 56L61 66L50 74L39 66Z', s) + F('M30 48L43 53L39 58L31 55ZM70 48L57 53L61 58L69 55Z', s) : F('M72 32L70 54L61 66L50 74L57 60L63 48Z', sd, 'opacity=".6"'))
    + (dark ? evilEyes(50, 46, 11, iris, 0.5) : own || shades ? '' : tiredEyes(50, 44, 10.5, 0.56, hd))
    + F('M50 50L53 57L48 57Z', dark ? s : sd)
    + (own ? own(sd) : dark ? smirk(49, 62, 0.4) : line('M43 65L50 63L58 65', 2, '#6a2438'))
    + (shades ? F('M26 37L50 41L74 37L71 53L55 54L50 47L45 54L29 53Z', C.ink) + F('M31 41L46 44L43 51L33 50ZM69 41L54 44L57 51L67 50Z', '#5cd8ec') : '')
    + (long ? cut(F(FRINGE, h), 1) + F('M50 5L30 12L22 36L27 52L34 34L38 20Z', hd) : cut(F(cutOf[0], h), 1) + F(cutOf[1], hd));
}
/** A whole small person, 100 tall, standing on (0,0). Hands go where `l` and `r` say. */
export function figure({ skin = 'light', hair = 'brown', style = 'short', shirt = 'blue', l = [-20, -42], r = [20, -42], legs = C.ink, mood = 'tired', tie = '', head = true } = {}) {
  const [s] = SKIN[skin] || SKIN.light; const top = SHIRT[shirt] || shirt;
  const arm = (x, [a, b]) => line(`M${x} -64L${(x + a) / 2 + (a < 0 ? -3 : 3)} ${(b - 64) / 2 + 3}L${a} ${b}`, 8, top) + disc(a, b, 5, s, 6);
  return cut(F('M-12-38H12L13 0H3L0-28L-4 0H-14Z', legs) + F('M-15-70L15-70L13-34H-13Z', top), 1) + F('M-15-70L-4-70L-6-34H-13Z', '#00000030') + (tie ? F('M-3-70H3L2-62L4-46H-4L-2-62Z', tie) : '')
    + cut(arm(-13, l) + arm(13, r), 1) + (head ? at(-22, -112, 0.44, headOnly({ skin, hair, style, mood })) : '');
}
/** Just the head, in the same 100x100 square. */
export const headOnly = (o) => person({ ...o, shirt: '#00000000' }).replace(/<path[^>]*(#00000000|#00000033|#ffffff40)[^>]*>/g, '').replace(/<path d="M2 102[^>]*>/g, '');

/** Shoulders in a jacket, filling the bottom of a 300 wide picture. `y`: where the collar sits. */
export const suit = (y, a, b, tie = C.red) => cut(F(`M58 210L84 ${y + 16}L128 ${y}H172L216 ${y + 16}L242 210Z`, a)) + F(`M58 210L84 ${y + 16}L128 ${y}L112 210Z`, b) + F(`M128 ${y}L150 ${y + 34}L172 ${y}L166 210H134Z`, '#fff')
  + (tie ? F(`M141 ${y + 16}H159L155 ${y + 26}L162 210H138L145 ${y + 26}Z`, tie) : '') + cut(F(`M128 ${y}L118 ${y + 20}L138 ${y + 52}L150 ${y + 32}ZM172 ${y}L182 ${y + 20}L162 ${y + 52}L150 ${y + 32}Z`, b), 1);

// ---------- hands
export const finger = (x1, y1, x2, y2, w, c) => {
  const a = Math.atan2(y2 - y1, x2 - x1); const nx = (-Math.sin(a) * w) / 2; const ny = (Math.cos(a) * w) / 2; const tx = Math.cos(a) * w * 0.45; const ty = Math.sin(a) * w * 0.45;
  return cut(F([[x1 + nx, y1 + ny], [x2 + nx * 0.8, y2 + ny * 0.8], [x2 + tx, y2 + ty], [x2 - nx * 0.8, y2 - ny * 0.8], [x1 - nx, y1 - ny]].map(([x, y], i) => `${i ? 'L' : 'M'}${n1(x)} ${n1(y)}`).join('') + 'Z', c), 1);
};
/** A pointing hand, finger towards +x, about 100 long from the cuff at (0,0). */
export const pointing = (skin = 'light', sleeve = '#24387a') => { const [s, d] = SKIN[skin]; return cut(F('M-60-20L-6-18V18L-60 22Z', sleeve)) + cut(F('M-10-16H2V17H-10Z', '#fff'), 1) + cut(F('M0-15L26-18L88-13L96-7L88 0L42 1L44 14L30 19L0 15Z', s)) + F('M0 5L42 1L44 14L30 19L0 15Z', d) + line('M26 6L42 7', 2, d); };
/** Two hands shaking, centred. */
export const handshake = (a = '#2e459a', b = '#2a1a24', sa = 'light', sb = 'brown') => cut(F('M-150-30L-66-24V26L-150 36Z', a)) + cut(F('M-70-26L-54-24V26L-70 28Z', '#fff'), 1) + cut(F('M150-30L66-24V26L150 36Z', b)) + cut(F('M70-26L54-24V26L70 28Z', '#fff'), 1)
  + cut(F('M-56-20L-8-28L30-16L40 4L24 24L-10 30L-56 22Z', SKIN[sa][0])) + F('M-56 8L-8 14L34 14L24 24L-10 30L-56 22Z', SKIN[sa][1]) + cut(F('M56-20L18-26L-14-20L-24-4L2-2L16 6L10 18L56 20Z', SKIN[sb][0])) + F('M56 8L14 10L10 18L56 20Z', SKIN[sb][1]) + [0, 1, 2].map((i) => line(`M${-16 + i * 11} ${20 - i}L${-8 + i * 11} ${28 - i * 2}`, 5, SKIN[sb][0])).join('');

// ---------- props
export const mug = (x, y, c = C.teal, steam = false) => cut(F(`M${x} ${y}h26l-3 28h-20Z`, c) + F(`M${x + 24} ${y + 5}h11v14h-12l1-5h6v-4h-6Z`, c), 1) + F(`M${x + 15} ${y}h11l-3 28h-8Z`, '#00000040') + (steam ? line(`M${x + 8} ${y - 6}q5-6 0-12M${x + 18} ${y - 6}q5-6 0-12`, 3, C.cream) : '');
export const drip = (x, y, k = 1) => F(`M${x} ${y}l${n1(5 * k)} ${n1(11 * k)}l${n1(-5 * k)} ${n1(6 * k)}l${n1(-5 * k)} ${n1(-6 * k)}Z`, C.sky);
export const sheet = (x, y, w, h, turn = 0, mark = C.red) => at(x, y, 1, cut(R(0, 0, w, h, C.white), 1) + Array.from({ length: Math.max(1, Math.floor((h - 8) / 9)) }, (_, i) => R(w * 0.14, 7 + i * 9, w * (i % 2 ? 0.5 : 0.72), 3, i === 1 ? mark : '#a49cc4')).join(''), turn);
export const star = (x, y, r, c = C.gold, c2 = C.amber) => { const p = (i) => { const q = i % 2 ? r * 0.44 : r; const t = -1.5708 + (i / 10) * 6.2832; return `${n1(x + q * Math.cos(t))} ${n1(y + q * Math.sin(t))}`; }; return F(`M${Array.from({ length: 10 }, (_, i) => p(i)).join('L')}Z`, c) + [2, 4, 6].map((i) => F(`M${n1(x)} ${n1(y)}L${p(i)}L${p(i + 1)}Z`, c2, 'opacity=".55"')).join(''); };
export const glint = (x, y, r, c = '#fff') => F(`M${x} ${y - r}L${n1(x + r * 0.24)} ${n1(y - r * 0.24)}L${x + r} ${y}L${n1(x + r * 0.24)} ${n1(y + r * 0.24)}L${x} ${y + r}L${n1(x - r * 0.24)} ${n1(y + r * 0.24)}L${x - r} ${y}L${n1(x - r * 0.24)} ${n1(y - r * 0.24)}Z`, c);
export const heart = (x, y, k = 1, c = C.red) => at(x, y, k, cut(F('M0 14L-15-1L-13-11L-5-13L0-7L5-13L13-11L15-1Z', c), 1) + F('M0 14L0-7L5-13L13-11L15-1Z', '#00000030'));
export const flame = (x, y, k = 1) => at(x, y, k, cut(F('M0 44L-22 22L-16-4L-8 6L-2-30L12-8L18-14L24 16Z', C.red), 1) + F('M0 44L-13 24L-8 6L0 14L4-10L14 20Z', C.gold) + F('M0 44L-6 30L1 18L7 30Z', '#fff'));
export const note = (x, y, turn = 0, k = 1) => at(x, y, k, cut(R(-22, -11, 44, 22, '#5fc27a'), 1) + R(-18, -7, 36, 14, '#2a7a46') + disc(0, 0, 7, '#c8f0c8', 8), turn);
export const coin = (x, y, r = 14) => cut(disc(x, y, r, C.amber, 10), 1) + disc(x, y, r * 0.78, C.gold, 10) + R(x - r * 0.1, y - r * 0.46, r * 0.26, r * 0.92, '#fff6c0');
export const phone = (x, y, k = 1, turn = 0, screen = '#5cd8ec') => at(x, y, k, cut(F('M-16-30H16L18-26V26L16 30H-16L-18 26V-26Z', C.ink), 1) + R(-14, -24, 28, 46, screen) + F('M-14-24H6L-14 8Z', '#ffffff55') + R(-4, 24.5, 8, 2, '#8a84a6'), turn);
export const laptop = (x, y, k = 1, logo = C.teal) => at(x, y, k, cut(F('M-46-52H46L52 0H-52Z', '#c4cfe4')) + F('M-46-52H46L47-44H-47Z', '#fff') + F('M0-34L8-26L0-18L-8-26Z', logo));
export const desk = (y, a = C.wood, b = '#ffa552') => cut(F(`M0 ${y}L300 ${y - 6}V200H0Z`, a), 1) + F(`M0 ${y}L300 ${y - 6}V${y}L0 ${y + 6}Z`, b);
export const floor = (y, c) => F(`M0 ${y}H300V200H0Z`, c) + F(`M0 ${y}H300V${y + 4}H0Z`, '#ffffff22');
export const tower = (x, y, w, h, c = '#3c4a78', lit = 0.5, seed = 1) => { const cols = Math.max(2, Math.round(w / 18)); const rows = Math.max(2, Math.round(h / 22)); const cw = w / cols; const rh = h / rows;
  return cut(R(x, y, w, h, c)) + F(`M${x} ${y}h${w * 0.3}v${h}h${-w * 0.3}Z`, '#00000030') + Array.from({ length: cols * rows }, (_, i) => R(x + (i % cols) * cw + cw * 0.24, y + Math.floor(i / cols) * rh + rh * 0.26, cw * 0.5, rh * 0.48, wave(i * 3 + seed) < lit ? C.gold : '#141a38')).join(''); };
export const rocket = (x, y, k = 1, turn = 0, fire = true) => at(x, y, k, (fire ? flame(0, 40, 0.8).replace('scale(0.8)', 'scale(.9 -1.1) translate(0 -62)') : '') + cut(F('M-16 22L-32 46L-14 42ZM16 22L32 46L14 42Z', C.red), 1) + cut(F('M0-60L16-34L18 40H-18L-16-34Z', C.white)) + F('M0-60L16-34L18 40H4Z', '#c4cfe4') + F('M0-60L16-34H-16Z', C.red) + disc(0, -12, 10, C.ink, 10) + disc(0, -12, 7, '#5cd8ec', 10), turn);
export const crown = (x, y, k = 1) => at(x, y, k, cut(F('M-42 24L-50-22L-26-4L-14-32L0-8L14-32L26-4L50-22L42 24Z', C.gold), 1) + F('M-42 24L-50-22L-26-4L-14-32L0-8V24Z', C.amber) + F('M-42 24L-44 12H44L42 24Z', '#ffe58a') + F('M0-2l7 9l-7 9l-7-9Z', C.red));
export const chair = (x, y, k = 1, c = '#3c3b76', turn = 0) => at(x, y, k, line('M0 34V54M-22 60L0 52L22 60', 5, '#8a84a6') + disc(-22, 62, 4, C.ink, 6) + disc(22, 62, 4, C.ink, 6) + disc(0, 62, 4, C.ink, 6) + cut(F('M-22-44L22-44L26 14H-26Z', c), 1) + F('M-22-44L-4-44L-8 14H-26Z', '#00000033') + cut(F('M-32 18H32L28 34H-28Z', c), 1) + F('M-32 18H32L31 23H-31Z', '#ffffff30'), turn);
export const lanyard = (x, y, k = 1, c = C.red) => at(x, y, k, line('M-15-32L0 4L15-32', 4, c) + cut(R(-13, 2, 26, 26, '#fff'), 1) + R(-9, 7, 9, 11, '#8a7f90') + R(2, 8, 8, 3, C.ink) + R(-9, 22, 18, 3, c));
export const skull = (x, y, k = 1, eye = C.red) => at(x, y, k, cut(F('M-50-32L-32-64L0-76L32-64L50-32L44 4L24 14L20 38H-20L-24 14L-44 4Z', '#b8a8e0')) + F('M-44 4L-24 14L-20 38H20L24 14L44 4L36-14L0-2L-36-14Z', '#fff6ea') + F('M-50-32L-32-64L0-76L-10-50L-38-20Z', '#8f7cc8')
  + F('M-40-24L-10-18L-14 2L-32 0ZM40-24L10-18L14 2L32 0Z', '#120a24') + F('M-26-12l7-3l3 8l-7 3ZM26-12l-7-3l-3 8l7 3Z', eye) + F('M0-4L8 10H-8Z', '#120a24') + F('M-26 17L0 22L26 17L22 34H-22Z', '#120a24') + [0, 1, 2, 3, 4, 5].map((i) => R(-21 + i * 7.4, i > 0 && i < 5 ? 21 : 19, 5.6, 12, '#fff')).join(''));
export const plant = (x, y, k = 1) => at(x, y, k, cut(F('M0-4L-34-30L-22-34L-26-62L-6-40L0-76L10-42L30-60L24-32L36-26Z', C.leaf), 1) + F('M0-4L0-76L10-42L30-60L24-32L36-26Z', '#5fc27a') + cut(F('M-20-6H20L15 28H-15Z', '#c2582c'), 1) + F('M-20-6H20L19 1H-19Z', '#ff9a5a'));
export const door = (x, y, w, h, c = '#6a4426') => cut(R(x, y, w, h, c)) + R(x + w * 0.12, y + h * 0.07, w * 0.76, h * 0.38, '#ffffff1c') + R(x + w * 0.12, y + h * 0.53, w * 0.76, h * 0.38, '#ffffff1c') + disc(x + w * 0.86, y + h * 0.52, 5, C.gold, 8);
export const bubble = (x, y, w, h, inner = '') => at(x, y, 1, cut(F(`M0 4L${w} 0L${w - 4} ${h}L${w * 0.42} ${h + 2}L${w * 0.22} ${h + 16}L${w * 0.26} ${h + 2}L4 ${h}Z`, C.white), 1) + inner);
export const chart = (x, y, w, h, up = true, c = up ? C.green : C.red) => at(x, y, 1, cut(R(0, 0, w, h, C.white), 1) + line(up ? `M${w * 0.12} ${h * 0.8}L${w * 0.36} ${h * 0.56}L${w * 0.56} ${h * 0.64}L${w * 0.86} ${h * 0.18}` : `M${w * 0.12} ${h * 0.2}L${w * 0.36} ${h * 0.42}L${w * 0.56} ${h * 0.34}L${w * 0.86} ${h * 0.82}`, 6, c));
export const speck = (list, draw) => list.map((p, i) => draw(...p, i)).join('');
export { wave };
