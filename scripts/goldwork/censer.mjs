/**
 * Where the texts are read. "His words were anointed with divine knowledge and perfumed by prophetic discourse": so al-Raḍī
 * on ʿAlī's speech, in his introduction to the Nahj al-Balāghah (0.3). An incense burner of inlaid brass as they were made
 * in Syria and Egypt: a drum on three feet, a handle to carry it through the room by, and a pierced dome that lets the
 * smoke out. It stands on a six-sided table, and what rises from it goes out over the page.
 */
import { add, cell, draw, ease, f, fill, flow, go, group, lift, mix, picture, ribbon, ruler, shapes, steps, straight, through, times, trace, wash, way } from './tools.mjs';
import { cable, hatched, plain, plait, star } from './bands.mjs';
import { laid, parts } from './palmette.mjs';
import { turned } from './vessel.mjs';
import { vessel } from './vessels.mjs';

const BUD = [0, 1, 2, 3, 4, 7].map((i) => parts.crown[i]);

/** The burner, the middle of the ground it stands on at 0, 0; z times its size, which is 102 wide without its handle and
 *  168 high. `hand`: how long its handle is, to the right */
function burner(z, line, { fine = true, hand = 92 } = {}) {
  const thin = line * 0.72;
  const S = (l) => l.map(([x, y]) => [x * z, y * z]);
  const K = (list) => list.map((q) => q.map((v) => v * z));
  // the handle, turned: its way from the drum outwards, a little upwards
  const raised = (x, y) => add([46 * z, -60 * z], go([0, 0], -5 + (Math.atan2(y, x) * 180) / Math.PI, Math.hypot(x, y) * z));
  const rod = (knots, v, w = thin) => { const r = through(knots); const xs = steps(Math.max(6, Math.round((knots.at(-1)[0] - knots[0][0]) / 2)), knots[0][0], knots.at(-1)[0]); return { d: shapes([[...xs.map((x) => raised(x, -r(x))), ...xs.slice().reverse().map((x) => raised(x, r(x)))]]), v, w }; };
  const h = hand;
  const rods = [
    rod([[2, 5.4], [h * 0.28, 4.2], [h * 0.5, 3.4]], 0.14, line), rod([[h * 0.5, 3.4], [h * 0.72, 4.4], [h * 0.9, 3.6]], 0.14, line),
    rod([[0, 8.4], [4, 8.6], [8, 6.4]], 0.42), rod([[h * 0.47, 4], [h * 0.5, 6.2], [h * 0.53, 4]], 0.42), rod([[h * 0.88, 3.4], [h * 0.93, 6.6], [h, 5.4], [h * 1.03, 1.6]], 0.42),
  ];
  // a foot: a leaf laid on the drum, drawn in below it, and a hoof
  const foot = (x, y, q, s = 1) => shapes([[...trace(S([[-8.6, 3], [-9, 10], [-5, 20], [-3.6, 28], [-6, 35], [-9, 40.4]].map(([a, b]) => [x + a * q * s, y + b * s])), 1), ...trace(S([[-9, 40.4], [1, 42.6], [11.4, 40.4]].map(([a, b]) => [x + a * q * s, y + b * s])), 1), ...trace(S([[11.4, 40.4], [8.4, 33], [5.2, 26], [6, 18], [9.4, 9], [8.6, 3]].map(([a, b]) => [x + a * q * s, y + b * s])), 1), ...trace(S([[8.6, 3], [5, -2], [0, -7]].map(([a, b]) => [x + a * q * s, y + b * s])), 1), ...trace(S([[0, -7], [-5, -2], [-8.6, 3]].map(([a, b]) => [x + a * q * s, y + b * s])), 1)]], { corner: 30 });
  const front = [foot(-38, -36, 1), foot(38, -36, -1)];
  const back = foot(3, -44, 1, 0.86);
  const drum = vessel({
    line, k: 0.16, tone: 0.08,
    knots: K([[84, 51], [81, 50], [56, 49.2], [32, 50], [27, 51.6], [23, 47], [20, 40]]),
    behind: () => [{ d: back, paint: cell(back, 0.4, thin) }, ...rods.map(({ d, v, w }) => ({ d, paint: cell(d, v, w) }))],
    dress: ({ v, band, ruled, sprig, thin: t }) => {
      const at = (deg, y) => ([a, b]) => v.lay(deg, y * z, z)([a, b]);
      const round = (r, deg = 0) => shapes([steps(40, 0, 360).map((a) => at(deg, -55)(go([0, 0], a, r)))]);
      return fine ? [
        ruled(28.6 * z, 3 * z, 0.5), band(cable, 34 * z, 6 * z, 6 * z), ruled(39 * z, 2.4 * z), ruled(71.4 * z, 2.4 * z), band(plait, 76.6 * z, 7 * z, 7.6 * z), ruled(81.6 * z, 3 * z, 0.5),
        [-76, -40, 40, 76].map((d) => sprig(d, 55 * z, 0.205 * z)).join(''),
        cell(round(14.6), 0.42, t), cell(round(12.4), 0.04, t * 0.8), cell(star(10.6 * z, ([a, b]) => at(0, -55)([a / z, b / z])), 0.3, t * 0.9), cell(star(5.4 * z, ([a, b]) => at(0, -55)([a / z, b / z])), 0.03, t * 0.8),
      ] : [ruled(30 * z, 5 * z, 0.5), ruled(40 * z, 3 * z), [-52, 0, 52].map((d) => sprig(d, 55 * z, 0.235 * z)).join(''), ruled(71 * z, 3 * z), ruled(80 * z, 6 * z, 0.5)];
    },
  });
  // the lid
  const part = (knots) => turned(knots.map(([y, r]) => [-y * z, r * z]), 0.16);
  const dome = part([[137, 6.6], [134, 13], [128, 23], [119, 33.4], [108, 42], [97, 48], [88, 51], [84, 52]]);
  const all = (q) => shapes([q.outline()]);
  /** An opening of the lid, `half` degrees to either side of `deg`, from the height h0 to its point at h1 */
  const hole = (deg, half, h0, h1) => { const p = (u, t) => dome.at(deg + u * half, -mix(h0, h1, t) * z); return shapes([[...trace([p(0, 0), p(-0.7, 0.1), p(-1, 0.34), p(-0.78, 0.62), p(0, 1)], 1), ...trace([p(0, 1), p(0.78, 0.62), p(1, 0.34), p(0.7, 0.1), p(0, 0)], 1)]], { corner: 30 }); };
  const n = fine ? 9 : 7;
  const rows = times(n, (i) => -90 + (180 * (i + 0.5)) / n);
  const small = times(n - 1, (i) => -90 + (180 * (i + 1)) / n);
  const holes = [rows.map((d) => hole(d, 73 / n, 93, 116)).join(''), fine ? small.map((d) => hole(d, 27 / n, 104, 113)).join('') + small.map((d) => hole(d, 25 / n, 91.6, 98)).join('') : '', small.map((d) => hole(d, 60 / n, 120, 130)).join('')];
  const buds = fine ? rows.map((d) => cell(hole(d, 36 / n, 95.6, 109), 0.06, thin * 0.8)).join('') : '';
  const stack = [part([[141, 6], [139, 9.4], [136.6, 7]]), part([[155, 2.6], [149, 7], [144, 7.2], [141, 4]]), part([[158, 2.6], [156.6, 4.6], [155, 3]])];
  const point = shapes([[...trace(S([[-2.4, -158], [-3, -162], [0, -171]]), 1), ...trace(S([[0, -171], [3, -162], [2.4, -158]]), 1)]]);
  // the pin it is shut with
  const pin = shapes([steps(20, 0, 360).map((a) => add([-53.4 * z, -84 * z], go([0, 0], a, 4 * z)))]);
  return {
    ground: drum.ground + front.join('') + all(dome) + stack.map(all).join('') + point + pin,
    paint: [
      cell(pin, 0.42, thin), drum.paint, front.map((d) => cell(d, 0.3, line)).join(''), fine ? draw(flow([-1, 1].map((q) => trace(S([[q * 38, -36], [q * 38.4, -22], [q * 39, -10]]), 1))), thin * 0.8) : '',
      cell(all(dome), 0.14, line), cell(holes[0], 0.6, thin), buds, cell(holes[1], 0.6, thin * 0.7), cell(holes[2], 0.6, thin * 0.9),
      plain(dome.ring(-87.4 * z), 4 * z, { gold: 0.5, rule: thin }), plain(dome.ring(-118 * z), 2 * z, { gold: 0.44, rule: thin * 0.8 }), plain(dome.ring(-132.4 * z), 2.4 * z, { gold: 0.5, rule: thin * 0.8 }),
      wash(shapes([[...dome.side(1), ...dome.side(1).reverse().map(([x, y]) => [x * 0.66, y])]]), 0.09), draw(all(dome), line),
      stack.map((q, i) => cell(all(q), [0.5, 0.2, 0.5][i], thin)).join(''), cell(point, 0.5, thin),
    ],
  };
}

