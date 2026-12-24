// Turns the shape commands in pictures.js into a crisp 32x32 SVG.
const N = 32;

const inPolygon = (pts, x, y) => {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[j];
    if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit;
  }
  return hit;
};

function covers(kind, args) {
  if (kind === 'bg') return () => true;
  if (kind === 'p') {
    const pts = args.map((a) => a.split(',').map(Number));
    return (x, y) => inPolygon(pts, x, y);
  }
  const [a, b, c, d] = args.map(Number);
  if (![a, b, c, d].every(Number.isFinite)) throw new Error(`bad numbers: ${kind} ${args.join(' ')}`);
  if (kind === 'r') return (x, y) => x >= a && x < a + c && y >= b && y < b + d;
  if (kind === 'o') return (x, y) => ((x - a) / c) ** 2 + ((y - b) / d) ** 2 <= 1;
  throw new Error(`unknown shape "${kind}"`);
}

export function drawPicture(source) {
  const px = Array.from({ length: N }, () => Array(N).fill(null));
  for (const line of source.trim().split('\n')) {
    const [kind, colour, ...args] = line.trim().split(/\s+/);
    const hit = covers(kind, args);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (hit(x + 0.5, y + 0.5)) px[y][x] = colour; // a pixel counts if its centre is inside
  }
  let rects = '';
  px.forEach((row, y) => {
    for (let x = 0; x < N;) {
      let end = x;
      while (end < N && row[end] === row[x]) end++; // merge runs of one colour to keep the SVG small
      if (row[x]) rects += `<rect x="${x}" y="${y}" width="${end - x}" height="1" fill="${row[x]}"/>`;
      x = end;
    }
  });
  return `<svg viewBox="0 0 ${N} ${N}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${rects}</svg>`;
}
