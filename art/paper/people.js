// CEO portraits (300x300), employee faces, and the desk in the office.
import { C, F, R, line, G, cut, ring, beams, person, finger, MOODS } from './paper.js';

const svg = (w, h, inner, top = 0) => `<svg viewBox="0 ${top} ${w} ${h - top}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner.replace(/<!--s-->/g, '')}</svg>`;

// ---------- the CEOs: lit from below, narrow eyes, one side of the mouth
const FACE = 'M97 108L99 164L120 202L150 228L180 202L201 164L203 108L150 64Z';
const face = (dark, mid, light) => cut(F('M128 194H172V252L150 270L128 252Z', dark)) + F('M128 236L150 226L172 236V252L150 270L128 252Z', mid) + cut(F(FACE, dark))
  + F('M136 168L164 168L182 180L168 210H132L118 180Z', mid) + F('M105.6 176L122 178L134 206L150 212L166 206L178 178L194.4 176L180 202L150 228L120 202Z', light) + F('M99 160L136 170L124 182L108 178ZM201 160L164 170L176 182L192 178Z', light)
  + F('M104 146L130 158L136 170L99 160ZM196 146L170 158L164 170L201 160Z', mid) + F('M143 172L150 134L157 172L150 180Z', mid) + F('M141 174L150 170L159 174L150 181Z', light);
const eye = (s, iris, pupil) => G(`translate(${150 + s * 27} 148) scale(${s} 1)`, F('M-15 6L20-9L17 5L-4 11Z', '#fff3e0') + F('M-3 1L9-4L10 6L-1 9Z', iris) + F('M1 0L6-2L6 7L2 8Z', pupil) + F('M-20 7L-16 1L22-15L31-16L21-7L-13 8Z', C.ink) + F('M-9 14L12 9L18 4L14 12L-5 17Z', C.ink));
const brow = (s, c) => G(`translate(${150 + s * 27} 148) scale(${s} 1)`, F('M-22 1L-19-9L20-27L31-22L16-19L-12-3Z', c));
const eyes = (iris, pupil, brows) => eye(-1, iris, pupil) + eye(1, iris, pupil) + brow(-1, brows) + brow(1, brows);
const mouth = (c = '#5a0f24') => F('M124 198L150 202L186 184L178 201L154 210L132 204Z', c) + F('M138 201L151 203L181 189L176 196L154 206Z', '#fff') + F('M184 180L190 178L189 188L184 186Z', c);
const throne = (c, l, trim) => cut(F('M52 310L38 74L84 34L150 22L216 34L262 74L248 310Z', c), 3) + F('M52 310L38 74L84 34L150 22L132 310Z', l) + F('M38 74L84 34L150 22L216 34L262 74L254 80L212 44L150 33L88 44L46 80Z', trim);