/** The table, six-sided, each side cut below into an arch on two legs; the middle of its top at 0, 0; z times its size,
 *  which is 186 wide and 190 high */
function table(z, line) {
  const thin = line * 0.72;
  const [R, k, H] = [84, 0.19, 172];
  const corner = (i, r = R) => { const a = ((i * 60 - 90) * Math.PI) / 180; return [r * Math.sin(a), r * k * Math.cos(a)]; };
  const six = (r, dy = 0) => straight(times(6, (i) => { const [x, y] = corner(i, r); return [x * z, (y + dy) * z]; }), true);
  const out = { ground: [], paint: [] };
  const lights = [0.1, 0.03, 0.2];
  for (const i of [0, 2, 1]) {
    const [A, B] = [corner(i), corner(i + 1)];
    /** On this side: u from -43 to 43 across, v down from the top */
    const put = ([u, v]) => { const t = 0.5 + u / 84; return [mix(A[0], B[0], t) * z, (mix(A[1], B[1], t) + v) * z]; };
    const P = (l) => l.map(put);
    const w = i === 1 ? 1 : 0.5; // how much of its width is seen
    const side = straight(P([[-42, 6], [42, 6], [42, H], [-42, H]]), true);
    // the arch: two lobes on either side, and a point
    const arch = (d) => { const half = [...trace([[-29 - d, H - 6], [-29 - d, 122]], 6), ...trace([[-29 - d, 122], [-31 - d * 1.1, 114], [-26 - d, 107 - d * 0.6]], 1), ...trace([[-26 - d, 107 - d * 0.6], [-25 - d * 0.9, 99 - d], [-16 - d * 0.6, 95.6 - d]], 1), ...trace([[-16 - d * 0.6, 95.6 - d], [-10 - d * 0.4, 90.6 - d], [0, 82 - d * 1.4]], 1)]; return [...half, ...half.slice().reverse().map(([a, b]) => [-a, b])]; };
    out.ground.push(side);
    out.paint.push(cell(side, lights[i], line));
    // a band under the top, a star in its field, and the arch with its border
    out.paint.push(plait([put([-39, 16]), put([39, 16])], 10 * z, { long: 11 * z * w, ground: 0.03, gold: 0.42, rule: thin, thin: thin * 0.85, strand: 2 * z * (w === 1 ? 1 : 0.8) }));
    const field = [[-37, 26], [37, 26], [37, 76], [-37, 76]];
    out.paint.push(cell(straight(P(field), true), 0.24, thin));
    const lay = (c) => ([a, b]) => put(add(c, [a, b]));
    const c = [0, 51];
    // the lines of the inlay: each point of the star is carried on to the edge of its field
    const rays = times(16, (j) => j).map((j) => { const a = j * 22.5; const p = go([0, 0], a, j % 2 ? 15.6 : 20.4); const [dx, dy] = go([0, 0], a, 1); const far = Math.min(37 / Math.max(1e-6, Math.abs(dx)), 25 / Math.max(1e-6, Math.abs(dy))); return straight([lay(c)(p), lay(c)([dx * far, dy * far])]); });
    out.paint.push(draw(rays.join(''), thin * 0.75), cell(star(20.4, lay(c)), 0.03, thin), cell(star(13.4, lay(c)), 0.42, thin * 0.8), cell(star(6.4, lay(c)), 0.04, thin * 0.7));
    out.paint.push(...[[-37, 26], [37, 26], [37, 76], [-37, 76]].map(([a, b]) => { const s = 8.4; return cell(straight([lay([a, b])([0, 0]), lay([a, b])([-Math.sign(a) * s, 0]), lay([a, b])([-Math.sign(a) * s * 0.62, (b < 50 ? 1 : -1) * s * 0.62]), lay([a, b])([0, (b < 50 ? 1 : -1) * s])], true), 0.46, thin * 0.7); }));
    out.paint.push(cell(shapes([P(arch(4.4))], { corner: 30 }), 0.4, thin), cell(shapes([P(arch(0))], { corner: 30 }), 0.05, thin));
    // what is seen of the inside
    out.paint.push(fill(shapes([P(arch(-1.4))], { corner: 30 }), [0.36, 0.32, 0.44][i]));
    out.paint.push(cell(straight(P([[-42, H - 8], [-28.6, H - 8], [-28.6, H], [-42, H]]), true) + straight(P([[28.6, H - 8], [42, H - 8], [42, H], [28.6, H]]), true), 0.4, thin));
    out.paint.push(draw(side, line));
  }
  // the top: a board that stands out a little all round
  const slab = straight([[corner(0, R + 8), 0], [corner(1, R + 8), 0], [corner(2, R + 8), 0], [corner(3, R + 8), 0], [corner(3, R + 8), 7], [corner(2, R + 8), 7], [corner(1, R + 8), 7], [corner(0, R + 8), 7]].map(([[x, y], d]) => [x * z, (y + d) * z]), true);
  out.ground.push(slab, six(R + 8));
  out.paint.push(cell(slab, 0.46, line), cell(six(R + 8), 0.06, line), draw(six(R + 2) + six(R - 2), thin * 0.85));
  return { ground: out.ground.join(''), paint: out.paint };
}

