/**
 * The manuscripts. "Thicken the ink in your inkpot, lengthen the nib of your reed pen, keep spaces between the
 * lines, and bring the letters close together" (ʿAlī to his scribe; Nahj al-Balāghah, Saying 301). A codex lies
 * open at the window's edge and its leaves are turning, so that the heading stands in the opening of the book:
 * one leaf lies flat under the words, one comes over above them with its heading band, and in the margins stand
 * the medallions that count the verses. The lines are ruled wide apart and still empty; the long-nibbed reed
 * lies ready where the first of them begins, on the right, and the inkpot stands open beside the book.
 */
import { add, between, cell, dist, draw, ease, f, fill, flow, go, group, lift, mix, picture, ruler, shapes, steps, times, trace, veil, wash } from './tools.mjs';
import { hatched, plain, plait } from './bands.mjs';
import { laid, parts } from './palmette.mjs';
import { turned } from './vessel.mjs';

/**
 * One leaf. `line`: its near edge, from the spine to the fore-edge; `deep`: how the page runs away from that
 * edge, at the spine and at the fore-edge. `at(u, v)`: the place u from the spine and v from the near edge, 0 to 1.
 */
export function leaf(line, [d0, d1]) {
  const { at: on, total } = ruler(trace(line, 3));
  const at = (u, v) => add(on(u).p, between(d0, d1, u), v);
  const along = (v, from = 0, to = 1, n = 60) => steps(n, from, to).map((u) => at(u, v));
  const across = (u, from = 0, to = 1, n = 6) => steps(n, from, to).map((v) => at(u, v));
  const field = (u0, u1, v0, v1) => [...along(v0, u0, u1), ...across(u1, v0, v1), ...along(v1, u1, u0), ...across(u0, v1, v0)];
  return { at, along, across, field, total };
}

/** A medallion of the margin, seen as the leaf lies: r along the leaf, `deep` across it (of the leaf's depth) */
function medallion(l, u, v, r, deep, line = 0.8) {
  const at = (a, k) => l.at(u + (Math.cos(a) * r * k) / l.total, v + Math.sin(a) * deep * k);
  const round = (k, n) => steps(n, 0, 2 * Math.PI).map((a) => at(a, k(a)));
  const petals = times(6, (i) => { const a = (i * Math.PI) / 3; return trace([at(a, 0.04), at(a - 0.42, 0.34), at(a, 0.6), at(a + 0.42, 0.34), at(a, 0.04)], 1.5); });
  return cell(shapes([round((a) => 0.86 + 0.2 * Math.abs(Math.sin(6 * a)), 96)]), 0.46, line) + cell(shapes([round(() => 0.7, 40)]), 0.04, line * 0.8) + cell(shapes(petals), 0.5, line * 0.8);
}

/**
 * A leaf as it is painted: bare ground, a wash that deepens into the gutter, the lines pressed into it by the
 * ruling board and the rule round them. `lines` of them; `margin`: where the written field lies; `head`: with a
 * heading band; `mark`: a medallion in the margin, [r, how deep, where across the leaf].
 */
function sheet(l, { tone = 0.05, lines = 7, margin: [u0, u1, v0, v1] = [0.1, 0.88, 0.12, 0.9], head = false, mark, edge = 1.25, thin = 0.7, shade = 0.07 } = {}) {
  const top = head ? v1 - 0.2 : v1;
  const rows = steps(lines - 1, v0 + (top - v0) * 0.1, v0 + (top - v0) * 0.9);
  const middle = v1 - 0.085;
  const w = dist(l.at(0.5, middle - 0.085), l.at(0.5, middle + 0.085)) * 0.86;
  return (
    fill(shapes([l.field(0, 1, 0, 1)]), tone) +
    [0.2, 0.11, 0.05].map((u) => wash(shapes([l.field(0, u, 0, 1)]), shade)).join('') +
    draw(flow(rows.map((v) => l.along(v, u0 + 0.012, u1 - 0.012))), 0.6, 0.72) +
    draw(shapes([l.field(u0, u1, v0, top)]), thin) +
    (head ? plait(l.along(middle, u0, u1), w, { rule: thin, thin, long: w * 1.3, strand: w * 0.24, gold: 0.5, ground: 0.16 }) : '') +
    (mark ? medallion(l, (u1 + 1) / 2 + 0.004, mark[2] ?? 0.5, mark[0], mark[1]) : '') +
    draw(flow([l.along(0), l.across(1), l.along(1, 1, 0)]), edge)
  );
}