const CEOS = {
  pivot: () => throne('#1f1238', '#2c1a50', '#ff5fa8') + cut(F('M150 34L88 58L64 130L74 190L48 262L104 248L112 180ZM150 34L212 58L236 130L226 190L252 262L196 248L188 180Z', '#9a5a14'))
    + cut(F('M28 310L60 254L122 236L150 262L178 236L240 254L272 310Z', '#120e24')) + F('M60 254L122 236L104 310H84Z', '#2c2450') + face('#a8607a', '#e89a8a', '#ffd8b8') + eyes('#ff5fd0', '#3a0a30', '#7a3f0c') + mouth()
    + cut(F('M150 32L96 52L74 104L84 170L98 128L108 98L118 126L134 104L150 70L160 108L180 128L190 98L204 130L218 172L226 104L204 52Z', '#d9921e')) + F('M150 32L96 52L74 104L84 170L98 128L104 78Z', '#a8661a') + F('M84 170L74 104L80 96L92 144ZM218 172L226 104L220 96L208 140Z', '#ffdf70')
    + cut(F('M204 138h16v30l-8 6l-8-6Z', C.teal), 1) + cut(F('M212 172L206 204L186 210L185 204L200 198L206 170Z', C.teal), 1)
    + [0, 1, 2, 3].map((i) => finger(92 - i * 2, 296 - i * 4, 146, 222 + i * 13, 14, i % 2 ? '#e89a8a' : '#ffd8b8') + finger(208 + i * 2, 296 - i * 4, 154, 222 + i * 13, 14, i % 2 ? '#d9857c' : '#f7bfa4')).join('') + cut(F('M66 310L78 274L104 272L122 310ZM234 310L222 274L196 272L178 310Z', '#120e24'), 1),
  emperor: () => throne('#3a0a16', '#561222', C.gold) + cut(F('M14 310L52 252L150 232L248 252L286 310Z', '#3c1a78')) + F('M14 310L52 252L150 232L112 310Z', '#54289c') + cut(F('M88 240L150 222L212 240L196 276L150 260L104 276Z', '#e8d8c0'))
    + cut(F('M100 104L74 118L84 140L68 158L88 176L78 196L108 192ZM200 104L226 118L216 140L232 158L212 176L222 196L192 192Z', '#9a98bc'), 1) + face('#96505a', '#d98870', '#ffd0a0') + eyes('#ffb02b', '#4a1a00', '#e8e8f4')
    + '<g fill="none" stroke="#ffc42b" stroke-width="3.6"><path d="M102 142L112 130H136L144 142L142 162L130 170H112L103 162Z"/><path d="M156 142L164 130H188L198 142L197 162L188 170H170L158 162Z"/><path d="M144 146L156 146"/></g>'
    + cut(F('M150 184L124 178L98 162L104 222L128 250L138 242L150 276L162 242L172 250L196 222L202 162L176 178Z', '#c4c6de')) + F('M104 222L98 190L124 214L150 222L176 214L202 190L196 222L172 250L162 242L150 276L138 242L128 250Z', '#fbf4ea') + mouth('#6a0f20')
    + cut(F('M86 108L68 24L112 60L130 10L150 50L170 10L188 60L232 24L214 108L150 94Z', '#d9921e')) + F('M86 108L82 88L150 74L218 88L214 108L150 94Z', '#ffdf70') + F('M150 48l11 14l-11 14l-11-14Z', C.red)
    + cut(F(ring(230, 190, 17), C.cream) + F('M212 206H248L242 216H218ZM220 216H240L252 262H208Z', C.cream)) + F('M230 173L242 178L247 190L242 202L248 206L242 216H240L252 262H232L230 216Z', '#c9a88a')
    + finger(280, 300, 204, 258, 17, '#d98870') + finger(282, 288, 206, 240, 17, '#ffd0a0') + finger(222, 312, 256, 252, 17, '#ffd0a0') + cut(F('M206 310L226 284L276 276L292 310Z', '#54289c'), 1) + F('M224 246l10 5l-5 12l-10-6Z', C.gold),
  technoking: () => [0, 1, 2, 3, 4, 5].map((i) => { const x = 14 + (i % 3) * 94; const y = 20 + (i > 2 ? 76 : 0); return cut(R(x, y, 84, 64, '#07202e'), 1) + R(x + 4, y + 4, 76, 56, '#0d5a70') + line(`M${x + 10} ${y + 48}L${x + 26} ${y + 40}L${x + 44} ${y + 28}L${x + 72} ${y + 14}`, 3, i % 2 ? C.red : '#5fe8e0'); }).join('')
    + cut(F('M24 310L58 256L122 238H178L242 256L276 310Z', '#0d0b1a')) + F('M58 256L122 238L100 310H78Z', '#262c52') + face('#8a5a74', '#d98c86', '#ffd9b8') + cut(F('M112 236L150 274L188 236L204 252L164 296L150 280L136 296L96 252Z', '#262c52'), 1)
    + cut(F('M150 256L164 276V304H136V276Z', C.cream), 1) + F('M136 288l-12 18h12ZM164 288l12 18h-12Z', C.red) + F('M94 118L142 142L140 134L104 108ZM206 118L158 142L160 134L196 108Z', '#3a1610')
    + cut(F('M78 128L150 144L222 128L212 172L168 174L150 162L132 174L88 172Z', C.ink)) + F('M89 138L142 150L130 167L97 165ZM211 138L158 150L170 167L203 165Z', '#f4ffff') + F('M89 138L142 150L139 154L92 144ZM211 138L158 150L161 154L208 144Z', '#7fe8f0') + F('M118 154l5-4l5 4l-5 4Z', C.red)
    + F('M120 194L152 200L190 178L180 204L154 214L130 206Z', '#5a0f24') + F('M126 196L152 202L186 183L180 193L154 206L134 202Z', '#fff')
    + cut(F('M84 130L62 84L86 88L74 44L112 58L118 14L146 44L182 8L184 46L228 30L212 68L240 76L216 126L200 92L184 116L168 82L146 118L130 86L110 122L102 94Z', '#4a1f18')) + F('M84 130L62 84L70 85L88 112ZM216 126L240 76L230 74L210 108ZM118 60L146 48L140 64L180 44L176 62L206 58L180 76L150 72L122 82Z', '#2ab8c0')
    + finger(262, 244, 210, 170, 14, '#d98c86') + finger(256, 236, 214, 148, 14, '#ffd9b8') + finger(262, 232, 222, 132, 14, '#ffd9b8') + cut(F('M240 236L268 222L300 262V310H262Z', '#0d0b1a'), 1) + F('M240 236L268 222L272 228L244 242Z', '#fff'),
  patriarch: () => cut(F(ring(150, 112, 118), '#c22a36')) + cut(F('M150 250L34 88L14 200L6 310H294L286 200L266 88Z', '#0c0818'), 3) + cut(F('M150 256L58 142L46 310H254L242 142Z', '#b01e34')) + F('M150 256L58 142L46 310H112Z', '#7a1028')
    + cut(F('M108 242L150 270L192 242L206 310H94Z', '#fff'), 1) + cut(F('M136 260H164L156 274L168 310H132L144 274Z', C.red), 1) + cut(F('M102 142L58 96L74 160L104 176ZM198 142L242 96L226 160L196 176Z', '#8a86b8'), 1) + face('#6e68a4', '#b8b2dc', '#fff4f0') + eyes('#ff2a48', '#2a0008', '#0c0818')
    + F('M118 194L150 202L190 184L184 200L152 212L126 204Z', '#3a0818') + F('M130 198L138 218L145 202ZM164 200L172 215L178 191Z', '#fff') + cut(F('M150 122L134 86L112 90L92 148L74 92L98 48L150 30L202 48L226 92L208 148L188 90L166 86Z', '#1c1440')) + F('M92 148L74 92L82 84L98 128ZM208 148L226 92L218 84L202 128Z', '#ff5a5a')
    + cut(F('M-6 310L10 214L52 190L96 210L132 226L176 244L214 310Z', '#0c0818'), 3) + F('M52 190L96 210L132 226L176 244L172 250L126 234L92 218L54 200Z', '#b01e34'),
};
const BEHIND = { pivot: 'violet', emperor: 'red', technoking: 'teal', patriarch: 'violet' };
/** A CEO without the background, to put in a picture: 300x300. */
export const bust = (id) => CEOS[id]();
const made = {};
export const portrait = (id) => (made[id] ??= svg(300, 300, beams(BEHIND[id], 300, 300) + bust(id)));