const scene = (frame, things, smoke, veils, floor = '') => ({
  moves: smoke.moves,
  under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'>${things.map(([q, [x, y]]) => `<path transform='translate(${f(x)} ${f(y)})' d='${q.ground}'/>`).join('')}</svg>`,
  gold: picture(frame, [floor, smoke.paint, things.map(([q, [x, y]]) => group(`transform='translate(${f(x)} ${f(y)})'`, q.paint.flat(9).join('')))], { veils }),
});

/** A strand of smoke along `points`, `w` broad where it is broadest */
const strand = (points, w, line, gold = 0.1) => cell(shapes([ribbon(points, (s) => 0.4 + w * Math.sin(Math.PI * Math.min(1, s * 0.9 + 0.05)) ** 1.25)]), gold, line);

/** Smoke that goes along `stem`: strands side by side, `off` from its middle, each of which leaves it `at` a part of its
 *  length and winds itself up, `side` 1 clockwise or -1, `long` being the way it takes for that. The higher up, the further
 *  the air moves it */
function plume(stem, list, line) {
  const r = ruler(stem);
  const moves = Object.fromEntries(list.map((_, i) => [`smoke-${i}`, { lean: 2.1 - i * 0.12, at: stem[0], every: 8 + i * 1.3, late: i * 0.7, breathe: 0.66, pulse: 6.2 + i * 1.1 }]));
  const paint = list.map(({ off, at, side, long = 150, w = 5.4, wind = 1 }, i) => {
    const n = Math.round(r.total * at / 3);
    const run = steps(n, 0, at).map((s) => r.at(s, off * ease(0, 0.6, s)).p);
    const [a, b] = [run.at(-2), run.at(-1)];
    const deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    const curl = way(b, deg, [[0, side * 8], [long * 0.3, side * 70 * wind], [long * 0.55, side * 210 * wind], [long * 0.78, side * 560 * wind], [long, side * 1500 * wind]].map(([l, t]) => [l, t * (150 / long)]), long / 90);
    return lift(`smoke-${i}`, strand([...run, ...curl.slice(1)], w, line));
  });
  return { paint, moves };
}

