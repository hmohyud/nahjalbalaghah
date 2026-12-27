/**
 * The palmette of Ibn al-Bawwāb's Qurʾān (Baghdad, 391/1000–01; Chester Beatty Is 1431), drawn out by hand
 * from the opening after the colophon (f. 285r), so that these drawings grow the same leaves as the
 * flourishes behind the sections. Its axis is x = 0 and it stands on its long stem, from y = 13 at the
 * crown to y = 483. Only the right half of each part is written down; the left is its mirror.
 */
import { traced, trace, shapes, flow, fill, cell, draw, dist } from './tools.mjs';

/** Runs of points; where one run ends and the next begins the line has a corner */
const RIGHT = {
  top: [[[0, 13], [6, 19], [9.5, 29], [8.5, 41], [3, 52]]],
  inner: [[[3, 51], [1.6, 41], [4.2, 31], [9.5, 24.6], [15.5, 21.6], [21.5, 23], [26, 28.6]], [[26, 28.6], [27, 40], [24, 62], [20.5, 77]], [[20.5, 77], [18.5, 69.5], [14.5, 62.5], [8.6, 57], [3, 51]]],
  outer: [[[20.8, 78], [18.6, 66], [14.6, 56.5], [12.6, 49.5], [13.4, 42.6], [17, 36.6], [22, 32.4], [27.6, 30.8], [33.4, 32.4], [39, 36.8], [43.8, 42], [46.6, 46.4]], [[46.6, 46.4], [44.6, 49.2], [40.8, 48.6], [37.4, 44.8]], [[37.4, 44.8], [36.2, 48], [38.8, 53.4], [40.8, 60.4], [41.4, 69]], [[41.4, 69], [30, 73.4], [20.8, 78]]],
  wing: [
    [[1.6, 104], [4.6, 94.6], [8.8, 88.8], [15, 82.4], [23.4, 76.4], [34, 71.6], [44.4, 69.4], [54.4, 69], [63.4, 71], [72, 74.2], [81.6, 78.8], [92.6, 85.4]],
    [[92.6, 85.4], [94, 78.4], [98.4, 74], [104, 72.8], [110.6, 75.4], [116.4, 80.2], [119.2, 86.4], [118.8, 93.2], [115.2, 99], [109.2, 103], [101.4, 104.8], [94, 103.4], [85.6, 100.8], [77, 98], [68.4, 96.2], [60, 95.8], [51.2, 96.8], [41.4, 99.8], [31.4, 104.8], [21.8, 111.2], [14.4, 118.2], [9.4, 126], [6.8, 134.4], [5.6, 141]],
  ],
  almond: [[[0, 50], [6.4, 56], [13, 62.4], [16.2, 70], [15.2, 78], [10.6, 86], [5.4, 94.6], [2.6, 104], [1.4, 117]]],
};
/** The scrolling half: lobes on the back of one long line, which turns in on itself round a small leaf */
const SCROLL = {
  line: [[4, 299], [15.7, 287.4], [31.4, 269], [51.4, 249.6], [68.4, 235.2], [81.2, 223.6], [89.6, 213], [95.8, 201.4], [99.2, 190.8], [99.8, 180.8], [97.2, 171.6], [91.6, 162], [85.6, 153.8], [78.2, 148], [68.8, 144.6], [59.8, 144.4], [51.2, 147.4], [44.4, 153.6], [40.2, 160.8], [39, 168.6], [40.4, 175.8], [44, 181], [50, 184.6]],
  lobes: [
    // from the tip to the foot, so that each lies over the one before
    [[[42.8, 132], [39.8, 124.4], [40.6, 116], [44.6, 108], [51.2, 102.4], [58.6, 100.2], [66.4, 100.4], [72.6, 102.8], [76, 107], [76.6, 112.8]], [[76.6, 112.8], [71.4, 112.6], [68.4, 108.2]], [[68.4, 108.2], [65.2, 111.6], [68.8, 116], [75, 118], [83, 116.8], [91.2, 116.8], [97.4, 119.8], [101.4, 125.6]], [[101.4, 125.6], [96, 134], [88, 142], [78, 148], [68, 144.6], [57.4, 144.8], [49, 141], [42.8, 132]]],
    [[[91.8, 162], [89.8, 153], [90, 145], [92.6, 137.6], [97, 130.6], [103, 124.4], [110.4, 121], [118, 120.4], [124.6, 121.6], [129.2, 126], [131, 132], [131.4, 139]], [[131.4, 139], [125.6, 137.2], [120.6, 132.2]], [[120.6, 132.2], [120.6, 137.6], [128.4, 143.6], [135, 150.4], [139, 157], [140.8, 164], [139.8, 172], [137, 180.4]], [[137, 180.4], [118, 182], [100, 190.8]], [[100, 190.8], [99.8, 180.8], [97.2, 171.6], [91.8, 162]]],
    [[[99.4, 192], [105.6, 185], [113.4, 180.6], [122, 178.6], [131, 178], [141, 178.8], [150, 181], [160.6, 184.6]], [[160.6, 184.6], [160.8, 178.6], [163.6, 173.2], [168.6, 169.4], [174, 168.8], [179.2, 171.6], [181.8, 177.6], [181.8, 184.6], [178.6, 191], [172.6, 196], [164.4, 200], [154.6, 203], [145.8, 206], [138.8, 209.6], [133.6, 215.2], [129.4, 221.8], [123.8, 228], [117.2, 232.4]], [[117.2, 232.4], [108, 226], [98, 222.6], [88, 222], [82, 223.8]], [[82, 223.8], [89.6, 213], [95.8, 201.4], [99.4, 192]]],
    [[[80.4, 224.8], [88.4, 222], [96, 221.6], [103.4, 223.8], [110.4, 228.4], [116, 233.2], [119.4, 238.4], [120, 244], [118.2, 250], [111, 256.6]], [[111, 256.6], [112.2, 250.6], [111.8, 246], [108.2, 243.2], [104, 244], [101.2, 248], [99.6, 254], [96, 261], [90, 266], [82, 269]], [[82, 269], [74, 262], [62, 257], [47, 256.6]], [[47, 256.6], [51.4, 249.6], [68.4, 235.2], [80.4, 224.8]]],
    [[[45.6, 257.6], [55.6, 255.8], [63.6, 256.8], [71, 259.4], [78, 264.2], [83.6, 269.8], [87.2, 275.4], [88, 281.4], [85.4, 286.8], [79.6, 290.8]], [[79.6, 290.8], [80.8, 284], [79, 279], [74.8, 277.2], [70.2, 278.8], [67, 283.4], [65, 289], [61, 295], [55.6, 299.6], [50.4, 302]], [[50.4, 302], [40, 293.6], [28, 291], [14, 293]], [[14, 293], [15.7, 287.4], [31.4, 269], [45.6, 257.6]]],
    [[[5, 302], [10.8, 295.6], [18, 292], [26, 290.8], [35.8, 292], [44.4, 295.8], [51.4, 301.4], [56, 308], [57.4, 315.4], [55, 322.6], [47.6, 329.8]], [[47.6, 329.8], [48.6, 323.4], [47.4, 319], [44, 317.4], [40, 319.2], [34.6, 324], [27.4, 327.8], [18.6, 329.2], [10.2, 327.2], [5.2, 322.8], [2.8, 316.8], [2.8, 309], [5, 302]]],
  ],
  // the end of the line: it comes down on the inside and curls at its foot
  tail: [
    [[42, 131.6], [36.8, 136], [32.4, 142.6], [28.8, 151], [26.4, 161], [25.8, 171.6], [26.8, 182.6], [29.8, 193.6], [35, 203.8], [41.4, 213], [46.2, 220], [47.4, 226], [44.6, 230.4], [40.2, 228.6], [38.8, 223]],
    [[38.8, 223], [34.6, 223.4], [30.8, 227.6], [29.2, 233.8], [31, 239.8], [36.6, 243.6], [44, 245], [52.6, 243.2], [60, 238.6], [65.8, 231.6], [69, 223.6], [70, 215], [68.6, 206.6], [64.2, 200], [59, 196]],
    [[59, 196], [52, 190], [46, 183], [40.4, 175.8], [39, 168.6], [40.2, 160.8], [44.4, 153.6], [51.2, 147.4], [56, 145]],
    [[56, 145], [48, 140], [42, 131.6]],
  ],
  small: [
    [[[59, 195.6], [65.4, 200], [70.6, 209.6]], [[70.6, 209.6], [79.6, 209.8], [86.6, 205.4], [90.6, 198.4], [90.6, 191.2], [87.4, 186.2], [82.8, 184.4]], [[82.8, 184.4], [85.6, 190], [80.8, 192.4], [77, 188.2], [73, 184.4], [69.4, 185.4]], [[69.4, 185.4], [64, 189], [59, 195.6]]],
    [[[69.4, 186], [72.8, 179], [75, 171], [74.4, 162.4], [70.2, 156], [63, 152.8], [55.8, 153.6], [51, 158], [50.2, 164.2]], [[50.2, 164.2], [55.4, 161.2], [59.4, 164.2], [55.8, 170.8], [50, 176.4], [46.6, 182.8]], [[46.6, 182.8], [52, 190], [59, 195.6]], [[59, 195.6], [64, 189], [69.4, 186]]],
  ],
};
const BUD = {
  // between the two halves, hanging from the rosette
  middle: [[[5.6, 172], [6, 181], [8.6, 191], [12.8, 198.6], [16.6, 204.6]], [[16.6, 204.6], [23.6, 204], [28.8, 207.8], [32.2, 213.6]], [[32.2, 213.6], [26.6, 215.8], [23, 220], [21.4, 227], [21.2, 235], [18.4, 242.6], [11.6, 248], [8, 253], [6.2, 262], [4.8, 275], [3.6, 290]]],
  // at the foot, with the long point below it
  foot: [[[0, 319], [5, 323], [8.8, 328.8], [12, 333]], [[12, 333], [20, 332.6], [26, 335], [30.4, 340], [32.6, 347.4]], [[32.6, 347.4], [27.6, 346], [24, 349], [22.2, 357], [22, 366], [20.4, 374], [15.8, 380.4], [10, 385.4], [6.4, 391.6], [4.2, 401.6], [3.2, 414], [2.2, 434], [1.2, 459], [0, 483]]],
};

