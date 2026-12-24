// A tiny pixel canvas for drawing scenes in code: 80x54 pixels, shapes in, one crisp SVG out.
// Work back to front. Everything drawn inside layer() gets a dark outline and a little shading, so subjects pop.
export const W = 80;
export const H = 54;
export const INK = '#17111f';

const mix = (hex, to, k) => {
  const a = parseInt(hex.slice(1), 16); const b = parseInt(to.slice(1), 16);
  const ch = (s) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
};
export const dark = (c, k = 0.3) => mix(c, INK, k);
export const lite = (c, k = 0.3) => mix(c, '#ffffff', k);

// 3x5 letters, for the one short word a picture is allowed
const FONT = {
  A: '757755', B: '', C: '74447', D: '65556', E: '74647', F: '74644', G: '74557', H: '55755', I: '72227', J: '11157', K: '55655', L: '44447', M: '77555', N: '65555',
  O: '75557', P: '75744', Q: '75571', R: '75655', S: '74717', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247',
  0: '75557', 1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71111', 8: '75757', 9: '75717', $: '27672', '!': '22202', '?': '71202', '%': '51245', '-': '00700', '.': '00002',
};
FONT.A = '75755'; FONT.B = '65656';

export function canvas(bg) {
  let px = new Array(W * H).fill(bg);
  const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c; };
  const c = {
    set,
    rect(x, y, w, h, col) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, col); return c; },
    /** Filled ellipse with its center at (cx, cy). `clip(x, y)` can cut it. */
    oval(cx, cy, rx, ry, col, clip) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        if (((x - cx) / (rx + 0.3)) ** 2 + ((y - cy) / (ry + 0.3)) ** 2 <= 1 && (!clip || clip(x, y))) set(x, y, col);
      }
      return c;
    },
    /** Thick line through any number of points: [x, y, x, y, ...] */
    line(pts, t, col) {
      for (let i = 0; i + 3 < pts.length; i += 2) {
        const [x1, y1, x2, y2] = pts.slice(i, i + 4);
        const n = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 2));
        for (let k = 0; k <= n; k++) {
          const x = x1 + ((x2 - x1) * k) / n; const y = y1 + ((y2 - y1) * k) / n;
          if (t <= 1) set(x, y, col); else if (t < 3) c.rect(Math.round(x), Math.round(y), 2, 2, col); else c.oval(Math.round(x), Math.round(y), (t - 1) / 2, (t - 1) / 2, col);
        }
      }
      return c;
    },
    /** Filled polygon: [x, y, x, y, ...] */
    poly(p, col) {
      for (let y = 0; y < H; y++) {
        const xs = [];
        for (let i = 0; i < p.length; i += 2) {
          const [x1, y1, x2, y2] = [p[i], p[i + 1], p[(i + 2) % p.length], p[(i + 3) % p.length]];
          if ((y1 <= y + 0.5) !== (y2 <= y + 0.5)) xs.push(x1 + ((y + 0.5 - y1) * (x2 - x1)) / (y2 - y1));
        }
        xs.sort((a, b) => a - b);
        for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.round(xs[i]); x < Math.round(xs[i + 1]); x++) set(x, y, col);
      }
      return c;
    },
    text(x, y, str, col, s = 1) {
      [...str].forEach((ch, n) => [...(FONT[ch] || '00000')].forEach((row, j) => [4, 2, 1].forEach((bit, i) => { if (Number(row) & bit) c.rect(x + (n * 4 + i) * s, y + j * s, s, s, col); })));
      return c;
    },
    /** Draws a group on its own sheet, then lays it down with an outline and shading. { line: false } or { shade: false } turn those off. */
    layer(fn, { line = INK, shade = true } = {}) {
      const under = px;
      px = new Array(W * H).fill(null);
      fn(c);
      const top = px;
      const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? undefined : top[y * W + x]);
      px = under.slice();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const v = at(x, y);
        if (v) {
          const low = at(x, y + 1) === null || at(x + 1, y) === null;
          const high = at(x, y - 1) === null || at(x - 1, y) === null;
          px[y * W + x] = !shade || v === INK ? v : low ? dark(v, 0.28) : high ? lite(v, 0.22) : v;
        } else if (line && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) px[y * W + x] = line;
      }
      return c;
    },
    svg() {
      const paths = {};
      for (let y = 0; y < H; y++) for (let x = 0; x < W;) {
        const col = px[y * W + x]; let n = 1;
        while (x + n < W && px[y * W + x + n] === col) n++;
        if (col !== bg) (paths[col] ||= []).push(`M${x} ${y}h${n}v1h-${n}z`);
        x += n;
      }
      return `<svg viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="${W}" height="${H}" fill="${bg}"/>${Object.entries(paths).map(([col, d]) => `<path fill="${col}" d="${d.join('')}"/>`).join('')}</svg>`;
    },
  };
  return c;
}

