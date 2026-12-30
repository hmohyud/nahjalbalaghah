/**
 * The letters. "Your envoy is your intellect's interpreter, your letter your most effective spokesman" (Nahj
 * al-Balāghah, Saying 287). A letter as they were sent in the first centuries: the sheet folded over and over
 * into a narrow strip, a string tied round it, and the knot closed with a lump of clay that took the seal. Beside
 * it another lies open; it comes down the window's edge, and its ruled lines run on towards the title and thin out.
 */
import { cell, draw, f, fill, flow, go, group, lift, picture, RAD, ribbon, shapes, steps, straight, times, trace, wash } from './tools.mjs';
import { cable, plain, plait, star } from './bands.mjs';
import { box } from './build.mjs';
import { leaf } from './leaves.mjs';

/** The open sheet: `line`, its near edge from the window's edge to where it ends; `deep`: how it runs away from us;
 *  `run`: how far its lines go on past its end */
function open(line, deep, { lines = 7, run = 90, thin = 0.7, edge = 1.2, head = 0.2, w = 13 } = {}) {
  const l = leaf(line, [deep, deep]);
  const rows = steps(lines - 1, 0.16, 0.86);
  // the band across it, where the letter opens; the lines begin under it
  const from = head + w / l.total;
  return {
    ground: shapes([l.field(0, 1, 0, 1)]),
    paint:
      fill(shapes([l.field(0, 1, 0, 1)]), 0.08) +
      // the bend is in the shade
      [0.3, 0.2, 0.1].map((d) => wash(shapes([l.field(0.33 - d, 0.33 + d * 0.8, 0, 1)]), 0.05)).join('') +
      draw(flow(rows.map((v, i) => [...l.along(v, from, 1), ...trace([l.at(1, v), l.at(1 + (0.4 * run) / l.total, v), l.at(1 + ((i % 2 ? 0.7 : 1) * run) / l.total, v)], 6).slice(1)])), thin, 0.8) +
      draw(flow([l.along(0.07), l.along(0.95)]), thin) + draw(flow([l.along(0), l.along(1)]), edge) +
      plait(l.across(head, 0.07, 0.95), w, { long: w * 1.3, strand: w * 0.24, gold: 0.5, ground: 0.12, rule: thin, thin }),
  };
}

/** The folded letter, `long` and `wide`, its seal in the middle at 0, 0 */
function folded(long, wide, r, line = 1.1) {
  const thin = line * 0.72;
  const [a, b] = [long / 2, wide / 2];
  const deep = wide * 0.2;
  // the layers of the fold show at its lower edge, and at its end as loops
  const layers = times(4, (i) => { const y = b + (deep * (i + 1)) / 4; return straight([[-a + 2 + i * 1.6, y], [a - 1 - i * 0.8, y]]); });
  const end = times(4, (i) => { const [x, y, h] = [a - i * 0.8, b + (deep * i) / 4, wide]; return flow([trace([[x, y], [x + 5 - i, y - h * 0.5 + 1], [x, y - h]], 2)]); });
  const body = shapes([[...trace([[-a, -b], [-a - 2.4, 0], [-a, b]], 2), [-a + 8, b + deep], [a - 4, b + deep], ...trace([[a, b], [a + 5, 0], [a, -b]], 2)]]);
  const flap = [[-a, -b * 0.2], [a * 0.98, -b * 0.34]];
  const tie = (x, lean) => ribbon(trace([[x + lean, -b - 0.6], [x + lean * 0.3, -b * 0.2], [x - lean * 0.6, b], [x - lean * 0.7, b + deep + 0.6]], 2), r * 0.17);
  const clay = steps(40, 0, 360).map((t) => go([0, 0], t, r * (1 + 0.045 * Math.sin(3 * t * RAD + 0.6) + 0.03 * Math.sin(5 * t * RAD))));
  const ring = (k) => steps(48, 0, 360).map((t) => go([0, 0], t, r * k));
  // the string goes round it at both ends too, and three thin rules close it off there
  const round = [-0.31, 0.31].map((u) => cable(trace([[a * 2 * u + 1.6, -b - 0.8], [a * 2 * u, -b * 0.2], [a * 2 * u - 1.4, b], [a * 2 * u - 1.6, b + deep + 0.8]], 2), r * 0.2, { long: r * 0.2, ground: 0.4, rule: thin, thin: thin * 0.9 }));
  const rules = [-1, 1].flatMap((q) => [0.93, 0.9, 0.84].map((u) => straight([[a * q * u, -b], [a * q * u, b]])));
  return {
    body,
    ground: body + shapes([clay]),
    paint: [
      cell(body, 0.2, line), draw([...layers].join(''), thin * 0.8), end.map((d) => draw(d, thin * 0.8)).join(''),
      cell(box(-a, -b, a, b), 0.07, line), wash(straight([...flap, [a, -b], [-a, -b]], true), 0.1), draw(straight(flap), line * 0.9),
      // where the name of the one it goes to would stand
      draw([[0.22, 0.54], [0.22, 0.46]].map(([u, v], i) => straight([[a * u, b * (0.12 + 0.4 * i)], [a * v, b * (0.12 + 0.4 * i)]])).join(''), thin), draw(rules.join(''), thin * 0.9), round.join(''),
      [[-r * 0.62, r * 0.7], [r * 0.62, -r * 0.7], [-r * 0.2, -r * 0.1], [r * 0.2, r * 0.1]].map(([x, lean]) => cell(shapes([tie(x, lean)]), 0.5, thin * 0.9)).join(''),
      cell(shapes([clay]), 0.42, line), wash(shapes([ring(0.72)]), 0.22), plain(ring(0.74), r * 0.13, { gold: 0.1, rule: thin }),
      cell(star(r * 0.56, (p) => p), 0.12, thin), cell(star(r * 0.3, (p) => p), 0.75, thin * 0.9),
    ],
  };
}