const mirror = (points) => points.map(([x, y]) => [-x, y]);
const whole = (half) => [...half, ...mirror(half).reverse()];

/* ------------------------------------------------------------------ the dark of a leaf */

/**
 * A closed shape drawn in by `d` on every side, as rows of points: the painter laid a dark leaf inside each
 * outline and left a light edge round it. Found on a grid, by how far each place is from the outline; so
 * what is too narrow for it simply ends, as it does under the brush.
 */
export function inset(shape, d, grid = 1) {
  const xs = shape.map((p) => p[0]);
  const ys = shape.map((p) => p[1]);
  const [x0, y0] = [Math.min(...xs) - grid, Math.min(...ys) - grid];
  const [nx, ny] = [Math.ceil((Math.max(...xs) - x0) / grid) + 2, Math.ceil((Math.max(...ys) - y0) / grid) + 2];
  const edges = shape.map((p, i) => [p, shape[(i + 1) % shape.length]]);
  const value = ([x, y]) => {
    let [inside, near] = [false, Infinity];
    for (const [[ax, ay], [bx, by]] of edges) {
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      const [dx, dy] = [bx - ax, by - ay];
      const l = dx * dx + dy * dy;
      const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
      near = Math.min(near, (x - ax - t * dx) ** 2 + (y - ay - t * dy) ** 2);
    }
    return (inside ? Math.sqrt(near) : -Math.sqrt(near)) - d;
  };
  const v = Array.from({ length: ny }, (_, j) => Array.from({ length: nx }, (_, i) => value([x0 + i * grid, y0 + j * grid])));
  const next = new Map();
  const key = (p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`;
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      const at = c.map(([a, b]) => v[b][a]);
      const cuts = c.map((p, k) => {
        const q = c[(k + 1) % 4];
        const [a, b] = [at[k], at[(k + 1) % 4]];
        if (a > 0 === b > 0) return null;
        const t = a / (a - b);
        return { in: a > 0, p: [x0 + grid * (p[0] + (q[0] - p[0]) * t), y0 + grid * (p[1] + (q[1] - p[1]) * t)] };
      });
      const [outs, ins] = [cuts.filter((q) => q && q.in), cuts.filter((q) => q && !q.in)];
      outs.forEach((q, k) => next.set(key(q.p), [q.p, ins[k].p]));
    }
  const rings = [];
  while (next.size) {
    const [start] = next.keys();
    const ring = [];
    for (let k = start; next.has(k); ) {
      const [p, q] = next.get(k);
      next.delete(k);
      ring.push(p);
      k = key(q);
    }
    if (ring.length > 8) rings.push(ring);
  }
  // the grid's little steps smoothed out of it
  return rings.map((ring) => {
    let r = ring;
    for (let pass = 0; pass < 3; pass++) r = r.map((p, i) => [0, 1].map((k) => (r[(i + r.length - 1) % r.length][k] + 2 * p[k] + r[(i + 1) % r.length][k]) / 4));
    return [...r, r[0]].filter((p, i, all) => !i || i === all.length - 1 || dist(p, all[i - 1]) > 0.05);
  });
}

/* ------------------------------------------------------------------ parts, ready to be laid somewhere */

const closed = (runs) => traced(runs);
const both = (runs) => [closed(runs), mirror(closed(runs))];
/** Every part of the tree as { edge, flesh, eye }, from the back to the front; `eye`: the line inside a curled tip */
const piece = (edge, margin = 4.6, eye) => ({ edge, flesh: inset(edge, margin), eye });
const EYES = {
  crown: trace([[92.6, 85.4], [95.4, 88.8], [100.4, 90.9], [105.8, 89.6], [108.4, 86], [107, 82.4], [103.2, 82]], 2),
  side: trace([[160.6, 184.6], [164.2, 187.2], [168.8, 186.6], [172, 183], [171.4, 178.9], [167.8, 177.6]], 2),
};

export const parts = {
  crown: [...both(RIGHT.outer), ...both(RIGHT.inner), whole(closed(RIGHT.top)), ...both(RIGHT.wing), whole(closed(RIGHT.almond))].map((e, i) => piece(e, 3.6, i === 5 ? EYES.crown : i === 6 ? mirror(EYES.crown) : undefined)),
  wing: [piece(closed(RIGHT.wing), 4.6, EYES.crown)],
  side: [piece(closed(SCROLL.lobes[2]), 4.6, EYES.side)],
  lobe: [piece(closed(SCROLL.lobes[4]))],
  scroll: [...SCROLL.lobes.slice(0, 2).map(closed), closed(SCROLL.tail), ...SCROLL.lobes.slice(2).map(closed), ...SCROLL.small.map(closed)].map((e, i) => piece(e, i > 6 ? 3.6 : 4.6, i === 3 ? EYES.side : undefined)),
  middle: [piece(whole(closed(BUD.middle)), 4)],
  foot: [piece(whole(closed(BUD.foot)), 4)],
  spine: trace(SCROLL.line, 2),
};
export const flipped = (list) => list.map(({ edge, flesh, eye }) => ({ edge: mirror(edge), flesh: flesh.map(mirror), eye: eye && mirror(eye) }));
/** The whole tree, in the order it is painted */
export const TREE = [...parts.crown, ...parts.middle, ...parts.scroll, ...flipped(parts.scroll), ...parts.foot];

/** Parts laid down by `put`, a function from a point of the tree to one of the picture: every leaf hides what is
 *  behind it, then its pale edge, its dark, and its outline */
export const laid = (list, put, { edge = 0.07, dark = 0.4, line = 1.2, near = 0.16 } = {}) =>
  list
    .map(({ edge: e, flesh, eye }) => {
      const d = shapes([e.map(put)], { near });
      return cell(d, edge, line) + (dark ? fill(shapes(flesh.map((q) => q.map(put)), { near }), dark) : '') + (eye ? draw(flow([eye.map(put)], { near }), line * 0.8) : '');
    })
    .join('');
