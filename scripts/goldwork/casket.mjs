/**
 * My notes. "A wise man's heart is a vault for his secrets" (Nahj al-Balāghah, Saying 2). A casket of the kind that
 * was carved for jewels and letters: a chest with a sloping lid, palmettes in its panels, bands of metal over it and
 * a lock on its front. It stands on the foot of the page at the window's edge; before it lie a sheet and a reed, and
 * the lines of the sheet run on towards the words and thin out.
 */
import { add, between, cell, draw, fill, flow, go, group, mix, picture, ribbon, shapes, steps, straight, trace, wash } from './tools.mjs';
import { fronds, hatched, plait, star } from './bands.mjs';
import { reed } from './leaves.mjs';
import { laid, parts } from './palmette.mjs';

const BUD = [0, 1, 2, 3, 4, 7].map((i) => parts.crown[i]);
/** A flat face by its corners (left and right above, right and left below), as a function of how far across and down */
const face = (a, b, c, d) => (u, v) => between(between(a, b, u), between(d, c, u), v);
const outline = (q) => straight([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], true);

/**
 * The casket: w wide, h high to the lid, `deep`, the lid `lid` high; the left corner of its front stands at `at`.
 * Seen a little from the left and from above: what lies deeper is moved to the right and up.
 */
function casket({ at: [x, y], w, h, deep, lid, nails = true, line = 1.15 }) {
  const thin = line * 0.72;
  const fine = line * 0.55;
  const z = h / 100;
  const p = (a, b, c) => [x + a + c * 0.52, y - b - c * 0.3];
  const foot = 11 * z;
  const top = foot + h;
  const [o, rim, inn] = [5 * z, 9 * z, lid * 0.62];
  const front = face(p(0, top, 0), p(w, top, 0), p(w, foot, 0), p(0, foot, 0));
  const side = face(p(w, top, 0), p(w, top, deep), p(w, foot, deep), p(w, foot, 0));
  const lip = [face(p(-o, top + rim, -o), p(w + o, top + rim, -o), p(w + o, top, -o), p(-o, top, -o)), face(p(w + o, top + rim, -o), p(w + o, top + rim, deep + o), p(w + o, top, deep + o), p(w + o, top, -o))];
  const t = top + rim + lid;
  const slope = [face(p(inn, t, inn), p(w - inn, t, inn), p(w + o, top + rim, -o), p(-o, top + rim, -o)), face(p(w - inn, t, inn), p(w - inn, t, deep - inn), p(w + o, top + rim, deep + o), p(w + o, top + rim, -o))];
  const plate = face(p(inn, t, deep - inn), p(w - inn, t, deep - inn), p(w - inn, t, inn), p(inn, t, inn));
  const across = (q, v, from = 0, to = 1) => [q(from, v), q(to, v)];
  // a bud laid on a face, standing on v1 and reaching up to v0
  const bud = (q, u, v0, v1, size, wide, dark) => laid(BUD, ([a, b]) => q(u + (a * size) / wide, mix(v0, v1, (b - 13) / 104)), { line: thin, dark, edge: 0.1, near: 0.1 });
  // a foot on either side of a face: [the face's lower corner, which way it runs, its length]
  const feet = (a, b) => [[a, b], [b, a]].map(([c, d]) => { const s = Math.hypot(d[0] - c[0], d[1] - c[1]); const m = (k, up) => add(between(c, d, (k * z) / s), [0, (1 - up) * foot]); return straight([m(0, 1), m(0, 0), m(11, 0), m(14, 0.42), m(21, 0.6), m(27, 1)], true); });
  const stand = [feet(front(0, 1), front(1, 1)), feet(side(0, 1), side(1, 1))];
  // a band of metal over the lid and down the front, its end drawn to a point
  const strap = (u, half, end) => {
    const [a, b] = [u - half / w, u + half / w];
    return [
      straight([front(a, 0), front(a, end - 0.1), front(u, end), front(b, end - 0.1), front(b, 0)], true),
      straight([slope[0](a, 0), slope[0](b, 0), slope[0](b, 1), slope[0](a, 1)], true),
      straight([lip[0](a, 0), lip[0](b, 0), lip[0](b, 1), lip[0](a, 1)], true),
    ];
  };
  const studs = (u, list) => list.map(([q, v]) => star(3.1 * z, (c) => add(q(u, v), c))).join('');
  const bands = [0.17, 0.83].map((u) => ({ d: strap(u, 6.2 * z, 0.86), s: studs(u, [[front, 0.16], [front, 0.42], [front, 0.68], [slope[0], 0.3], [slope[0], 0.74]]) }));
  const hasp = strap(0.5, 8 * z, 0.4);
  const lock = front(0.5, 0.53);
  const r = 21 * z;
  const hole = [...steps(16, 125, 415).map((a) => go(add(lock, [0, -2.4 * z]), a, 3.6 * z)), add(lock, [3.6 * z, 9 * z]), add(lock, [-3.6 * z, 9 * z])];
  const grip = (() => { const [a, b] = [plate(0.4, 0.5), plate(0.6, 0.5)]; const m = between(a, b, 0.5); const up = 19 * z; return { feet: [a, b].map((c) => star(5 * z, (q) => add(c, [q[0], q[1] * 0.6]))).join(''), d: shapes([ribbon(trace([a, [mix(a[0], m[0], 0.12), a[1] - up * 0.62], [m[0], m[1] - up], [mix(b[0], m[0], 0.12), b[1] - up * 0.62], b], 1.5), 4.6 * z)]) }; })();
  const shut = outline(lip[0]) + outline(lip[1]);
  // what is laid on a face ends at its edges
  let cuts = 0;
  const on = (q, ...inner) => { const id = `c${(cuts += 1)}`; return `<clipPath id='${id}'><path d='${outline(q)}'/></clipPath>` + group(`clip-path='url(#${id})'`, ...inner); };
  const body = [outline(front), outline(side), shut, ...slope.map(outline), outline(plate), ...stand.flat(), grip.d];
  return {
    ground: body.join(''),
    paint: [
      wash(straight([p(8 * z, 0, 0), p(w, 0, 0), p(w, 0, deep), p(8 * z, 0, deep)], true), 0.22),
      stand[1].map((d) => cell(d, 0.42, thin)).join(''), stand[0].map((d) => cell(d, 0.3, thin)).join(''),
      cell(outline(side), 0.1, line), bud(side, 0.5, 0.2, 0.8, 0.42 * z, deep, 0.44),
      on(side, plait(across(side, 0.075, -0.1, 1.1), 9.6 * z, { long: 8.4 * z, strand: 2.2 * z, gold: 0.5, ground: 0.05, rule: thin, thin: fine }), hatched(across(side, 0.93, -0.1, 1.1), 8.4 * z, { long: 9 * z, lines: 4, ground: 0.05, rule: thin, thin: fine }), wash(outline(side), 0.16)),
      draw(outline(side), line),
      cell(outline(front), 0.06, line), [0.308, 0.692].map((u) => bud(front, u, 0.19, 0.83, 0.55 * z, w, 0.42)).join(''), [0.075, 0.925].map((u) => bud(front, u, 0.26, 0.76, 0.3 * z, w, 0.42)).join(''),
      plait(across(front, 0.075), 9.6 * z, { long: 12 * z, strand: 2.3 * z, gold: 0.5, ground: 0.05, rule: thin, thin: fine }), hatched(across(front, 0.93), 8.4 * z, { long: 11.4 * z, lines: 4, ground: 0.05, rule: thin, thin: fine }),
      cell(outline(slope[1]), 0.24, line), draw([0.12, 0.88].map((v) => straight([slope[1](0.06, v), slope[1](0.94, v)])).join(''), fine),
      cell(outline(slope[0]), 0.1, line), on(slope[0], fronds([across(slope[0], 0.54, 0.52, -0.06), across(slope[0], 0.54, 0.48, 1.06)], lid * 0.56, { bedded: across(slope[0], 0.54, -0.1, 1.1), long: 11 * z, ground: 0.08, gold: 0.42, rule: thin, thin: thin * 0.9 })), draw(outline(slope[0]), line),
      cell(outline(plate), 0.04, line), draw(straight([plate(0.05, 0.14), plate(0.95, 0.14), plate(0.95, 0.86), plate(0.05, 0.86)], true), fine),
      cell(outline(lip[1]), 0.36, line), cell(outline(lip[0]), 0.2, line), draw(straight(across(lip[0], 0.5)) + straight(across(lip[1], 0.5)), fine),
      bands.map(({ d, s }) => cell(d.join(''), 0.38, thin) + (nails ? cell(s, 0.04, fine) : '')).join(''),
      cell(grip.feet, 0.3, thin), cell(grip.d, 0.46, thin),
      cell(star(r, (q) => add(lock, q)), 0.3, line), cell(star(r * 0.74, (q) => add(lock, q)), 0.06, thin), cell(shapes([steps(40, 0, 360).map((a) => go(lock, a, r * 0.46))]), 0.42, thin),
      cell(hasp.join(''), 0.44, thin), fill(shapes([hole]), 1),
    ],
  };
}