/** The leaves that lie under a flat one, seen by their edges, and the board of the binding under them */
function bulk(line, deep, n, step, spread) {
  const lower = (i) => line.map(([x, y], k) => { const t = k / (line.length - 1); return [x + spread * i * t, y + step * i * ease(0, 0.25, t)]; });
  const under = times(n, (i) => leaf(lower(n - i), deep)).map((l) => fill(shapes([l.field(0, 1, 0, 1)]), 0.06) + draw(flow([l.along(0), l.across(1)]), 0.75)).join('');
  const board = leaf(lower(n + 2.6).map(([x, y], k, all) => [x + (k === all.length - 1 ? 7 : 0), y]), deep);
  return cell(shapes([board.field(0, 1, 0, 1)]), 0.5, 1.1) + under;
}

/** A reed pen from its nib at n to its end, r thick: cut slantwise with a long nib, slit, with its knots */
export function reed(n, to, r) {
  const { total: L, put: p } = ruler([n, to]);
  const cut = r * 9.4; // the length of the nib
  const knots = [cut + r * 4.2, cut + r * 17];
  const half = (d) => r * (d < cut * 0.62 ? mix(0.3, 1, ease(cut * 0.06, cut * 0.62, d) ** 0.85) : 1) * (1 + knots.reduce((s, k) => s + 0.14 * Math.exp(-(((d - k) / (r * 0.7)) ** 2)), 0));
  const side = (from, end, off, k = 40) => steps(k, from, end).map((d) => p(d, off(d)));
  const point = [p(0, -r * 0.3), p(r * 0.24, r * 0.3)];
  const body = [...point, ...side(r * 0.5, L, half), ...side(L, r * 0.5, (d) => -half(d))];
  const hollow = (d) => half(d) * 0.84 * Math.sqrt(Math.max(0, 1 - ((d - r * 0.3) / (cut - r * 0.3)) ** 3.4));
  const scoop = shapes([[...side(r * 0.3, cut, hollow, 24), ...side(cut, r * 0.3, (d) => -hollow(d), 24)]]);
  const ring = (d) => steps(8, -1, 1).map((v) => p(d + r * 0.34 * Math.sqrt(1 - v * v), v * half(d)));
  const inked = [...point, ...side(r * 0.5, r * 2.6, (d) => half(d) * mix(1, 0.6, d / r / 2.6), 8), ...side(r * 2.6, r * 0.5, (d) => -half(d) * mix(1, 0.6, d / r / 2.6), 8)];
  return {
    paint:
      fill(shapes([body]), 0.26) + wash(shapes([[...side(cut * 0.7, L, (d) => -half(d) * 0.05), ...side(L, cut * 0.7, (d) => -half(d))]]), 0.36) +
      cell(scoop, 0.05, 0.8) + fill(shapes([inked]), 1) + draw(flow([[p(r * 0.8), p(cut * 0.62)]]), 0.7) + draw(shapes([body]), 1.15) +
      draw(flow([...knots.flatMap((k) => [k - r * 0.55, k + r * 0.55]), L - r * 0.9].map(ring)), 0.8),
    ground: shapes([body]),
  };
}

/** The inkpot, z times its size, standing with the middle of its foot at x, y: a turned pot with a wide shoulder,
 *  loops for its cord, and ink up to the lip */
