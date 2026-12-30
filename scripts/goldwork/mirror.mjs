/**
 * The page on an edition and its translation. "Thought is a polished mirror" (Nahj al-Balāghah, Saying 348). A mirror of
 * polished bronze, held out by its handle from the window's edge, and a Damascus rose that is seen in it a second time.
 */
import { add, arc, beside, cell, chance, draw, extra, f, fill, flow, go, group, mix, picture, ribbon, ruler, shapes, steps, straight, times, trace, wash, way } from './tools.mjs';
import { cable, plait, plain } from './bands.mjs';
import { leaf } from './bough.mjs';

/** A rose half open, on its hip at `p`, that looks towards `deg`; z times its size, which is 58 high */
function rose(p, deg, z, line) {
  const put = ([x, y]) => add(p, go([0, 0], Math.atan2(y, x) * (180 / Math.PI) + deg + 90, Math.hypot(x, y) * z));
  const curve = (...runs) => shapes([runs.flatMap((r) => trace(r, 1.5)).map(put)], { corner: 34 });
  const lines = (list) => draw(flow(list.map((l) => trace(l, 1.5).map(put))), line * 0.6, 0.85);
  const petal = (d, v, roll, folds) => ({ d, paint: cell(d, v, line * 0.88) + lines(folds) + (roll ? cell(roll, 0.4, line * 0.6) : '') });
  const petals = [
    petal(curve([[-13, -24], [-19, -42], [-11, -55], [1, -53]], [[1, -53], [11, -57], [20, -44], [13, -24]]), 0.2, null, [[[-10, -50], [-12, -42]], [[1, -53], [2, -46]], [[12, -50], [14, -42]]]),
    petal(curve([[-4, -12], [-27, -17], [-36, -33], [-29, -47]], [[-29, -47], [-17, -49], [-10, -40], [-5, -26]]), 0.15, curve([[-29, -47], [-17, -49], [-10, -40]], [[-10, -40], [-18, -44.5], [-29, -47]]), [[[-31, -38], [-26, -27], [-18, -20]], [[-24, -40], [-20, -31]]]),
    petal(curve([[4, -12], [26, -17], [35, -31], [29, -45]], [[29, -45], [18, -48], [10, -40], [5, -26]]), 0.24, curve([[29, -45], [18, -48], [10, -40]], [[10, -40], [18.5, -43.5], [29, -45]]), [[[31, -35], [26, -26], [19, -19]], [[25, -38], [21, -30]]]),
    petal(curve([[-13, -20], [-15, -37], [-7, -46], [2, -46], [12, -40], [14, -20]]), 0.42, null, [[[-10, -34], [-8, -41], [0, -43], [7, -39], [7, -34]], [[-5, -32], [-4, -37], [1, -38.5], [3, -35], [0, -32.5]]]),
    petal(curve([[2, -8], [-16, -10], [-26, -21], [-25, -34]], [[-25, -34], [-15, -37], [-3, -31], [8, -19], [2, -8]]), 0.12, curve([[-25, -34], [-15, -37], [-3, -31], [5, -23]], [[5, -23], [-5, -28.5], [-14, -32.5], [-25, -34]]), [[[-21, -28], [-14, -18], [-5, -11]], [[-13, -28], [-7, -19], [-1, -12]]]),
    petal(curve([[-3, -8], [14, -9], [26, -19], [26, -32]], [[26, -32], [17, -37], [4, -32], [-7, -21], [-3, -8]]), 0.05, curve([[26, -32], [17, -37], [4, -32], [-4, -24.5]], [[-4, -24.5], [6, -29], [15, -32.5], [26, -32]]), [[[22, -26], [15, -16], [6, -10]], [[14, -27], [9, -18], [3, -11]], [[5, -25], [3, -18], [0, -12]]]),
  ];
  const hip = curve([[0, 1.4], [-5.6, -1.8], [-5.9, -7.6], [0, -10.4], [5.9, -7.6], [5.6, -1.8], [0, 1.4]]);
  const sepals = [[-1, -13, -8, -24, 0], [1, 13, -6, 22, 4], [-1, -5, -1, -12, 9]].map(([q, x1, y1, x2, y2]) => curve([[q * 4, -8.8], [x1, y1 - 3.6], [x2, y2]], [[x2, y2], [x1 * 0.9, y1 + 1.8], [q * 1.4, -5]]));
  return { ground: [...petals.map((q) => q.d), hip, ...sepals].join(''), paint: petals.map((q) => q.paint).join('') + cell(sepals.join(''), 0.44, line * 0.7) + cell(hip, 0.32, line * 0.85) };
}