/** The sheet before it: from the corner `at` it lies `long` to the left and `deep` towards the back; its lines run on */
function sheet([x, y], long, deep, run, line = 1) {
  const p = (a, c) => [x - a + c * 0.52, y - c * 0.3];
  const d = straight([p(0, 0), p(long, 0), p(long, deep), p(0, deep)], true);
  const rows = steps(4, 0.18, 0.82).map((v, i) => straight([p(long * 0.07, deep * v), p(long + run * [0.62, 1, 0.78, 0.94, 0.5][i], deep * v)]));
  return { ground: d, paint: wash(straight([p(-4, -5), p(long - 6, -5), p(long, 0), p(0, 0)], true), 0.1) + cell(d, 0.05, line) + draw(rows.join(''), line * 0.62, 0.85), p };
}

const scene = (frame, { box, page, pen, floor, veils, line }) => {
  const [c, s] = [casket({ ...box, line }), sheet(...page)];
  const r = reed(...pen);
  return {
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${frame[2]}' height='${frame[3]}'><path d='${s.ground}${r.ground}${c.ground}'/></svg>`,
    gold: picture(frame, [
      draw(flow(floor.map((l) => trace(l, 6))), line * 0.8),
      s.paint, r.paint, c.paint,
    ], { veils }),
  };
};