/** For a wide window: 0, 0 is where the page begins at the window's right edge. The burner stands in the margin beside the
 *  text, and its smoke goes out above the line under "Prev" and "Next" */
export const wide = () => {
  const line = 1.05;
  const c = [-118, 398];
  const stem = way([-118, 236], -92, [[0, 0], [50, 50], [100, 6], [150, -84], [205, -96], [262, -66], [318, -8], [395, 34], [470, 14], [520, -16]]);
  const smoke = plume(stem, [
    { off: -15, at: 0.44, side: 1, long: 128, w: 5 }, { off: 15, at: 0.5, side: -1, long: 108, w: 4.6 }, { off: -8, at: 0.68, side: 1, long: 118, w: 5.4 }, { off: 8, at: 0.8, side: -1, long: 104, w: 5 }, { off: 0, at: 1, side: 1, long: 150, w: 5.6 },
  ], 0.8);
  const floor = draw(flow([[[-236, 566], [-214, 565], [-198, 566.6]], [[-196, 587], [-120, 591], [-40, 587]], [[-168, 595], [-120, 597.4], [-74, 595]], [[-34, 566], [-14, 564.6], [2, 565]]].map((l) => trace(l, 5))), 0.8, 0.85);
  return scene([-640, -48, 640, 652], [[table(1, line), [c[0], c[1]]], [burner(1, line), [c[0], c[1] - 4]]], smoke, [{ from: [-260, 0], to: [-600, 0], stops: [[0, 1], [1, 0.4]] }], floor);
};