/** The spray: its stem along `line`, a rose at the end, leaves of five, thorns; z times the size of the rose */
function sprig(stem, z, leaves, any, line) {
  const { at, total } = ruler(stem);
  const w = (s) => mix(5.6, 3, s) * z;
  const d = shapes([ribbon(stem, w)]);
  const tip = at(1);
  const flower = rose(tip.p, tip.deg, z, line);
  const thorns = times(9, (i) => { const [s, q] = [0.07 + i * 0.1 + 0.03 * any(), i % 2 ? 1 : -1]; const { p, deg } = at(s, (q * w(s)) / 2 - q * 0.4); const u = (4.2 * z) / total; const [a, b] = [at(s - u, (q * w(s)) / 2 - q * 0.4).p, at(s + u, (q * w(s)) / 2 - q * 0.4).p]; return straight([a, add(go(p, deg + q * 90, 5.4 * z), go([0, 0], deg, -2.6 * z)), b], true); });
  const green = leaves.map(([s, q, turn, long, bend]) => {
    const { p, deg } = at(s);
    const mid = way(p, deg + q * turn, [[0, bend * q], [long * 0.9, bend * q]], 2);
    const m = ruler(mid);
    const one = (t, side, k) => { const o = m.at(t); return leaf(o.p, o.deg + side * mix(56, 46, t), long * k, side * 0.07, line, { fat: 0.24, light: 0.05 + 0.08 * any(), dark: 0.26 + 0.14 * any() }); };
    const list = [...[[0.4, 0.5], [0.76, 0.56]].flatMap(([t, k]) => [-1, 1].map((side) => one(t, side, k))), one(1, 0, 0.66)];
    return { ground: list.map((l) => l.ground).join('') + shapes([ribbon(mid, 1.8 * z)]), paint: draw(flow([mid]), line * 1.5) + list.map((l) => l.paint).join('') };
  });
  return { ground: d + thorns.join('') + flower.ground + green.map((g) => g.ground).join(''), paint: green.map((g) => g.paint).join('') + cell(thorns.join(''), 0.3, line * 0.7) + cell(d, 0.26, line) + draw(flow([beside(stem, (s) => -w(s) * 0.16)]), line * 0.55, 0.8) + flower.paint };
}

/** The mirror, R wide, at `c`, its handle in the direction `hold`; `look`: on which side of it the rose stands, z times its
 *  size, on a stem that comes from `knots` */
