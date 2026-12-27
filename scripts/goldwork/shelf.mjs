/**
 * The indexes. "The vessels of his knowledge, the harbors for his wisdom, the havens for his scriptures" (Nahj
 * al-Balāghah, Oration 2). The bookcase of an old library, where every book has its place: in those days they lay
 * flat, one on another, in open niches under pointed arches, with the inkpot and a few old rolls among them. It
 * stands at the window's edge, tall there, and lower towards the cards, and its last shelves are only ruled lines.
 */
import { beside, cell, chance, draw, f, fill, flow, mix, picture, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { cable, plait, star } from './bands.mjs';
import { box, merlon, mirror } from './build.mjs';
import { inkpot } from './leaves.mjs';
import { laid, parts } from './palmette.mjs';

/** A book that lies flat with its back or its fore-edge towards us, its foot's left corner at x, y; w wide, h thick.
 *  `kind`: 0 the back, with its bands; 1 the leaves, with the flap of the cover folded over them; 2 the leaves alone;
 *  3 the back, with a star; 4 tied with a string */
function book([x, y], w, h, kind, line = 0.9) {
  const thin = line * 0.72;
  const fine = line * 0.55;
  const b = Math.max(1.6, h * 0.14);
  const out = box(x, y - h, x + w, y);
  const leaves = (n) => draw(steps(n, y - b, y - h + b).slice(1, -1).map((v) => straight([[x + 1.6, v], [x + w - 1.6, v]])).join(''), fine * 0.8, 0.75);
  const boards = cell(box(x - 0.8, y - b, x + w + 0.8, y) + box(x - 0.8, y - h, x + w + 0.8, y - h + b), 0.44, thin);
  const m = [x + w / 2, y - h / 2];
  if (kind === 0) return { d: out, paint: cell(out, 0.26, line) + cell([0.12, 0.2, 0.8, 0.88].map((u) => box(x + w * u - 0.8, y - h, x + w * u + 0.8, y)).join(''), 0.62, fine) + cell(box(x + w * 0.34, y - h * 0.76, x + w * 0.66, y - h * 0.24), 0.05, fine) };
  if (kind === 3) return { d: out, paint: cell(out, 0.4, line) + draw(box(x + 2, y - h + 2, x + w - 2, y - 2), fine) + cell(star(h * 0.32, ([a, c]) => [m[0] + a, m[1] + c]), 0.06, fine) + draw([-1, 1].map((q) => straight([[m[0] + q * h * 0.55, m[1]], [m[0] + q * (w / 2 - 4), m[1]]])).join(''), thin) };
  const body = cell(out, 0.05, line) + leaves(Math.max(3, Math.round(h / 2.6))) + boards;
  if (kind === 1) { const c = x + w * 0.5; const s = w * 0.2; const flap = straight([[c - s, y - h], [c + s, y - h], [c + s, y - h * 0.5], [c, y - h * 0.12], [c - s, y - h * 0.5]], true); return { d: out, paint: body + cell(flap, 0.34, thin) + draw(straight([[c - s + 2, y - h + 2], [c + s - 2, y - h + 2], [c + s - 2, y - h * 0.54], [c, y - h * 0.24], [c - s + 2, y - h * 0.54]], true), fine) }; }
  if (kind === 4) return { d: out, paint: body + [0.24, 0.74].map((u) => cable([[x + w * u, y - h - 0.6], [x + w * u, y + 0.4]], 2.6, { long: 2.6, ground: 0.4, rule: fine, thin: fine })).join('') };
  return { d: out, paint: body };
}

/** A pile of books, its foot's middle at x, y, at most w wide and h high, from the seed's chance */
function pile([x, y], w, h, any, { most = 5, line = 0.9 } = {}) {
  const out = [];
  let up = 0;
  let last = -1;
  while (out.length < most) {
    const t = h * (0.13 + 0.13 * any());
    if (up + t > h) break;
    const wide = w * (0.98 - 0.09 * out.length - 0.16 * any());
    let kind = Math.floor(any() * 5);
    if (kind === last) kind = (kind + 1) % 5;
    last = kind;
    out.push(book([x - wide / 2 + (any() - 0.5) * w * 0.1, y - up], wide, t, kind, line));
    up += t;
  }
  return out;
}
/** Three rolls, seen from their ends */
const rolls = ([x, y], r, line) => [[-1, 0], [1, 0], [0, -1.72]].map(([a, b]) => { const c = [x + a * r, y - r + b * r]; const ring = shapes([steps(24, 0, 2 * Math.PI).map((t) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)])]); const curl = steps(40).map((t) => { const [at, k] = [t * 4.6 * Math.PI, r * (0.92 - 0.8 * t)]; return [c[0] + k * Math.cos(at), c[1] + k * Math.sin(at)]; }); return cell(ring, 0.12, line) + draw(flow([curl]), line * 0.6); }).join('');