/** On a smaller window it stands on that line, near its end, whole; 0, 0 is the end of the line */
export const middle = () => {
  const c = [-132, -5.6];
  const stem = way([-132, -148], -94, [[0, -60], [26, -190], [60, -150], [100, 20], [150, 76], [210, 20], [250, -20]]);
  const smoke = plume(stem, [{ off: -8, at: 0.46, side: 1, long: 72, w: 3.6 }, { off: 8, at: 0.6, side: -1, long: 74, w: 3.6 }, { off: -4, at: 0.8, side: 1, long: 80, w: 4 }, { off: 0, at: 1, side: -1, long: 90, w: 4 }], 0.75);
  return scene([-460, -216, 460, 222], [[burner(0.84, 0.95), c]], smoke, [{ from: [-220, 0], to: [-430, 0], stops: [[0, 1], [1, 0.4]] }]);
};

/** On a phone it is held out from the window's edge by its handle, beside the way back */
export const small = () => {
  const c = [-108, 53];
  const stem = way([-108, -31], -110, [[0, -160], [20, -260], [44, -120], [80, 78], [116, 10], [146, -40]]);
  const smoke = plume(stem, [{ off: 5, at: 0.62, side: -1, long: 48, w: 2.6 }, { off: -4, at: 0.76, side: 1, long: 50, w: 2.6 }, { off: 0, at: 1, side: 1, long: 54, w: 2.8 }], 0.7);
  return scene([-300, -46, 300, 108], [[burner(0.5, 0.8, { fine: false, hand: 200 }), c]], smoke, [{ from: [-150, 0], to: [-280, 0], stops: [[0, 1], [1, 0.4]] }]);
};