export function inkpot([x, y], z = 1, { line = 1.1 } = {}) {
  const k = 0.27;
  const sized = (list) => list.map((p) => p.map((v) => v * z));
  const wall = turned(sized([[-52, 30], [-48, 36], [-40, 38.6], [-16, 37], [-8, 38], [0, 42]]), k);
  const neck = turned(sized([[-63, 19], [-58, 16.6], [-52, 17]]), k);
  const thin = line * 0.72;
  const oval = (r, h) => steps(44, 0, 360).map((a) => [r * z * Math.cos((a * Math.PI) / 180), h * z + r * z * k * Math.sin((a * Math.PI) / 180)]);
  const outline = [...wall.side(-1), ...wall.ring(0), ...wall.side(1, 0, -52 * z), ...wall.ring(-52 * z, 90, 270)];
  const loop = (q) => { const c = [q * 39 * z, -41 * z]; const l = steps(14, -120, 95).map((a) => go(c, q > 0 ? a : 180 - a, 6 * z)); return shapes([[...l, ...l.slice().reverse().map(([a, b]) => [c[0] + (a - c[0]) * 0.55, c[1] + (b - c[1]) * 0.55])]]); };
  const sprig = (deg) => laid(parts.crown.slice(4), ([u, v]) => wall.lay(deg, -27.5 * z, 0.2 * z)([u, v - 74]), { line: thin * 0.9, dark: 0.42, near: 0.1 });
  const paint =
    [-1, 1].map((q) => cell(loop(q), 0.45, thin)).join('') +
    `<clipPath id='i'><path d='${shapes([outline])}'/></clipPath>` + fill(shapes([outline]), 0.14) +
    group("clip-path='url(#i)'", sprig(-52), sprig(52), sprig(0), plain(wall.ring(-42 * z), 3.4 * z, { gold: 0.5, rule: thin }), hatched(wall.ring(-10 * z), 8.4 * z, { turned: true, long: 12 * z, thin: 0.6, rule: thin })) +
    plain(wall.ring(-1.4 * z), 3 * z, { gold: 0.55, rule: thin }) + draw(shapes([outline]), line) +
    cell(shapes([oval(30, -52)]), 0.24, thin) + draw(shapes([oval(25.5, -52.4)]), 0.6, 0.8) +
    cell(shapes([[...neck.side(-1), ...neck.ring(-52 * z), ...neck.side(1, -52 * z, -63 * z), ...neck.ring(-63 * z, 90, 270)]]), 0.2, line * 0.9) +
    cell(shapes([oval(19, -63)]), 0.45, thin) + cell(shapes([oval(14.4, -62.4)]), 0.92, thin);
  return { paint: group(`transform='translate(${f(x)} ${f(y)})'`, paint), ground: { d: shapes([outline, oval(19, -63)]) + loop(-1) + loop(1), at: [x, y] } };
}

/* ------------------------------------------------------------------ the three pictures */

/** The leaves that stand up lift a little and settle again, about the back of the book */
const raised = (turning, E, o) => turning.map(([l, q], i) => lift(`leaf-${i}`, sheet(leaf(l, E), { ...q, ...o })));
const lifting = (turning) => Object.fromEntries(turning.map(([l], i) => [`leaf-${i}`, { sway: 0.8 - i * 0.08, at: l[0], every: 7.4 + i * 1.4, late: i * 0.6 }]));
const ground = ([x, y, w, h], sheets, things = []) =>
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${x} ${y} ${w} ${h}' width='${w}' height='${h}'><path d='${shapes(sheets.map(([line, deep]) => leaf(line, deep).field(0, 1, 0, 1)))}'/>${things.map((g) => (typeof g === 'string' ? `<path d='${g}'/>` : `<path transform='translate(${g.at.join(' ')})' d='${g.d}'/>`)).join('')}</svg>`;

/** For a wide window, the title in the opening of the book: 0, 0 is the top left of a page 1440 wide whose text
 *  begins at 176; the header ends at 98, and the leaves go on under it. Left of the spine lies the other half of
 *  the book, for wider windows. */
export const wide = () => {
  const spine = [26, 516];
  const E = [[-74, -56], [-80, -70]];
  const turning = [
    [[spine, [4, 426], [-30, 330], [-50, 230], [-46, 130], [-10, 40]], { tone: 0.14, lines: 8 }],
    [[spine, [18, 426], [2, 330], [-4, 240], [14, 150], [70, 78], [160, 36]], { tone: 0.04, lines: 8 }],
    [[spine, [34, 428], [32, 340], [42, 252], [78, 174], [156, 118], [262, 94], [360, 92]], { tone: 0.13, lines: 8 }],
    [[spine, [50, 432], [64, 354], [80, 282], [114, 214], [186, 168], [300, 150], [420, 155], [540, 180]], { tone: 0.03, lines: 6, head: true, margin: [0.1, 0.84, 0.1, 0.95], mark: [21, 0.16, 0.42] }],
  ];
  const flat = [spine, [50, 474], [92, 453], [172, 443], [302, 443], [442, 449], [602, 461]];
  const F = [[-74, -56], [-58, -58]];
  const other = [spine, [4, 476], [-36, 456], [-116, 444], [-250, 442], [-400, 446], [-560, 458]];
  const O = [[-74, -56], [-88, -58]];
  const pot = inkpot([728, 470], 1.16);
  const pen = reed([464, 409], [668, 339], 6.6);
  const box = [-660, 58, 1530, 486];
  return {
    moves: lifting(turning),
    under: ground(box, [[flat, F], [other, O], ...turning.map(([l]) => [l, E])], [pen.ground, pot.ground]),
    gold: picture(box, [
      bulk(other, O, 6, 2.4, -3), sheet(leaf(other, O), { lines: 6, margin: [0.12, 0.88, 0.14, 0.9] }),
      raised(turning, E),
      bulk(flat, F, 6, 2.4, 3), sheet(leaf(flat, F), { tone: 0.03, lines: 5, margin: [0.12, 0.87, 0.14, 0.88], mark: [19, 0.2] }),
      veil('a', box, [150, 0], [610, 0], [[0, 1], [1, 0.62]]),
      draw('M646 471H870', 0.9), veil('b', [780, 469, 92, 4], [790, 0], [870, 0], [[0, 1], [1, 0]]), pot.paint, pen.paint,
    ]),
  };
};