// ---------------------------------------------------------------- props that show up everywhere
export const SKIN = '#f0bf98';
export const WHITE = '#fbf6ea';
export const RED = '#e0394a';
export const NAVY = '#33478f';
export const GOLD = '#f7c844';
export const WOOD = '#a8693a';
export const CARD = '#cf9a5c';
export const GREEN = '#59b86a';

/** A room: wall and floor, with a skirting board. */
export function room(wall, floor = dark(wall, 0.35), y = 42) {
  return canvas(wall).rect(0, y, W, H - y, floor).rect(0, y, W, 1, dark(wall, 0.5));
}
/** Shoulders and chest in a suit, running off the bottom. The neck is at (x, y). */
export function suit(c, x, y, w, col = NAVY, tie = RED, bottom = H) {
  const h = w / 2;
  c.poly([x - 4, y, x + 5, y, x + h - 2, y + 4, x + h + 1, y + 9, x + h + 1, bottom, x - h, bottom, x - h, y + 9, x - h + 3, y + 4], col);
  c.poly([x - 4, y, x + 5, y, x + 1, y + 13, x, y + 13], WHITE);
  if (tie) c.rect(x - 1, y + 1, 3, 2, tie).rect(x, y + 3, 1, 1, dark(tie)).poly([x, y + 3, x + 1, y + 3, x + 3, y + 10, x + 0.5, y + 14, x - 2, y + 10], tie);
  c.line([x - 5, y + 1, x - 1, y + 14], 1, dark(col, 0.45)).line([x + 5, y + 1, x + 1, y + 14], 1, dark(col, 0.45));
  if (bottom > y + 16) c.line([x, y + 15, x, bottom], 1, dark(col, 0.45));
}
export function eye(c, x, y, look = 0, s = 3) { c.rect(x, y, s, s, '#ffffff').rect(x + 1 + look, y + 1, s - 1 - Math.abs(look), s - 1, INK); }
export function tiredEye(c, x, y, lid) { c.rect(x, y, 4, 3, '#ffffff').rect(x + 1, y + 1, 2, 2, INK).rect(x, y, 4, 1, lid).rect(x, y + 3, 4, 1, '#8c6a8e'); }
export function lanyard(c, x, y, len = 9, col = '#2fa7c9') {
  c.line([x - 4, y, x, y + len], 1, col).line([x + 4, y, x, y + len], 1, col);
  c.rect(x - 3, y + len, 7, 8, INK).rect(x - 2, y + len + 1, 5, 6, '#ffffff').rect(x - 2, y + len + 1, 5, 2, col).rect(x - 1, y + len + 4, 3, 1, '#8a8a99');
}
export function desk(c, y, x = 0, w = W, col = WOOD) { c.rect(x, y, w, 3, lite(col, 0.25)).rect(x + 2, y + 3, w - 4, H - y - 3, col); }
export function laptop(c, x, y, w = 18, col = '#aeb4c4') { c.rect(x, y, w, 11, col).rect(x - 2, y + 11, w + 4, 2, lite(col, 0.4)).rect(x + w / 2 - 1, y + 4, 3, 3, WHITE); }
export function mug(c, x, y, col = WHITE) { c.rect(x, y, 7, 8, col).rect(x + 7, y + 2, 2, 1, col).rect(x + 8, y + 2, 1, 4, col).rect(x + 7, y + 5, 2, 1, col).rect(x + 1, y, 5, 1, '#5a3520'); }
export function steam(c, x, y) { [0, 4].forEach((d) => c.rect(x + d, y - 1, 1, 2, WHITE).rect(x + d + 1, y - 3, 1, 2, WHITE).rect(x + d, y - 5, 1, 2, WHITE)); }
export function bill(c, x, y, w = 13, h = 7) { c.rect(x, y, w, h, GREEN).rect(x + 1, y + 1, w - 2, h - 2, lite(GREEN, 0.35)).rect(x + Math.floor(w / 2) - 1, y + 2, 3, h - 4, dark(GREEN, 0.35)); }
export function paper(c, x, y, w = 12, h = 15) { c.rect(x, y, w, h, WHITE); for (let j = 2; j < h - 1; j += 2) c.rect(x + 2, y + j, w - 4 - (j % 3), 1, '#9a94a8'); }
export function cardbox(c, x, y, w, h) { c.rect(x, y, w, h, CARD).rect(x, y, w, 2, lite(CARD, 0.3)).rect(x + w / 2 - 2, y, 5, h, lite(CARD, 0.45)); }
/** A plain human head. (x, y) is the center of the face. */
export function head(c, x, y, { r = 8, skin = SKIN, hair = '#5b3a26', mouth = 'flat', eyes = 'open', bald = false } = {}) {
  c.rect(x - 2, y + r - 1, 5, 4, dark(skin, 0.15)).oval(x, y, r - 1, r, skin).rect(x - r - 1, y - 1, 2, 4, skin).rect(x + r, y - 1, 2, 4, skin);
  if (!bald) c.oval(x, y, r, r + 1, hair, (px, py) => py < y - r / 2.4 || (py < y && Math.abs(px - x) > r - 2));
  if (eyes === 'open') { eye(c, x - 5, y - 1); eye(c, x + 3, y - 1); }
  else if (eyes === 'tired') { tiredEye(c, x - 5, y - 1, skin); tiredEye(c, x + 2, y - 1, skin); }
  else if (eyes === 'shades') c.rect(x - 7, y - 2, 15, 1, INK).rect(x - 6, y - 2, 6, 4, INK).rect(x + 1, y - 2, 6, 4, INK).rect(x - 5, y - 1, 2, 1, '#8fb7ff').rect(x + 2, y - 1, 2, 1, '#8fb7ff');
  else if (eyes === 'shut') c.rect(x - 5, y + 1, 4, 1, INK).rect(x + 2, y + 1, 4, 1, INK);
  if (mouth === 'flat') c.rect(x - 2, y + 5, 5, 1, dark(skin, 0.6));
  else if (mouth === 'smile') c.rect(x - 3, y + 4, 7, 2, '#ffffff').rect(x - 4, y + 3, 1, 2, dark(skin, 0.6)).rect(x + 4, y + 3, 1, 2, dark(skin, 0.6));
  else if (mouth === 'open') c.oval(x, y + 5, 2, 2, '#7a2230');
  else if (mouth === 'sad') c.rect(x - 2, y + 4, 5, 1, dark(skin, 0.6)).set(x - 3, y + 5, dark(skin, 0.6)), c.set(x + 3, y + 5, dark(skin, 0.6));
}
/** Skull facing us, centered. */
export function skull(c, x, y, s = 1) {
  const B = '#f3efdf';
  c.oval(x, y, 8 * s, 7 * s, B).rect(x - 4 * s, y + 5 * s, 9 * s, 6 * s, B);
  c.oval(x - 3.5 * s, y + 1, 2 * s, 2 * s, INK).oval(x + 3.5 * s, y + 1, 2 * s, 2 * s, INK).rect(x, y + 4 * s, 1, 2, INK);
  for (let i = -3; i <= 3; i += 2) c.rect(x + i * s, y + 8 * s, 1, 3 * s, INK);
}
export function flame(c, x, y, s = 1) {
  c.poly([x, y - 11 * s, x + 4 * s, y - 5 * s, x + 4 * s, y, x + 2 * s, y + 2 * s, x - 2 * s, y + 2 * s, x - 4 * s, y, x - 3 * s, y - 5 * s], '#ff7a2f');
  c.poly([x, y - 6 * s, x + 2.5 * s, y - 2 * s, x + 1.5 * s, y + 1.5 * s, x - 1.5 * s, y + 1.5 * s, x - 2.5 * s, y - 2 * s], '#ffd84a');
}