function scene(frame, { c, R, hold, look, z, knots, leaves, seed, line, fine = true }, veils) {
  const any = chance(seed);
  const thin = line * 0.72;
  const u = go([0, 0], look, 1);
  const ring = (r, n = 120) => steps(n, 0, 360).map((a) => go(c, a, r));
  const disc = (r) => shapes([ring(r).slice(0, -1)]);
  const [face, band] = [R * 0.78, R * 0.885];
  // its edge, in twenty lobes, one of them in the line of the handle
  const lobes = fine ? 20 : 16;
  const rim = shapes([times(lobes, (i) => steps(8, 0, 1).slice(0, -1).map((t) => go(c, hold + (360 / lobes) * (i + t - 0.5), R * (0.964 + 0.066 * Math.sin(Math.PI * t) ** 0.72)))).flat()], { corner: 30 });
  // and at its head, away from the handle, a leaf of the kind that ends an arabesque
  const e = R / 100;
  const tip = (r, o) => go(go(c, hold + 180, R + (r - 100) * e), hold + 270, o * e);
  const half = (q) => trace([[98, 0], [103, 11], [113, 13], [119, 7]].map(([r, o]) => tip(r, o * q)), 1.5).concat(trace([[119, 7], [126, 7.5], [137, 0]].map(([r, o]) => tip(r, o * q)), 1.5));
  const crest = shapes([[...half(1), ...half(-1).reverse()]], { corner: 30 });
  const vein = flow([[tip(104, 0), tip(130, 0)], trace([tip(105, 0), tip(109, 5), tip(115, 6)], 1), trace([tip(105, 0), tip(109, -5), tip(115, -6)], 1)]);
  // the handle, to the window's edge and past it
  const out = (r, o = 0) => go(go(c, hold, R + (r - 100) * e), hold + 90, o * e);
  const shape = [[95, 27], [103, 20], [112, 10.6], [124, 8], [160, 9.4], [220, 11]];
  const side = (q, k = 1) => trace(shape.map(([r, o]) => out(r, q * o * k)), 2);
  const handle = shapes([[...side(-1), ...side(1).reverse()]]);
  // the rose looks at the mirror along -u
  const hip = add(c, u, R * 1.13 + 56 * z);
  const spray = sprig(trace([...knots, hip], 3), z, leaves, any, line);
  // what is seen in it: the same, on the other side of a line across the rim
  const k = (c[0] * u[0] + c[1] * u[1] + R * 0.95) * 2;
  const turned = `transform='matrix(${[1 - 2 * u[0] ** 2, -2 * u[0] * u[1], -2 * u[0] * u[1], 1 - 2 * u[1] ** 2, k * u[0], k * u[1]].map((v) => +v.toFixed(4)).join(' ')})'`;
  const gleam = (r, a, b) => arc(c, r, a, b, 2);
  return {
    moves: { gleam: { flow: [face * 4.2, face * 2], every: 9, deep: 0.62 } },
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${rim}${fine ? crest : ''}${handle}${spray.ground}'/></svg>`,
    gold: picture(frame, [
      cell(handle, 0.2, line), draw(flow([side(-1, 0.6), side(1, 0.6)].map((l) => l.slice(8))), thin * 0.8), (fine ? [117, 123, 166] : [118, 166]).map((r) => plain([out(r, -11.6), out(r, 11.6)], (fine ? 4 : 7) * e, { gold: 0.46, rule: thin })).join(''),
      fine ? cell(crest, 0.24, line) + draw(vein, thin * 0.85) : '', cell(rim, 0.4, line), cell(disc(R * 0.936), 0.1, thin), fine ? plait(ring(band, 180), R * 0.11, { long: R * 0.108, ground: 0.03, gold: 0.3, rule: thin, thin: thin * 0.85 }) : '', cell(disc(face * 1.056), 0.46, thin), cell(disc(face), 0.3, line),
      `<clipPath id='face'><path d='${disc(face - 0.6)}'/></clipPath>`,
      // the light on it, and what is seen in it
      group("clip-path='url(#face)'", [[0.3, 0.1], [0.62, 0.08], [0.95, 0.07]].map(([o, a]) => wash(shapes([[...gleam(face * 1.05, 130, 310), ...gleam(face * 1.05, 310, 130).map((p) => add(p, go([0, 0], 40, face * o)))]]), a)).join(''), group(`opacity='0.8'`, group(turned, spray.paint)), draw(flow([gleam(face * 0.9, 192, 258), ...(fine ? [gleam(face * 0.83, 204, 240), gleam(face * 0.9, 264, 272)] : []), gleam(face * 0.9, 16, 62), gleam(face * 0.83, 28, 50)]), thin, 0.95)),
      extra('gleam', fill(disc(face * 0.99))),
      spray.paint,
    ], { veils }),
  };
}

/** For a wide window; 0, 0 is the section's foot at the window's right edge */
export const wide = () => scene([-290, -520, 290, 522], {
  c: [-146, -404], R: 100, hold: 34, look: 112, z: 0.98, seed: 348, line: 1.05,
  knots: [[-34, 8], [-52, -58], [-112, -116], [-186, -150], [-222, -196]],
  leaves: [[0.2, -1, 58, 74, 40], [0.38, 1, 52, 66, 40], [0.6, -1, 50, 62, 40], [0.8, -1, 46, 40, 30]],
}, [{ from: [0, -40], to: [0, 2], stops: [[0, 1], [1, 0.55]] }]);

/** On a phone: under the page's last words */
export const small = () => scene([-216, -48, 216, 50], {
  c: [-43, -24], R: 20.4, hold: 9, look: 186, z: 0.37, seed: 2, line: 0.52, fine: false,
  knots: [[-212, 4], [-174, -5], [-134, -7], [-106, -19]],
  leaves: [[0.17, -1, 40, 25, 30], [0.42, -1, 36, 21, 30], [0.66, -1, 44, 19, 30]],
}, [{ from: [-104, 0], to: [-212, 0], stops: [[0, 1], [1, 0.4]] }]);