/** The front of a niche, w wide and h high, its foot's middle at 0, 0: the corners left of a pointed arch, with a leaf in each */
function front(w, h, line) {
  const half = w / 2;
  const curve = trace([[-half, -h * 0.5], [-half * 0.93, -h * 0.66], [-half * 0.66, -h * 0.82], [-half * 0.28, -h * 0.91], [0, -h * 0.985]], 1.5);
  const leaf = ([u, v]) => [-half + 2.6 + (119 - u) * w * 0.0021 , -h + 2.4 + (v - 69) * w * 0.0021];
  return [(p) => p, mirror].map((side) => {
    const edge = side(curve);
    return cell(shapes([[...edge, side([[0, -h]])[0], side([[-half, -h]])[0], edge[0]]]), 0.22, line) + draw(flow([side(beside(curve, 2.2).filter(([x, y]) => x > -half + 1.6 && y > -h + 1.4))]), line * 0.7) + laid(parts.wing, (p) => side([leaf(p)])[0], { line: line * 0.6, edge: 0.02, dark: 0.52, near: 0.1 });
  }).join('');
}

/**
 * The bookcase: `xs`, its uprights from the right to the left, and between each two of them so many `shelves`, each
 * `high`. `full(i, j)`: how full a niche is, 0 for only its lines; `odd`: where something else stands beside the books.
 */
function bookcase({ xs, shelves, high, w = 8, seed = 3, full, odd = {}, line = 1.05 }) {
  const any = chance(seed);
  const thin = line * 0.72;
  const fine = line * 0.55;
  const paint = [];
  const back = [];
  const n = shelves.length;
  for (let i = n - 1; i >= 0; i--) {
    const [r, l] = [xs[i], xs[i + 1]];
    const top = -shelves[i] * high;
    back.push(box(l - w / 2, top - w, r + w / 2, 0));
    paint.push(fill(box(l, top, r, 0), 0.05));
    for (let j = 0; j < shelves[i]; j++) {
      const [foot, head] = [-j * high - w / 2, -(j + 1) * high + w / 2];
      const [a, b] = [l + w / 2, r - w / 2];
      const amount = full(i, j);
      // the shade under the shelf above, and at the side away from the light
      paint.push(wash(box(a, head, b, head + high * 0.13), 0.12), wash(box(a, head, a + (b - a) * 0.09, foot), 0.08));
      if (amount > 0) {
        const [room, tall] = [b - a, foot - head];
        const heap = (u, wide, t, most) => pile([mix(a, b, u), foot], room * wide, tall * t, any, { most: Math.max(1, Math.round(most * amount)), line: thin * 1.15 });
        const other = odd[`${i},${j}`];
        const inside = other ? heap(0.32, 0.54, 0.66, 5) : any() < 0.5 ? heap(0.5, 0.84, mix(0.4, 0.8, amount), 5) : [...heap(0.27, 0.46, mix(0.35, 0.72, amount), 5), ...heap(0.76, 0.41, mix(0.3, 0.6, amount), 4)];
        paint.push(inside.map((q) => q.paint).join(''));
        if (other === 'rolls') paint.push(rolls([mix(a, b, 0.78), foot], room * 0.098, thin * 1.1));
        if (other === 'inkpot') paint.push(inkpot([mix(a, b, 0.79), foot - 3], room * 0.0042, { line: thin * 1.2 }).paint);
      }
      paint.push(`<use href='#n' x='${f((a + b) / 2)}' y='${f(foot)}'/>`);
      // the shelf over it
      paint.push(cell(box(l, head - w, r, head), 0.24, thin));
    }
    paint.push(cell(box(l, -w / 2, r, w / 2), 0.24, thin));
  }
  // the uprights stand before the shelves; the outer ones carry a carved band
  xs.forEach((x, i) => {
    const up = -Math.max(shelves[i] ?? 0, shelves[i - 1] ?? 0) * high - w / 2;
    paint.push(cell(box(x - w / 2, up, x + w / 2, 0), 0.2, line), draw(straight([[x, up + 5], [x, -5]]), fine));
  });
  return { paint, back, defs: `<g id='n'>${front(xs[0] - xs[1] - w, high - w, thin)}</g>` };
}

