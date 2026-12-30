/**
 * The glossary. "Drawn from the same well and poured from the same bucket": so al-Raḍī says of a saying of ʿAlī's that has
 * its like among the Prophet's (Nahj al-Balāghah, after Saying 225), as a word is drawn up with its meaning. A well as in
 * the Arab lands: two piers of brick, a beam across them, a wheel for the rope, a mouth of carved marble, and a
 * bucket of leather that comes up full.
 */
import { add, cell, draw, f, flow, go, group, lift, mix, picture, ribbon, ruler, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { cable, hatched, plait } from './bands.mjs';
import { laid, parts } from './palmette.mjs';
import { vessel } from './vessels.mjs';

const BUD = [0, 1, 2, 3, 4, 7].map((i) => parts.crown[i]);

/** The beam from x1 to x0, squared and carved, its middle at y and h thick; its left end is cut in two steps, each a hollow */
function beam(x0, x1, y, h, line) {
  const thin = line * 0.7;
  const [t, b] = [y - h / 2, y + h / 2];
  const end = [...trace([[x0, b], [x0 - h * 0.12, b - h * 0.24], [x0 - h * 0.5, b - h * 0.3]], 1.2), ...trace([[x0 - h * 0.5, b - h * 0.3], [x0 - h * 0.62, b - h * 0.56], [x0 - h * 1.02, b - h * 0.62]], 1.2), [x0 - h * 1.02, t]];
  const body = shapes([[[x1, t], [x1, b], ...end]], { corner: 25 });
  return {
    ground: body,
    paint: [cell(body, 0.16, line), draw(straight([[x0 - h * 1.02, t + h * 0.16], [x1, t + h * 0.16]]) + straight([[x0 - h * 0.2, b - h * 0.14], [x1, b - h * 0.14]]), thin), hatched([[x0 + h * 0.3, y + h * 0.01], [x1, y + h * 0.01]], h * 0.54, { long: h * 0.62, lines: 3, ground: 0.04, rule: thin, thin: thin * 0.8 })],
  };
}

/** The wheel at c, r: a grooved rim on six spokes, in the fork that holds it from the beam above, at y0 */
function wheel([x, y], r, y0, line) {
  const thin = line * 0.72;
  const ring = (k) => shapes([steps(48, 0, 360).map((a) => go([x, y], a, r * k))]);
  const spokes = times(6, (i) => i * 60 + 12).map((a) => straight([go(go([x, y], a, r * 0.2), a - 90, r * 0.09), go(go([x, y], a, r * 0.8), a - 90, r * 0.06), go(go([x, y], a, r * 0.8), a + 90, r * 0.06), go(go([x, y], a, r * 0.2), a + 90, r * 0.09)], true));
  const w = r * 0.27;
  const cheek = shapes([[...trace([[x - w, y0], [x - w * 0.8, mix(y0, y, 0.5)], [x - w * 0.62, y], [x, y + r * 0.44]], 1.5), ...trace([[x, y + r * 0.44], [x + w * 0.62, y], [x + w * 0.8, mix(y0, y, 0.5)], [x + w, y0]], 1.5)]], { corner: 30 });
  return {
    ground: ring(1) + cheek,
    paint: [cell(ring(1), 0.42, line), cell(ring(0.86), 0.24, thin), cell(ring(0.77), 0.03, thin), cell(spokes.join(''), 0.3, thin), cell(ring(0.25), 0.44, thin)],
    fork: [cell(cheek, 0.2, line), draw(flow([trace([[x - w * 0.36, mix(y0, y, 0.1)], [x - w * 0.28, mix(y0, y, 0.6)], [x - w * 0.2, y - r * 0.22]], 2), trace([[x + w * 0.36, mix(y0, y, 0.1)], [x + w * 0.28, mix(y0, y, 0.6)], [x + w * 0.2, y - r * 0.22]], 2)]), thin * 0.85), cell(shapes([steps(20, 0, 360).map((a) => go([x, y], a, r * 0.13))]), 0.62, thin)],
  };
}

/** A bucket of leather, sewn, with two sticks crossed over its mouth for the rope, and full; the knot of the rope at
 *  0, 0; z times its size, which is 70 wide and 94 high */
function bucket(z, line, fine) {
  const thin = line * 0.72;
  const S = (l) => l.map(([x, y]) => [x * z, y * z]);
  const [R, y0, k] = [33, 30, 0.24];
  const rim = (r, from = 0, to = 360, y = y0) => steps(48, from, to).map((a) => { const q = go([0, 0], a, r); return [q[0] * z, (y + q[1] * k + Math.sin(a * 0.0349 * 2 + 0.6) * 0.9) * z]; });
  const left = trace(S([[-R, y0], [-35, 44], [-31, 62], [-25, 78], [-12, 88], [0, 91]]), 2);
  const right = trace(S([[0, 91], [13, 88], [26, 77], [32, 61], [35, 45], [R, y0]]), 2);
  const body = shapes([[...left, ...right.slice(1), ...rim(R, 360, 180).slice(1)]], { corner: 30 });
  const folds = [[-22, 42, -17, 78, 3], [-9, 46, -6, 86, -2], [6, 47, 5, 84, 2], [20, 44, 15, 80, -3]].map(([x, y, x1, y1, b]) => trace(S([[x, y], [mix(x, x1, 0.5) + b, mix(y, y1, 0.5)], [x1, y1]]), 2));
  const seam = trace(S([[-33.6, 38], [-18, 43.6], [0, 45.6], [18, 43.6], [33.6, 38]]), 2);
  const l = ruler(seam);
  const stitches = times(17, (i) => (i + 0.5) / 17).map((s) => straight([l.at(s, 2.6 * z).p, l.at(s + 0.012, -2.6 * z).p]));
  const loops = [205, 335, 25, 155].map((a) => { const p = go([0, 0], a, R * 0.97); return [p[0], y0 + p[1] * k]; });
  const stick = (a, b) => cell(shapes([ribbon(trace(S([a, b]), 4), 4.6 * z)]), 0.44, thin);
  const string = (a) => straight(S([a, [0, 4]]));
  // what runs over, on its way down
  const drops = [[-37, 60, 1], [-38.5, 84, 0.8], [36, 70, 0.9], [-36, 112, 0.7], [37.5, 100, 0.75], [2, 104, 0.9]].map(([x, y, s]) => shapes([[...trace(S([[x, y - 6 * s], [x + 2.5 * s, y], [x, y + 2.8 * s]]), 0.8), ...trace(S([[x, y + 2.8 * s], [x - 2.5 * s, y], [x, y - 6 * s]]), 0.8)]]));
  return {
    ground: body + shapes([rim(R)]),
    paint: [
      draw([string(loops[0]), string(loops[1])].join(''), 1.7 * Math.max(0.7, z), 0.8),
      cell(body, 0.2, line), wash(shapes([[...right.slice(1), ...trace([right.at(-1), ...S([[22, 44], [18, 66], [0, 91]])], 2)]]), 0.14), draw(flow(folds), thin * 0.9), fine ? draw(flow([seam]) + stitches.join(''), thin * 0.9) : draw(flow([seam]), thin),
      cell(shapes([rim(R)]), 0.36, line), cell(shapes([rim(R * 0.87, 0, 360, y0 + 1.6)]), 0.05, thin), draw(flow([rim(R * 0.62, 20, 150, y0 + 1.8), rim(R * 0.5, 200, 330, y0 + 1.6), rim(R * 0.3, 0, 130, y0 + 1.8)]), thin * 0.8),
      stick(loops[0], loops[2]), stick(loops[1], loops[3]), draw([string(loops[2]), string(loops[3])].join(''), 1.7 * Math.max(0.7, z), 0.8),
      cell(shapes([steps(20, 0, 360).map((a) => { const q = go([0, 0], a, 1); return [q[0] * 4.6 * z, (3 + q[1] * 5) * z]; })]), 0.5, thin), draw(flow([S([[-3.8, 0.6], [3.8, 4.6]]), S([[-3.8, 3.8], [2.6, 7.2]])]), thin * 0.8),
      ...(fine ? [[0, 5], [2, 3], [4, 1]] : [[0], [1], [2]]).map((q, i) => lift(`drops-${i}`, cell(q.map((k) => drops[k]).join(''), 0.3, thin * 0.8))),
    ],
  };
}

/** A pier of brick, its middle at x, from y0 down to y1, w broad: its head carries the beam, and bands of patterned brick
 *  run round it */
function pier(x, y0, y1, w, line, bands) {
  const thin = line * 0.72;
  const box = (u, v0, v1) => straight([[x - u, v0], [x + u, v0], [x + u, v1], [x - u, v1]], true);
  const h = w / 2;
  const [top, low] = [y0 + 15, y1 - 17];
  const course = 7.2;
  const n = Math.floor((low - top) / course);
  const joints = times(n, (i) => { const v = low - i * course; const cuts = i % 2 ? [-0.38, 0.3] : [0.02, 0.68]; return straight([[x - h, v], [x + h, v]]) + cuts.map((u) => straight([[x + u * h, v], [x + u * h, v - course]])).join(''); });
  const dark = times(n, (i) => ({ i, k: (i * 5) % 7 })).filter(({ k }) => k < 2).map(({ i, k }) => { const v = low - i * course; const cuts = i % 2 ? [-1, -0.38, 0.3, 1] : [-1, 0.02, 0.68, 1]; const j = k + (i % 2); return straight([[x + cuts[j] * h, v], [x + cuts[j + 1] * h, v], [x + cuts[j + 1] * h, v - course], [x + cuts[j] * h, v - course]], true); });
  return {
    ground: box(h * 1.5, y0, y0 + 5) + box(h, y0, y1) + box(h * 1.42, y1 - 9, y1),
    paint: [
      cell(box(h, top - 4, low + 2), 0.07, line), cell(dark.join(''), 0.2, thin * 0.6), draw(joints.join(''), thin * 0.75, 0.8), wash(box(h, top - 4, low + 2).replace(/^M\S+ (\S+)/, `M${f(x + h * 0.4)} $1`).replace(/L[^L]+z$/, `L${f(x + h * 0.4)} ${f(low + 2)}z`), 0.13),
      bands.map((t) => { const v = mix(top, low, t); return plait([[x - h, v], [x + h, v]], w * 0.36, { long: w * 0.34, ground: 0.03, gold: 0.42, rule: thin, thin: thin * 0.85 }); }),
      cell(box(h * 1.16, y0 + 9, y0 + 14), 0.3, thin), cell(box(h * 1.34, y0 + 4.4, y0 + 9), 0.12, thin), cell(box(h * 1.52, y0, y0 + 4.4), 0.34, thin),
      cell(box(h * 1.16, y1 - 19, y1 - 14), 0.3, thin), cell(box(h * 1.3, y1 - 14, y1 - 9), 0.12, thin), cell(box(h * 1.46, y1 - 9, y1), 0.24, line), draw(straight([[x - h, top - 4], [x - h, low + 2]]) + straight([[x + h, top - 4], [x + h, low + 2]]), line),
    ],
  };
}

/** The mouth of the well, a drum of marble carved with an arcade: its middle at x, its rim at y, r wide and h high */
function mouth(x, y, r, h, k, line) {
  const thin = line * 0.72;
  const n = 9;
  const v = vessel({
    line, k, tone: 0.06,
    knots: [[h, r * 1.04], [h * 0.93, r * 1.05], [h * 0.86, r * 0.99], [h * 0.5, r * 0.98], [h * 0.14, r * 0.99], [h * 0.07, r * 1.05], [0, r * 1.07]],
    dress: ({ v: q, band, ruled, thin: t }) => [
      ruled(h * 0.045, h * 0.07, 0.36), band(plait, h * 0.8, h * 0.13, h * 0.13), ruled(h * 0.885, h * 0.03),
      // pointed arches on slender columns, and in each of them a bud
      times(n, (i) => -90 + (180 * (i + 0.5)) / n).map((d) => {
        const half = 90 / n;
        const at = (u, s) => q.at(d + u * half, -h * s);
        const arch = (m, lift) => [at(-m, 0.12), ...trace([at(-m, 0.44 + lift), at(-m * 0.86, 0.56 + lift), at(-m * 0.5, 0.64 + lift), at(0, 0.7 + lift)], 1.5), ...trace([at(0, 0.7 + lift), at(m * 0.5, 0.64 + lift), at(m * 0.86, 0.56 + lift), at(m, 0.44 + lift)], 1.5).slice(1), at(m, 0.12)];
        const bud = Math.abs(d) < 72 ? laid(BUD, q.lay(d, -h * 0.32, h * 0.0052), { line: t * 0.85, dark: 0.46, edge: 0.05, near: 0.1 }) : '';
        return cell(shapes([arch(0.93, 0)], { corner: 30 }), 0.3, t) + cell(shapes([arch(0.74, -0.035)], { corner: 30 }), 0.03, t * 0.85) + bud;
      }),
    ].flat(3),
  });
  const ring = (q, dy = 0) => steps(60, 0, 360).map((a) => { const p = go([0, 0], a, r * q); return [p[0], -h + dy + p[1] * k]; });
  // the ropes of many years have worn furrows into its edge
  const furrows = [62, 80, 104].map((a) => { const e = (t) => { const p = go([0, 0], a, r * t); return [p[0], -h + p[1] * k]; }; return cell(shapes([ribbon(trace([add(e(1.04), [0, 4]), e(1.02), e(0.8)], 1.5), (s) => 1.2 + 2.6 * Math.sin(Math.PI * Math.min(1, s * 1.08)))]), 0.42, thin * 0.8); });
  const put = `transform='translate(${f(x)} ${f(y + h)})'`;
  return {
    ground: `<path ${put} d='${v.ground}${shapes([ring(1.04)])}'/>`,
    paint: group(put, [v.paint].flat(9).join(''), cell(shapes([ring(1.04)]), 0.05, line), cell(shapes([ring(0.8, 1.5)]), 0.62, line), draw(flow([ring(0.78, 10).slice(33, 58)]), thin, 0.2), furrows.join('')),
  };
}

const rope = (points, w, line) => cable(trace(points, 2.5), w, { long: w * 1.15, ground: 0.28, rule: line * 0.72, thin: line * 0.62 });

/** What moves: the bucket on its rope from `at`, and what runs over from it, z times its size */
const swings = (at, z, sway) => ({ bucket: { sway, at, every: 6.4 }, ...Object.fromEntries([3.1, 3.9, 4.7].map((every, i) => [`drops-${i}`, { fall: [0, 52 * z], every, late: 0.6 + i * 1.1 }])) });

const scene = (frame, ground, parts, veils, moves) => ({
  moves,
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'>${ground.map((g) => (g.startsWith('<') ? g : `<path d='${g}'/>`)).join('')}</svg>`,
  gold: picture(frame, parts, { veils }),
});

/** For a wide window: 0, 0 is where the site's header ends at the window's right edge. The box begins 137 lower and
 *  reaches to x = -176 on a window of 1440 */
export const wide = () => {
  const line = 1;
  const [x, r] = [-140, 27];
  const c = [x, 74];
  const trunk = beam(-352, 14, 29, 18, line);
  const w = wheel(c, r, 34, line);
  const b = bucket(1, line, true);
  const at = [x + r, 206];
  const [far, near] = [pier(-322, 38, 444, 28, line, [0.14, 0.52, 0.9]), pier(-13, 38, 456, 32, line, [0.14, 0.52, 0.9])];
  const m = mouth(-142, 364, 92, 84, 0.2, line);
  return scene([-400, 0, 400, 486], [trunk.ground, w.ground, far.ground, near.ground, m.ground, `<path transform='translate(${at.join(' ')})' d='${b.ground}'/>`], [
    draw(flow([trace([[-396, 446], [-330, 445.5], [-250, 449]], 6), trace([[-60, 458], [-20, 457], [4, 457.6]], 5), trace([[-236, 473], [-150, 476], [-60, 473]], 6), trace([[-196, 481], [-140, 482.6], [-96, 481]], 6)]), 0.8, 0.85),
    far.paint, m.paint, near.paint,
    // the rope: from the pier, where it is made fast, over the wheel, and down to the bucket
    rope([[-308, 214], [-262, 176], [-214, 130], go(c, 208, r + 1.4)], 4.6, line), rope([[-338.5, 207], [-322, 211.6], [-306, 209]], 4.6, line), rope([[-338.5, 214], [-322, 218.6], [-306, 215.6]], 4.6, line),
    w.paint, rope(steps(16, 206, 360).map((a) => go(c, a, r + 1.2)), 4.6, line), lift('bucket', rope([[x + r + 1.2, 74], [x + r, 140], [at[0], at[1] + 3]], 4.6, line)),
    trunk.paint, w.fork,
    lift('bucket', group(`transform='translate(${at.join(' ')})'`, b.paint.flat(9).join(''))),
  ], [{ from: [0, 440], to: [0, 486], stops: [[0, 1], [1, 0.25]] }], swings([x + r + 1.2, 74], 1, 2));
};

/** On a smaller window: the beam from the window's edge, the wheel and the bucket, above the box */
export const middle = () => hoist([-330, 0, 330, 137], { x0: -250, y: 17, h: 12, c: [-84, 47], r: 17, z: 0.62, drop: 72, line: 0.9 });

/** On a phone, beside the title */
export const small = () => hoist([-170, 0, 170, 90], { x0: -140, y: 11, h: 9, c: [-58, 32], r: 12, z: 0.44, drop: 42, line: 0.8 });

function hoist(frame, { x0, y, h, c, r, z, drop, line }) {
  const trunk = beam(x0, 8, y, h, line);
  const w = wheel(c, r, y + h * 0.3, line);
  const b = bucket(z, line, z > 0.5);
  const at = [c[0] + r, drop];
  const t = z * 5.4;
  const tie = x0 + h * 1.6;
  return scene(frame, [trunk.ground, w.ground, `<path transform='translate(${at.map(f).join(' ')})' d='${b.ground}'/>`], [
    rope([[tie, y + h * 0.5], [mix(tie, c[0], 0.3), y + h * 0.5 + r * 1.1], [mix(tie, c[0], 0.64), c[1] + r * 0.62], go(c, 196, r + t * 0.3)], t, line),
    w.paint, rope(steps(16, 194, 360).map((a) => go(c, a, r + t * 0.26)), t, line), lift('bucket', rope([[c[0] + r + t * 0.26, c[1]], [at[0], at[1] + 2]], t, line)),
    trunk.paint, w.fork, [-0.45, 0.45].map((d) => rope([[tie + d * t * 1.6 - 1, y - h * 0.5], [tie + d * t * 1.6 + 1.6, y], [tie + d * t * 1.6 - 1, y + h * 0.56]], t * 0.9, line)),
    lift('bucket', group(`transform='translate(${at.map(f).join(' ')})'`, b.paint.flat(9).join(''))),
  ], [{ from: [x0 + (c[0] - x0) * 0.6, 0], to: [x0 - h, 0], stops: [[0, 1], [1, 0.45]] }], swings([c[0] + r + t * 0.26, c[1]], z * 0.6, 3));
}