// ---------- people: everyone has an expression of their own and keeps it, until something happens to them.
/** Always the same expression for the same person: the one they were written with, or one picked from their name. */
const ownMood = (e, look) => e.face || MOODS[[...(e.name || Object.values(look).join())].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % MOODS.length];
const moodOf = (e, look) => (e.out ? 'tired' : e.mood < 0 ? 'sad' : e.mood > 0 ? 'laugh' : ownMood(e, look));
/** The wall behind them has the color of their job. */
const BACK = { maker: ['#12406a', '#1f64a0'], seller: ['#6a4410', '#9a6a1c'], keeper: ['#12503a', '#1e7a56'], talker: ['#6a2248', '#983a68'] };
const both2 = (f) => f(40) + f(60);
const rat = (happy) => cut(F('M2 102L14 82L36 74H64L86 82L98 102Z', '#24387a'), 1) + F('M38 74L50 90L62 74L58 102H42Z', '#fff') + F('M46 82H54L52 88L56 102H44L48 88Z', C.red)
  + [0, 1].map((i) => G(i ? 'translate(100 0) scale(-1 1)' : '', cut(F('M34 34L28 12L14 8L4 20L6 34L20 42Z', '#6e6474'), 1) + F('M29 32L24 18L15 16L10 24L13 32Z', '#f09aa0'))).join('')
  + cut(F('M34 26L50 20L66 26L74 44L67 64L58 76H42L33 64L26 44Z', '#a79ca8'), 1) + both2((x) => F(ring(x, 43, 5.4, 8), '#fff') + F(ring(x + (x < 50 ? 1.2 : -1.2), 43.6, 3.2, 8), C.ink) + R(x, 40.6, 1.8, 1.8, '#fff')) + line(happy < 0 ? 'M36 34L44 31M64 34L56 31' : 'M35 33L44 34M65 33L56 34', 2.4, '#4a3f4c') + F('M44 55L50 52L56 55L53 60H47Z', C.pink) + line(happy < 0 ? 'M43 68L47 65H53L57 68' : 'M42 63L47 67H53L58 63', 2.4, '#4a0f24') + (happy < 0 ? '' : R(47, 66, 3, 5, '#fff') + R(50.6, 66, 3, 5, '#fff'));

export function employee(e) {
  const look = e.look || {};
  const [a, b] = BACK[e.job] || ['#2f2752', '#3f356c'];
  const mood = moodOf(e, look);
  const key = `${mood}|${e.job}|${look.species}|${look.skin}|${look.hair}|${look.style}|${look.shirt}`;
  return (made[key] ??= svg(100, 100, R(0, 0, 100, 100, a) + F('M50 130L-10 20V-10H14ZM50 130L36-10H64ZM50 130L110 20V-10H86Z', b)
    + (look.species === 'rat' ? rat(mood === 'sad' || mood === 'tired' ? -1 : 1) : person({ ...look, mood }))));
}

/** A desk seen from the front. `on`: somebody is working at it. */
export const desk = (on) => svg(100, 34, cut(F('M2 14L98 12L94 36H6Z', on ? '#a8602c' : '#54406a'), 1) + F('M2 14L98 12L97 18L3 20Z', on ? '#ffa552' : '#7a62a0') + (on ? F('M56 14L58-6H88L90 14Z', '#c4cfe4') + F('M58-6H88L88-2H58Z', '#fff') + R(14, 5, 12, 9, C.red) : ''), -8);