/** A loose end of the string, twisted, that comes apart into its fibres */
const string = (points, w, line = 0.7) => {
  const l = trace(points, 2);
  const [p, q] = [l.at(-1), l.at(-4)];
  const deg = Math.atan2(p[1] - q[1], p[0] - q[0]) / RAD;
  return cable(l, w, { long: w * 1.1, ground: 0.3, rule: line, thin: line }) + draw(flow([-20, -9, 1, 11, 22].map((d) => trace([p, go(p, deg + d * 0.7, w * 1.7), go(p, deg + d * 1.3, w * 3.4)], 1.5))), line * 0.9);
};

const put = ([x, y], turn, ...inner) => group(`transform='translate(${x} ${y})rotate(${turn})'`, ...inner);
function lying(frame, { sheet, letter, at, turn, ends, w, veils }) {
  const [x, y, width, h] = frame;
  // where an end of the string comes out from under the letter
  const [c, s] = [Math.cos(turn * RAD), Math.sin(turn * RAD)];
  const from = ([[a, b]]) => [at[0] + a * c - b * s, at[1] + a * s + b * c];
  return {
    moves: Object.fromEntries(ends.map((e, i) => [`end-${i}`, { sway: i ? 3.4 : -3, at: from(e), every: 5.2 + i * 1.1, late: i * 0.5 }])),
    under: `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${frame.join(' ')}' width='${width}' height='${h}'><path d='${sheet.ground}'/><path transform='translate(${at.map(f).join(' ')})rotate(${turn})' d='${letter.ground}' stroke='#000' stroke-width='3'/></svg>`,
    gold: picture(frame, [
      sheet.paint,
      // its shadow on the sheet
      put([at[0] + 4, at[1] + 9], turn, wash(letter.body, 0.16)),
      put(at, turn, ends.map((e, i) => lift(`end-${i}`, string(e, w))).join(''), letter.paint),
    ], { veils }),
  };
}

/** For a wide window: 0, 0 is where the line under the heading meets the window's edge; the header ends 254 above it */
export const wide = () =>
  lying([-640, -300, 640, 302], {
    sheet: open([[52, -330], [40, -210], [6, -118], [-66, -58], [-176, -30], [-316, -18], [-470, -14]], [-104, -58], { run: 170 }),
    letter: folded(262, 46, 27), at: [-214, -102], turn: -15, w: 4.6,
    ends: [[[-6, 22], [-30, 46], [-74, 50], [-112, 36], [-150, 44]], [[8, 22], [14, 48], [-8, 74], [-46, 82]]],
    veils: [{ from: [-250, 0], to: [-640, 0], stops: [[0, 1], [0.4, 0.62], [0.75, 0.24], [1, 0]] }],
  });

/** On a tablet, in the room to the right of the words; the header ends 197 above the line */
export const middle = () =>
  lying([-460, -230, 460, 232], {
    sheet: open([[40, -250], [30, -160], [4, -92], [-46, -46], [-126, -22], [-230, -13], [-320, -10]], [-76, -42], { lines: 6, run: 130, head: 0.22, w: 10 }),
    letter: folded(128, 28, 17, 1), at: [-68, -118], turn: -26, w: 3.2,
    ends: [[[-4, 15], [-16, 30], [-40, 33], [-58, 24]], [[6, 15], [10, 32], [-4, 50], [-24, 56]]],
    veils: [{ from: [-130, 0], to: [-450, 0], stops: [[0, 1], [0.1, 0.4], [0.5, 0.24], [1, 0]] }],
  });

/** On a phone the sealed letter lies clear beside the title, and the open one goes down behind the words (faint from there: globals.css) */
export const small = () =>
  lying([-250, -230, 250, 232], {
    sheet: open([[34, -250], [28, -170], [8, -104], [-34, -54], [-98, -26], [-180, -14], [-262, -10]], [-62, -36], { lines: 6, run: 60, head: 0.13, w: 9 }),
    letter: folded(138, 26, 16.5, 1), at: [-72, -168], turn: -21, w: 3.2,
    ends: [[[-4, 13], [-18, 28], [-44, 28]], [[5, 14], [8, 30], [-6, 46], [-24, 50]]],
    veils: [{ from: [-150, 0], to: [-250, 0], stops: [[0, 1], [1, 0]] }],
  });
