/**
 * The index of the Qurʾān and the hadith. "This Qurʾan is a set of written lines enclosed by two covers; it does not speak
 * with a tongue and thus has need of an interpreter", and he calls it "a light whose flame cannot be extinguished" (Nahj
 * al-Balāghah, Orations 123 and 196). It lies open on its folding stand, carved from one plank, beside the page; behind
 * the box a candle burns in a brass candlestick of Mosul's kind.
 */
import { add, between, cell, chance, draw, fill, flow, go, group, lift, mix, picture, ruler, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { cable, hatched, plait } from './bands.mjs';
import { laid, parts } from './palmette.mjs';
import { turned } from './vessel.mjs';
import { vessel } from './vessels.mjs';

const BUD = [0, 1, 2, 3, 4, 7].map((i) => parts.crown[i]);

/**
 * The stand and the open book on it, seen from where its reader sits and a little from above; where its two boards cross
 * is at 0, 14, z times its size, which is 290 wide and 262 high. `fine`: with the carving and the written lines
 */
function stand(z, line, any, fine = true) {
  const thin = line * 0.72;
  /** From a place in front, x and y, and how far back, d from 0 to 1, to the picture */
  const at = (x, y, d = 0) => [x * (1 - 0.1 * d) * z, (y * (1 - 0.08 * d) - 92 * d) * z];
  const [C, U, L] = [[0, 14], [145, -87], [-118, 96]];
  const T = 8.4; // how thick a board is
  const n = [Math.sin(35 * (Math.PI / 180)), Math.cos(35 * (Math.PI / 180))];
  const out = { ground: [], paint: [] };
  for (const q of [-1, 1]) {
    const flip = ([x, y], d = 0) => at(q * x, y, d);
    // the leg that comes down on this side, its upper face; its end is cut into an arch between two feet
    const leg = (s, d) => flip(between([-3, 14], [-118, 96], s).map((v, i) => (i ? v : -v)), d);
    const cut = [...trace([[1, 0], [1.02, 0.1], [0.97, 0.2]], 0.02), ...trace([[0.97, 0.2], [0.87, 0.25], [0.8, 0.36], [0.72, 0.5]], 0.02), ...trace([[0.72, 0.5], [0.8, 0.64], [0.87, 0.75], [0.97, 0.8]], 0.02), ...trace([[0.97, 0.8], [1.02, 0.9], [1, 1]], 0.02)];
    const face = straight([leg(0, 0), ...cut.map(([s, d]) => leg(s, d)), leg(0, 1)], true);
    out.ground.push(face);
    out.paint.push(cell(face, 0.2, line));
    if (fine) {
      const inner = [...steps(1).map((t) => [0.1, mix(0.92, 0.08, t)]), ...cut.map(([s, d]) => [Math.min(0.93, s) - 0.075 * (Math.abs(d - 0.5) < 0.31 ? 1 : 0.2), mix(0.08, 0.92, d)])];
      out.paint.push(draw(straight(inner.map(([s, d]) => leg(s, d)), true), thin));
      // a tree of palmettes, from the point of the arch up to the joint
      out.paint.push(laid(BUD, ([x, y]) => leg(0.62 - (y - 14) * 0.0048, 0.5 + x * 0.0078), { line: thin * 0.9, dark: 0.5, edge: 0.06, near: 0.1 }));
      for (const v of [0.19, 0.81]) out.paint.push(laid(BUD, ([x, y]) => leg(0.86 - (y - 14) * 0.0031, v + x * 0.0042), { line: thin * 0.8, dark: 0.46, edge: 0.06, near: 0.1 }));
    }
  }
  // the upper ends of the boards, that stand out beyond the book, each drawn out to a point in the middle
  for (const q of [-1, 1]) {
    const up = (s, d, v = 0) => { const [x, y] = between([0, 14], U, s); return at(q * (x - v * n[0]), y - v * n[1], d); };
    const lip = [...trace([[0.95, 0], [1, 0.03], [0.985, 0.17], [1.0, 0.33], [1.07, 0.5]], 0.02), ...trace([[1.07, 0.5], [1.0, 0.67], [0.985, 0.83], [1, 0.97], [0.95, 1]], 0.02)];
    const face = straight([up(0.7, 0), ...lip.map(([s, d]) => up(s, d)), up(0.7, 1)], true);
    out.ground.push(face);
    out.paint.push(cell(face, 0.24, line), draw(straight(lip.filter(([, d]) => d > 0.05 && d < 0.95).map(([s, d]) => up(s - 0.022, d))), thin));
  }
  // the boards from the front, one passing through the other
  for (const q of [1, -1]) {
    const [u, l] = [[U[0] * q, U[1]], [L[0] * q, L[1]]];
    const o = [q * n[0] * T, n[1] * T];
    const shape = shapes([[...trace([at(l[0], l[1]), at(...between(l, u, 0.25)), at(...between(l, u, 0.7)), at(...u)], 4), ...trace([at(...u), at(u[0] + q * 2.4, u[1] + 5), at(u[0] + o[0] * 0.8, u[1] + o[1] * 0.96)], 1.5), ...trace([at(u[0] + o[0], u[1] + o[1]), at(...add(between(l, u, 0.7), o)), at(...add(between(l, u, 0.25), o)), at(l[0] + o[0] * 1.1, l[1] + o[1] * 0.9)], 4), ...trace([at(l[0] + o[0] * 1.1, l[1] + o[1] * 0.9), at(l[0] - q * 3, l[1] + 10), at(l[0] - q * 6, l[1] + 5), at(l[0], l[1])], 1.5)]], { corner: 30 });
    out.ground.push(shape);
    out.paint.push(cell(shape, 0.42, line));
    if (fine) { const way = [at(...add(between(l, u, 0.06), o, 0.5)), at(...add(between(l, u, 0.94), o, 0.5))]; out.paint.push(draw(straight(way), thin * 0.9)); }
  }
  // the joint: the fingers of one board between those of the other
  const j = [at(-9, 8), at(0, 1), at(9, 8), at(10, 17), at(0, 25), at(-10, 17)];
  out.paint.push(cell(shapes([j], { corner: 20 }), 0.5, thin));

  // the book. A page rises from the fold and lies over to its edge
  const top = trace([[0, 1], [7, -14], [24, -31], [60, -50], [98, -70], [127, -90]], 2);
  const [R, thick] = [ruler(top), 12];
  const page = (q, u, v) => { const [x, y] = R.at(u).p; return at(q * x, y, v); };
  for (const q of [-1, 1]) {
    const edge = steps(30).map((u) => R.at(u).p);
    const low = steps(12).map((t) => between([0, 9], [132, -80], t));
    const cover = straight([...low.map(([x, y]) => at(q * x, y + 3.6)), at(q * 135, -82), at(q * 135, -94, 1), at(q * 127, -92, 1), at(q * 127, -90)], true);
    const block = straight([...edge.map(([x, y]) => at(q * x, y)), ...low.slice().reverse().map(([x, y]) => at(q * x * 0.965, y))], true);
    const leaf = straight([...steps(30).map((u) => page(q, u, 0)), ...steps(30, 1, 0).map((u) => page(q, u, 1))], true);
    out.ground.push(cover, block, leaf);
    out.paint.push(cell(cover, 0.56, line), cell(block, 0.05, line));
    out.paint.push(draw(flow((fine ? [0.2, 0.36, 0.52, 0.68, 0.84] : [0.35, 0.68]).map((t) => steps(20, 0.04, 1).map((u) => { const e = R.at(u).p; const l = between([0, 9], [132 * 0.965, -80], u); return at(q * mix(e[0], l[0], t), mix(e[1], l[1], t)); }))), thin * 0.7));
    out.paint.push(cell(leaf, 0.02, line));
    const box = (u0, u1, v0, v1) => straight([...steps(14, u0, u1).map((u) => page(q, u, v0)), ...steps(14, u1, u0).map((u) => page(q, u, v1))], true);
    // shade in the fold
    out.paint.push(wash(box(0, 0.12, 0, 1), 0.12), wash(box(0, 0.055, 0, 1), 0.14));
    out.paint.push(draw(box(0.2, 0.9, 0.12, 0.88) + (fine ? box(0.216, 0.886, 0.145, 0.855) : ''), thin * 0.85));
    const rows = fine ? 8 : 4;
    const head = fine && q < 0 ? 2 : 0;
    if (head) {
      // on the left page a chapter begins, under a band of interlace; a palmette stands out of it into the margin
      out.paint.push(cell(box(0.23, 0.872, 0.67, 0.825), 0.3, thin));
      out.paint.push(plait(steps(20, 0.872, 0.23).map((u) => page(q, u, 0.7475)), 10.4 * z, { long: 10 * z, ground: 0.02, gold: 0.46, rule: thin * 0.8, thin: thin * 0.8 }));
      out.paint.push(laid(BUD, ([x, y]) => page(q, 0.902 + (y - 14) * 0.00082, 0.7475 + x * 0.0024), { line: thin * 0.75, dark: 0.5, edge: 0.1, near: 0.1 }));
    } else if (fine) out.paint.push(laid(BUD, ([x, y]) => page(q, 0.902 + (y - 14) * 0.00082, 0.36 + x * 0.0024), { line: thin * 0.75, dark: 0.5, edge: 0.1, near: 0.1 }));
    const written = [];
    for (let i = 0; i < rows - head; i++) {
      const v = mix(0.21, 0.79, (i + 0.5) / rows);
      for (let u = 0.245; u < 0.85; ) { const l = Math.min(0.858 - u, 0.045 + 0.11 * any()); if (l > 0.02) written.push(steps(5, u, u + l).map((t) => page(q, t, v))); u += l + 0.022; }
    }
    out.paint.push(draw(flow(written), (fine ? 1.9 : 1.6) * Math.max(0.55, z), 0.62));
  }
  // the marker of the page, over the foot of the fold
  const cord = trace([at(0, 1, 0.7), at(1.4, 1, 0.3), at(0, 2), at(-4, 18), at(3, 34), at(0, 50)], 1.5);
  if (fine) out.paint.push(draw(flow([cord]), 2.6 * z), draw(flow([cord]), 1.1 * z, 0.34), cell(shapes([[...trace([at(-2, 49), at(-5.4, 60), at(-5, 70)], 1.5), ...trace([at(5, 70), at(5.4, 60), at(2, 49)], 1.5)]]), 0.3, thin), draw([-2.6, 0, 2.6].map((x) => straight([at(x * 0.5, 53), at(x, 69)])).join(''), thin * 0.8));
  return { ground: out.ground.join(''), paint: out.paint };
}

/**
 * A candle in its brass candlestick, the middle of its foot at 0, 0; z times its size, which is 292 high to the tip of the
 * flame. Its base is the drum with drawn-in sides of the brasses of Mosul
 */
function candle(z, line, fine = true) {
  const thin = line * 0.72;
  const K = (list) => list.map((q) => q.map((v) => v * z));
  const v = vessel({
    line, k: 0.16, tone: 0.1,
    knots: K([[178, 19], [174, 15.4], [164, 13], [154, 13.4], [148, 17], [143, 11], [120, 10], [104, 12], [97, 22], [92, 48], [84, 53], [70, 47], [44, 50], [18, 60], [6, 66], [0, 68]]),
    dress: ({ v: b, band, ruled, petals, sprig, thin: t }) => fine ? [
      ruled(8 * z, 5 * z, 0.44), band(plait, 21 * z, 14 * z, 13 * z), ruled(33 * z, 3 * z), [-58, -20, 20, 58].map((d) => sprig(d, 50 * z, 0.21 * z)).join(''), ruled(66 * z, 3 * z), band(hatched, 74 * z, 9 * z, 10 * z), ruled(83 * z, 4 * z, 0.44),
      petals(13, 104 * z, 122 * z, 0.32, 0.06), ruled(125 * z, 3 * z), band(cable, 133 * z, 8 * z, 6 * z), ruled(141 * z, 3 * z), petals(9, 154 * z, 170 * z, 0.34, 0.06),
    ] : [ruled(8 * z, 6 * z, 0.44), band(hatched, 34 * z, 24 * z, 16 * z), ruled(74 * z, 6 * z, 0.44), ruled(120 * z, 8 * z, 0.3)],
  });
  const wax = turned([[-250 * z, 7.6 * z], [-236 * z, 8 * z], [-206 * z, 8.4 * z], [-176 * z, 8.6 * z]], 0.2);
  const drip = shapes([[...trace([[2.6, -249], [6.8, -246], [7.6, -232], [5.4, -222]].map(([x, y]) => [x * z, y * z]), 1), ...trace([[5.4, -222], [3.4, -231], [3, -241], [2.6, -249]].map(([x, y]) => [x * z, y * z]), 1)]]);
  const flame = (k, y) => { const side = (q) => trace([[0, 0], [q * 6.4, -7], [q * 6.8, -15], [q * 3, -27], [q * 0.4 + 0.8, -40]].map(([x, h]) => [x * k * z, (y + h * k) * z]), 1); return shapes([[...side(-1), ...side(1).reverse()]]); };
  return {
    ground: v.ground + shapes([wax.outline()]) + flame(1, -253),
    paint: [v.paint, cell(shapes([wax.outline()]), 0.03, line), wash(shapes([[...wax.side(1), ...wax.side(0.35).reverse()]]), 0.12), cell(shapes([wax.ring(-250 * z, 0, 360, 30)]), 0.1, thin), cell(drip, 0.06, thin * 0.9), draw(straight([[0, -250 * z], [0.4 * z, -257 * z]]), 1.5 * z ** 0.5), lift('flame', cell(flame(1, -253), 0.3, thin), fill(flame(0.56, -254), 0.8))],
  };
}

/** The light round a flame at c: fine rays, a long one and two short by turns, from r0 out to r1 */
const light = ([x, y], r0, r1, n, w) => draw(times(n, (i) => straight([go([x, y], (i * 360) / n - 90, r0), go([x, y], (i * 360) / n - 90, mix(r0, r1, [1, 0.42, 0.62, 0.42][i % 4]))])).join(''), w, 0.6);

const scene = (frame, things, [x, y, ...glow], z) => ({
  // the flame stands on its wick, 253 above the candlestick's foot
  moves: { light: { breathe: 0.45, every: 5.2 }, flame: { flicker: 0.08, at: [things[0][1][0], things[0][1][1] - 253 * z], every: 4.4 } },
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'>${things.map(([q, [x, y]]) => `<path transform='translate(${x} ${y})' d='${q.ground}'/>`).join('')}</svg>`,
  gold: picture(frame, [lift('light', light([x, y], ...glow)), things.map(([q, [x, y]]) => group(`transform='translate(${x} ${y})'`, q.paint.flat(9).join('')))]),
});

/** For a wide window: 0, 0 is where the site's header ends at the window's right edge. The box begins 137 lower and
 *  reaches to x = -176 on a window of 1440 */
export const wide = () => scene([-470, 0, 470, 330], [[candle(0.98, 1), [-318, 300]], [stand(1, 1.05, chance(4)), [-108, 204]]], [-318, 33, 25, 74, 64, 0.8], 0.98);

/** On a smaller window both stand above the box, whole */
export const middle = () => scene([-280, 0, 280, 137], [[candle(0.43, 0.85, false), [-196, 135]], [stand(0.49, 0.85, chance(4), false), [-78, 87]]], [-196, 19, 12, 32, 40, 0.65], 0.43);

/** For a phone or a tablet: at the page's foot, on the edge of what follows it */
export const small = () => scene([-220, -48, 220, 50], [[candle(0.15, 0.6, false), [-128, 0]], [stand(0.18, 0.62, chance(4), false), [-50, -17.6]]], [-128, -40, 5, 13, 28, 0.5], 0.15);