/** At the foot of a wide page; 0, 0 is its foot at the window's edge */
export const wide = () =>
  scene([-640, -260, 640, 262], {
    line: 1.15, box: { at: [-316, -8], w: 246, h: 104, deep: 124, lid: 50 },
    page: [[-346, -12], 150, 74, 150], pen: [[-520, -22], [-366, -52], 4.2],
    floor: [[[2, -34], [-120, -32], [-400, -26], [-640, -22]]],
    veils: [{ from: [-350, 0], to: [-640, 0], stops: [[0, 1], [0.4, 0.62], [0.75, 0.24], [1, 0]] }],
  });

/** On a tablet */
export const middle = () =>
  scene([-480, -230, 480, 232], {
    line: 1.05, box: { at: [-252, -7], w: 200, h: 86, deep: 100, lid: 42, nails: false },
    page: [[-274, -10], 112, 60, 110], pen: [[-404, -18], [-288, -42], 3.6],
    floor: [[[2, -28], [-100, -26], [-300, -21], [-480, -18]]],
    veils: [{ from: [-280, 0], to: [-480, 0], stops: [[0, 1], [0.4, 0.62], [0.75, 0.24], [1, 0]] }],
  });

/** On a phone */
export const small = () =>
  scene([-390, -140, 390, 142], {
    line: 1, box: { at: [-166, -5], w: 130, h: 56, deep: 66, lid: 27, nails: false },
    page: [[-184, -7], 84, 42, 90], pen: [[-280, -13], [-194, -30], 2.9],
    floor: [[[2, -19], [-80, -18], [-240, -14], [-390, -12]]],
    veils: [{ from: [-190, 0], to: [-380, 0], stops: [[0, 1], [0.4, 0.62], [0.75, 0.24], [1, 0]] }],
  });