/** The top of a bookcase from l to r at the height y: a carved board, and stepped merlons */
const crest = (l, r, y, h, line) => {
  const n = Math.max(2, Math.round((r - l) / (h * 0.95)));
  const w = (r - l) / n;
  return plait([[l, y - h * 0.44], [r, y - h * 0.44]], h * 0.88, { long: h * 1.05, strand: h * 0.17, gold: 0.46, ground: 0.12, rule: line * 0.8, thin: line * 0.7 }) + cell(times(n, (i) => merlon(l + (i + 0.5) * w, y - h * 0.9, w * 0.82, h * 0.62)).join(''), 0.22, line * 0.7);
};

const scene = (frame, parts, ground, veils, defs) => ({
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${ground}'/></svg>`,
  gold: picture(frame, parts, { veils, defs }),
});

/** In the empty place beside the last card on a wide window: 0, 0 is the foot of that card at the window's edge. The
 *  place is 300 high; beside the cards, at the window's edge, the bookcase goes on up */
export const wide = () => {
  const [high, W] = [95, 104];
  const xs = steps(7, 14, 14 - 7 * W);
  const shelves = [5, 3, 3, 3, 3, 2, 2];
  const c = bookcase({ xs, shelves, high, seed: 11, odd: { '0,2': 'inkpot', '2,1': 'rolls' }, full: (i, j) => [1, 1, 0.95, 0.8, 0.6, 0.34, 0.12][i] * (j === 2 && i > 2 ? 0.75 : 1) });
  return scene([-760, -600, 760, 602], [c.paint, crest(xs[1] - 4, 20, -5 * high - 4, 24, 1.05), crest(xs[5] + 4, xs[1] - 4, -3 * high - 4, 14, 0.9)], c.back.join(''), [
    { from: [-330, 0], to: [-730, 0], stops: [[0, 1], [0.45, 0.62], [0.8, 0.26], [1, 0]] },
  ], c.defs);
};

/** On a tablet: the place is 310 high there, and there is no margin beside the cards */
export const middle = () => {
  const [high, W] = [93, 96];
  const xs = steps(4, 10, 10 - 4 * W);
  const c = bookcase({ xs, shelves: [3, 3, 3, 2], high, seed: 23, odd: { '1,1': 'inkpot' }, full: (i, j) => [1, 0.95, 0.66, 0.3][i] * (j === 2 && i > 1 ? 0.7 : 1), line: 1 });
  return scene([-400, -310, 400, 312], [c.paint, crest(xs[3] + 4, 16, -3 * high - 4, 14, 0.9)], c.back.slice(0, 4).join(''), [{ from: [-190, 0], to: [-396, 0], stops: [[0, 1], [0.5, 0.66], [1, 0.06]] }], c.defs);
};

/** On a phone the cards fill the page, and the bookcase stands behind them: its top row is seen between the last card and
 *  the box that follows it, and one of its uprights in the margin beside them. The top edge of that box is 74 over its
 *  foot, and the last card 112 over that; what the two hide is left empty */
export const small = () => {
  const [high, W, at] = [78, 88, -74];
  const xs = steps(5, 76, 76 - 5 * W);
  const c = bookcase({ xs, shelves: [4, 2, 2, 2, 2], high, seed: 108, odd: { '2,1': 'inkpot', '3,1': 'rolls' }, full: (i, j) => (j === 1 ? [0, 1, 0.95, 0.75, 0.35][i] : 0), line: 1 });
  const frame = [-390, at - 236, 390, 302];
  const veils = [
    { from: [-180, 0], to: [-376, 0], stops: [[0, 1], [0.45, 0.62], [0.8, 0.22], [1, 0]] },
    { from: [0, at - 112], to: [0, at - 234], stops: [[0, 1], [1, 0]] },
    { from: [0, at + 4], to: [0, at + 64], stops: [[0, 1], [1, 0]] },
  ];
  return {
    under: picture(frame, [fill(c.back.join(''))], { veils }),
    gold: picture(frame, [c.paint, crest(xs[5] + 4, xs[1] - 4, -2 * high - 4, 12, 0.9)], { veils, defs: c.defs }),
  };
};