/** On a tablet the book lies at the right-hand edge, beside the title: 0 is the window's edge, and the header, under
 *  which the leaves go on, ends at 82 */
export const middle = () => {
  const spine = [-6, 330];
  const E = [[50, -40], [54, -48]];
  const turning = [
    [[spine, [10, 262], [22, 200], [14, 140], [-20, 92], [-70, 60]], { tone: 0.14, lines: 6 }],
    [[spine, [-10, 262], [-8, 206], [-24, 152], [-66, 112], [-136, 88], [-210, 84]], { tone: 0.12, lines: 6 }],
    [[spine, [-26, 268], [-34, 220], [-50, 172], [-88, 134], [-156, 116], [-250, 116], [-392, 140]], { tone: 0.03, lines: 5, head: true, margin: [0.1, 0.83, 0.1, 0.95], mark: [16, 0.18, 0.42] }],
  ];
  const flat = [spine, [-28, 300], [-62, 287], [-122, 281], [-212, 281], [-300, 285], [-388, 293]];
  const F = [[50, -40], [40, -42]];
  const pen = reed([-292, 266], [-118, 214], 4.8);
  const box = [-420, 42, 420, 276];
  return {
    moves: lifting(turning),
    under: ground(box, [[flat, F], ...turning.map(([l]) => [l, E])], [pen.ground]),
    gold: picture(box, [
      raised(turning, E),
      bulk(flat, F, 5, 2, -2), sheet(leaf(flat, F), { tone: 0.03, lines: 4, margin: [0.12, 0.86, 0.14, 0.88], mark: [14, 0.22] }),
      veil('a', box, [-110, 0], [-400, 0], [[0, 1], [1, 0.62]]), pen.paint,
    ]),
  };
};

/** On a phone, in the room to the right of the title: 0 is the window's edge, and the header ends at 82 */
export const small = () => {
  const spine = [-2, 246];
  const E = [[32, -26], [34, -30]];
  const turning = [
    [[spine, [4, 202], [6, 162], [-6, 126], [-40, 97], [-84, 81]], { tone: 0.13, lines: 5 }],
    [[spine, [-16, 206], [-22, 175], [-34, 144], [-62, 121], [-106, 111], [-160, 111], [-226, 124]], { tone: 0.03, lines: 4, head: true, margin: [0.1, 0.81, 0.1, 0.95], mark: [11, 0.19, 0.42] }],
  ];
  const flat = [spine, [-18, 227], [-40, 219], [-80, 215], [-134, 215], [-180, 218], [-226, 223]];
  const F = [[32, -26], [26, -28]];
  const pen = reed([-172, 209], [-58, 175], 3.6);
  const box = [-244, 42, 244, 204];
  const drawn = { thin: 0.6, edge: 1.1 };
  return {
    moves: lifting(turning),
    under: ground(box, [[flat, F], ...turning.map(([l]) => [l, E])], [pen.ground]),
    gold: picture(box, [
      raised(turning, E, drawn),
      bulk(flat, F, 4, 1.6, -1.4), sheet(leaf(flat, F), { tone: 0.03, lines: 3, margin: [0.12, 0.84, 0.14, 0.86], mark: [10, 0.24], ...drawn }),
      veil('a', box, [-70, 0], [-236, 0], [[0, 1], [1, 0.66]]), pen.paint,
    ]),
  };
};
